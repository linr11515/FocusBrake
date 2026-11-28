import {
  BILIBILI_TID_MAP,
  DEFAULT_GROUPS,
  DEFAULT_SETTINGS,
  SITE_SEARCH_TEMPLATES,
} from "./constants.js";

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatLocalDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function zero24() {
  return new Array(24).fill(0);
}

function normalizeHourArray(arr) {
  const out = zero24();
  if (Array.isArray(arr)) {
    for (let i = 0; i < 24; i += 1) {
      out[i] = Math.max(0, Number(arr[i]) || 0);
    }
  }
  return out;
}

export function getCurrentDayKey(nowMs = Date.now(), resetHour = 8) {
  const shifted = new Date(nowMs);
  if (shifted.getHours() < resetHour) {
    shifted.setDate(shifted.getDate() - 1);
  }
  return formatLocalDate(shifted);
}

export function getNextResetTimestamp(nowMs = Date.now(), resetHour = 8) {
  const target = new Date(nowMs);
  target.setHours(resetHour, 0, 0, 0);
  if (target.getTime() <= nowMs) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

export function getLastNDaysKeys(nowMs = Date.now(), resetHour = 8, n = 7) {
  const currentKey = getCurrentDayKey(nowMs, resetHour);
  const [y, m, d] = currentKey.split("-").map(Number);
  const base = new Date(y, m - 1, d, 12, 0, 0, 0);
  const keys = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    keys.push(formatLocalDate(dt));
  }
  return keys;
}

/**
 * Normalizes a domain or URL string into a clean lowercase apex/subdomain host (without www.).
 */
export function normalizeDomain(input) {
  if (!input || typeof input !== "string") return "";
  let s = input.trim().toLowerCase();
  if (!s) return "";
  s = s.replace(/^https?:\/\//i, "").split("/")[0].split("?")[0].split("#")[0].split(":")[0];
  s = s.replace(/^www\./i, "");
  if (!s || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(s)) return "";
  return s;
}

export function domainToMatchPatterns(domain) {
  const d = normalizeDomain(domain);
  if (!d) return [];
  return [`*://${d}/*`, `*://*.${d}/*`];
}

export function getAllMonitoredMatchPatterns(groups = DEFAULT_GROUPS) {
  const set = new Set();
  for (const g of Array.isArray(groups) ? groups : []) {
    if (!g || g.enabled === false) continue;
    for (const d of Array.isArray(g.domains) ? g.domains : []) {
      for (const p of domainToMatchPatterns(d)) {
        set.add(p);
      }
    }
  }
  return Array.from(set);
}

export function hostnameMatchesDomain(hostname, domain) {
  const h = String(hostname || "").toLowerCase();
  const d = normalizeDomain(domain);
  if (!h || !d) return false;
  return h === d || h.endsWith(`.${d}`);
}

export function findMatchingGroup(url, groups = DEFAULT_GROUPS) {
  if (!url || typeof url !== "string") return null;
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase();

  for (const g of Array.isArray(groups) ? groups : []) {
    if (!g || g.enabled === false) continue;
    for (const d of Array.isArray(g.domains) ? g.domains : []) {
      if (hostnameMatchesDomain(host, d)) {
        return g;
      }
    }
  }
  return null;
}

export function detectSiteAdapter(url) {
  if (!url || typeof url !== "string") return "generic";
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (hostnameMatchesDomain(host, "bilibili.com")) return "bilibili";
    if (hostnameMatchesDomain(host, "youtube.com") || hostnameMatchesDomain(host, "youtu.be")) {
      return "youtube";
    }
    return "generic";
  } catch {
    return "generic";
  }
}

export function isSiteHomepageUrl(url) {
  if (!url || typeof url !== "string") return false;
  try {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    const path = u.pathname || "/";
    if (hostnameMatchesDomain(host, "xiaohongshu.com") && path === "/explore") {
      return true;
    }
    if (hostnameMatchesDomain(host, "youtube.com") && (path === "/" || path === "/index.html")) {
      return true;
    }
    if (hostnameMatchesDomain(host, "x.com") && path === "/home") {
      return true;
    }
    return path === "/" || path === "" || path === "/index.html";
  } catch {
    return false;
  }
}

export function extractBvidFromUrl(url) {
  if (!url || typeof url !== "string") return "";
  const match = url.match(/\/video\/(BV[0-9A-Za-z]+)/i);
  return match ? `BV${match[1].slice(2)}` : "";
}

export function extractAvidFromUrl(url) {
  if (!url || typeof url !== "string") return "";
  const match = url.match(/\/video\/av(\d+)/i);
  return match ? match[1] : "";
}

export function extractSpaceUidFromUrl(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (/^\d+$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/space\.bilibili\.com\/(\d+)/i);
  return match ? match[1] : "";
}

export function extractYouTubeVideoId(url) {
  if (!url || typeof url !== "string") return "";
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    if (hostnameMatchesDomain(host, "youtu.be")) {
      return u.pathname.replace(/^\/+/, "").split("/")[0] || "";
    }
    if (hostnameMatchesDomain(host, "youtube.com")) {
      if (u.pathname === "/watch") {
        return u.searchParams.get("v") || "";
      }
      const m = u.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{6,})/);
      if (m) return m[1];
    }
  } catch {
    return "";
  }
  return "";
}

export function extractYouTubeHandleFromUrl(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (/^@[A-Za-z0-9._-]+$/.test(trimmed)) return trimmed.toLowerCase();
  const m = trimmed.match(/youtube\.com\/(@[A-Za-z0-9._-]+)/i);
  return m ? m[1].toLowerCase() : "";
}

