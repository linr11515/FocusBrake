import {
  buildPortalLinks,
  extractAdapterContextFromUrl,
  getAdapterById,
  getAdapterPublicInfo,
} from "./adapters/registry.js";
import { PALETTE } from "./shared/constants.js";
import {
  getAvailableLocales,
  getContentMessages,
  getLocalePack,
  resolveLang,
  t,
} from "./shared/i18n.js";
import {
  advanceAllGroupsTick,
  applyGroupEmergencyExtension,
  computeGroupRemaining,
  detectSiteAdapter,
  extractAvidFromUrl,
  extractBvidFromUrl,
  findMatchingGroup,
  finishGroupSessionEarly,
  getAllMonitoredMatchPatterns,
  getNextResetTimestamp,
  isRelaxingSettings,
  isSiteHomepageUrl,
  matchWhitelist,
  normalizeDomain,
  normalizeUrlWhitelistEntry,
  recordGroupBlockedAttempt,
  recordGroupIntentSaved,
  resolvePartitionNames,
} from "./shared/logic.js";
import { loadSettings, loadState, mergeSettings, saveSettings, saveState } from "./shared/storage.js";

const ALARM_RECONCILE = "focusbrake-reconcile";
const ALARM_DAILY_RESET = "focusbrake-daily-reset";
const ALARM_GRACE_PREFIX = "focusbrake-grace:";
const ALARM_UNLOCK_PREFIX = "focusbrake-unlock:";
const SCRIPT_ID = "focusbrake-sites";

let settings = null;
let state = null;
let lastTickMs = Date.now();
let tickIntervalId = null;
let lastBadgeKey = "";

const tabMetaMap = new Map(); // tabId -> PageMeta
const portsByTabId = new Map(); // tabId -> Set<chrome.runtime.Port>
const videoApiCache = new Map(); // key ("bv:..." | "av:...") -> VideoApiInfo
const pendingVideoFetches = new Map(); // key -> Promise
const lastInjectAttemptMs = new Map(); // tabId -> timestamp
const lastBlockedCountByTab = new Map(); // tabId -> { url, ts }
const minimalHomeBypassedTabs = new Set(); // tabId -> bypassed homepage

let opQueue = Promise.resolve();
function withLock(fn) {
  const next = opQueue.then(fn, fn);
  opQueue = next.catch(() => {});
  return next;
}

const initPromise = (async () => {
  settings = await loadSettings();
  state = await loadState(settings, Date.now());
  lastTickMs = Date.now();
  await syncDynamicContentScripts();
  await ensureAlarms();
  await updateBadgeAndLoop();
})();

function isHttpUrl(url) {
  if (!url || typeof url !== "string") return false;
  return url.startsWith("https://") || url.startsWith("http://");
}

function getMatchedGroupForUrl(url) {
  if (!isHttpUrl(url)) return null;
  return findMatchingGroup(url, settings?.groups || []);
}

function getAnyGroupLocked() {
  for (const g of settings?.groups || []) {
    const gs = state?.groups?.[g.id];
    if (gs && gs.lockMode !== "none") return true;
  }
  return false;
}

function hasAnyWhitelistRule(wl) {
  if (!wl) return false;
  return (
    (wl.creators && wl.creators.length > 0) ||
    (wl.partitions && wl.partitions.length > 0) ||
    (wl.urls && wl.urls.length > 0) ||
    (wl.keywords && wl.keywords.length > 0)
  );
}

function isPotentiallyWhitelistableUrl(url) {
  return extractAdapterContextFromUrl(url).isWhitelistable;
}

async function syncDynamicContentScripts() {
  const matches = getAllMonitoredMatchPatterns(settings.groups);
  try {
    await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
  } catch {
    // Not registered yet
  }
  if (matches.length > 0) {
    try {
      await chrome.scripting.registerContentScripts([
        {
          id: SCRIPT_ID,
          matches,
          js: ["content.js"],
          runAt: "document_start",
        },
      ]);
    } catch {
      // Ignore registration error
    }
  }
}

async function injectContentScript(tabId) {
  if (!tabId) return;
  const now = Date.now();
  const prev = lastInjectAttemptMs.get(tabId) || 0;
  if (now - prev < 4000) return;
  lastInjectAttemptMs.set(tabId, now);
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"],
    });
  } catch {
    // Restricted or closing tab
  }
}

async function injectContentIntoMonitoredTabs() {
  try {
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (tab.id && getMatchedGroupForUrl(tab.url) && !portsByTabId.has(tab.id)) {
        await injectContentScript(tab.id);
      }
    }
  } catch {
    // Ignore
  }
}

