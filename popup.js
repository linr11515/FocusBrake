import { getAdapterById } from "./adapters/registry.js";
import { runCalmChallenge } from "./shared/challenge.js";
import { PALETTE } from "./shared/constants.js";
import {
  applyDomI18n,
  getLocalePack,
  pickLocalized,
  populateLangSelect,
  resolveLang,
  t,
} from "./shared/i18n.js";
import {
  aggregateHourlyStats,
  formatHHMMSS,
  formatMMSS,
  getLastNDaysKeys,
  resolvePartitionNames,
} from "./shared/logic.js";

const statusBadgeEl = document.getElementById("status-badge");
const statusSubtitleEl = document.getElementById("status-subtitle");
const langSelect = document.getElementById("lang-select");
const groupStripEl = document.getElementById("group-strip");
const heroLabelEl = document.getElementById("hero-label");
const heroTimeEl = document.getElementById("hero-time");
const btnFinishSession = document.getElementById("btn-finish-session");
const btnExtend = document.getElementById("btn-extend");
const sessionTextEl = document.getElementById("session-text");
const dailyTextEl = document.getElementById("daily-text");
const sessionBarEl = document.getElementById("session-bar");
const dailyBarEl = document.getElementById("daily-bar");

const insStreakEl = document.getElementById("ins-streak");
const insStreakSubEl = document.getElementById("ins-streak-sub");
const insBlockedEl = document.getElementById("ins-blocked");
const insBlockedSubEl = document.getElementById("ins-blocked-sub");
const insStudyEl = document.getElementById("ins-study");
const insStudySubEl = document.getElementById("ins-study-sub");

const quickWlCard = document.getElementById("quick-wl-card");
const wlStatusEl = document.getElementById("wl-status");
const metaTitleEl = document.getElementById("meta-title");
const metaSubEl = document.getElementById("meta-sub");
const btnWlCreator = document.getElementById("btn-wl-creator");
const btnWlPart = document.getElementById("btn-wl-part");
const btnWlUrl = document.getElementById("btn-wl-url");
const inQuickKw = document.getElementById("in-quick-kw");
const btnQuickKw = document.getElementById("btn-quick-kw");

const chartWrapEl = document.getElementById("chart-wrap");
const chartLegendEl = document.getElementById("chart-legend");
const chartNoteEl = document.getElementById("chart-note");
const btnOptions = document.getElementById("btn-options");

let latestStatus = null;
let activeTabId = null;
let selectedGroupId = null;
let activeChartMode = "7d";
let lastRenderedLangSig = "";

function customLocalesMap() {
  return latestStatus?.settings?.customLocales || {};
}

function currentLang() {
  if (latestStatus?.lang) return latestStatus.lang;
  return resolveLang(latestStatus?.settings?.language || "auto", null, customLocalesMap());
}

function tr(key, vars = {}) {
  return t(key, vars, currentLang(), customLocalesMap());
}

function sendBg(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => {
      resolve(resp || { ok: false });
    });
  });
}

function syncStaticI18n(lang) {
  const custom = customLocalesMap();
  const langSetting = latestStatus?.settings?.language || "auto";
  const sig = `${lang}|${langSetting}|${Object.keys(custom).join(",")}`;
  if (lastRenderedLangSig === sig) return;
  lastRenderedLangSig = sig;
  const pack = getLocalePack(lang, custom);
  document.documentElement.lang = pack.meta.htmlLang || lang;
  applyDomI18n(document, lang, custom);
  populateLangSelect(langSelect, langSetting, lang, custom);
}