export function normalizeUrlWhitelistEntry(input) {
  if (!input || typeof input !== "string") return "";
  const trimmed = input.trim();
  if (!trimmed) return "";

  const bvid = extractBvidFromUrl(trimmed);
  if (bvid) return bvid;
  if (/^BV[0-9A-Za-z]{6,}$/i.test(trimmed)) {
    return `BV${trimmed.slice(2)}`;
  }

  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) return `yt:${ytId}`;
  if (/^yt:[A-Za-z0-9_-]{6,}$/i.test(trimmed)) {
    return `yt:${trimmed.slice(3)}`;
  }

  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const pathname = u.pathname.replace(/\/+$/, "") || "";
    return `${host}${pathname}`;
  } catch {
    return trimmed
      .replace(/^https?:\/\//i, "")
      .replace(/^www\./i, "")
      .split("?")[0]
      .split("#")[0]
      .replace(/\/+$/, "");
  }
}

export function buildSiteSearchUrl(url, query) {
  const q = String(query || "").trim();
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    host = "";
  }

  for (const [domain, tpl] of Object.entries(SITE_SEARCH_TEMPLATES)) {
    if (hostnameMatchesDomain(host, domain)) {
      if (!q) {
        return domain === "bilibili.com"
          ? "https://search.bilibili.com/"
          : `https://www.${domain}/`;
      }
      return tpl.replace("{q}", encodeURIComponent(q));
    }
  }

  if (!q) {
    return host ? `https://${host}/` : "https://www.google.com/";
  }
  const scoped = host ? `site:${host} ${q}` : q;
  return `https://www.google.com/search?q=${encodeURIComponent(scoped)}`;
}

export function resolvePartitionNames(tid, tname = "", tnameV2 = "") {
  const names = new Set();
  if (tid && BILIBILI_TID_MAP[tid]) {
    const mapped = BILIBILI_TID_MAP[tid];
    if (mapped.parent) names.add(mapped.parent.trim());
    if (mapped.sub) names.add(mapped.sub.trim());
  }
  if (tname && typeof tname === "string") names.add(tname.trim());
  if (tnameV2 && typeof tnameV2 === "string") names.add(tnameV2.trim());
  return Array.from(names).filter(Boolean);
}

/**
 * Matches page metadata against unified multi-site whitelist rules.
 */
export function matchWhitelist(pageMeta, whitelist) {
  if (!pageMeta || !whitelist) {
    return { matched: false, reason: "" };
  }

  const creators = Array.isArray(whitelist.creators) ? whitelist.creators : [];
  const legacyUpIds = Array.isArray(whitelist.upIds) ? whitelist.upIds : [];
  const allCreators = [
    ...creators,
    ...legacyUpIds.map((u) => ({ site: "bilibili", id: u.uid || "", name: u.name || "" })),
  ];
  const partitions = Array.isArray(whitelist.partitions) ? whitelist.partitions : [];
  const urls = Array.isArray(whitelist.urls) ? whitelist.urls : [];
  const keywords = Array.isArray(whitelist.keywords) ? whitelist.keywords : [];

  const site = pageMeta.site || detectSiteAdapter(pageMeta.url || "");

  // 1. Creator / Channel match (Bilibili UP & YouTube Channel)
  if (site === "bilibili") {
    const metaUids = new Set();
    const primaryUid = pageMeta.creatorId || pageMeta.upUid;
    if (primaryUid !== undefined && primaryUid !== null && String(primaryUid).trim()) {
      metaUids.add(String(primaryUid).trim());
    }
    if (Array.isArray(pageMeta.staffUids)) {
      for (const id of pageMeta.staffUids) {
        if (id !== undefined && id !== null && String(id).trim()) {
          metaUids.add(String(id).trim());
        }
      }
    }
    const spaceUid = extractSpaceUidFromUrl(pageMeta.url || "");
    if (spaceUid) metaUids.add(spaceUid);

    const metaNames = new Set();
    const primaryName = pageMeta.creatorName || pageMeta.upName;
    if (primaryName && typeof primaryName === "string") {
      metaNames.add(primaryName.trim().toLowerCase());
    }
    if (Array.isArray(pageMeta.staffNames)) {
      for (const n of pageMeta.staffNames) {
        if (n && typeof n === "string") metaNames.add(n.trim().toLowerCase());
      }
    }

    for (const c of allCreators) {
      if (c.site && c.site !== "bilibili") continue;
      const cid = c?.id ? String(c.id).trim() : "";
      const cname = c?.name ? String(c.name).trim() : "";
      if (cid && metaUids.has(cid)) {
        return { matched: true, reason: `白名单 UP 主：${cname || cid}`, type: "creator" };
      }
      if (!cid && cname && metaNames.has(cname.toLowerCase())) {
        return { matched: true, reason: `白名单 UP 主：${cname}`, type: "creator" };
      }
    }

    // 2. Bilibili Partition match
    const candidatePartitions = new Set(
      resolvePartitionNames(pageMeta.tid, pageMeta.partition, pageMeta.tnameV2)
    );
    if (Array.isArray(pageMeta.partitions)) {
      for (const p of pageMeta.partitions) {
        if (p && typeof p === "string") candidatePartitions.add(p.trim());
      }
    }
    for (const item of Object.values(BILIBILI_TID_MAP)) {
      if (candidatePartitions.has(item.sub) && item.parent) {
        candidatePartitions.add(item.parent);
      }
    }
    for (const wp of partitions) {
      const normalizedWp = String(wp || "").trim().toLowerCase();
      if (!normalizedWp) continue;
      for (const cp of candidatePartitions) {
        if (cp.toLowerCase() === normalizedWp) {
          return { matched: true, reason: `白名单分区：${cp}`, type: "partition" };
        }
      }
    }
  } else if (site === "youtube") {
    const handle = (
      pageMeta.creatorId ||
      extractYouTubeHandleFromUrl(pageMeta.url || "") ||
      ""
    )
      .trim()
      .toLowerCase();
    const channelName = (pageMeta.creatorName || "").trim().toLowerCase();

    for (const c of allCreators) {
      if (c.site && c.site !== "youtube") continue;
      const cid = String(c.id || "").trim().toLowerCase();
      const cname = String(c.name || "").trim().toLowerCase();
      if (cid && handle && cid === handle) {
        return { matched: true, reason: `白名单频道：${c.name || c.id}`, type: "creator" };
      }
      if (cname && channelName && cname === channelName) {
        return { matched: true, reason: `白名单频道：${c.name}`, type: "creator" };
      }
    }
  }

  // 3. Single video / URL prefix match (all sites)
  const pageBvid = (pageMeta.bvid || extractBvidFromUrl(pageMeta.url || "")).toLowerCase();
  const pageYtId = (pageMeta.videoId || extractYouTubeVideoId(pageMeta.url || "")).toLowerCase();
  const normalizedPageUrl = normalizeUrlWhitelistEntry(pageMeta.url || "").toLowerCase();

  for (const item of urls) {
    const rawPattern = typeof item === "string" ? item : item?.pattern;
    const normPattern = normalizeUrlWhitelistEntry(rawPattern || "").toLowerCase();
    if (!normPattern) continue;

    if (/^bv[0-9a-z]{6,}$/i.test(normPattern)) {
      if (pageBvid && pageBvid === normPattern) {
        return {
          matched: true,
          reason: `白名单视频：${item?.label || normPattern.toUpperCase()}`,
          type: "url",
        };
      }
    } else if (normPattern.startsWith("yt:")) {
      const id = normPattern.slice(3);
      if (pageYtId && pageYtId === id) {
        return {
          matched: true,
          reason: `白名单视频：${item?.label || id}`,
          type: "url",
        };
      }
    } else if (normalizedPageUrl && normalizedPageUrl.startsWith(normPattern)) {
      return {
        matched: true,
        reason: `白名单链接：${item?.label || normPattern}`,
        type: "url",
      };
    }
  }

  // 4. Title keyword match (all sites)
  const titleLower = String(pageMeta.title || "").trim().toLowerCase();
  if (titleLower) {
    for (const kw of keywords) {
      const k = String(kw || "").trim();
      if (k && titleLower.includes(k.toLowerCase())) {
        return { matched: true, reason: `白名单关键词：${k}`, type: "keyword" };
      }
    }
  }

  return { matched: false, reason: "" };
}