async function fetchBilibiliVideoInfo(bvid, avid) {
  const cacheKey = bvid ? `bv:${bvid}` : avid ? `av:${avid}` : "";
  if (!cacheKey) return null;
  if (videoApiCache.has(cacheKey)) return videoApiCache.get(cacheKey);
  if (pendingVideoFetches.has(cacheKey)) return pendingVideoFetches.get(cacheKey);

  const query = bvid ? `bvid=${encodeURIComponent(bvid)}` : `aid=${encodeURIComponent(avid)}`;
  const endpoint = `https://api.bilibili.com/x/web-interface/view?${query}`;

  const promise = (async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const resp = await fetch(endpoint, { method: "GET", credentials: "omit", signal: controller.signal });
      clearTimeout(timer);
      if (!resp.ok) return null;
      const json = await resp.json();
      if (!json || json.code !== 0 || !json.data) return null;

      const d = json.data;
      const staff = Array.isArray(d.staff) ? d.staff : [];
      const info = {
        bvid: d.bvid || bvid || "",
        title: d.title || "",
        creatorId: d.owner?.mid ? String(d.owner.mid) : "",
        creatorName: d.owner?.name || "",
        staffUids: staff.map((s) => String(s.mid || "")).filter(Boolean),
        staffNames: staff.map((s) => s.name || "").filter(Boolean),
        tid: Number(d.tid) || 0,
        tname: d.tname || "",
        tnameV2: d.tname_v2 || "",
        partitions: resolvePartitionNames(Number(d.tid) || 0, d.tname || "", d.tname_v2 || ""),
      };

      if (videoApiCache.size >= 200) {
        const firstKey = videoApiCache.keys().next().value;
        videoApiCache.delete(firstKey);
      }
      videoApiCache.set(cacheKey, info);
      return info;
    } catch {
      return null;
    } finally {
      pendingVideoFetches.delete(cacheKey);
    }
  })();

  pendingVideoFetches.set(cacheKey, promise);
  return promise;
}

async function resolveTabMeta(tabId, url, domMeta = null) {
  const prev = tabMetaMap.get(tabId);
  const effectiveUrl = url || domMeta?.url || prev?.url || "";
  const urlCtx = extractAdapterContextFromUrl(effectiveUrl);
  const site = urlCtx.site || detectSiteAdapter(effectiveUrl);
  const sameUrl = prev?.url === effectiveUrl;
  const isHome = effectiveUrl ? isSiteHomepageUrl(effectiveUrl) : false;

  let domain = "";
  try {
    domain = normalizeDomain(new URL(effectiveUrl).hostname);
  } catch {
    domain = "";
  }

  let merged = isHome
    ? {
        url: effectiveUrl,
        domain,
        site,
        bvid: "",
        videoId: "",
        title: domMeta?.title || (sameUrl ? prev.title : "") || "",
        creatorId: "",
        creatorName: "",
        staffUids: [],
        staffNames: [],
        tid: 0,
        partition: "",
        tnameV2: "",
        partitions: [],
      }
    : {
        url: effectiveUrl,
        domain,
        site,
        bvid: site === "bilibili" ? urlCtx.bvid || (sameUrl ? prev.bvid : "") : "",
        videoId: site === "youtube" ? urlCtx.videoId || (sameUrl ? prev.videoId : "") : "",
        title: domMeta?.title || (sameUrl ? prev.title : "") || "",
        creatorId: domMeta?.creatorId || urlCtx.creatorId || (sameUrl ? prev.creatorId : "") || "",
        creatorName: domMeta?.creatorName || urlCtx.creatorName || (sameUrl ? prev.creatorName : "") || "",
        staffUids: sameUrl ? prev.staffUids || [] : [],
        staffNames: sameUrl ? prev.staffNames || [] : [],
        tid: sameUrl ? prev.tid || 0 : 0,
        partition: domMeta?.partition || (sameUrl ? prev.partition : "") || "",
        tnameV2: sameUrl ? prev.tnameV2 || "" : "",
        partitions: sameUrl ? prev.partitions || [] : [],
      };

  if (!isHome && site === "bilibili") {
    const bvid = extractBvidFromUrl(effectiveUrl);
    const avid = extractAvidFromUrl(effectiveUrl);
    if (bvid || avid) {
      const apiInfo = await fetchBilibiliVideoInfo(bvid, avid);
      if (apiInfo) {
        merged = {
          ...merged,
          bvid: apiInfo.bvid || merged.bvid,
          title: apiInfo.title || merged.title,
          creatorId: apiInfo.creatorId || merged.creatorId,
          creatorName: apiInfo.creatorName || merged.creatorName,
          staffUids: apiInfo.staffUids,
          staffNames: apiInfo.staffNames,
          tid: apiInfo.tid,
          partition: apiInfo.tname || merged.partition,
          tnameV2: apiInfo.tnameV2 || merged.tnameV2,
          partitions: apiInfo.partitions,
        };
      }
    }
  }

  tabMetaMap.set(tabId, merged);
  return merged;
}

