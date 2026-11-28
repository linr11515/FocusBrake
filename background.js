import { PALETTE } from "./shared/constants.js";
import {
  advanceTick,
  applyEmergencyExtension,
  computeRemaining,
  extractAvidFromUrl,
  extractBvidFromUrl,
  extractSpaceUidFromUrl,
  finishSessionEarly,
  getNextResetTimestamp,
  isBilibiliHomepageUrl,
  isRelaxingSettings,
  matchWhitelist,
  normalizeUrlWhitelistEntry,
  recordBlockedAttempt,
  recordIntentSaved,
  resolvePartitionNames,
} from "./shared/logic.js";
import { loadSettings, loadState, mergeSettings, saveSettings, saveState } from "./shared/storage.js";

const ALARM_RECONCILE = "bilibrake-reconcile";
const ALARM_GRACE_END = "bilibrake-grace-end";
const ALARM_UNLOCK = "bilibrake-unlock";
const ALARM_DAILY_RESET = "bilibrake-daily-reset";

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
const minimalHomeBypassedTabs = new Set(); // tabId -> temporarily bypassed minimal homepage

async function injectContentScript(tabId) {
  if (!tabId) return;
  const now = Date.now();
  const prev = lastInjectAttemptMs.get(tabId) || 0;
  if (now - prev < 5000) return;
  lastInjectAttemptMs.set(tabId, now);
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"],
    });
  } catch {
    // Tab may be restricted or closing
  }
}

async function injectContentIntoAllBiliTabs() {
  try {
    const tabs = await chrome.tabs.query({ url: "*://*.bilibili.com/*" });
    for (const tab of tabs) {
      if (tab.id && !portsByTabId.has(tab.id)) {
        await injectContentScript(tab.id);
      }
    }
  } catch {
    // Ignore
  }
}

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
  await ensureAlarms();
  await updateBadgeAndLoop();
})();

function isBilibiliPageUrl(url) {
  if (!url || typeof url !== "string") return false;
  try {
    const u = new URL(url);
    return (u.protocol === "https:" || u.protocol === "http:") &&
      (u.hostname === "bilibili.com" || u.hostname.endsWith(".bilibili.com"));
  } catch {
    return false;
  }
}

function isPotentiallyWhitelistableUrl(url) {
  if (!isBilibiliPageUrl(url)) return false;
  return Boolean(extractBvidFromUrl(url) || extractAvidFromUrl(url) || extractSpaceUidFromUrl(url));
}

function hasAnyWhitelistRule(wl) {
  if (!wl) return false;
  return (
    (wl.upIds && wl.upIds.length > 0) ||
    (wl.partitions && wl.partitions.length > 0) ||
    (wl.urls && wl.urls.length > 0)
  );
}