function whitelistSignatureSet(whitelist) {
  const cSet = new Set(
    (whitelist?.creators || []).map((c) => `${c.site || "bilibili"}:${c.id || c.name || ""}`.toLowerCase())
  );
  const pSet = new Set((whitelist?.partitions || []).map((p) => String(p).trim().toLowerCase()));
  const uSet = new Set(
    (whitelist?.urls || []).map((u) => {
      const p = typeof u === "string" ? u : u?.pattern || "";
      return normalizeUrlWhitelistEntry(p).toLowerCase();
    })
  );
  const kSet = new Set((whitelist?.keywords || []).map((k) => String(k).trim().toLowerCase()));
  return { cSet, pSet, uSet, kSet };
}

/**
 * Checks whether transitioning from `oldSettings` to `newSettings` relaxes rules.
 */
export function isRelaxingSettings(oldSettings, newSettings, anyGroupLocked = false) {
  const reasons = [];

  if (Number(newSettings.graceSeconds) > Number(oldSettings.graceSeconds)) {
    reasons.push(`缓冲时长从 ${oldSettings.graceSeconds} 秒放宽至 ${newSettings.graceSeconds} 秒`);
  }
  if (Number(newSettings.extendMinutes) > Number(oldSettings.extendMinutes)) {
    reasons.push(`每次续命时长从 ${oldSettings.extendMinutes} 分钟提高至 ${newSettings.extendMinutes} 分钟`);
  }
  if (Number(newSettings.dailyMaxExtensions) > Number(oldSettings.dailyMaxExtensions)) {
    reasons.push(`每日续命次数从 ${oldSettings.dailyMaxExtensions} 次提高至 ${newSettings.dailyMaxExtensions} 次`);
  }
  if (Number(newSettings.challengeSeconds) < Number(oldSettings.challengeSeconds)) {
    reasons.push(`冷静等待时长从 ${oldSettings.challengeSeconds} 秒缩短至 ${newSettings.challengeSeconds} 秒`);
  }
  if (Number(newSettings.resetHour) !== Number(oldSettings.resetHour)) {
    reasons.push(`每日重置时间从 ${pad2(oldSettings.resetHour)}:00 修改为 ${pad2(newSettings.resetHour)}:00`);
  }
  if (Boolean(oldSettings.intentGateEnabled) && !Boolean(newSettings.intentGateEnabled)) {
    reasons.push("关闭「意图拦截」功能");
  }
  if (
    Boolean(newSettings.intentGateEnabled) &&
    Number(newSettings.intentGateSeconds) < Number(oldSettings.intentGateSeconds)
  ) {
    reasons.push(`意图拦截缓冲从 ${oldSettings.intentGateSeconds} 秒缩短至 ${newSettings.intentGateSeconds} 秒`);
  }
  if (Boolean(oldSettings.popupWarnEnabled) && !Boolean(newSettings.popupWarnEnabled)) {
    reasons.push("关闭「最后 5 分钟/1 分钟弹窗强提醒」");
  }
  if (anyGroupLocked && Boolean(oldSettings.minimalHomeEnabled) && !Boolean(newSettings.minimalHomeEnabled)) {
    reasons.push("锁定或倒计时期间关闭「极简首页模式」");
  }
  if (anyGroupLocked && !Boolean(oldSettings.pauseOnHomeEnabled) && Boolean(newSettings.pauseOnHomeEnabled)) {
    reasons.push("锁定或倒计时期间开启「首页不计时」");
  }
  if (Boolean(newSettings.studyRewardEnabled)) {
    if (!Boolean(oldSettings.studyRewardEnabled)) {
      reasons.push("开启「白名单学习抵扣奖励」");
    } else {
      if (Number(newSettings.studyMinutesPerReward) < Number(oldSettings.studyMinutesPerReward)) {
        reasons.push(`学习抵扣门槛从 ${oldSettings.studyMinutesPerReward} 分钟降低至 ${newSettings.studyMinutesPerReward} 分钟`);
      }
      if (Number(newSettings.rewardMinutesPerUnit) > Number(oldSettings.rewardMinutesPerUnit)) {
        reasons.push(`单次学习奖励从 ${oldSettings.rewardMinutesPerUnit} 分钟提高至 ${newSettings.rewardMinutesPerUnit} 分钟`);
      }
      if (Number(newSettings.maxDailyStudyRewardMin) > Number(oldSettings.maxDailyStudyRewardMin)) {
        reasons.push(`每日学习抵扣上限从 ${oldSettings.maxDailyStudyRewardMin} 分钟提高至 ${newSettings.maxDailyStudyRewardMin} 分钟`);
      }
    }
  }

  // Group-level relaxations: disabling group, deleting group, removing monitored domains, relaxing limits
  const newGroupMap = new Map((newSettings.groups || []).map((g) => [g.id, g]));
  for (const og of oldSettings.groups || []) {
    const ng = newGroupMap.get(og.id);
    if (!ng) {
      if (og.enabled !== false && (og.domains || []).length > 0) {
        reasons.push(`删除受控分组「${og.name}」`);
      }
      continue;
    }
    if (og.enabled !== false && ng.enabled === false) {
      reasons.push(`关闭受控分组「${og.name}」`);
    }
    const newDomSet = new Set((ng.domains || []).map(normalizeDomain));
    for (const od of og.domains || []) {
      const nd = normalizeDomain(od);
      if (nd && !newDomSet.has(nd)) {
        reasons.push(`从「${og.name}」移除受控网站 ${nd}`);
      }
    }
    if (Number(ng.sessionLimitMin) > Number(og.sessionLimitMin)) {
      reasons.push(`「${og.name}」单次上限从 ${og.sessionLimitMin} 分钟放宽至 ${ng.sessionLimitMin} 分钟`);
    }
    if (Number(ng.dailyLimitMin) > Number(og.dailyLimitMin)) {
      reasons.push(`「${og.name}」每日上限从 ${og.dailyLimitMin} 分钟放宽至 ${ng.dailyLimitMin} 分钟`);
    }
    if (Number(ng.cooldownMin) < Number(og.cooldownMin)) {
      reasons.push(`「${og.name}」冷却时长从 ${og.cooldownMin} 分钟缩短至 ${ng.cooldownMin} 分钟`);
    }
  }

  if (anyGroupLocked) {
    const oldSig = whitelistSignatureSet(oldSettings.whitelist);
    const newSig = whitelistSignatureSet(newSettings.whitelist);
    for (const k of newSig.cSet) {
      if (!oldSig.cSet.has(k)) {
        reasons.push("锁定期间新增白名单 UP 主/频道");
        break;
      }
    }
    for (const k of newSig.pSet) {
      if (!oldSig.pSet.has(k)) {
        reasons.push("锁定期间新增白名单分区");
        break;
      }
    }
    for (const k of newSig.uSet) {
      if (!oldSig.uSet.has(k)) {
        reasons.push("锁定期间新增白名单视频/链接");
        break;
      }
    }
    for (const k of newSig.kSet) {
      if (!oldSig.kSet.has(k)) {
        reasons.push("锁定期间新增白名单关键词");
        break;
      }
    }
  }

  return {
    relaxing: reasons.length > 0,
    reasons,
  };
}

