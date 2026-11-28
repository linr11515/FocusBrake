import { runCalmChallenge } from "./shared/challenge.js";
import { PALETTE } from "./shared/constants.js";
import {
  aggregateHourlyStats,
  formatHHMMSS,
  formatMMSS,
  getLastNDaysKeys,
  resolvePartitionNames,
} from "./shared/logic.js";

const statusBadgeEl = document.getElementById("status-badge");
const statusSubtitleEl = document.getElementById("status-subtitle");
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
const btnWlUp = document.getElementById("btn-wl-up");
const btnWlPart = document.getElementById("btn-wl-part");
const btnWlVideo = document.getElementById("btn-wl-video");

const chartWrapEl = document.getElementById("chart-wrap");
const chartLegendEl = document.getElementById("chart-legend");
const chartNoteEl = document.getElementById("chart-note");
const btnOptions = document.getElementById("btn-options");

let latestStatus = null;
let activeTabId = null;
let activeChartMode = "7d"; // "7d" | "24h"

function sendBg(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => {
      resolve(resp || { ok: false });
    });
  });
}

function render7DayChart(history, settings, nowMs) {
  chartLegendEl.innerHTML = `<i class="legend-line"></i>每日上限`;
  chartNoteEl.style.display = "none";

  const keys = getLastNDaysKeys(nowMs, settings.resetHour, 7);
  const dailyMinList = keys.map((k) => Math.round((history?.[k] || 0) / 60));
  const limitMin = Number(settings.dailyLimitMin || 45);
  const maxVal = Math.max(limitMin * 1.15, ...dailyMinList, 10);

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

  const limitY = padT + plotH * (1 - limitMin / maxVal);

  let barsSvg = "";
  keys.forEach((k, i) => {
    const val = dailyMinList[i];
    const barH = Math.max(2, (val / maxVal) * plotH);
    const x = padL + i * step + (step - barW) / 2;
    const y = padT + plotH - barH;
    const fill = val > limitMin ? PALETTE.urgent : PALETTE.primary;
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

function render24hChart(state, settings, nowMs) {
  chartLegendEl.innerHTML = `<span style="color:${PALETTE.primary};font-weight:700;">■</span>时长 <span style="color:${PALETTE.urgent};font-weight:700;margin-left:4px;">●</span>拦截`;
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

    barsSvg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="2" fill="${fill}" opacity="0.88"><title>${String(h).padStart(2, "0")}:00 累计 ${mins}m，拦截 ${blk} 次</title></rect>`;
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
  chartNoteEl.textContent = `近7天高频时段 ${String(agg.peakHour).padStart(2, "0")}:00 · 累计拦截 ${agg.totalBlocked} 次`;
}

function renderStatus() {
  if (!latestStatus) return;
  const { nowMs, state, settings, remaining, nextResetAt, currentTabMeta, currentWhitelistMatch } = latestStatus;

  const sessionUsedMin = (state.sessionUsedSec / 60).toFixed(1);
  const dailyUsedMin = (state.dailyUsedSec / 60).toFixed(1);
  const dailyBudgetMin =
    settings.dailyLimitMin + (state.dailyBonusMin || 0) + (state.studyRewardMinToday || 0);

  sessionTextEl.textContent = `${sessionUsedMin} / ${settings.sessionLimitMin} 分钟`;
  dailyTextEl.textContent = `${dailyUsedMin} / ${dailyBudgetMin} 分钟`;

  const sessionPct = Math.min(100, (state.sessionUsedSec / remaining.sessionTotalSec) * 100);
  const dailyPct = Math.min(100, (state.dailyUsedSec / remaining.dailyTotalSec) * 100);
  sessionBarEl.style.width = `${sessionPct.toFixed(1)}%`;
  dailyBarEl.style.width = `${dailyPct.toFixed(1)}%`;

  let barColor = PALETTE.primary;
  if (remaining.effectiveRemainingSec <= 60) barColor = PALETTE.urgent;
  else if (remaining.effectiveRemainingSec <= 300) barColor = PALETTE.warning;
  sessionBarEl.style.backgroundColor = barColor;
  dailyBarEl.style.backgroundColor = remaining.dailyRemainingSec <= 300 ? PALETTE.warning : PALETTE.accent;

  // Insight strip
  insStreakEl.textContent = `🔥 ${state.streakDays || 0} 天`;
  insStreakSubEl.textContent = `最佳 ${state.bestStreakDays || 0} 天`;
  insBlockedEl.textContent = `🛡️ ${state.blockedAttemptsToday || 0} 次`;
  insBlockedSubEl.textContent = `意图劝退 ${state.intentSavedToday || 0} 次`;
  insStudyEl.textContent = `🎓 +${state.studyRewardMinToday || 0}m`;
  insStudySubEl.textContent = `已学 ${Math.floor((state.studyUsedSecToday || 0) / 60)} 分钟`;

  const extLeft = Math.max(0, settings.dailyMaxExtensions - state.extensionsUsedToday);

  if (state.lockMode === "cooldown") {
    statusBadgeEl.textContent = "冷却中";
    statusBadgeEl.style.background = "#fef2f2";
    statusBadgeEl.style.color = PALETTE.urgent;
    statusSubtitleEl.textContent = "仅白名单学习视频可访问";
    heroLabelEl.textContent = "冷却休息倒计时";
    heroTimeEl.textContent = formatMMSS(remaining.cooldownRemainingSec);
    heroTimeEl.style.color = PALETTE.urgent;
    btnExtend.style.display = "inline-block";
    btnExtend.textContent = `续命 +${settings.extendMinutes}m (${extLeft})`;
    btnExtend.disabled = extLeft <= 0;
    btnFinishSession.style.display = "none";
  } else if (state.lockMode === "daily") {
    statusBadgeEl.textContent = "今日已封顶";
    statusBadgeEl.style.background = "#fef2f2";
    statusBadgeEl.style.color = PALETTE.urgent;
    statusSubtitleEl.textContent = `每天 ${String(settings.resetHour).padStart(2, "0")}:00 自动重置`;
    heroLabelEl.textContent = "距离下次重置";
    heroTimeEl.textContent = formatHHMMSS(Math.max(0, Math.ceil((nextResetAt - nowMs) / 1000)));
    heroTimeEl.style.color = PALETTE.urgent;
    btnExtend.style.display = "inline-block";
    btnExtend.textContent = `续命 +${settings.extendMinutes}m (${extLeft})`;
    btnExtend.disabled = extLeft <= 0;
    btnFinishSession.style.display = "none";
  } else if (state.lockMode === "grace") {
    statusBadgeEl.textContent = "即将关闭";
    statusBadgeEl.style.background = "#fef2f2";
    statusBadgeEl.style.color = PALETTE.urgent;
    statusSubtitleEl.textContent = "非白名单页面即将自动关闭";
    heroLabelEl.textContent = "最后缓冲";
    heroTimeEl.textContent = `${remaining.graceRemainingSec}s`;
    heroTimeEl.style.color = PALETTE.urgent;
    btnExtend.style.display = "none";
    btnFinishSession.style.display = "none";
  } else {
    btnExtend.style.display = "none";
    btnFinishSession.style.display = state.sessionUsedSec > 0 ? "inline-block" : "none";
    if (currentWhitelistMatch?.matched) {
      statusBadgeEl.textContent = "白名单放行";
      statusBadgeEl.style.background = "#ecfdf5";
      statusBadgeEl.style.color = PALETTE.safe;
      statusSubtitleEl.textContent = currentWhitelistMatch.reason;
    } else if (latestStatus.isPausedOnHomepage) {
      statusBadgeEl.textContent = "首页暂停";
      statusBadgeEl.style.background = "#f1f5f9";
      statusBadgeEl.style.color = "#475569";
      statusSubtitleEl.textContent = "当前在 B 站首页，暂停扣减时长";
    } else {
      statusBadgeEl.textContent = "自律计时中";
      statusBadgeEl.style.background = "#eff6ff";
      statusBadgeEl.style.color = PALETTE.primary;
      statusSubtitleEl.textContent = `每天 ${String(settings.resetHour).padStart(2, "0")}:00 重置额度`;
    }
    heroLabelEl.textContent = remaining.effectiveReason === "daily" ? "今日可用剩余" : "本次可用剩余";
    heroTimeEl.textContent = formatMMSS(remaining.effectiveRemainingSec);
    heroTimeEl.style.color =
      remaining.effectiveRemainingSec <= 60
        ? PALETTE.urgent
        : remaining.effectiveRemainingSec <= 300
          ? PALETTE.warning
          : PALETTE.primary;
  }

  // Current Bilibili page quick whitelist
  if (currentTabMeta && currentTabMeta.url) {
    quickWlCard.style.display = "block";
    metaTitleEl.textContent = currentTabMeta.title || currentTabMeta.url;
    const parts = resolvePartitionNames(currentTabMeta.tid, currentTabMeta.partition, currentTabMeta.tnameV2);
    const partDisplay = currentTabMeta.partition || parts[0] || "未识别分区";
    const upDisplay = currentTabMeta.upName || (currentTabMeta.upUid ? `UID ${currentTabMeta.upUid}` : "未识别 UP 主");
    metaSubEl.textContent = `UP：${upDisplay} · 分区：${partDisplay}`;

    wlStatusEl.textContent = currentWhitelistMatch?.matched ? "✓ 已在白名单" : "";

    btnWlUp.disabled = !(currentTabMeta.upUid || currentTabMeta.upName);
    btnWlPart.disabled = !(currentTabMeta.partition || parts.length > 0);
    btnWlVideo.disabled = !(currentTabMeta.bvid || currentTabMeta.url);
  } else {
    quickWlCard.style.display = "none";
  }

  if (activeChartMode === "24h") {
    render24hChart(state, settings, nowMs);
  } else {
    render7DayChart(state.history, settings, nowMs);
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

async function addWhitelistWithGate(kind, item) {
  const isLocked = latestStatus?.state?.lockMode && latestStatus.state.lockMode !== "none";
  let challengePassed = false;
  if (isLocked) {
    challengePassed = await runCalmChallenge({
      title: "锁定期间新增白名单",
      reasons: ["当前正处于冷静/限制期间，新增白名单需通过冷静确认"],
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

btnWlUp.addEventListener("click", () => {
  const m = latestStatus?.currentTabMeta;
  if (!m) return;
  addWhitelistWithGate("up", { uid: m.upUid || "", name: m.upName || `UID:${m.upUid}` });
});

btnWlPart.addEventListener("click", () => {
  const m = latestStatus?.currentTabMeta;
  if (!m) return;
  const part = m.partition || resolvePartitionNames(m.tid, m.partition, m.tnameV2)[0];
  if (part) addWhitelistWithGate("partition", part);
});

btnWlVideo.addEventListener("click", () => {
  const m = latestStatus?.currentTabMeta;
  if (!m) return;
  addWhitelistWithGate("url", {
    pattern: m.bvid || m.url,
    label: m.title ? m.title.slice(0, 26) : m.bvid || m.url,
  });
});

btnFinishSession.addEventListener("click", async () => {
  const resp = await sendBg({ type: "FINISH_SESSION_NOW" });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
});

btnExtend.addEventListener("click", async () => {
  if (!latestStatus) return;
  const ok = await runCalmChallenge({
    title: `申请临时续命 (+${latestStatus.settings.extendMinutes} 分钟)`,
    reasons: [
      `每天最多可临时续命 ${latestStatus.settings.dailyMaxExtensions} 次，使用后今日额度将临时增加 ${latestStatus.settings.extendMinutes} 分钟`,
    ],
    seconds: latestStatus.settings.challengeSeconds,
  });
  if (!ok) return;

  const resp = await sendBg({
    type: "REQUEST_EXTENSION",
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
  const resp = await sendBg({ type: "GET_STATUS", tabId: activeTabId });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
}

refresh();
setInterval(refresh, 1000);