function buildStatusPayload(tabId = null, tabMeta = null, extraEvents = [], selectedGroupId = null) {
  const nowMs = Date.now();
  const mergedSettings = mergeSettings(settings);
  const customLocales = mergedSettings.customLocales || {};
  const lang = resolveLang(mergedSettings.language, null, customLocales);
  const pack = getLocalePack(lang, customLocales);
  const meta = tabMeta || (tabId !== null ? tabMetaMap.get(tabId) || null : null);
  const matchedGroup = meta?.url ? getMatchedGroupForUrl(meta.url) : null;
  const wlMatch = meta
    ? matchWhitelist(meta, mergedSettings.whitelist, lang, customLocales)
    : { matched: false, reason: "" };

  const groupSummaries = mergedSettings.groups.map((gc) => {
    const gs = state.groups[gc.id] || {};
    return {
      groupConfig: gc,
      groupState: gs,
      remaining: computeGroupRemaining(gs, gc, mergedSettings, nowMs),
    };
  });

  const targetGroupId =
    selectedGroupId ||
    matchedGroup?.id ||
    mergedSettings.groups.find((g) => g.enabled !== false)?.id ||
    mergedSettings.groups[0]?.id ||
    "";

  const activeSummary =
    groupSummaries.find((s) => s.groupConfig.id === targetGroupId) || groupSummaries[0] || null;
  const activeGroup = activeSummary?.groupConfig || null;
  const activeGroupState = activeSummary?.groupState || null;
  const remaining = activeSummary?.remaining || computeGroupRemaining({}, {}, mergedSettings, nowMs);

  const isPausedOnHomepage =
    Boolean(matchedGroup) &&
    activeGroupState?.lockMode === "none" &&
    Boolean(mergedSettings.pauseOnHomeEnabled) &&
    isSiteHomepageUrl(meta?.url || "");

  return {
    nowMs,
    lang,
    htmlLang: pack.meta.htmlLang || lang,
    contentI18n: getContentMessages(lang, customLocales),
    availableLocales: getAvailableLocales(customLocales),
    state,
    settings: mergedSettings,
    groupSummaries,
    activeGroup,
    activeGroupState,
    remaining,
    nextResetAt: getNextResetTimestamp(nowMs, mergedSettings.resetHour),
    currentTabMeta: meta,
    siteInfo: meta?.url ? getAdapterPublicInfo(meta.url) : null,
    isCurrentPageHomepage: meta?.url ? isSiteHomepageUrl(meta.url) : false,
    portalLinks: buildPortalLinks(mergedSettings.whitelist, lang, 6),
    currentMatchedGroupId: matchedGroup?.id || "",
    currentWhitelistMatch: wlMatch,
    minimalHomeBypassed: tabId !== null ? minimalHomeBypassedTabs.has(tabId) : false,
    isPausedOnHomepage,
    anyGroupLocked: getAnyGroupLocked(),
    events: extraEvents,
  };
}

async function ensureAlarms() {
  await chrome.alarms.create(ALARM_RECONCILE, { periodInMinutes: 1 });
  await chrome.alarms.create(ALARM_DAILY_RESET, {
    when: getNextResetTimestamp(Date.now(), settings.resetHour) + 250,
  });

  for (const g of settings.groups || []) {
    const gs = state.groups[g.id];
    const graceAlarm = `${ALARM_GRACE_PREFIX}${g.id}`;
    const unlockAlarm = `${ALARM_UNLOCK_PREFIX}${g.id}`;
    if (gs?.lockMode === "grace" && gs.graceEndsAt > 0) {
      await chrome.alarms.create(graceAlarm, { when: Math.max(Date.now() + 200, gs.graceEndsAt + 120) });
    } else {
      await chrome.alarms.clear(graceAlarm);
    }
    if (gs?.lockMode === "cooldown" && gs.cooldownEndsAt > 0) {
      await chrome.alarms.create(unlockAlarm, { when: Math.max(Date.now() + 200, gs.cooldownEndsAt + 120) });
    } else {
      await chrome.alarms.clear(unlockAlarm);
    }
  }
}

async function getActiveMonitoredContext() {
  try {
    const win = await chrome.windows.getLastFocused({ populate: false, windowTypes: ["normal"] });
    if (!win) {
      return { onMonitored: false, windowFocused: false, group: null, tab: null, meta: null, whitelistMatch: { matched: false, reason: "" } };
    }
    const windowFocused = Boolean(win.focused);
    const [activeTab] = await chrome.tabs.query({ active: true, windowId: win.id });
    const group = activeTab ? getMatchedGroupForUrl(activeTab.url) : null;
    if (!activeTab || !group) {
      return { onMonitored: false, windowFocused, group: null, tab: activeTab || null, meta: null, whitelistMatch: { matched: false, reason: "" } };
    }

    let meta = tabMetaMap.get(activeTab.id);
    if (!meta || meta.url !== activeTab.url) {
      meta = await resolveTabMeta(activeTab.id, activeTab.url, null);
    }
    const lang = resolveLang(settings.language, null, settings.customLocales);
    const whitelistMatch = matchWhitelist(meta, settings.whitelist, lang, settings.customLocales);
    return { onMonitored: true, windowFocused, group, tab: activeTab, meta, whitelistMatch };
  } catch {
    return { onMonitored: false, windowFocused: false, group: null, tab: null, meta: null, whitelistMatch: { matched: false, reason: "" } };
  }
}

async function isSystemActive() {
  try {
    const idleState = await chrome.idle.queryState(60);
    return idleState === "active";
  } catch {
    return true;
  }
}