export function createGroupState() {
  return {
    sessionUsedSec: 0,
    dailyUsedSec: 0,
    dailyBonusMin: 0,
    studyUsedSecToday: 0,
    studyRewardMinToday: 0,
    lastActiveAt: 0,
    lockMode: "none", // "none" | "grace" | "cooldown" | "daily"
    lockReason: "", // "session" | "daily" | ""
    graceEndsAt: 0,
    cooldownEndsAt: 0,
    warned5Min: false,
    warned1Min: false,
    intentApprovedForSession: false,
    blockedAttemptsToday: 0,
    intentSavedToday: 0,
  };
}

function emptyDailyRecord() {
  return {
    usedSec: 0,
    studySec: 0,
    blockedAttempts: 0,
    intentSaved: 0,
    extensionsUsed: 0,
    studyRewardMin: 0,
  };
}

export function createInitialState(nowMs = Date.now(), settings = DEFAULT_SETTINGS) {
  const resetHour = Number(settings?.resetHour ?? DEFAULT_SETTINGS.resetHour);
  const dayKey = getCurrentDayKey(nowMs, resetHour);
  const groups = {};
  for (const g of settings?.groups || DEFAULT_GROUPS) {
    groups[g.id] = createGroupState();
  }
  return {
    dayKey,
    streakDays: 0,
    bestStreakDays: 0,
    extensionsUsedToday: 0,
    groups,
    history: { [dayKey]: 0 },
    dailyRecords: { [dayKey]: emptyDailyRecord() },
    hourlyUsage: { [dayKey]: zero24() },
    hourlyBlocked: { [dayKey]: zero24() },
  };
}

