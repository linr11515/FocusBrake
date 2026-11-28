import { BILIBILI_TID_MAP, DEFAULT_SETTINGS } from "./constants.js";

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

/**
 * Returns YYYY-MM-DD for the logical day starting at `resetHour`:00 local time.
 * Example: with resetHour=8, 2026-11-28 07:59 -> "2026-11-27", 08:00 -> "2026-11-28".
 */
export function getCurrentDayKey(nowMs = Date.now(), resetHour = 8) {
  const shifted = new Date(nowMs);
  if (shifted.getHours() < resetHour) {
    shifted.setDate(shifted.getDate() - 1);
  }
  return formatLocalDate(shifted);
}

/**
 * Returns local timestamp (ms) of the next `resetHour`:00 boundary strictly after `nowMs`.
 */
export function getNextResetTimestamp(nowMs = Date.now(), resetHour = 8) {
  const target = new Date(nowMs);
  target.setHours(resetHour, 0, 0, 0);
  if (target.getTime() <= nowMs) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

/**
 * Returns an ordered array of the last `n` logical day keys (oldest -> newest).
 */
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

export function isBilibiliHomepageUrl(url) {
  if (!url || typeof url !== "string") return false;
  try {
    const u = new URL(url);
    if (u.hostname !== "www.bilibili.com" && u.hostname !== "bilibili.com") return false;
    return u.pathname === "/" || u.pathname === "" || u.pathname === "/index.html";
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

export function normalizeUrlWhitelistEntry(input) {
  if (!input || typeof input !== "string") return "";
  const trimmed = input.trim();
  if (!trimmed) return "";

  const bvid = extractBvidFromUrl(trimmed);
  if (bvid) return bvid;

  if (/^BV[0-9A-Za-z]{6,}$/i.test(trimmed)) {
    return `BV${trimmed.slice(2)}`;
  }

  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    const pathname = u.pathname.replace(/\/+$/, "") || "/";
    return `${u.hostname.toLowerCase()}${pathname}`;
  } catch {
    return trimmed.replace(/^https?:\/\//i, "").split("?")[0].split("#")[0].replace(/\/+$/, "");
  }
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
 * Matches page metadata against whitelist rules.
 */
export function matchWhitelist(pageMeta, whitelist) {
  if (!pageMeta || !whitelist) {
    return { matched: false, reason: "" };
  }

  const upIds = Array.isArray(whitelist.upIds) ? whitelist.upIds : [];
  const partitions = Array.isArray(whitelist.partitions) ? whitelist.partitions : [];
  const urls = Array.isArray(whitelist.urls) ? whitelist.urls : [];

  // 1. UP UID / Name match (including co-creators / staff)
  const metaUids = new Set();
  if (pageMeta.upUid !== undefined && pageMeta.upUid !== null && String(pageMeta.upUid).trim()) {
    metaUids.add(String(pageMeta.upUid).trim());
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

  const metaUpNames = new Set();
  if (pageMeta.upName && typeof pageMeta.upName === "string") {
    metaUpNames.add(pageMeta.upName.trim().toLowerCase());
  }
  if (Array.isArray(pageMeta.staffNames)) {
    for (const n of pageMeta.staffNames) {
      if (n && typeof n === "string") metaUpNames.add(n.trim().toLowerCase());
    }
  }

  for (const entry of upIds) {
    const uid = entry?.uid ? String(entry.uid).trim() : "";
    const name = entry?.name ? String(entry.name).trim() : "";
    if (uid && metaUids.has(uid)) {
      return { matched: true, reason: `白名单 UP 主：${name || uid}`, type: "up" };
    }
    if (!uid && name && metaUpNames.has(name.toLowerCase())) {
      return { matched: true, reason: `白名单 UP 主：${name}`, type: "up" };
    }
  }

  // 2. Partition match (supports parent or sub partition)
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

  // 3. Single video BV / URL prefix match
  const pageBvid = (pageMeta.bvid || extractBvidFromUrl(pageMeta.url || "")).toLowerCase();
  const normalizedPageUrl = normalizeUrlWhitelistEntry(pageMeta.url || "").toLowerCase();

  for (const item of urls) {
    const rawPattern = typeof item === "string" ? item : item?.pattern;
    const normPattern = normalizeUrlWhitelistEntry(rawPattern || "").toLowerCase();
    if (!normPattern) continue;
    if (/^bv[0-9a-z]{6,}$/i.test(normPattern)) {
      if (pageBvid && pageBvid === normPattern) {
        return { matched: true, reason: `白名单视频：${item?.label || normPattern.toUpperCase()}`, type: "url" };
      }
    } else if (normalizedPageUrl && normalizedPageUrl.startsWith(normPattern)) {
      return { matched: true, reason: `白名单链接：${item?.label || normPattern}`, type: "url" };
    }
  }

  return { matched: false, reason: "" };
}

function whitelistSignatureSet(whitelist) {
  const upSet = new Set(
    (whitelist?.upIds || []).map((u) => `up:${u.uid || u.name || ""}`.toLowerCase())
  );
  const partSet = new Set(
    (whitelist?.partitions || []).map((p) => `part:${String(p).trim()}`.toLowerCase())
  );
  const urlSet = new Set(
    (whitelist?.urls || []).map((u) => {
      const p = typeof u === "string" ? u : u?.pattern || "";
      return `url:${normalizeUrlWhitelistEntry(p)}`.toLowerCase();
    })
  );
  return { upSet, partSet, urlSet };
}

/**
 * Determines whether transitioning from `oldSettings` to `newSettings` relaxes any rule
 * (tightening rules is always allowed immediately; relaxing requires Calm Challenge).
 */
export function isRelaxingSettings(oldSettings, newSettings, lockMode = "none") {
  const reasons = [];

  if (Number(newSettings.sessionLimitMin) > Number(oldSettings.sessionLimitMin)) {
    reasons.push(`单次上限从 ${oldSettings.sessionLimitMin} 分钟放宽至 ${newSettings.sessionLimitMin} 分钟`);
  }
  if (Number(newSettings.dailyLimitMin) > Number(oldSettings.dailyLimitMin)) {
    reasons.push(`每日上限从 ${oldSettings.dailyLimitMin} 分钟放宽至 ${newSettings.dailyLimitMin} 分钟`);
  }
  if (Number(newSettings.cooldownMin) < Number(oldSettings.cooldownMin)) {
    reasons.push(`冷却时长从 ${oldSettings.cooldownMin} 分钟缩短至 ${newSettings.cooldownMin} 分钟`);
  }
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

  // v1.1 behavioral safeguards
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
  if (lockMode && lockMode !== "none" && Boolean(oldSettings.minimalHomeEnabled) && !Boolean(newSettings.minimalHomeEnabled)) {
    reasons.push("锁定或倒计时期间关闭「极简首页模式」");
  }
  if (lockMode && lockMode !== "none" && !Boolean(oldSettings.pauseOnHomeEnabled) && Boolean(newSettings.pauseOnHomeEnabled)) {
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

  // Adding whitelist entries during an active lock/grace counts as relaxing
  if (lockMode && lockMode !== "none") {
    const oldSig = whitelistSignatureSet(oldSettings.whitelist);
    const newSig = whitelistSignatureSet(newSettings.whitelist);
    for (const k of newSig.upSet) {
      if (!oldSig.upSet.has(k)) {
        reasons.push("锁定或倒计时期间新增白名单 UP 主");
        break;
      }
    }
    for (const k of newSig.partSet) {
      if (!oldSig.partSet.has(k)) {
        reasons.push("锁定或倒计时期间新增白名单分区");
        break;
      }
    }
    for (const k of newSig.urlSet) {
      if (!oldSig.urlSet.has(k)) {
        reasons.push("锁定或倒计时期间新增白名单视频/链接");
        break;
      }
    }
  }

  return {
    relaxing: reasons.length > 0,
    reasons,
  };
}

function emptyDailyRecord(limitMin = DEFAULT_SETTINGS.dailyLimitMin) {
  return {
    usedSec: 0,
    studySec: 0,
    blockedAttempts: 0,
    intentSaved: 0,
    extensionsUsed: 0,
    studyRewardMin: 0,
    limitMin,
  };
}

export function createInitialState(nowMs = Date.now(), resetHour = DEFAULT_SETTINGS.resetHour) {
  const dayKey = getCurrentDayKey(nowMs, resetHour);
  return {
    dayKey,
    sessionUsedSec: 0,
    dailyUsedSec: 0,
    dailyBonusMin: 0,
    extensionsUsedToday: 0,
    lastActiveAt: 0,
    lockMode: "none", // "none" | "grace" | "cooldown" | "daily"
    lockReason: "", // "session" | "daily" | ""
    graceEndsAt: 0,
    cooldownEndsAt: 0,
    warned5Min: false,
    warned1Min: false,
    // v1.1 fields
    blockedAttemptsToday: 0,
    intentSavedToday: 0,
    intentApprovedForSession: false,
    studyUsedSecToday: 0,
    studyRewardMinToday: 0,
    streakDays: 0,
    bestStreakDays: 0,
    history: { [dayKey]: 0 },
    dailyRecords: { [dayKey]: emptyDailyRecord(DEFAULT_SETTINGS.dailyLimitMin) },
    hourlyUsage: { [dayKey]: zero24() },
    hourlyBlocked: { [dayKey]: zero24() },
  };
}

/**
 * Ensures any persisted v1.0 or partial state has all v1.1 structures safely initialized.
 */
export function normalizeState(raw, settings = DEFAULT_SETTINGS, nowMs = Date.now()) {
  const resetHour = Number(settings?.resetHour ?? DEFAULT_SETTINGS.resetHour);
  const limitMin = Number(settings?.dailyLimitMin ?? DEFAULT_SETTINGS.dailyLimitMin);
  const base = createInitialState(nowMs, resetHour);
  const s = raw || {};
  const dayKey = s.dayKey || base.dayKey;

  const history = { ...(s.history || {}) };
  if (history[dayKey] === undefined) {
    history[dayKey] = Math.round(Number(s.dailyUsedSec) || 0);
  }

  const dailyRecords = {};
  if (s.dailyRecords && typeof s.dailyRecords === "object") {
    for (const [k, rec] of Object.entries(s.dailyRecords)) {
      dailyRecords[k] = { ...emptyDailyRecord(limitMin), ...(rec || {}) };
    }
  }
  if (!dailyRecords[dayKey]) {
    dailyRecords[dayKey] = {
      ...emptyDailyRecord(limitMin),
      usedSec: Math.round(Number(s.dailyUsedSec) || 0),
      studySec: Math.round(Number(s.studyUsedSecToday) || 0),
      blockedAttempts: Number(s.blockedAttemptsToday) || 0,
      intentSaved: Number(s.intentSavedToday) || 0,
      extensionsUsed: Number(s.extensionsUsedToday) || 0,
      studyRewardMin: Number(s.studyRewardMinToday) || 0,
    };
  }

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
    blockedAttemptsToday: Number(s.blockedAttemptsToday) || 0,
    intentSavedToday: Number(s.intentSavedToday) || 0,
    intentApprovedForSession: Boolean(s.intentApprovedForSession),
    studyUsedSecToday: Number(s.studyUsedSecToday) || 0,
    studyRewardMinToday: Number(s.studyRewardMinToday) || 0,
    streakDays: Number(s.streakDays) || 0,
    bestStreakDays: Math.max(Number(s.bestStreakDays) || 0, Number(s.streakDays) || 0),
    history,
    dailyRecords,
    hourlyUsage,
    hourlyBlocked,
  };
}

export function ensureDayConsistency(rawState, settings = DEFAULT_SETTINGS, nowMs = Date.now()) {
  const resetHour = Number(settings?.resetHour ?? DEFAULT_SETTINGS.resetHour);
  const limitMin = Number(settings?.dailyLimitMin ?? DEFAULT_SETTINGS.dailyLimitMin);
  const currentKey = getCurrentDayKey(nowMs, resetHour);
  const next = normalizeState(rawState, settings, nowMs);

  if (next.dayKey !== currentKey) {
    const prevKey = next.dayKey;
    if (prevKey) {
      const usedSecRounded = Math.max(next.history[prevKey] || 0, Math.round(next.dailyUsedSec || 0));
      next.history[prevKey] = usedSecRounded;
      next.dailyRecords[prevKey] = {
        ...emptyDailyRecord(limitMin),
        ...(next.dailyRecords[prevKey] || {}),
        usedSec: usedSecRounded,
        studySec: Math.round(next.studyUsedSecToday || 0),
        blockedAttempts: Number(next.blockedAttemptsToday || 0),
        intentSaved: Number(next.intentSavedToday || 0),
        extensionsUsed: Number(next.extensionsUsedToday || 0),
        studyRewardMin: Number(next.studyRewardMinToday || 0),
        limitMin,
      };

      const allowedSec = (limitMin + Number(next.studyRewardMinToday || 0)) * 60;
      const passed =
        Number(next.extensionsUsedToday || 0) === 0 && Number(next.dailyUsedSec || 0) <= allowedSec;
      if (passed) {
        next.streakDays = Number(next.streakDays || 0) + 1;
        next.bestStreakDays = Math.max(Number(next.bestStreakDays || 0), next.streakDays);
      } else {
        next.streakDays = 0;
      }
    }

    next.dayKey = currentKey;
    next.dailyUsedSec = 0;
    next.sessionUsedSec = 0;
    next.dailyBonusMin = 0;
    next.extensionsUsedToday = 0;
    next.blockedAttemptsToday = 0;
    next.intentSavedToday = 0;
    next.intentApprovedForSession = false;
    next.studyUsedSecToday = 0;
    next.studyRewardMinToday = 0;
    next.lockMode = "none";
    next.lockReason = "";
    next.graceEndsAt = 0;
    next.cooldownEndsAt = 0;
    next.warned5Min = false;
    next.warned1Min = false;
    if (next.history[currentKey] === undefined) next.history[currentKey] = 0;
    if (!next.dailyRecords[currentKey]) next.dailyRecords[currentKey] = emptyDailyRecord(limitMin);
    if (!next.hourlyUsage[currentKey]) next.hourlyUsage[currentKey] = zero24();
    if (!next.hourlyBlocked[currentKey]) next.hourlyBlocked[currentKey] = zero24();

    // Prune maps older than 30 days
    const keepKeys = new Set(getLastNDaysKeys(nowMs, resetHour, 30));
    for (const dict of [next.history, next.dailyRecords, next.hourlyUsage, next.hourlyBlocked]) {
      for (const k of Object.keys(dict)) {
        if (!keepKeys.has(k)) {
          delete dict[k];
        }
      }
    }
  }
  return next;
}

export function computeRemaining(state, settings, nowMs = Date.now()) {
  const sessionTotalSec = Math.max(60, Math.round(Number(settings.sessionLimitMin) * 60));
  const dailyTotalSec = Math.max(
    60,
    Math.round(
      (Number(settings.dailyLimitMin) +
        Number(state.dailyBonusMin || 0) +
        Number(state.studyRewardMinToday || 0)) *
        60
    )
  );

  const sessionRemainingSec = Math.max(0, sessionTotalSec - Math.floor(state.sessionUsedSec || 0));
  const dailyRemainingSec = Math.max(0, dailyTotalSec - Math.floor(state.dailyUsedSec || 0));

  const effectiveRemainingSec = Math.min(sessionRemainingSec, dailyRemainingSec);
  const effectiveReason = dailyRemainingSec <= sessionRemainingSec ? "daily" : "session";

  const graceRemainingSec =
    state.lockMode === "grace" && state.graceEndsAt > 0
      ? Math.max(0, Math.ceil((state.graceEndsAt - nowMs) / 1000))
      : 0;

  const cooldownRemainingSec =
    state.lockMode === "cooldown" && state.cooldownEndsAt > 0
      ? Math.max(0, Math.ceil((state.cooldownEndsAt - nowMs) / 1000))
      : 0;

  const studyUnitSec = Math.max(60, Math.round(Number(settings.studyMinutesPerReward || 30) * 60));
  const studyCapMin = Math.max(0, Number(settings.maxDailyStudyRewardMin ?? 15));
  const studyRewardCapReached = Number(state.studyRewardMinToday || 0) >= studyCapMin;
  const studyProgressSec = studyRewardCapReached
    ? studyUnitSec
    : Math.floor(state.studyUsedSecToday || 0) % studyUnitSec;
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
 * Pure state machine advance function.
 * Supports optional 6th argument `isActiveWhitelisted` (default false) for study accumulation & reward.
 */
export function advanceTick(
  prevState,
  settings,
  nowMs,
  deltaSec,
  isActiveNonWhitelisted,
  isActiveWhitelisted = false
) {
  const events = [];
  let state = ensureDayConsistency(prevState, settings, nowMs);
  if (state.dayKey !== prevState.dayKey) {
    events.push("DAY_RESET");
  }

  const safeDelta = deltaSec > 0 ? Math.min(5, Math.max(0, deltaSec)) : 0;

  // Accumulate whitelisted study time (allowed even during cooldown or daily lock)
  if (isActiveWhitelisted && safeDelta > 0) {
    state.studyUsedSecToday = Number(state.studyUsedSecToday || 0) + safeDelta;
    if (!state.dailyRecords[state.dayKey]) {
      state.dailyRecords[state.dayKey] = emptyDailyRecord(settings.dailyLimitMin);
    }
    state.dailyRecords[state.dayKey].studySec = Math.round(state.studyUsedSecToday);

    if (settings.studyRewardEnabled) {
      const unitSec = Math.max(60, Math.round((Number(settings.studyMinutesPerReward) || 30) * 60));
      const rewardPerUnit = Math.max(1, Number(settings.rewardMinutesPerUnit) || 5);
      const capMin = Math.max(0, Number(settings.maxDailyStudyRewardMin ?? 15));
      const earnedUnits = Math.floor(state.studyUsedSecToday / unitSec);
      const targetRewardMin = Math.min(capMin, earnedUnits * rewardPerUnit);

      if (targetRewardMin > Number(state.studyRewardMinToday || 0)) {
        const gainedMin = targetRewardMin - Number(state.studyRewardMinToday || 0);
        state.studyRewardMinToday = targetRewardMin;
        state.dailyRecords[state.dayKey].studyRewardMin = targetRewardMin;
        events.push("STUDY_REWARD_EARNED");

        if (state.lockMode === "daily") {
          const sessionLimitSec = Math.max(60, Number(settings.sessionLimitMin) * 60);
          const targetSessionUsed = Math.max(0, sessionLimitSec - gainedMin * 60);
          if (state.sessionUsedSec > targetSessionUsed) {
            state.sessionUsedSec = targetSessionUsed;
          }
          state.lockMode = "none";
          state.lockReason = "";
          state.graceEndsAt = 0;
          state.cooldownEndsAt = 0;
          const remAfter = computeRemaining(state, settings, nowMs);
          state.warned5Min = remAfter.effectiveRemainingSec <= 300;
          state.warned1Min = remAfter.effectiveRemainingSec <= 60;
        }
      }
    }
  }

  // 1. Check lock transitions based on wall clock
  if (state.lockMode === "grace") {
    if (nowMs >= state.graceEndsAt) {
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
      events.push("CLOSE_NON_WHITELISTED_TABS");
    }
    return { state, events };
  }

  if (state.lockMode === "cooldown") {
    if (nowMs >= state.cooldownEndsAt) {
      state.lockMode = "none";
      state.lockReason = "";
      state.cooldownEndsAt = 0;
      state.sessionUsedSec = 0;
      state.intentApprovedForSession = false;
      state.warned5Min = false;
      state.warned1Min = false;
      events.push("COOLDOWN_ENDED");
    }
    return { state, events };
  }

  if (state.lockMode === "daily") {
    return { state, events };
  }

  // 2. Normal state ("none"): check voluntary absence >= cooldownMin -> auto reset session
  const cooldownMs = Math.max(1, Number(settings.cooldownMin)) * 60 * 1000;
  if (
    isActiveNonWhitelisted &&
    state.sessionUsedSec > 0 &&
    state.lastActiveAt > 0 &&
    nowMs - state.lastActiveAt >= cooldownMs
  ) {
    state.sessionUsedSec = 0;
    state.intentApprovedForSession = false;
    state.warned5Min = false;
    state.warned1Min = false;
    events.push("VOLUNTARY_SESSION_RESET");
  }

  // 3. Apply active ticking
  if (isActiveNonWhitelisted && safeDelta > 0) {
    state.sessionUsedSec += safeDelta;
    state.dailyUsedSec += safeDelta;
    state.lastActiveAt = nowMs;
    const roundedDaily = Math.round(state.dailyUsedSec);
    state.history[state.dayKey] = roundedDaily;
    if (!state.dailyRecords[state.dayKey]) {
      state.dailyRecords[state.dayKey] = emptyDailyRecord(settings.dailyLimitMin);
    }
    state.dailyRecords[state.dayKey].usedSec = roundedDaily;

    const hour = new Date(nowMs).getHours();
    if (!state.hourlyUsage[state.dayKey]) state.hourlyUsage[state.dayKey] = zero24();
    state.hourlyUsage[state.dayKey][hour] += safeDelta;
  }

  // 4. Evaluate thresholds & limits
  const rem = computeRemaining(state, settings, nowMs);

  if (rem.effectiveRemainingSec <= 0) {
    state.lockMode = "grace";
    state.lockReason = rem.dailyRemainingSec <= 0 ? "daily" : "session";
    state.graceEndsAt = nowMs + Math.max(1, Number(settings.graceSeconds)) * 1000;
    events.push("ENTER_GRACE");
    return { state, events };
  }

  if (isActiveNonWhitelisted) {
    if (rem.effectiveRemainingSec <= 60 && !state.warned1Min) {
      state.warned1Min = true;
      state.warned5Min = true;
      events.push("WARN_1MIN");
    } else if (rem.effectiveRemainingSec <= 300 && !state.warned5Min) {
      state.warned5Min = true;
      events.push("WARN_5MIN");
    }
  }

  return { state, events };
}

/**
 * Records a blocked impulsive visit during cooldown or daily lock.
 */
export function recordBlockedAttempt(prevState, settings = DEFAULT_SETTINGS, nowMs = Date.now()) {
  const state = ensureDayConsistency(prevState, settings, nowMs);
  state.blockedAttemptsToday = Number(state.blockedAttemptsToday || 0) + 1;
  if (!state.dailyRecords[state.dayKey]) {
    state.dailyRecords[state.dayKey] = emptyDailyRecord(settings.dailyLimitMin);
  }
  state.dailyRecords[state.dayKey].blockedAttempts = state.blockedAttemptsToday;

  const hour = new Date(nowMs).getHours();
  if (!state.hourlyBlocked[state.dayKey]) state.hourlyBlocked[state.dayKey] = zero24();
  state.hourlyBlocked[state.dayKey][hour] += 1;
  return state;
}

/**
 * Records a session prevented at the Mindful Intent Gate ("算了，关掉回去干活").
 */
export function recordIntentSaved(prevState, settings = DEFAULT_SETTINGS, nowMs = Date.now()) {
  const state = ensureDayConsistency(prevState, settings, nowMs);
  state.intentSavedToday = Number(state.intentSavedToday || 0) + 1;
  if (!state.dailyRecords[state.dayKey]) {
    state.dailyRecords[state.dayKey] = emptyDailyRecord(settings.dailyLimitMin);
  }
  state.dailyRecords[state.dayKey].intentSaved = state.intentSavedToday;
  return state;
}

/**
 * Aggregates hourly usage & blocked attempts across the last `days` logical days.
 */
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
      for (let h = 0; h < 24; h += 1) {
        usageSecByHour[h] += Number(uArr[h]) || 0;
      }
    }
    const bArr = state?.hourlyBlocked?.[k];
    if (Array.isArray(bArr)) {
      for (let h = 0; h < 24; h += 1) {
        blockedByHour[h] += Number(bArr[h]) || 0;
      }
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

/**
 * Finishes the current session early and enters cooldown (or daily lock if daily budget is exhausted)
 * without unfairly burning unspent daily allowance.
 */
export function finishSessionEarly(prevState, settings, nowMs = Date.now()) {
  const state = ensureDayConsistency(prevState, settings, nowMs);
  if (state.lockMode !== "none") {
    return { ok: false, state, events: [] };
  }

  const sessionLimitSec = Math.max(60, Math.round(Number(settings.sessionLimitMin) * 60));
  state.sessionUsedSec = sessionLimitSec;

  const rem = computeRemaining(state, settings, nowMs);
  if (rem.dailyRemainingSec <= 0) {
    state.lockMode = "daily";
    state.lockReason = "daily";
    state.cooldownEndsAt = 0;
  } else {
    state.lockMode = "cooldown";
    state.lockReason = "session";
    state.cooldownEndsAt = nowMs + Math.max(1, Number(settings.cooldownMin)) * 60 * 1000;
  }

  state.graceEndsAt = 0;
  state.intentApprovedForSession = false;
  state.warned5Min = false;
  state.warned1Min = false;

  return { ok: true, state, events: ["CLOSE_NON_WHITELISTED_TABS"] };
}

/**
 * Applies a single emergency extension (+extendMinutes) after Calm Challenge is passed.
 */
export function applyEmergencyExtension(prevState, settings, nowMs = Date.now()) {
  let state = ensureDayConsistency(prevState, settings, nowMs);
  const maxExt = Math.max(0, Number(settings.dailyMaxExtensions || 0));
  if (state.extensionsUsedToday >= maxExt) {
    return {
      ok: false,
      error: `今日临时续命次数已用完（上限 ${maxExt} 次）`,
      state,
    };
  }

  const extendMin = Math.max(1, Number(settings.extendMinutes || 10));
  const extendSec = extendMin * 60;
  const sessionLimitSec = Math.max(60, Number(settings.sessionLimitMin) * 60);

  state.dailyBonusMin = Number(state.dailyBonusMin || 0) + extendMin;

  const targetSessionUsed = Math.max(0, sessionLimitSec - extendSec);
  if (state.sessionUsedSec > targetSessionUsed) {
    state.sessionUsedSec = targetSessionUsed;
  }

  state.extensionsUsedToday += 1;
  if (state.dailyRecords?.[state.dayKey]) {
    state.dailyRecords[state.dayKey].extensionsUsed = state.extensionsUsedToday;
  }
  state.lockMode = "none";
  state.lockReason = "";
  state.graceEndsAt = 0;
  state.cooldownEndsAt = 0;
  state.intentApprovedForSession = true;
  state.lastActiveAt = nowMs;

  const rem = computeRemaining(state, settings, nowMs);
  state.warned5Min = rem.effectiveRemainingSec <= 300;
  state.warned1Min = rem.effectiveRemainingSec <= 60;

  return { ok: true, state };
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