async function redirectToBlocked(tabId, groupId, lockMode, fromUrl) {
  const now = Date.now();
  const prev = lastBlockedCountByTab.get(tabId);
  const urlKey = fromUrl || "";
  if (!prev || prev.url !== urlKey || now - prev.ts > 3000) {
    lastBlockedCountByTab.set(tabId, { url: urlKey, ts: now });
    state = recordGroupBlockedAttempt(state, settings, groupId, now);
    await saveState(state);
  }

  const target = `${chrome.runtime.getURL("blocked.html")}?group=${encodeURIComponent(
    groupId
  )}&reason=${encodeURIComponent(lockMode)}&from=${encodeURIComponent(fromUrl || "")}`;
  try {
    await chrome.tabs.update(tabId, { url: target });
  } catch {
    // Tab may already be closed
  }
}

async function enforceLockOnTab(tab) {
  if (!tab || !tab.id || !isHttpUrl(tab.url)) return false;
  const group = getMatchedGroupForUrl(tab.url);
  if (!group) return false;
  const gs = state.groups[group.id];
  if (!gs || (gs.lockMode !== "cooldown" && gs.lockMode !== "daily")) return false;

  const meta = await resolveTabMeta(tab.id, tab.url, null);
  const lang = resolveLang(settings.language, null, settings.customLocales);
  const wl = matchWhitelist(meta, settings.whitelist, lang, settings.customLocales);
  if (wl.matched) return false;

  await redirectToBlocked(tab.id, group.id, gs.lockMode, tab.url);
  return true;
}

async function enforceLockOnAllTabs() {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (getMatchedGroupForUrl(tab.url)) {
      await enforceLockOnTab(tab);
    }
  }
}

async function closeGroupNonWhitelistedTabs(groupId) {
  const tabs = await chrome.tabs.query({});
  const toClose = [];
  for (const tab of tabs) {
    if (!tab.id || !isHttpUrl(tab.url)) continue;
    const grp = getMatchedGroupForUrl(tab.url);
    if (!grp || grp.id !== groupId) continue;

    const meta = await resolveTabMeta(tab.id, tab.url, null);
    const wl = matchWhitelist(
      meta,
      settings.whitelist,
      resolveLang(settings.language, null, settings.customLocales),
      settings.customLocales
    );
    if (!wl.matched) {
      toClose.push(tab.id);
    }
  }
  if (toClose.length > 0) {
    try {
      await chrome.tabs.remove(toClose);
    } catch {
      // Ignore already-closed tabs
    }
  }
}

function pushStatusToPort(port, tabId, events = []) {
  try {
    port.postMessage({
      type: "STATUS_PUSH",
      payload: buildStatusPayload(tabId, null, events),
    });
  } catch {
    // Disconnected
  }
}

function broadcastToPorts(events = [], activeTabId = null) {
  const anyGraceOrLock = getAnyGroupLocked();
  const shouldBroadcastAll = events.length > 0 || anyGraceOrLock;
  for (const [tabId, portSet] of portsByTabId.entries()) {
    if (!shouldBroadcastAll && tabId !== activeTabId) continue;
    for (const port of portSet) {
      pushStatusToPort(port, tabId, events);
    }
  }
}

async function setBadge(text, color) {
  const key = `${text}|${color}`;
  if (key === lastBadgeKey) return;
  lastBadgeKey = key;
  try {
    await chrome.action.setBadgeText({ text });
    if (text && color) {
      await chrome.action.setBadgeBackgroundColor({ color });
    }
  } catch {
    // Ignore
  }
}

async function updateBadge(ctx) {
  if (!ctx.onMonitored || !ctx.group) {
    await setBadge("", PALETTE.primary);
    return;
  }

  const gs = state.groups[ctx.group.id];
  const rem = computeGroupRemaining(gs, ctx.group, settings, Date.now());

  const customLocales = settings?.customLocales || {};
  const lang = resolveLang(settings?.language, null, customLocales);
  const pack = getLocalePack(lang, customLocales);

  if (gs?.lockMode === "grace") {
    await setBadge(`${rem.graceRemainingSec}s`, PALETTE.urgent);
    return;
  }
  if (gs?.lockMode === "cooldown" || gs?.lockMode === "daily") {
    await setBadge(pack.meta.badgeCooldown || "OFF", PALETTE.urgent);
    return;
  }
  if (ctx.whitelistMatch.matched) {
    await setBadge(pack.meta.badgeWhitelist || "WL", PALETTE.safe);
    return;
  }

  const mins = Math.ceil(rem.effectiveRemainingSec / 60);
  const label = rem.effectiveRemainingSec < 60 ? "<1m" : `${mins}m`;
  if (Boolean(settings.pauseOnHomeEnabled) && isSiteHomepageUrl(ctx.tab?.url || "")) {
    await setBadge(label, "#64748B");
    return;
  }
  let color = PALETTE.primary;
  if (rem.effectiveRemainingSec <= 60) color = PALETTE.urgent;
  else if (rem.effectiveRemainingSec <= 300) color = PALETTE.warning;
  await setBadge(label, color);
}

