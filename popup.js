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

function sendBg(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => {
      resolve(resp || { ok: false });
    });
  });
}

function render7DayChart(history, settings, nowMs) {
  const totalDailyCap = (settings.groups || [])
    .filter((g) => g.enabled !== false)
    .reduce((acc, g) => acc + Number(g.dailyLimitMin || 0), 0) || 45;

  chartLegendEl.innerHTML = `<i class="legend-line"></i>全组日限合计(${totalDailyCap}m)`;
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
    if (gs.lockMode === "cooldown") timeText = `休 ${formatMMSS(rem.cooldownRemainingSec)}`;
    else if (gs.lockMode === "daily") timeText = "今日封顶";
    else if (gs.lockMode === "grace") timeText = `${rem.graceRemainingSec}s`;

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

  sessionTextEl.textContent = `${sessionUsedMin} / ${activeGroup.sessionLimitMin} 分钟`;
  dailyTextEl.textContent = `${dailyUsedMin} / ${dailyBudgetMin} 分钟`;

  const sessionPct = Math.min(100, (gs.sessionUsedSec / remaining.sessionTotalSec) * 100);
  const dailyPct = Math.min(100, (gs.dailyUsedSec / remaining.dailyTotalSec) * 100);
  sessionBarEl.style.width = `${sessionPct.toFixed(1)}%`;
  dailyBarEl.style.width = `${dailyPct.toFixed(1)}%`;

  let barColor = PALETTE.primary;
  if (remaining.effectiveRemainingSec <= 60) barColor = PALETTE.urgent;
  else if (remaining.effectiveRemainingSec <= 300) barColor = PALETTE.warning;
  sessionBarEl.style.backgroundColor = barColor;
  dailyBarEl.style.backgroundColor = remaining.dailyRemainingSec <= 300 ? PALETTE.warning : PALETTE.accent;

  // Insight strip (streak global + selected group blocked/study)
  insStreakEl.textContent = `🔥 ${state.streakDays || 0} 天`;
  insStreakSubEl.textContent = `最佳 ${state.bestStreakDays || 0} 天`;
  insBlockedEl.textContent = `🛡️ ${gs.blockedAttemptsToday || 0} 次`;
  insBlockedSubEl.textContent = `意图劝退 ${gs.intentSavedToday || 0} 次`;
  insStudyEl.textContent = `🎓 +${gs.studyRewardMinToday || 0}m`;
  insStudySubEl.textContent = `本组已学 ${Math.floor((gs.studyUsedSecToday || 0) / 60)} 分钟`;

  const extLeft = Math.max(0, settings.dailyMaxExtensions - state.extensionsUsedToday);
  const isViewingMatchedGroup = currentMatchedGroupId === activeGroup.id;

  if (gs.lockMode === "cooldown") {
    statusBadgeEl.textContent = "冷却中";
    statusBadgeEl.style.background = "#fef2f2";
    statusBadgeEl.style.color = PALETTE.urgent;
    statusSubtitleEl.textContent = `${activeGroup.name} · 仅白名单学习内容可访问`;
    heroLabelEl.textContent = "冷却休息倒计时";
    heroTimeEl.textContent = formatMMSS(remaining.cooldownRemainingSec);
    heroTimeEl.style.color = PALETTE.urgent;
    btnExtend.style.display = "inline-block";
    btnExtend.textContent = `续命 +${settings.extendMinutes}m (${extLeft})`;
    btnExtend.disabled = extLeft <= 0;
    btnFinishSession.style.display = "none";
  } else if (gs.lockMode === "daily") {
    statusBadgeEl.textContent = "今日已封顶";
    statusBadgeEl.style.background = "#fef2f2";
    statusBadgeEl.style.color = PALETTE.urgent;
    statusSubtitleEl.textContent = `${activeGroup.name} · 每天 ${String(settings.resetHour).padStart(2, "0")}:00 重置`;
    heroLabelEl.textContent = "距离下次重置";
    heroTimeEl.textContent = formatHHMMSS(Math.max(0, Math.ceil((nextResetAt - nowMs) / 1000)));
    heroTimeEl.style.color = PALETTE.urgent;
    btnExtend.style.display = "inline-block";
    btnExtend.textContent = `续命 +${settings.extendMinutes}m (${extLeft})`;
    btnExtend.disabled = extLeft <= 0;
    btnFinishSession.style.display = "none";
  } else if (gs.lockMode === "grace") {
    statusBadgeEl.textContent = "即将关闭";
    statusBadgeEl.style.background = "#fef2f2";
    statusBadgeEl.style.color = PALETTE.urgent;
    statusSubtitleEl.textContent = `${activeGroup.name} · 即将自动关闭标签页`;
    heroLabelEl.textContent = "最后缓冲";
    heroTimeEl.textContent = `${remaining.graceRemainingSec}s`;
    heroTimeEl.style.color = PALETTE.urgent;
    btnExtend.style.display = "none";
    btnFinishSession.style.display = "none";
  } else {
    btnExtend.style.display = "none";
    btnFinishSession.style.display = gs.sessionUsedSec > 0 ? "inline-block" : "none";
    if (isViewingMatchedGroup && currentWhitelistMatch?.matched) {
      statusBadgeEl.textContent = "白名单放行";
      statusBadgeEl.style.background = "#ecfdf5";
      statusBadgeEl.style.color = PALETTE.safe;
      statusSubtitleEl.textContent = currentWhitelistMatch.reason;
    } else if (isViewingMatchedGroup && latestStatus.isPausedOnHomepage) {
      statusBadgeEl.textContent = "首页暂停";
      statusBadgeEl.style.background = "#f1f5f9";
      statusBadgeEl.style.color = "#475569";
      statusSubtitleEl.textContent = `${activeGroup.name} · 首页不计时`;
    } else {
      statusBadgeEl.textContent = isViewingMatchedGroup ? "自律计时中" : "分组就绪";
      statusBadgeEl.style.background = "#eff6ff";
      statusBadgeEl.style.color = PALETTE.primary;
      statusSubtitleEl.textContent = `${activeGroup.name} · ${activeGroup.domains.join(", ")}`;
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

  // Current monitored site quick whitelist
  if (currentTabMeta && currentTabMeta.url && currentMatchedGroupId) {
    quickWlCard.style.display = "block";
    metaTitleEl.textContent = currentTabMeta.title || currentTabMeta.url;
    const site = currentTabMeta.site || "generic";
    wlStatusEl.textContent = currentWhitelistMatch?.matched ? "✓ 已在白名单" : "";

    if (site === "bilibili") {
      const parts = resolvePartitionNames(currentTabMeta.tid, currentTabMeta.partition, currentTabMeta.tnameV2);
      const partDisplay = currentTabMeta.partition || parts[0] || "未识别分区";
      const upDisplay =
        currentTabMeta.creatorName || (currentTabMeta.creatorId ? `UID ${currentTabMeta.creatorId}` : "未识别 UP 主");
      metaSubEl.textContent = `B站 · UP：${upDisplay} · 分区：${partDisplay}`;

      btnWlCreator.style.display = "inline-block";
      btnWlCreator.textContent = "+ 白名单 UP 主";
      btnWlCreator.disabled = !(currentTabMeta.creatorId || currentTabMeta.creatorName);

      btnWlPart.style.display = "inline-block";
      btnWlPart.disabled = !(currentTabMeta.partition || parts.length > 0);
      btnWlUrl.textContent = "+ 白名单本视频";
    } else if (site === "youtube") {
      const chDisplay =
        currentTabMeta.creatorName || currentTabMeta.creatorId || "未识别频道";
      metaSubEl.textContent = `YouTube · 频道：${chDisplay}`;

      btnWlCreator.style.display = "inline-block";
      btnWlCreator.textContent = "+ 白名单频道";
      btnWlCreator.disabled = !(currentTabMeta.creatorId || currentTabMeta.creatorName);

      btnWlPart.style.display = "none";
      btnWlUrl.textContent = "+ 白名单本视频";
    } else {
      metaSubEl.textContent = `域名：${currentTabMeta.domain || ""}`;
      btnWlCreator.style.display = "none";
      btnWlPart.style.display = "none";
      btnWlUrl.textContent = "+ 白名单当前页";
    }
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
  let challengePassed = false;
  if (latestStatus?.anyGroupLocked) {
    challengePassed = await runCalmChallenge({
      title: "锁定期间新增白名单",
      reasons: ["当前有分组处于限制/冷却期间，新增白名单需通过冷静确认"],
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
    site: m.site === "youtube" ? "youtube" : "bilibili",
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
  const gid = latestStatus.activeGroup.id;
  const ok = await runCalmChallenge({
    title: `为「${latestStatus.activeGroup.name}」续命 (+${latestStatus.settings.extendMinutes} 分钟)`,
    reasons: [
      `每天全扩展最多可临时续命 ${latestStatus.settings.dailyMaxExtensions} 次，使用后会增加该分组今日额度并解除锁定`,
    ],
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