export function normalizeState(raw, settings = DEFAULT_SETTINGS, nowMs = Date.now()) {
  const resetHour = Number(settings?.resetHour ?? DEFAULT_SETTINGS.resetHour);
  const base = createInitialState(nowMs, settings);
  const s = raw || {};
  const dayKey = s.dayKey || base.dayKey;

  const groups = {};
  const rawGroups = s.groups && typeof s.groups === "object" ? s.groups : {};
  for (const g of settings?.groups || DEFAULT_GROUPS) {
    groups[g.id] = {
      ...createGroupState(),
      ...(rawGroups[g.id] || {}),
    };
  }
  for (const [gid, gs] of Object.entries(rawGroups)) {
    if (!groups[gid]) {
      groups[gid] = { ...createGroupState(), ...(gs || {}) };
    }
  }

  const history = { ...(s.history || {}) };
  if (history[dayKey] === undefined) history[dayKey] = 0;

  const dailyRecords = {};
  if (s.dailyRecords && typeof s.dailyRecords === "object") {
    for (const [k, rec] of Object.entries(s.dailyRecords)) {
      dailyRecords[k] = { ...emptyDailyRecord(), ...(rec || {}) };
    }
  }
  if (!dailyRecords[dayKey]) dailyRecords[dayKey] = emptyDailyRecord();

  const hourlyUsage = {};
  if (s.hourlyUsage && typeof s.hourlyUsage === "object") {
    for (const [k, arr] of Object.entries(s.hourlyUsage)) {
      hourlyUsage[k] = normalizeHourArray(arr);
    }
  }
  if (!hourlyUsage[dayKey]) hourlyUsage[dayKey] = zero24();

  const hourlyBlocked = {};
  if (s.hourlyBlocked && typeof s.hourlyBlocked === "object") {
    for (const [k, arr] of Object.entries(s.hourlyBlocked)) {
      hourlyBlocked[k] = normalizeHourArray(arr);
    }
  }
  if (!hourlyBlocked[dayKey]) hourlyBlocked[dayKey] = zero24();

  return {
    ...base,
    ...s,
    dayKey,
    streakDays: Number(s.streakDays) || 0,
    bestStreakDays: Math.max(Number(s.bestStreakDays) || 0, Number(s.streakDays) || 0),
    extensionsUsedToday: Number(s.extensionsUsedToday) || 0,
    groups,
    history,
    dailyRecords,
    hourlyUsage,
    hourlyBlocked,
  };
}

function sumGroupField(groupsMap, field) {
  let total = 0;
  for (const gs of Object.values(groupsMap || {})) {
    total += Number(gs?.[field] || 0);
  }
  return total;
}

export function ensureDayConsistency(rawState, settings = DEFAULT_SETTINGS, nowMs = Date.now()) {
  const resetHour = Number(settings?.resetHour ?? DEFAULT_SETTINGS.resetHour);
  const currentKey = getCurrentDayKey(nowMs, resetHour);
  const next = normalizeState(rawState, settings, nowMs);

  if (next.dayKey !== currentKey) {
    const prevKey = next.dayKey;
    if (prevKey) {
      const totalUsed = Math.max(next.history[prevKey] || 0, Math.round(sumGroupField(next.groups, "dailyUsedSec")));
      const totalStudy = Math.round(sumGroupField(next.groups, "studyUsedSecToday"));
      const totalBlocked = Math.round(sumGroupField(next.groups, "blockedAttemptsToday"));
      const totalIntentSaved = Math.round(sumGroupField(next.groups, "intentSavedToday"));
      const totalRewardMin = Math.round(sumGroupField(next.groups, "studyRewardMinToday"));

      next.history[prevKey] = totalUsed;
      next.dailyRecords[prevKey] = {
        usedSec: totalUsed,
        studySec: totalStudy,
        blockedAttempts: totalBlocked,
        intentSaved: totalIntentSaved,
        extensionsUsed: Number(next.extensionsUsedToday || 0),
        studyRewardMin: totalRewardMin,
      };

      // Streak passes only if NO extensions used AND EVERY enabled group stayed within its limit
      let allPassed = Number(next.extensionsUsedToday || 0) === 0;
      if (allPassed) {
        for (const g of settings?.groups || []) {
          if (g.enabled === false) continue;
          const gs = next.groups[g.id];
          if (!gs) continue;
          const allowedSec = (Number(g.dailyLimitMin) + Number(gs.studyRewardMinToday || 0)) * 60;
          if (Number(gs.dailyUsedSec || 0) > allowedSec) {
            allPassed = false;
            break;
          }
        }
      }

      if (allPassed) {
        next.streakDays = Number(next.streakDays || 0) + 1;
        next.bestStreakDays = Math.max(Number(next.bestStreakDays || 0), next.streakDays);
      } else {
        next.streakDays = 0;
      }
    }

    next.dayKey = currentKey;
    next.extensionsUsedToday = 0;
    for (const g of settings?.groups || DEFAULT_GROUPS) {
      next.groups[g.id] = createGroupState();
    }
    for (const gid of Object.keys(next.groups)) {
      next.groups[gid] = createGroupState();
    }
    if (next.history[currentKey] === undefined) next.history[currentKey] = 0;
    if (!next.dailyRecords[currentKey]) next.dailyRecords[currentKey] = emptyDailyRecord();
    if (!next.hourlyUsage[currentKey]) next.hourlyUsage[currentKey] = zero24();
    if (!next.hourlyBlocked[currentKey]) next.hourlyBlocked[currentKey] = zero24();

    const keepKeys = new Set(getLastNDaysKeys(nowMs, resetHour, 30));
    for (const dict of [next.history, next.dailyRecords, next.hourlyUsage, next.hourlyBlocked]) {
      for (const k of Object.keys(dict)) {
        if (!keepKeys.has(k)) delete dict[k];
      }
    }
  }
  return next;
}