function render7DayChart(history, settings, nowMs, lang) {
  const custom = customLocalesMap();
  const totalDailyCap =
    (settings.groups || [])
      .filter((g) => g.enabled !== false)
      .reduce((acc, g) => acc + Number(g.dailyLimitMin || 0), 0) || 45;

  chartLegendEl.innerHTML = `<i class="legend-line"></i>${t(
    "popup.chartLegend7d",
    { min: totalDailyCap },
    lang,
    custom
  )}`;
  chartNoteEl.style.display = "none";

  const keys = getLastNDaysKeys(nowMs, settings.resetHour, 7);
  const dailyMinList = keys.map((k) => Math.round((history?.[k] || 0) / 60));
  const maxVal = Math.max(totalDailyCap * 1.15, ...dailyMinList, 10);

  const W = 326;
  const H = 114;
  const padL = 8;
  const padR = 8;
  const padT = 18;
  const padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const step = plotW / keys.length;
  const barW = Math.min(24, step * 0.56);

  const limitY = padT + plotH * (1 - totalDailyCap / maxVal);

  let barsSvg = "";
  keys.forEach((k, i) => {
    const val = dailyMinList[i];
    const barH = Math.max(2, (val / maxVal) * plotH);
    const x = padL + i * step + (step - barW) / 2;
    const y = padT + plotH - barH;
    const fill = val > totalDailyCap ? PALETTE.urgent : PALETTE.primary;
    const label = k.slice(5).replace("-", "/");

    barsSvg += `
      <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="3" fill="${fill}" opacity="0.9"></rect>
      <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="${PALETTE.dark}" font-weight="600">${val}</text>
      <text x="${(x + barW / 2).toFixed(1)}" y="${(H - 6).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="${PALETTE.muted}">${label}</text>
    `;
  });

  chartWrapEl.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#CBD5E1" stroke-width="1" />
      <line x1="${padL}" y1="${limitY.toFixed(1)}" x2="${W - padR}" y2="${limitY.toFixed(1)}" stroke="${PALETTE.urgent}" stroke-width="1.3" stroke-dasharray="4 3" />
      ${barsSvg}
    </svg>
  `;
}

function render24hChart(state, settings, nowMs, lang) {
  const custom = customLocalesMap();
  chartLegendEl.innerHTML = `<span style="color:${PALETTE.primary};font-weight:700;">■</span>${t(
    "popup.chartLegendTime",
    {},
    lang,
    custom
  )} <span style="color:${PALETTE.urgent};font-weight:700;margin-left:4px;">●</span>${t(
    "popup.chartLegendBlocked",
    {},
    lang,
    custom
  )}`;
  const agg = aggregateHourlyStats(state, settings, nowMs, 7);
  const maxMin = Math.max(...agg.usageMinByHour, 10);

  const W = 326;
  const H = 104;
  const padL = 6;
  const padR = 6;
  const padT = 14;
  const padB = 20;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const step = plotW / 24;
  const barW = Math.max(5, step * 0.62);

  let barsSvg = "";
  for (let h = 0; h < 24; h += 1) {
    const mins = agg.usageMinByHour[h];
    const blk = agg.blockedByHour[h];
    const barH = mins > 0 ? Math.max(2, (mins / maxMin) * plotH) : 1.5;
    const x = padL + h * step + (step - barW) / 2;
    const y = padT + plotH - barH;
    const fill = mins > 0 ? PALETTE.primary : "#E2E8F0";

    barsSvg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="2" fill="${fill}" opacity="0.88"><title>${String(h).padStart(2, "0")}:00 ${mins}m / ${blk}x</title></rect>`;
    if (blk > 0) {
      barsSvg += `<circle cx="${(x + barW / 2).toFixed(1)}" cy="${Math.max(6, y - 5).toFixed(1)}" r="2.8" fill="${PALETTE.urgent}" />`;
    }
    if (h % 6 === 0) {
      barsSvg += `<text x="${(x + barW / 2).toFixed(1)}" y="${(H - 5).toFixed(1)}" text-anchor="middle" font-size="9" fill="${PALETTE.muted}">${String(h).padStart(2, "0")}</text>`;
    }
  }

  chartWrapEl.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#CBD5E1" stroke-width="1" />
      ${barsSvg}
    </svg>
  `;

  chartNoteEl.style.display = "block";
  chartNoteEl.textContent = t(
    "popup.chartNote24h",
    { hour: String(agg.peakHour).padStart(2, "0"), total: agg.totalBlocked },
    lang,
    custom
  );
}

function renderGroupStrip(groupSummaries, activeId) {
  groupStripEl.innerHTML = "";
  const enabledSummaries = (groupSummaries || []).filter((s) => s.groupConfig.enabled !== false);
  for (const s of enabledSummaries) {
    const gc = s.groupConfig;
    const gs = s.groupState;
    const rem = s.remaining;
    const isLocked = gs.lockMode === "cooldown" || gs.lockMode === "daily" || gs.lockMode === "grace";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `group-pill ${gc.id === activeId ? "active" : ""} ${isLocked ? "locked" : ""}`;

    let timeText = formatMMSS(rem.effectiveRemainingSec);
    if (gs.lockMode === "cooldown") {
      timeText = tr("popup.gpCooldown", { time: formatMMSS(rem.cooldownRemainingSec) });
    } else if (gs.lockMode === "daily") {
      timeText = tr("popup.gpDaily");
    } else if (gs.lockMode === "grace") {
      timeText = `${rem.graceRemainingSec}s`;
    }

    btn.innerHTML = `<span></span><span class="gp-time"></span>`;
    btn.querySelector("span").textContent = gc.name;
    btn.querySelector(".gp-time").textContent = timeText;
    btn.addEventListener("click", () => {
      selectedGroupId = gc.id;
      refresh();
    });
    groupStripEl.appendChild(btn);
  }
}

function renderStatus() {
  if (!latestStatus) return;
  const lang = currentLang();
  syncStaticI18n(lang);

  const {
    nowMs,
    state,
    settings,
    groupSummaries,
    activeGroup,
    activeGroupState: gs,
    remaining,
    nextResetAt,
    currentTabMeta,
    currentMatchedGroupId,
    currentWhitelistMatch,
  } = latestStatus;

  if (!activeGroup || !gs) return;
  if (!selectedGroupId) selectedGroupId = activeGroup.id;

  renderGroupStrip(groupSummaries, activeGroup.id);

  const sessionUsedMin = (gs.sessionUsedSec / 60).toFixed(1);
  const dailyUsedMin = (gs.dailyUsedSec / 60).toFixed(1);
  const dailyBudgetMin =
    activeGroup.dailyLimitMin + (gs.dailyBonusMin || 0) + (gs.studyRewardMinToday || 0);

  sessionTextEl.textContent = tr("popup.progressRatio", {
    used: sessionUsedMin,
    total: activeGroup.sessionLimitMin,
  });
  dailyTextEl.textContent = tr("popup.progressRatio", {
    used: dailyUsedMin,
    total: dailyBudgetMin,
  });

  const sessionPct = Math.min(100, (gs.sessionUsedSec / remaining.sessionTotalSec) * 100);
  const dailyPct = Math.min(100, (gs.dailyUsedSec / remaining.dailyTotalSec) * 100);
  sessionBarEl.style.width = `${sessionPct.toFixed(1)}%`;
  dailyBarEl.style.width = `${dailyPct.toFixed(1)}%`;

  let barColor = PALETTE.primary;
  if (remaining.effectiveRemainingSec <= 60) barColor = PALETTE.urgent;
  else if (remaining.effectiveRemainingSec <= 300) barColor = PALETTE.warning;
  sessionBarEl.style.backgroundColor = barColor;
  dailyBarEl.style.backgroundColor = remaining.dailyRemainingSec <= 300 ? PALETTE.warning : PALETTE.accent;

  insStreakEl.textContent = tr("popup.streakVal", { n: state.streakDays || 0 });
  insStreakSubEl.textContent = tr("popup.streakBest", { n: state.bestStreakDays || 0 });
  insBlockedEl.textContent = tr("popup.blockedVal", { n: gs.blockedAttemptsToday || 0 });
  insBlockedSubEl.textContent = tr("popup.intentSavedSub", { n: gs.intentSavedToday || 0 });
  insStudyEl.textContent = tr("popup.studyVal", { n: gs.studyRewardMinToday || 0 });
  insStudySubEl.textContent = tr("popup.studySub", {
    n: Math.floor((gs.studyUsedSecToday || 0) / 60),
  });

  const extLeft = Math.max(0, settings.dailyMaxExtensions - state.extensionsUsedToday);
  const isViewingMatchedGroup = currentMatchedGroupId === activeGroup.id;

  if (gs.lockMode === "cooldown") {
    statusBadgeEl.textContent = tr("popup.badgeCooldown");
    statusBadgeEl.style.background = "#fef2f2";
    statusBadgeEl.style.color = PALETTE.urgent;
    statusSubtitleEl.textContent = tr("popup.subCooldown", { name: activeGroup.name });
    heroLabelEl.textContent = tr("popup.heroCooldown");
    heroTimeEl.textContent = formatMMSS(remaining.cooldownRemainingSec);
    heroTimeEl.style.color = PALETTE.urgent;
    btnExtend.style.display = "inline-block";
    btnExtend.textContent = tr("popup.extendBtn", { min: settings.extendMinutes, left: extLeft });
    btnExtend.disabled = extLeft <= 0;
    btnFinishSession.style.display = "none";
  } else if (gs.lockMode === "daily") {
    statusBadgeEl.textContent = tr("popup.badgeDaily");
    statusBadgeEl.style.background = "#fef2f2";
    statusBadgeEl.style.color = PALETTE.urgent;
    statusSubtitleEl.textContent = tr("popup.subDaily", {
      name: activeGroup.name,
      hour: String(settings.resetHour).padStart(2, "0"),
    });
    heroLabelEl.textContent = tr("popup.heroReset");
    heroTimeEl.textContent = formatHHMMSS(Math.max(0, Math.ceil((nextResetAt - nowMs) / 1000)));
    heroTimeEl.style.color = PALETTE.urgent;
    btnExtend.style.display = "inline-block";
    btnExtend.textContent = tr("popup.extendBtn", { min: settings.extendMinutes, left: extLeft });
    btnExtend.disabled = extLeft <= 0;
    btnFinishSession.style.display = "none";
  } else if (gs.lockMode === "grace") {
    statusBadgeEl.textContent = tr("popup.badgeGrace");
    statusBadgeEl.style.background = "#fef2f2";
    statusBadgeEl.style.color = PALETTE.urgent;
    statusSubtitleEl.textContent = tr("popup.subGrace", { name: activeGroup.name });
    heroLabelEl.textContent = tr("popup.heroGrace");
    heroTimeEl.textContent = `${remaining.graceRemainingSec}s`;
    heroTimeEl.style.color = PALETTE.urgent;
    btnExtend.style.display = "none";
    btnFinishSession.style.display = "none";
  } else {
    btnExtend.style.display = "none";
    btnFinishSession.style.display = gs.sessionUsedSec > 0 ? "inline-block" : "none";
    if (isViewingMatchedGroup && currentWhitelistMatch?.matched) {
      statusBadgeEl.textContent = tr("popup.badgeWhitelist");
      statusBadgeEl.style.background = "#ecfdf5";
      statusBadgeEl.style.color = PALETTE.safe;
      statusSubtitleEl.textContent = currentWhitelistMatch.reason;
    } else if (isViewingMatchedGroup && latestStatus.isPausedOnHomepage) {
      statusBadgeEl.textContent = tr("popup.badgePausedHome");
      statusBadgeEl.style.background = "#f1f5f9";
      statusBadgeEl.style.color = "#475569";
      statusSubtitleEl.textContent = tr("popup.subHomePaused", { name: activeGroup.name });
    } else {
      statusBadgeEl.textContent = tr(
        isViewingMatchedGroup ? "popup.badgeTiming" : "popup.badgeGroupReady"
      );
      statusBadgeEl.style.background = "#eff6ff";
      statusBadgeEl.style.color = PALETTE.primary;
      statusSubtitleEl.textContent = `${activeGroup.name} · ${activeGroup.domains.join(", ")}`;
    }
    heroLabelEl.textContent = tr(
      remaining.effectiveReason === "daily" ? "popup.heroDailyLeft" : "popup.heroSessionLeft"
    );
    heroTimeEl.textContent = formatMMSS(remaining.effectiveRemainingSec);
    heroTimeEl.style.color =
      remaining.effectiveRemainingSec <= 60
        ? PALETTE.urgent
        : remaining.effectiveRemainingSec <= 300
          ? PALETTE.warning
          : PALETTE.primary;
  }

  // Current monitored site quick whitelist
  if (currentTabMeta && currentTabMeta.url && currentMatchedGroupId) {
    quickWlCard.style.display = "block";
    metaTitleEl.textContent = currentTabMeta.title || currentTabMeta.url;
    const site = currentTabMeta.site || "generic";
    const adapter = getAdapterById(site);
    wlStatusEl.textContent = currentWhitelistMatch?.matched ? tr("popup.quickWlActive") : "";

    if (site === "bilibili") {
      const parts = resolvePartitionNames(currentTabMeta.tid, currentTabMeta.partition, currentTabMeta.tnameV2);
      const partDisplay = currentTabMeta.partition || parts[0] || tr("popup.metaUnidentified");
      const upDisplay =
        currentTabMeta.creatorName ||
        (currentTabMeta.creatorId ? `UID ${currentTabMeta.creatorId}` : tr("popup.metaUnidentified"));
      metaSubEl.textContent = tr("popup.metaBilibili", { creator: upDisplay, part: partDisplay });

      btnWlCreator.style.display = "inline-block";
      btnWlCreator.textContent = tr("popup.wlBtnCreator", {
        label: pickLocalized(adapter.creatorLabel, lang),
      });
      btnWlCreator.disabled = !(currentTabMeta.creatorId || currentTabMeta.creatorName);

      btnWlPart.style.display = "inline-block";
      btnWlPart.disabled = !(currentTabMeta.partition || parts.length > 0);
      btnWlUrl.textContent = tr("popup.wlAddVideo");
    } else if (adapter) {
      const creatorLabel = pickLocalized(adapter.creatorLabel, lang);
      const creatorDisplay =
        currentTabMeta.creatorName || currentTabMeta.creatorId || tr("popup.metaUnidentified");
      metaSubEl.textContent = tr("popup.metaAdapter", {
        site: pickLocalized(adapter.name, lang),
        label: creatorLabel,
        creator: creatorDisplay,
      });

      btnWlCreator.style.display = "inline-block";
      btnWlCreator.textContent = tr("popup.wlBtnCreator", { label: creatorLabel });
      btnWlCreator.disabled = !(currentTabMeta.creatorId || currentTabMeta.creatorName);

      btnWlPart.style.display = "none";
      btnWlUrl.textContent = site === "youtube" ? tr("popup.wlAddVideo") : tr("popup.wlAddPage");
    } else {
      metaSubEl.textContent = tr("popup.metaDomain", { domain: currentTabMeta.domain || "" });
      btnWlCreator.style.display = "none";
      btnWlPart.style.display = "none";
      btnWlUrl.textContent = tr("popup.wlAddPage");
    }
  } else {
    quickWlCard.style.display = "none";
  }

  if (activeChartMode === "24h") {
    render24hChart(state, settings, nowMs, lang);
  } else {
    render7DayChart(state.history, settings, nowMs, lang);
  }
}

document.querySelectorAll(".chart-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".chart-tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeChartMode = btn.dataset.chart;
    renderStatus();
  });
});

langSelect.addEventListener("change", async () => {
  if (!latestStatus?.settings) return;
  const nextLang = langSelect.value || "auto";
  const resp = await sendBg({
    type: "UPDATE_SETTINGS",
    settings: { ...latestStatus.settings, language: nextLang },
    challengePassed: false,
  });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
});

async function addWhitelistWithGate(kind, item) {
  const lang = currentLang();
  const customLocales = customLocalesMap();
  let challengePassed = false;
  if (latestStatus?.anyGroupLocked) {
    challengePassed = await runCalmChallenge({
      lang,
      customLocales,
      title: tr("popup.wlGateTitle"),
      reasons: [tr("popup.wlGateReason")],
      seconds: latestStatus.settings.challengeSeconds,
    });
    if (!challengePassed) return;
  }

  const resp = await sendBg({
    type: "ADD_WHITELIST",
    kind,
    item,
    tabId: activeTabId,
    challengePassed,
  });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
}

btnWlCreator.addEventListener("click", () => {
  const m = latestStatus?.currentTabMeta;
  if (!m) return;
  addWhitelistWithGate("creator", {
    site: m.site || "bilibili",
    id: m.creatorId || "",
    name: m.creatorName || m.creatorId || "",
  });
});

btnWlPart.addEventListener("click", () => {
  const m = latestStatus?.currentTabMeta;
  if (!m) return;
  const part = m.partition || resolvePartitionNames(m.tid, m.partition, m.tnameV2)[0];
  if (part) addWhitelistWithGate("partition", part);
});

btnWlUrl.addEventListener("click", () => {
  const m = latestStatus?.currentTabMeta;
  if (!m) return;
  addWhitelistWithGate("url", {
    pattern: m.bvid || (m.videoId ? `yt:${m.videoId}` : m.url),
    label: m.title ? m.title.slice(0, 26) : m.bvid || m.url,
  });
});

btnQuickKw.addEventListener("click", async () => {
  const kw = inQuickKw.value.trim();
  if (!kw) return;
  await addWhitelistWithGate("keyword", kw);
  inQuickKw.value = "";
});

btnFinishSession.addEventListener("click", async () => {
  const gid = latestStatus?.activeGroup?.id;
  if (!gid) return;
  const resp = await sendBg({ type: "FINISH_SESSION_NOW", groupId: gid });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
});

btnExtend.addEventListener("click", async () => {
  if (!latestStatus?.activeGroup) return;
  const lang = currentLang();
  const customLocales = customLocalesMap();
  const gid = latestStatus.activeGroup.id;
  const ok = await runCalmChallenge({
    lang,
    customLocales,
    title: tr("popup.extendModalTitle", {
      name: latestStatus.activeGroup.name,
      min: latestStatus.settings.extendMinutes,
    }),
    reasons: [tr("popup.extendModalReason", { max: latestStatus.settings.dailyMaxExtensions })],
    seconds: latestStatus.settings.challengeSeconds,
  });
  if (!ok) return;

  const resp = await sendBg({
    type: "REQUEST_EXTENSION",
    groupId: gid,
    tabId: activeTabId,
    challengePassed: true,
  });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
});

btnOptions.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

async function refresh() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTabId = tab?.id ?? null;
  const resp = await sendBg({
    type: "GET_STATUS",
    tabId: activeTabId,
    groupId: selectedGroupId,
  });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
}

refresh();
setInterval(refresh, 1000);