async function shouldKeepFastLoop() {
  for (const g of settings.groups || []) {
    const gs = state.groups[g.id];
    if (gs && (gs.lockMode === "grace" || gs.lockMode === "cooldown")) return true;
  }
  if (portsByTabId.size > 0) return true;
  const tabs = await chrome.tabs.query({});
  return tabs.some((t) => Boolean(getMatchedGroupForUrl(t.url)));
}

async function updateBadgeAndLoop(ctxOverride = null) {
  const ctx = ctxOverride || (await getActiveMonitoredContext());
  await updateBadge(ctx);

  const needLoop = await shouldKeepFastLoop();
  if (needLoop && !tickIntervalId) {
    lastTickMs = Date.now();
    tickIntervalId = setInterval(() => {
      withLock(() => runTick()).catch(() => {});
    }, 1000);
  } else if (!needLoop && tickIntervalId) {
    clearInterval(tickIntervalId);
    tickIntervalId = null;
  }
}

let lastPersistMs = 0;

async function runTick(forcePersist = false) {
  await initPromise;
  const nowMs = Date.now();
  const rawDelta = Math.max(0, (nowMs - lastTickMs) / 1000);
  lastTickMs = nowMs;
  const deltaSec = Math.min(5, rawDelta);

  const ctx = await getActiveMonitoredContext();
  if (ctx.onMonitored && ctx.tab?.id && !portsByTabId.has(ctx.tab.id)) {
    injectContentScript(ctx.tab.id);
  }

  const sysActive = ctx.windowFocused && ctx.onMonitored ? await isSystemActive() : false;
  const activeUrl = ctx.tab?.url || "";
  const activeGroupId = ctx.group?.id || "";
  const activeGs = activeGroupId ? state.groups[activeGroupId] : null;
  const onHomepage = isSiteHomepageUrl(activeUrl);
  const pausedByHomepage = Boolean(settings.pauseOnHomeEnabled) && onHomepage;
  const inMinimalHome =
    Boolean(settings.minimalHomeEnabled) && onHomepage && !minimalHomeBypassedTabs.has(ctx.tab?.id);
  const waitingIntent = Boolean(settings.intentGateEnabled) && !activeGs?.intentApprovedForSession;

  const isActiveWhitelisted =
    ctx.windowFocused && ctx.onMonitored && sysActive && ctx.whitelistMatch.matched;
  const isActiveNonWhitelisted =
    ctx.windowFocused &&
    ctx.onMonitored &&
    sysActive &&
    activeGs?.lockMode === "none" &&
    !ctx.whitelistMatch.matched &&
    !pausedByHomepage &&
    !inMinimalHome &&
    !waitingIntent;

  const prevLockSignature = JSON.stringify(
    Object.fromEntries(Object.entries(state.groups || {}).map(([k, v]) => [k, v.lockMode]))
  );

  const { state: nextState, events } = advanceAllGroupsTick(state, settings, nowMs, deltaSec, {
    groupId: activeGroupId,
    isActiveNonWhitelisted,
    isActiveWhitelisted,
  });
  state = nextState;

  for (const ev of events) {
    if (ev.type === "CLOSE_GROUP_TABS" && ev.groupId) {
      await closeGroupNonWhitelistedTabs(ev.groupId);
    }
  }

  const nextLockSignature = JSON.stringify(
    Object.fromEntries(Object.entries(state.groups || {}).map(([k, v]) => [k, v.lockMode]))
  );
  const hasImportantEvent = events.some(
    (e) => e.type === "DAY_RESET" || e.type === "STUDY_REWARD_EARNED" || e.type === "CLOSE_GROUP_TABS"
  );

  if (nextLockSignature !== prevLockSignature || hasImportantEvent) {
    await ensureAlarms();
    forcePersist = true;
  }

  if (
    forcePersist ||
    isActiveNonWhitelisted ||
    isActiveWhitelisted ||
    events.length > 0 ||
    (portsByTabId.size > 0 && nowMs - lastPersistMs >= 5000)
  ) {
    await saveState(state);
    lastPersistMs = nowMs;
  }

  await updateBadgeAndLoop(ctx);
  broadcastToPorts(events, ctx.tab?.id || null);
}

async function pruneStaleTabCaches() {
  if (
    tabMetaMap.size <= 80 &&
    lastInjectAttemptMs.size <= 80 &&
    lastBlockedCountByTab.size <= 80
  ) {
    return;
  }
  try {
    const tabs = await chrome.tabs.query({});
    const openIds = new Set(tabs.map((t) => t.id).filter((id) => typeof id === "number"));
    for (const id of tabMetaMap.keys()) {
      if (!openIds.has(id)) tabMetaMap.delete(id);
    }
    for (const id of lastInjectAttemptMs.keys()) {
      if (!openIds.has(id)) lastInjectAttemptMs.delete(id);
    }
    for (const id of lastBlockedCountByTab.keys()) {
      if (!openIds.has(id)) lastBlockedCountByTab.delete(id);
    }
    for (const id of minimalHomeBypassedTabs) {
      if (!openIds.has(id)) minimalHomeBypassedTabs.delete(id);
    }
  } catch {
    // Ignore
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await initPromise;
  await syncDynamicContentScripts();
  await ensureAlarms();
  await injectContentIntoMonitoredTabs();
});