export function computeGroupRemaining(groupState, groupConfig, settings, nowMs = Date.now()) {
  const gs = groupState || createGroupState();
  const gc = groupConfig || DEFAULT_GROUPS[0];

  const sessionTotalSec = Math.max(60, Math.round(Number(gc.sessionLimitMin || 15) * 60));
  const dailyTotalSec = Math.max(
    60,
    Math.round(
      (Number(gc.dailyLimitMin || 45) +
        Number(gs.dailyBonusMin || 0) +
        Number(gs.studyRewardMinToday || 0)) *
        60
    )
  );

  const sessionRemainingSec = Math.max(0, sessionTotalSec - Math.floor(gs.sessionUsedSec || 0));
  const dailyRemainingSec = Math.max(0, dailyTotalSec - Math.floor(gs.dailyUsedSec || 0));

  const effectiveRemainingSec = Math.min(sessionRemainingSec, dailyRemainingSec);
  const effectiveReason = dailyRemainingSec <= sessionRemainingSec ? "daily" : "session";

  const graceRemainingSec =
    gs.lockMode === "grace" && gs.graceEndsAt > 0
      ? Math.max(0, Math.ceil((gs.graceEndsAt - nowMs) / 1000))
      : 0;

  const cooldownRemainingSec =
    gs.lockMode === "cooldown" && gs.cooldownEndsAt > 0
      ? Math.max(0, Math.ceil((gs.cooldownEndsAt - nowMs) / 1000))
      : 0;

  const studyUnitSec = Math.max(60, Math.round(Number(settings?.studyMinutesPerReward || 30) * 60));
  const studyCapMin = Math.max(0, Number(settings?.maxDailyStudyRewardMin ?? 15));
  const studyRewardCapReached = Number(gs.studyRewardMinToday || 0) >= studyCapMin;
  const studyProgressSec = studyRewardCapReached
    ? studyUnitSec
    : Math.floor(gs.studyUsedSecToday || 0) % studyUnitSec;
  const studyRemainingToNextRewardSec = studyRewardCapReached
    ? 0
    : Math.max(0, studyUnitSec - studyProgressSec);

  return {
    sessionTotalSec,
    dailyTotalSec,
    sessionRemainingSec,
    dailyRemainingSec,
    effectiveRemainingSec,
    effectiveReason,
    graceRemainingSec,
    cooldownRemainingSec,
    studyUnitSec,
    studyProgressSec,
    studyRemainingToNextRewardSec,
    studyRewardCapReached,
  };
}

/**
 * Pure multi-group state machine advance.
 * activeCtx: { groupId, isActiveNonWhitelisted, isActiveWhitelisted }
 * Returns { state, events } where events are objects `{ type, groupId? }`.
 */