async function fetchVideoInfo(bvid, avid) {
  const cacheKey = bvid ? `bv:${bvid}` : avid ? `av:${avid}` : "";
  if (!cacheKey) return null;

  if (videoApiCache.has(cacheKey)) {
    return videoApiCache.get(cacheKey);
  }
  if (pendingVideoFetches.has(cacheKey)) {
    return pendingVideoFetches.get(cacheKey);
  }

  const query = bvid
    ? `bvid=${encodeURIComponent(bvid)}`
    : `aid=${encodeURIComponent(avid)}`;
  const endpoint = `https://api.bilibili.com/x/web-interface/view?${query}`;

  const promise = (async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const resp = await fetch(endpoint, {
        method: "GET",
        credentials: "omit",
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!resp.ok) return null;
      const json = await resp.json();
      if (!json || json.code !== 0 || !json.data) return null;

      const d = json.data;
      const staff = Array.isArray(d.staff) ? d.staff : [];
      const info = {
        bvid: d.bvid || bvid || "",
        title: d.title || "",
        upUid: d.owner?.mid ? String(d.owner.mid) : "",
        upName: d.owner?.name || "",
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
  const bvid = extractBvidFromUrl(effectiveUrl);
  const avid = extractAvidFromUrl(effectiveUrl);
  const spaceUid = extractSpaceUidFromUrl(effectiveUrl);

  let merged = {
    url: effectiveUrl,
    bvid: bvid || (prev?.url === effectiveUrl ? prev.bvid : ""),
    avid: avid || "",
    title: domMeta?.title || (prev?.url === effectiveUrl ? prev.title : "") || "",
    upUid: domMeta?.upUid || spaceUid || (prev?.url === effectiveUrl ? prev.upUid : "") || "",
    upName: domMeta?.upName || (prev?.url === effectiveUrl ? prev.upName : "") || "",
    staffUids: prev?.url === effectiveUrl ? prev.staffUids || [] : [],
    staffNames: prev?.url === effectiveUrl ? prev.staffNames || [] : [],
    tid: prev?.url === effectiveUrl ? prev.tid || 0 : 0,
    partition: domMeta?.partition || (prev?.url === effectiveUrl ? prev.partition : "") || "",
    tnameV2: prev?.url === effectiveUrl ? prev.tnameV2 || "" : "",
    partitions: prev?.url === effectiveUrl ? prev.partitions || [] : [],
  };

  if (bvid || avid) {
    const apiInfo = await fetchVideoInfo(bvid, avid);
    if (apiInfo) {
      merged = {
        ...merged,
        bvid: apiInfo.bvid || merged.bvid,
        title: apiInfo.title || merged.title,
        upUid: apiInfo.upUid || merged.upUid,
        upName: apiInfo.upName || merged.upName,
        staffUids: apiInfo.staffUids,
        staffNames: apiInfo.staffNames,
        tid: apiInfo.tid,
        partition: apiInfo.tname || merged.partition,
        tnameV2: apiInfo.tnameV2 || merged.tnameV2,
        partitions: apiInfo.partitions,
      };
    }
  }

  tabMetaMap.set(tabId, merged);
  return merged;
}

function buildStatusPayload(tabId = null, tabMeta = null, extraEvents = []) {
  const nowMs = Date.now();
  const remaining = computeRemaining(state, settings, nowMs);
  const meta = tabMeta || (tabId !== null ? tabMetaMap.get(tabId) || null : null);
  const wlMatch = meta ? matchWhitelist(meta, settings.whitelist) : { matched: false, reason: "" };

  const isPausedOnHomepage =
    state.lockMode === "none" &&
    Boolean(settings.pauseOnHomeEnabled) &&
    isBilibiliHomepageUrl(meta?.url || "");

  return {
    nowMs,
    state,
    settings: mergeSettings(settings),
    remaining,
    nextResetAt: getNextResetTimestamp(nowMs, settings.resetHour),
    currentTabMeta: meta,
    currentWhitelistMatch: wlMatch,
    minimalHomeBypassed: tabId !== null ? minimalHomeBypassedTabs.has(tabId) : false,
    isPausedOnHomepage,
    events: extraEvents,
  };
}

async function ensureAlarms() {
  await chrome.alarms.create(ALARM_RECONCILE, { periodInMinutes: 1 });
  await chrome.alarms.create(ALARM_DAILY_RESET, {
    when: getNextResetTimestamp(Date.now(), settings.resetHour) + 250,
  });

  if (state.lockMode === "grace" && state.graceEndsAt > 0) {
    await chrome.alarms.create(ALARM_GRACE_END, { when: Math.max(Date.now() + 200, state.graceEndsAt + 120) });
  } else {
    await chrome.alarms.clear(ALARM_GRACE_END);
  }

  if (state.lockMode === "cooldown" && state.cooldownEndsAt > 0) {
    await chrome.alarms.create(ALARM_UNLOCK, { when: Math.max(Date.now() + 200, state.cooldownEndsAt + 120) });
  } else {
    await chrome.alarms.clear(ALARM_UNLOCK);
  }
}

async function getActiveBilibiliContext() {
  try {
    const win = await chrome.windows.getLastFocused({
      populate: false,
      windowTypes: ["normal"],
    });
    if (!win) {
      return {
        onBilibili: false,
        windowFocused: false,
        tab: null,
        meta: null,
        whitelistMatch: { matched: false, reason: "" },
      };
    }

    const windowFocused = Boolean(win.focused);
    const [activeTab] = await chrome.tabs.query({ active: true, windowId: win.id });
    if (!activeTab || !isBilibiliPageUrl(activeTab.url)) {
      return {
        onBilibili: false,
        windowFocused,
        tab: activeTab || null,
        meta: null,
        whitelistMatch: { matched: false, reason: "" },
      };
    }

    let meta = tabMetaMap.get(activeTab.id);
    if (!meta || meta.url !== activeTab.url) {
      meta = await resolveTabMeta(activeTab.id, activeTab.url, null);
    }
    const whitelistMatch = matchWhitelist(meta, settings.whitelist);
    return { onBilibili: true, windowFocused, tab: activeTab, meta, whitelistMatch };
  } catch {
    return {
      onBilibili: false,
      windowFocused: false,
      tab: null,
      meta: null,
      whitelistMatch: { matched: false, reason: "" },
    };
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

async function redirectToBlocked(tabId, fromUrl) {
  const now = Date.now();
  const prev = lastBlockedCountByTab.get(tabId);
  const urlKey = fromUrl || "";
  if (!prev || prev.url !== urlKey || now - prev.ts > 3000) {
    lastBlockedCountByTab.set(tabId, { url: urlKey, ts: now });
    state = recordBlockedAttempt(state, settings, now);
    await saveState(state);
  }

  const target = `${chrome.runtime.getURL("blocked.html")}?reason=${encodeURIComponent(
    state.lockMode
  )}&from=${encodeURIComponent(fromUrl || "")}`;
  try {
    await chrome.tabs.update(tabId, { url: target });
  } catch {
    // Tab may already be closed
  }
}

async function enforceLockOnTab(tab) {
  if (!tab || !tab.id || !isBilibiliPageUrl(tab.url)) return false;
  if (state.lockMode !== "cooldown" && state.lockMode !== "daily") return false;

  const meta = await resolveTabMeta(tab.id, tab.url, null);
  const wl = matchWhitelist(meta, settings.whitelist);
  if (wl.matched) return false;

  await redirectToBlocked(tab.id, tab.url);
  return true;
}

async function enforceLockOnAllTabs() {
  if (state.lockMode !== "cooldown" && state.lockMode !== "daily") return;
  const tabs = await chrome.tabs.query({ url: "*://*.bilibili.com/*" });
  for (const tab of tabs) {
    await enforceLockOnTab(tab);
  }
}

async function closeAllNonWhitelistedBiliTabs() {
  const tabs = await chrome.tabs.query({ url: "*://*.bilibili.com/*" });
  const toClose = [];
  for (const tab of tabs) {
    const meta = await resolveTabMeta(tab.id, tab.url, null);
    const wl = matchWhitelist(meta, settings.whitelist);
    if (!wl.matched && tab.id) {
      toClose.push(tab.id);
    }
  }
  if (toClose.length > 0) {
    try {
      await chrome.tabs.remove(toClose);
    } catch {
      // Some tabs may have already closed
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
    // Disconnected port will be cleaned up on onDisconnect
  }
}

function broadcastToPorts(events = [], activeTabId = null) {
  const shouldBroadcastAll = events.length > 0 || state.lockMode !== "none";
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
    // Ignore badge errors
  }
}

async function updateBadge(ctx) {
  const nowMs = Date.now();
  const rem = computeRemaining(state, settings, nowMs);

  if (state.lockMode === "grace") {
    await setBadge(`${rem.graceRemainingSec}s`, PALETTE.urgent);
    return;
  }
  if (state.lockMode === "cooldown" || state.lockMode === "daily") {
    await setBadge("休", PALETTE.urgent);
    return;
  }
  if (!ctx.onBilibili) {
    await setBadge("", PALETTE.primary);
    return;
  }
  if (ctx.whitelistMatch.matched) {
    await setBadge("白", PALETTE.safe);
    return;
  }

  const mins = Math.ceil(rem.effectiveRemainingSec / 60);
  const label = rem.effectiveRemainingSec < 60 ? "<1m" : `${mins}m`;
  if (Boolean(settings.pauseOnHomeEnabled) && isBilibiliHomepageUrl(ctx.tab?.url || "")) {
    await setBadge(label, "#64748B");
    return;
  }
  let color = PALETTE.primary;
  if (rem.effectiveRemainingSec <= 60) {
    color = PALETTE.urgent;
  } else if (rem.effectiveRemainingSec <= 300) {
    color = PALETTE.warning;
  }
  await setBadge(label, color);
}

async function shouldKeepFastLoop() {
  if (state.lockMode === "grace" || state.lockMode === "cooldown") return true;
  if (portsByTabId.size > 0) return true;
  const tabs = await chrome.tabs.query({ url: "*://*.bilibili.com/*" });
  return tabs.length > 0;
}

async function updateBadgeAndLoop(ctxOverride = null) {
  const ctx = ctxOverride || (await getActiveBilibiliContext());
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

  const ctx = await getActiveBilibiliContext();
  if (ctx.onBilibili && ctx.tab?.id && !portsByTabId.has(ctx.tab.id)) {
    injectContentScript(ctx.tab.id);
  }
  const sysActive = ctx.windowFocused && ctx.onBilibili ? await isSystemActive() : false;
  const activeUrl = ctx.tab?.url || "";
  const onHomepage = isBilibiliHomepageUrl(activeUrl);
  const pausedByHomepage = Boolean(settings.pauseOnHomeEnabled) && onHomepage;
  const inMinimalHome =
    Boolean(settings.minimalHomeEnabled) &&
    onHomepage &&
    !minimalHomeBypassedTabs.has(ctx.tab?.id);
  const waitingIntent = Boolean(settings.intentGateEnabled) && !state.intentApprovedForSession;
  const isActiveWhitelisted =
    ctx.windowFocused &&
    ctx.onBilibili &&
    sysActive &&
    ctx.whitelistMatch.matched;
  const isActiveNonWhitelisted =
    ctx.windowFocused &&
    ctx.onBilibili &&
    sysActive &&
    state.lockMode === "none" &&
    !ctx.whitelistMatch.matched &&
    !pausedByHomepage &&
    !inMinimalHome &&
    !waitingIntent;

  const prevLockMode = state.lockMode;
  const { state: nextState, events } = advanceTick(
    state,
    settings,
    nowMs,
    deltaSec,
    isActiveNonWhitelisted,
    isActiveWhitelisted
  );
  state = nextState;

  if (events.includes("CLOSE_NON_WHITELISTED_TABS")) {
    await closeAllNonWhitelistedBiliTabs();
  }

  if (state.lockMode !== prevLockMode || events.includes("DAY_RESET") || events.includes("STUDY_REWARD_EARNED")) {
    await ensureAlarms();
    forcePersist = true;
  }

  if (
    forcePersist ||
    isActiveNonWhitelisted ||
    isActiveWhitelisted ||
    events.length > 0 ||
    nowMs - lastPersistMs >= 5000
  ) {
    await saveState(state);
    lastPersistMs = nowMs;
  }

  await updateBadgeAndLoop(ctx);
  broadcastToPorts(events, ctx.tab?.id || null);
}

chrome.runtime.onInstalled.addListener(async () => {
  await initPromise;
  await ensureAlarms();
  await injectContentIntoAllBiliTabs();
});

chrome.runtime.onStartup.addListener(async () => {
  await initPromise;
  await injectContentIntoAllBiliTabs();
  await withLock(() => runTick(true));
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  await initPromise;
  if (
    alarm.name === ALARM_RECONCILE ||
    alarm.name === ALARM_GRACE_END ||
    alarm.name === ALARM_UNLOCK ||
    alarm.name === ALARM_DAILY_RESET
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
  if (!isBilibiliPageUrl(url)) return;
  if (!isBilibiliHomepageUrl(url)) {
    minimalHomeBypassedTabs.delete(tabId);
  }

  withLock(async () => {
    await initPromise;
    await runTick();
    if (state.lockMode === "cooldown" || state.lockMode === "daily") {
      // Wait for content script / API check if potentially whitelisted and whitelist rules exist
      if (isPotentiallyWhitelistableUrl(url) && hasAnyWhitelistRule(settings.whitelist)) {
        await enforceLockOnTab({ id: tabId, url });
      } else {
        await redirectToBlocked(tabId, url);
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
  if (port.name !== "bili-page") return;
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
      if (!tabId || !isBilibiliPageUrl(url)) {
        return { ok: true, status: buildStatusPayload() };
      }

      const meta = await resolveTabMeta(tabId, url, msg.meta);
      await runTick();

      const wl = matchWhitelist(meta, settings.whitelist);
      if ((state.lockMode === "cooldown" || state.lockMode === "daily") && !wl.matched) {
        await redirectToBlocked(tabId, url);
        return { ok: true, redirected: true, status: buildStatusPayload(tabId, meta) };
      }

      await updateBadgeAndLoop();
      return { ok: true, redirected: false, status: buildStatusPayload(tabId, meta) };
    }

    if (msg.type === "GET_STATUS") {
      await runTick();
      let targetTabId = sender.tab?.id ?? msg.tabId ?? null;
      let targetMeta = null;
      if (targetTabId === null) {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (activeTab && isBilibiliPageUrl(activeTab.url)) {
          targetTabId = activeTab.id;
          targetMeta = await resolveTabMeta(activeTab.id, activeTab.url, null);
          if (!portsByTabId.has(activeTab.id)) {
            injectContentScript(activeTab.id);
          }
        }
      } else {
        targetMeta = tabMetaMap.get(targetTabId) || null;
      }
      return { ok: true, status: buildStatusPayload(targetTabId, targetMeta) };
    }

    if (msg.type === "UPDATE_SETTINGS") {
      const candidate = mergeSettings(msg.settings);
      const check = isRelaxingSettings(settings, candidate, state.lockMode);
      if (check.relaxing && !msg.challengePassed) {
        return {
          ok: false,
          needChallenge: true,
          reasons: check.reasons,
          error: "放宽限制需要完成冷静确认",
        };
      }
      settings = await saveSettings(candidate);
      await runTick(true);
      await enforceLockOnAllTabs();
      return { ok: true, status: buildStatusPayload(sender.tab?.id ?? null) };
    }

    if (msg.type === "ADD_WHITELIST") {
      if (state.lockMode !== "none" && !msg.challengePassed) {
        return {
          ok: false,
          needChallenge: true,
          reasons: ["锁定或倒计时期间新增白名单需要完成冷静确认"],
          error: "需要冷静确认",
        };
      }

      const next = mergeSettings(settings);
      const wl = {
        upIds: [...next.whitelist.upIds],
        partitions: [...next.whitelist.partitions],
        urls: [...next.whitelist.urls],
      };

      if (msg.kind === "up" && msg.item) {
        const uid = String(msg.item.uid || "").trim();
        const name = String(msg.item.name || "").trim();
        if (uid && !wl.upIds.some((u) => u.uid === uid)) {
          wl.upIds.push({ uid, name: name || `UID:${uid}` });
        } else if (!uid && name && !wl.upIds.some((u) => !u.uid && u.name === name)) {
          wl.upIds.push({ uid: "", name });
        }
      } else if (msg.kind === "partition" && msg.item) {
        const p = String(msg.item).trim();
        if (p && !wl.partitions.includes(p)) {
          wl.partitions.push(p);
        }
      } else if (msg.kind === "url" && msg.item) {
        const rawPattern = typeof msg.item === "string" ? msg.item : msg.item.pattern;
        const pattern = normalizeUrlWhitelistEntry(rawPattern);
        const label = typeof msg.item === "object" ? msg.item.label || pattern : pattern;
        if (pattern && !wl.urls.some((u) => normalizeUrlWhitelistEntry(u.pattern || u) === pattern)) {
          wl.urls.push({ pattern, label });
        }
      }

      next.whitelist = wl;
      settings = await saveSettings(next);
      await runTick(true);
      broadcastToPorts(["WHITELIST_UPDATED"]);
      return { ok: true, status: buildStatusPayload(msg.tabId ?? sender.tab?.id ?? null) };
    }

    if (msg.type === "REMOVE_WHITELIST") {
      const next = mergeSettings(settings);
      const wl = {
        upIds: [...next.whitelist.upIds],
        partitions: [...next.whitelist.partitions],
        urls: [...next.whitelist.urls],
      };
      if (msg.kind === "up") {
        wl.upIds = wl.upIds.filter((u) => (u.uid || u.name) !== msg.key);
      } else if (msg.kind === "partition") {
        wl.partitions = wl.partitions.filter((p) => p !== msg.key);
      } else if (msg.kind === "url") {
        wl.urls = wl.urls.filter((u) => normalizeUrlWhitelistEntry(u.pattern || u) !== normalizeUrlWhitelistEntry(msg.key));
      }
      next.whitelist = wl;
      settings = await saveSettings(next);
      await runTick(true);
      await enforceLockOnAllTabs();
      broadcastToPorts(["WHITELIST_UPDATED"]);
      return { ok: true, status: buildStatusPayload(msg.tabId ?? sender.tab?.id ?? null) };
    }

    if (msg.type === "REQUEST_EXTENSION") {
      if (!msg.challengePassed) {
        return { ok: false, error: "申请临时续命必须完成冷静确认" };
      }
      const res = applyEmergencyExtension(state, settings, Date.now());
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      state = await saveState(res.state);
      lastTickMs = Date.now();
      await ensureAlarms();
      await updateBadgeAndLoop();
      broadcastToPorts(["EXTENSION_GRANTED"]);
      return { ok: true, status: buildStatusPayload(msg.tabId ?? sender.tab?.id ?? null) };
    }

    if (msg.type === "CLOSE_NOW") {
      if (state.lockMode === "grace") {
        const nowMs = Date.now();
        const rem = computeRemaining(state, settings, nowMs);
        const isDailyOut = state.lockReason === "daily" || rem.dailyRemainingSec <= 0;
        if (isDailyOut) {
          state.lockMode = "daily";
          state.lockReason = "daily";
          state.cooldownEndsAt = 0;
        } else {
          state.lockMode = "cooldown";
          state.lockReason = "session";
          state.cooldownEndsAt = nowMs + Math.max(1, Number(settings.cooldownMin)) * 60 * 1000;
        }
        state.graceEndsAt = 0;
        await saveState(state);
        await ensureAlarms();
        await closeAllNonWhitelistedBiliTabs();
        await updateBadgeAndLoop();
        broadcastToPorts(["CLOSE_NON_WHITELISTED_TABS"]);
      }
      return { ok: true, status: buildStatusPayload() };
    }

    if (msg.type === "APPROVE_INTENT") {
      state.intentApprovedForSession = true;
      await saveState(state);
      await updateBadgeAndLoop();
      broadcastToPorts(["INTENT_APPROVED"]);
      return { ok: true, status: buildStatusPayload(sender.tab?.id ?? null) };
    }

    if (msg.type === "BYPASS_MINIMAL_HOME") {
      if (sender.tab?.id) {
        minimalHomeBypassedTabs.add(sender.tab.id);
      }
      await updateBadgeAndLoop();
      return { ok: true, status: buildStatusPayload(sender.tab?.id ?? null) };
    }

    if (msg.type === "INTENT_CLOSE_TAB") {
      state = recordIntentSaved(state, settings, Date.now());
      await saveState(state);
      if (sender.tab?.id) {
        try {
          await chrome.tabs.remove(sender.tab.id);
        } catch {
          // Tab already closed
        }
      }
      await updateBadgeAndLoop();
      return { ok: true };
    }

    if (msg.type === "EARLY_REST_CLOSE") {
      await closeAllNonWhitelistedBiliTabs();
      await updateBadgeAndLoop();
      return { ok: true };
    }

    if (msg.type === "FINISH_SESSION_NOW") {
      const res = finishSessionEarly(state, settings, Date.now());
      if (res.ok) {
        state = await saveState(res.state);
        await ensureAlarms();
        await closeAllNonWhitelistedBiliTabs();
        await updateBadgeAndLoop();
        broadcastToPorts(res.events);
      }
      return { ok: true, status: buildStatusPayload() };
    }

    return { ok: false, error: `Unknown message type: ${msg.type}` };
  })
    .then((res) => sendResponse(res))
    .catch((err) => sendResponse({ ok: false, error: String(err?.message || err) }));

  return true;
});