chrome.runtime.onStartup.addListener(async () => {
  await initPromise;
  await syncDynamicContentScripts();
  await injectContentIntoMonitoredTabs();
  await withLock(() => runTick(true));
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  await initPromise;
  if (alarm.name === ALARM_RECONCILE) {
    await pruneStaleTabCaches();
  }
  if (
    alarm.name === ALARM_RECONCILE ||
    alarm.name === ALARM_DAILY_RESET ||
    alarm.name.startsWith(ALARM_GRACE_PREFIX) ||
    alarm.name.startsWith(ALARM_UNLOCK_PREFIX)
  ) {
    await withLock(() => runTick(true));
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabMetaMap.delete(tabId);
  portsByTabId.delete(tabId);
  lastInjectAttemptMs.delete(tabId);
  lastBlockedCountByTab.delete(tabId);
  minimalHomeBypassedTabs.delete(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (!changeInfo.url && changeInfo.status !== "loading") return;
  const url = changeInfo.url || tab?.url;
  if (!isHttpUrl(url)) return;
  if (!isSiteHomepageUrl(url)) {
    minimalHomeBypassedTabs.delete(tabId);
  }

  withLock(async () => {
    await initPromise;
    const grp = getMatchedGroupForUrl(url);
    if (!grp) return;
    await runTick();

    if (!portsByTabId.has(tabId)) {
      injectContentScript(tabId);
    }

    const gs = state.groups[grp.id];
    if (gs && (gs.lockMode === "cooldown" || gs.lockMode === "daily")) {
      if (isPotentiallyWhitelistableUrl(url) && hasAnyWhitelistRule(settings.whitelist)) {
        await enforceLockOnTab({ id: tabId, url });
      } else {
        await redirectToBlocked(tabId, grp.id, gs.lockMode, url);
      }
    }
  }).catch(() => {});
});

chrome.tabs.onActivated.addListener(() => {
  withLock(async () => {
    await initPromise;
    await runTick();
  }).catch(() => {});
});

chrome.windows.onFocusChanged.addListener(() => {
  withLock(async () => {
    await initPromise;
    await runTick();
  }).catch(() => {});
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "focusbrake-page") return;
  const tabId = port.sender?.tab?.id;
  if (!tabId) return;

  if (!portsByTabId.has(tabId)) {
    portsByTabId.set(tabId, new Set());
  }
  portsByTabId.get(tabId).add(port);

  withLock(async () => {
    await initPromise;
    await updateBadgeAndLoop();
    pushStatusToPort(port, tabId, []);
  }).catch(() => {});

  port.onDisconnect.addListener(() => {
    const set = portsByTabId.get(tabId);
    if (set) {
      set.delete(port);
      if (set.size === 0) portsByTabId.delete(tabId);
    }
  });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  withLock(async () => {
    await initPromise;

    if (!msg || typeof msg.type !== "string") {
      return { ok: false, error: "Invalid message" };
    }

    if (msg.type === "PAGE_META_UPDATE") {
      const tabId = sender.tab?.id;
      const url = msg.meta?.url || sender.tab?.url || "";
      const grp = getMatchedGroupForUrl(url);
      if (!tabId || !grp) {
        return { ok: true, monitored: false, status: buildStatusPayload() };
      }

      const meta = await resolveTabMeta(tabId, url, msg.meta);
      await runTick();

      const gs = state.groups[grp.id];
      const wl = matchWhitelist(
        meta,
        settings.whitelist,
        resolveLang(settings.language, null, settings.customLocales),
        settings.customLocales
      );
      if (gs && (gs.lockMode === "cooldown" || gs.lockMode === "daily") && !wl.matched) {
        await redirectToBlocked(tabId, grp.id, gs.lockMode, url);
        return { ok: true, monitored: true, redirected: true, status: buildStatusPayload(tabId, meta) };
      }

      await updateBadgeAndLoop();
      return { ok: true, monitored: true, redirected: false, status: buildStatusPayload(tabId, meta) };
    }

    if (msg.type === "GET_STATUS") {
      await runTick();
      let targetTabId = sender.tab?.id ?? msg.tabId ?? null;
      let targetMeta = null;
      if (targetTabId === null) {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (activeTab && getMatchedGroupForUrl(activeTab.url)) {
          targetTabId = activeTab.id;
          targetMeta = await resolveTabMeta(activeTab.id, activeTab.url, null);
          if (!portsByTabId.has(activeTab.id)) {
            injectContentScript(activeTab.id);
          }
        }
      } else {
        targetMeta = tabMetaMap.get(targetTabId) || null;
      }
      return {
        ok: true,
        status: buildStatusPayload(targetTabId, targetMeta, [], msg.groupId || null),
      };
    }

    if (msg.type === "UPDATE_SETTINGS") {
      const prevLang = resolveLang(settings.language, null, settings.customLocales);
      const prevCustomSig = JSON.stringify(settings.customLocales || {});
      const candidate = mergeSettings(msg.settings);
      const nextCustom = candidate.customLocales || {};
      const nextLang = resolveLang(candidate.language, null, nextCustom);
      const check = isRelaxingSettings(settings, candidate, getAnyGroupLocked(), nextLang, nextCustom);
      if (check.relaxing && !msg.challengePassed) {
        return {
          ok: false,
          needChallenge: true,
          reasons: check.reasons,
          error: t("err.challengeRelax", {}, nextLang, nextCustom),
        };
      }
      settings = await saveSettings(candidate);
      await syncDynamicContentScripts();
      await injectContentIntoMonitoredTabs();
      await runTick(true);
      await enforceLockOnAllTabs();
      if (prevLang !== nextLang || prevCustomSig !== JSON.stringify(nextCustom)) {
        broadcastToPorts([{ type: "LANGUAGE_CHANGED" }]);
      }
      return { ok: true, status: buildStatusPayload(sender.tab?.id ?? null) };
    }

    if (msg.type === "ADD_WHITELIST") {
      const uiCustom = settings.customLocales || {};
      const uiLang = resolveLang(settings.language, null, uiCustom);
      if (getAnyGroupLocked() && !msg.challengePassed) {
        return {
          ok: false,
          needChallenge: true,
          reasons: [t("err.challengeWhitelistReason", {}, uiLang, uiCustom)],
          error: t("err.challengeWhitelist", {}, uiLang, uiCustom),
        };
      }

      const next = mergeSettings(settings);
      const wl = {
        creators: [...next.whitelist.creators],
        partitions: [...next.whitelist.partitions],
        urls: [...next.whitelist.urls],
        keywords: [...next.whitelist.keywords],
      };

      if (msg.kind === "creator" && msg.item) {
        const site = String(msg.item.site || "bilibili").trim().toLowerCase();
        const adapter = getAdapterById(site);
        const rawId = String(msg.item.id || "").trim();
        const id =
          adapter && typeof adapter.normalizeCreatorId === "function"
            ? adapter.normalizeCreatorId(rawId) || rawId
            : rawId;
        const name = String(msg.item.name || "").trim();
        const dup = wl.creators.some(
          (c) =>
            (c.site || "bilibili") === site &&
            (id ? String(c.id || "").toLowerCase() === id.toLowerCase() : !c.id && c.name === name)
        );
        if ((id || name) && !dup) {
          wl.creators.push({ site, id, name: name || id });
        }
      } else if (msg.kind === "partition" && msg.item) {
        const p = String(msg.item).trim();
        if (p && !wl.partitions.includes(p)) wl.partitions.push(p);
      } else if (msg.kind === "url" && msg.item) {
        const rawPattern = typeof msg.item === "string" ? msg.item : msg.item.pattern;
        const candidateUrl = /^https?:\/\//i.test(String(rawPattern || "").trim())
          ? String(rawPattern || "").trim()
          : `https://${String(rawPattern || "").trim()}`;
        if (isSiteHomepageUrl(candidateUrl)) {
          return {
            ok: false,
            error: t("err.homepageUrlWhitelist", {}, uiLang, uiCustom),
          };
        }
        const pattern = normalizeUrlWhitelistEntry(rawPattern);
        const label = typeof msg.item === "object" ? msg.item.label || pattern : pattern;
        if (pattern && !wl.urls.some((u) => normalizeUrlWhitelistEntry(u.pattern || u) === pattern)) {
          wl.urls.push({ pattern, label });
        }
      } else if (msg.kind === "keyword" && msg.item) {
        const kw = String(msg.item).trim();
        if (kw && !wl.keywords.some((k) => k.toLowerCase() === kw.toLowerCase())) {
          wl.keywords.push(kw);
        }
      }

      next.whitelist = wl;
      settings = await saveSettings(next);
      await runTick(true);
      broadcastToPorts([{ type: "WHITELIST_UPDATED" }]);
      return { ok: true, status: buildStatusPayload(msg.tabId ?? sender.tab?.id ?? null) };
    }

    if (msg.type === "REMOVE_WHITELIST") {
      const next = mergeSettings(settings);
      const wl = {
        creators: [...next.whitelist.creators],
        partitions: [...next.whitelist.partitions],
        urls: [...next.whitelist.urls],
        keywords: [...next.whitelist.keywords],
      };
      if (msg.kind === "creator") {
        wl.creators = wl.creators.filter((c) => `${c.site || "bilibili"}:${c.id || c.name}` !== msg.key);
      } else if (msg.kind === "partition") {
        wl.partitions = wl.partitions.filter((p) => p !== msg.key);
      } else if (msg.kind === "url") {
        wl.urls = wl.urls.filter(
          (u) => normalizeUrlWhitelistEntry(u.pattern || u) !== normalizeUrlWhitelistEntry(msg.key)
        );
      } else if (msg.kind === "keyword") {
        wl.keywords = wl.keywords.filter((k) => k !== msg.key);
      }
      next.whitelist = wl;
      settings = await saveSettings(next);
      await runTick(true);
      await enforceLockOnAllTabs();
      broadcastToPorts([{ type: "WHITELIST_UPDATED" }]);
      return { ok: true, status: buildStatusPayload(msg.tabId ?? sender.tab?.id ?? null) };
    }

    if (msg.type === "REQUEST_EXTENSION") {
      const uiCustom = settings.customLocales || {};
      const uiLang = resolveLang(settings.language, null, uiCustom);
      if (!msg.challengePassed) {
        return { ok: false, error: t("err.challengeExtend", {}, uiLang, uiCustom) };
      }
      const groupId = msg.groupId || settings.groups[0]?.id;
      const res = applyGroupEmergencyExtension(state, settings, groupId, Date.now(), uiLang, uiCustom);
      if (!res.ok) return { ok: false, error: res.error };

      state = await saveState(res.state);
      lastTickMs = Date.now();
      await ensureAlarms();
      await updateBadgeAndLoop();
      broadcastToPorts([{ type: "EXTENSION_GRANTED", groupId }]);
      return { ok: true, status: buildStatusPayload(msg.tabId ?? sender.tab?.id ?? null, null, [], groupId) };
    }

    if (msg.type === "CLOSE_NOW") {
      const groupId = msg.groupId || getMatchedGroupForUrl(sender.tab?.url || "")?.id;
      const gc = settings.groups.find((g) => g.id === groupId);
      const gs = groupId ? state.groups[groupId] : null;
      if (gc && gs && gs.lockMode === "grace") {
        const nowMs = Date.now();
        const rem = computeGroupRemaining(gs, gc, settings, nowMs);
        const isDailyOut = gs.lockReason === "daily" || rem.dailyRemainingSec <= 0;
        if (isDailyOut) {
          gs.lockMode = "daily";
          gs.lockReason = "daily";
          gs.cooldownEndsAt = 0;
        } else {
          gs.lockMode = "cooldown";
          gs.lockReason = "session";
          gs.cooldownEndsAt = nowMs + Math.max(1, Number(gc.cooldownMin)) * 60 * 1000;
        }
        gs.graceEndsAt = 0;
        await saveState(state);
        await ensureAlarms();
        await closeGroupNonWhitelistedTabs(groupId);
        await updateBadgeAndLoop();
        broadcastToPorts([{ type: "CLOSE_GROUP_TABS", groupId }]);
      }
      return { ok: true, status: buildStatusPayload(null, null, [], groupId) };
    }

    if (msg.type === "FINISH_SESSION_NOW") {
      const groupId = msg.groupId || getMatchedGroupForUrl(sender.tab?.url || "")?.id;
      if (groupId) {
        const res = finishGroupSessionEarly(state, settings, groupId, Date.now());
        if (res.ok) {
          state = await saveState(res.state);
          await ensureAlarms();
          await closeGroupNonWhitelistedTabs(groupId);
          await updateBadgeAndLoop();
          broadcastToPorts(res.events);
        }
      }
      return { ok: true, status: buildStatusPayload(null, null, [], groupId) };
    }

    if (msg.type === "APPROVE_INTENT") {
      const groupId = msg.groupId || getMatchedGroupForUrl(sender.tab?.url || "")?.id;
      if (groupId && state.groups[groupId]) {
        state.groups[groupId].intentApprovedForSession = true;
        await saveState(state);
        await updateBadgeAndLoop();
        broadcastToPorts([{ type: "INTENT_APPROVED", groupId }]);
      }
      return { ok: true, status: buildStatusPayload(sender.tab?.id ?? null) };
    }

    if (msg.type === "BYPASS_MINIMAL_HOME") {
      if (sender.tab?.id) minimalHomeBypassedTabs.add(sender.tab.id);
      await updateBadgeAndLoop();
      return { ok: true, status: buildStatusPayload(sender.tab?.id ?? null) };
    }

    if (msg.type === "INTENT_CLOSE_TAB") {
      const groupId = msg.groupId || getMatchedGroupForUrl(sender.tab?.url || "")?.id;
      if (groupId) {
        state = recordGroupIntentSaved(state, settings, groupId, Date.now());
        await saveState(state);
      }
      if (sender.tab?.id) {
        try {
          await chrome.tabs.remove(sender.tab.id);
        } catch {
          // Already closed
        }
      }
      await updateBadgeAndLoop();
      return { ok: true };
    }

    if (msg.type === "EARLY_REST_CLOSE") {
      const groupId = msg.groupId || getMatchedGroupForUrl(sender.tab?.url || "")?.id;
      if (groupId) {
        await closeGroupNonWhitelistedTabs(groupId);
      }
      await updateBadgeAndLoop();
      return { ok: true };
    }

    return { ok: false, error: `Unknown message type: ${msg.type}` };
  })
    .then((res) => sendResponse(res))
    .catch((err) => sendResponse({ ok: false, error: String(err?.message || err) }));

  return true;
});