export function advanceAllGroupsTick(prevState, settings, nowMs, deltaSec, activeCtx = {}) {
  const events = [];
  const state = ensureDayConsistency(prevState, settings, nowMs);
  if (state.dayKey !== prevState.dayKey) {
    events.push({ type: "DAY_RESET" });
  }

  const safeDelta = deltaSec > 0 ? Math.min(5, Math.max(0, deltaSec)) : 0;
  const groupConfigs = new Map((settings?.groups || []).map((g) => [g.id, g]));

  // 1. Advance wall-clock lock transitions for EVERY group
  for (const [gid, gc] of groupConfigs.entries()) {
    const gs = state.groups[gid] || createGroupState();
    state.groups[gid] = gs;

    const isTargetGroup = activeCtx?.groupId === gid;
    const isWhitelisted = isTargetGroup && Boolean(activeCtx?.isActiveWhitelisted);
    const isNonWhitelisted = isTargetGroup && Boolean(activeCtx?.isActiveNonWhitelisted);

    // Study time & reward for this group (allowed even during lock)
    if (isWhitelisted && safeDelta > 0) {
      gs.studyUsedSecToday = Number(gs.studyUsedSecToday || 0) + safeDelta;

      if (settings.studyRewardEnabled) {
        const unitSec = Math.max(60, Math.round((Number(settings.studyMinutesPerReward) || 30) * 60));
        const rewardPerUnit = Math.max(1, Number(settings.rewardMinutesPerUnit) || 5);
        const capMin = Math.max(0, Number(settings.maxDailyStudyRewardMin ?? 15));
        const earnedUnits = Math.floor(gs.studyUsedSecToday / unitSec);
        const targetRewardMin = Math.min(capMin, earnedUnits * rewardPerUnit);

        if (targetRewardMin > Number(gs.studyRewardMinToday || 0)) {
          const gainedMin = targetRewardMin - Number(gs.studyRewardMinToday || 0);
          gs.studyRewardMinToday = targetRewardMin;
          events.push({ type: "STUDY_REWARD_EARNED", groupId: gid });

          if (gs.lockMode === "daily") {
            const sessionLimitSec = Math.max(60, Number(gc.sessionLimitMin) * 60);
            const targetSessionUsed = Math.max(0, sessionLimitSec - gainedMin * 60);
            if (gs.sessionUsedSec > targetSessionUsed) {
              gs.sessionUsedSec = targetSessionUsed;
            }
            gs.lockMode = "none";
            gs.lockReason = "";
            gs.graceEndsAt = 0;
            gs.cooldownEndsAt = 0;
            const remAfter = computeGroupRemaining(gs, gc, settings, nowMs);
            gs.warned5Min = remAfter.effectiveRemainingSec <= 300;
            gs.warned1Min = remAfter.effectiveRemainingSec <= 60;
          }
        }
      }
    }

    if (gs.lockMode === "grace") {
      if (nowMs >= gs.graceEndsAt) {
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
        events.push({ type: "CLOSE_GROUP_TABS", groupId: gid });
      }
      continue;
    }

    if (gs.lockMode === "cooldown") {
      if (nowMs >= gs.cooldownEndsAt) {
        gs.lockMode = "none";
        gs.lockReason = "";
        gs.cooldownEndsAt = 0;
        gs.sessionUsedSec = 0;
        gs.intentApprovedForSession = false;
        gs.warned5Min = false;
        gs.warned1Min = false;
        events.push({ type: "COOLDOWN_ENDED", groupId: gid });
      }
      continue;
    }

    if (gs.lockMode === "daily") {
      continue;
    }

    // Voluntary absence >= cooldownMin resets session for this group
    const cooldownMs = Math.max(1, Number(gc.cooldownMin)) * 60 * 1000;
    if (
      isNonWhitelisted &&
      gs.sessionUsedSec > 0 &&
      gs.lastActiveAt > 0 &&
      nowMs - gs.lastActiveAt >= cooldownMs
    ) {
      gs.sessionUsedSec = 0;
      gs.intentApprovedForSession = false;
      gs.warned5Min = false;
      gs.warned1Min = false;
      events.push({ type: "VOLUNTARY_SESSION_RESET", groupId: gid });
    }

    if (isNonWhitelisted && safeDelta > 0) {
      gs.sessionUsedSec += safeDelta;
      gs.dailyUsedSec += safeDelta;
      gs.lastActiveAt = nowMs;

      const hour = new Date(nowMs).getHours();
      if (!state.hourlyUsage[state.dayKey]) state.hourlyUsage[state.dayKey] = zero24();
      state.hourlyUsage[state.dayKey][hour] += safeDelta;
    }

    const rem = computeGroupRemaining(gs, gc, settings, nowMs);
    if (rem.effectiveRemainingSec <= 0) {
      gs.lockMode = "grace";
      gs.lockReason = rem.dailyRemainingSec <= 0 ? "daily" : "session";
      gs.graceEndsAt = nowMs + Math.max(1, Number(settings.graceSeconds)) * 1000;
      events.push({ type: "ENTER_GRACE", groupId: gid });
      continue;
    }

    if (isNonWhitelisted) {
      if (rem.effectiveRemainingSec <= 60 && !gs.warned1Min) {
        gs.warned1Min = true;
        gs.warned5Min = true;
        events.push({ type: "WARN_1MIN", groupId: gid });
      } else if (rem.effectiveRemainingSec <= 300 && !gs.warned5Min) {
        gs.warned5Min = true;
        events.push({ type: "WARN_5MIN", groupId: gid });
      }
    }
  }

  // Recompute global daily totals
  const totalUsed = Math.round(sumGroupField(state.groups, "dailyUsedSec"));
  state.history[state.dayKey] = totalUsed;
  if (!state.dailyRecords[state.dayKey]) state.dailyRecords[state.dayKey] = emptyDailyRecord();
  state.dailyRecords[state.dayKey].usedSec = totalUsed;
  state.dailyRecords[state.dayKey].studySec = Math.round(sumGroupField(state.groups, "studyUsedSecToday"));
  state.dailyRecords[state.dayKey].studyRewardMin = Math.round(
    sumGroupField(state.groups, "studyRewardMinToday")
  );

  return { state, events };
}

export function finishGroupSessionEarly(prevState, settings, groupId, nowMs = Date.now()) {
  const state = ensureDayConsistency(prevState, settings, nowMs);
  const gc = (settings?.groups || []).find((g) => g.id === groupId);
  const gs = state.groups[groupId];
  if (!gc || !gs || gs.lockMode !== "none") {
    return { ok: false, state, events: [] };
  }

  gs.sessionUsedSec = Math.max(60, Math.round(Number(gc.sessionLimitMin) * 60));
  const rem = computeGroupRemaining(gs, gc, settings, nowMs);
  if (rem.dailyRemainingSec <= 0) {
    gs.lockMode = "daily";
    gs.lockReason = "daily";
    gs.cooldownEndsAt = 0;
  } else {
    gs.lockMode = "cooldown";
    gs.lockReason = "session";
    gs.cooldownEndsAt = nowMs + Math.max(1, Number(gc.cooldownMin)) * 60 * 1000;
  }

  gs.graceEndsAt = 0;
  gs.intentApprovedForSession = false;
  gs.warned5Min = false;
  gs.warned1Min = false;

  return { ok: true, state, events: [{ type: "CLOSE_GROUP_TABS", groupId }] };
}

export function applyGroupEmergencyExtension(prevState, settings, groupId, nowMs = Date.now()) {
  const state = ensureDayConsistency(prevState, settings, nowMs);
  const maxExt = Math.max(0, Number(settings.dailyMaxExtensions || 0));
  if (state.extensionsUsedToday >= maxExt) {
    return {
      ok: false,
      error: `今日临时续命次数已用完（上限 ${maxExt} 次）`,
      state,
    };
  }

  const gc = (settings?.groups || []).find((g) => g.id === groupId);
  const gs = state.groups[groupId];
  if (!gc || !gs) {
    return { ok: false, error: "未找到对应分组", state };
  }

  const extendMin = Math.max(1, Number(settings.extendMinutes || 10));
  const extendSec = extendMin * 60;
  const sessionLimitSec = Math.max(60, Number(gc.sessionLimitMin) * 60);

  gs.dailyBonusMin = Number(gs.dailyBonusMin || 0) + extendMin;
  const targetSessionUsed = Math.max(0, sessionLimitSec - extendSec);
  if (gs.sessionUsedSec > targetSessionUsed) {
    gs.sessionUsedSec = targetSessionUsed;
  }

  state.extensionsUsedToday += 1;
  if (state.dailyRecords?.[state.dayKey]) {
    state.dailyRecords[state.dayKey].extensionsUsed = state.extensionsUsedToday;
  }

  gs.lockMode = "none";
  gs.lockReason = "";
  gs.graceEndsAt = 0;
  gs.cooldownEndsAt = 0;
  gs.intentApprovedForSession = true;
  gs.lastActiveAt = nowMs;

  const rem = computeGroupRemaining(gs, gc, settings, nowMs);
  gs.warned5Min = rem.effectiveRemainingSec <= 300;
  gs.warned1Min = rem.effectiveRemainingSec <= 60;

  return { ok: true, state };
}

export function recordGroupBlockedAttempt(prevState, settings, groupId, nowMs = Date.now()) {
  const state = ensureDayConsistency(prevState, settings, nowMs);
  const gs = state.groups[groupId];
  if (gs) {
    gs.blockedAttemptsToday = Number(gs.blockedAttemptsToday || 0) + 1;
  }
  if (!state.dailyRecords[state.dayKey]) state.dailyRecords[state.dayKey] = emptyDailyRecord();
  state.dailyRecords[state.dayKey].blockedAttempts = Math.round(
    sumGroupField(state.groups, "blockedAttemptsToday")
  );

  const hour = new Date(nowMs).getHours();
  if (!state.hourlyBlocked[state.dayKey]) state.hourlyBlocked[state.dayKey] = zero24();
  state.hourlyBlocked[state.dayKey][hour] += 1;
  return state;
}

export function recordGroupIntentSaved(prevState, settings, groupId, nowMs = Date.now()) {
  const state = ensureDayConsistency(prevState, settings, nowMs);
  const gs = state.groups[groupId];
  if (gs) {
    gs.intentSavedToday = Number(gs.intentSavedToday || 0) + 1;
  }
  if (!state.dailyRecords[state.dayKey]) state.dailyRecords[state.dayKey] = emptyDailyRecord();
  state.dailyRecords[state.dayKey].intentSaved = Math.round(
    sumGroupField(state.groups, "intentSavedToday")
  );
  return state;
}

export function aggregateHourlyStats(state, settings = DEFAULT_SETTINGS, nowMs = Date.now(), days = 7) {
  const resetHour = Number(settings?.resetHour ?? DEFAULT_SETTINGS.resetHour);
  const keys = getLastNDaysKeys(nowMs, resetHour, days);
  const usageSecByHour = zero24();
  const blockedByHour = zero24();
  let totalBlocked = 0;
  let totalIntentSaved = 0;
  let totalStudySec = 0;

  for (const k of keys) {
    const uArr = state?.hourlyUsage?.[k];
    if (Array.isArray(uArr)) {
      for (let h = 0; h < 24; h += 1) usageSecByHour[h] += Number(uArr[h]) || 0;
    }
    const bArr = state?.hourlyBlocked?.[k];
    if (Array.isArray(bArr)) {
      for (let h = 0; h < 24; h += 1) blockedByHour[h] += Number(bArr[h]) || 0;
    }
    const rec = state?.dailyRecords?.[k];
    if (rec) {
      totalBlocked += Number(rec.blockedAttempts) || 0;
      totalIntentSaved += Number(rec.intentSaved) || 0;
      totalStudySec += Number(rec.studySec) || 0;
    }
  }

  const usageMinByHour = usageSecByHour.map((sec) => Math.round((sec / 60) * 10) / 10);
  let peakHour = 0;
  let peakScore = -1;
  for (let h = 0; h < 24; h += 1) {
    const score = usageSecByHour[h] + blockedByHour[h] * 120;
    if (score > peakScore) {
      peakScore = score;
      peakHour = h;
    }
  }

  return {
    usageMinByHour,
    blockedByHour,
    peakHour,
    peakMin: usageMinByHour[peakHour] || 0,
    totalBlocked,
    totalIntentSaved,
    totalStudyMin: Math.round(totalStudySec / 60),
  };
}

export function formatMMSS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${pad2(m)}:${pad2(r)}`;
}

export function formatHHMMSS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(r)}`;
}
