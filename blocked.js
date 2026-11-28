import { runCalmChallenge } from "./shared/challenge.js";
import { PALETTE } from "./shared/constants.js";
import { formatHHMMSS, formatMMSS } from "./shared/logic.js";

const lockPillEl = document.getElementById("lock-pill");
const lockTitleEl = document.getElementById("lock-title");
const countdownLabelEl = document.getElementById("countdown-label");
const countdownValueEl = document.getElementById("countdown-value");
const usageSummaryEl = document.getElementById("usage-summary");
const streakSummaryEl = document.getElementById("streak-summary");
const portalLinksEl = document.getElementById("portal-links");
const btnOptions = document.getElementById("btn-options");
const btnBack = document.getElementById("btn-back");
const btnExtend = document.getElementById("btn-extend");

const params = new URLSearchParams(location.search);
const fromUrl = params.get("from") || "https://www.bilibili.com";

let latestStatus = null;

function sendBg(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => {
      resolve(resp || { ok: false });
    });
  });
}

function renderPortalLinks(settings) {
  portalLinksEl.innerHTML = "";
  const items = [];

  for (const u of settings.whitelist.upIds || []) {
    if (u.uid) {
      items.push({
        label: `UP：${u.name || u.uid}`,
        href: `https://space.bilibili.com/${encodeURIComponent(u.uid)}`,
      });
    }
  }

  for (const item of settings.whitelist.urls || []) {
    const pattern = typeof item === "string" ? item : item.pattern;
    const label = typeof item === "string" ? item : item.label || item.pattern;
    if (/^BV[0-9A-Za-z]+$/i.test(pattern)) {
      items.push({
        label: `视频：${label}`,
        href: `https://www.bilibili.com/video/${pattern}`,
      });
    } else if (pattern) {
      const href = /^https?:\/\//i.test(pattern) ? pattern : `https://${pattern}`;
      items.push({ label: `链接：${label}`, href });
    }
  }

  if (items.length === 0) {
    const parts = settings.whitelist.partitions || [];
    const hint =
      parts.length > 0
        ? `你已设置白名单分区（${parts.join("、")}），直接访问对应学习视频链接即可免计时放行。`
        : "暂未配置 UP 主或单视频白名单，可在设置中添加常用的学习 UP 主。";
    portalLinksEl.innerHTML = `<span class="portal-empty">${hint}</span>`;
    return;
  }

  for (const link of items) {
    const a = document.createElement("a");
    a.className = "portal-link";
    a.href = link.href;
    a.textContent = link.label;
    portalLinksEl.appendChild(a);
  }
}

function renderStatus() {
  if (!latestStatus) return;
  const { nowMs, state, settings, remaining, nextResetAt } = latestStatus;

  const dailyUsedMin = (state.dailyUsedSec / 60).toFixed(1);
  const dailyBudgetMin =
    settings.dailyLimitMin + (state.dailyBonusMin || 0) + (state.studyRewardMinToday || 0);
  usageSummaryEl.textContent = `今日累计已刷 ${dailyUsedMin} / ${dailyBudgetMin} 分钟（每天 ${String(
    settings.resetHour
  ).padStart(2, "0")}:00 重置）`;
  const studyHint = settings.studyRewardEnabled
    ? ` · 看白名单学习视频每 ${settings.studyMinutesPerReward} 分钟可奖励 +${settings.rewardMinutesPerUnit} 分钟`
    : "";
  streakSummaryEl.textContent = `🛡️ 今日已拦截 ${state.blockedAttemptsToday || 0} 次冲动访问 · 🔥 连续自律 ${
    state.streakDays || 0
  } 天${studyHint}`;

  const extLeft = Math.max(0, settings.dailyMaxExtensions - state.extensionsUsedToday);
  btnExtend.textContent = `申请临时续命 +${settings.extendMinutes}m（今日剩余 ${extLeft} 次）`;
  btnExtend.disabled = extLeft <= 0 || state.lockMode === "none";

  if (state.lockMode === "cooldown") {
    lockPillEl.textContent = `单次 ${settings.sessionLimitMin} 分钟已到 · 冷却中`;
    lockPillEl.style.background = "#fef2f2";
    lockPillEl.style.color = PALETTE.urgent;
    lockTitleEl.textContent = "先离开 B 站休息一下，让大脑切换回专注状态";
    countdownLabelEl.textContent = "距离本轮冷却结束";
    countdownValueEl.textContent = formatMMSS(remaining.cooldownRemainingSec);
    countdownValueEl.style.color = PALETTE.urgent;
    btnBack.style.display = "none";
  } else if (state.lockMode === "daily") {
    lockPillEl.textContent = "今日总额度已用完";
    lockPillEl.style.background = "#fef2f2";
    lockPillEl.style.color = PALETTE.urgent;
    lockTitleEl.textContent = "今天的 B 站娱乐时间已到上限，明天再继续吧";
    countdownLabelEl.textContent = `距离下次 ${String(settings.resetHour).padStart(2, "0")}:00 重置`;
    countdownValueEl.textContent = formatHHMMSS(Math.max(0, Math.ceil((nextResetAt - nowMs) / 1000)));
    countdownValueEl.style.color = PALETTE.urgent;
    btnBack.style.display = "none";
  } else {
    lockPillEl.textContent = "限制已解除";
    lockPillEl.style.background = "#ecfdf5";
    lockPillEl.style.color = PALETTE.safe;
    lockTitleEl.textContent = "冷却已结束或额度已恢复，可以正常访问";
    countdownLabelEl.textContent = "当前可用剩余";
    countdownValueEl.textContent = formatMMSS(remaining.effectiveRemainingSec);
    countdownValueEl.style.color = PALETTE.safe;
    btnBack.style.display = "inline-block";
    btnExtend.style.display = "none";
  }

  renderPortalLinks(settings);
}

btnOptions.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

btnBack.addEventListener("click", () => {
  location.href = /^https?:\/\/([a-z0-9-]+\.)?bilibili\.com\//i.test(fromUrl)
    ? fromUrl
    : "https://www.bilibili.com";
});

btnExtend.addEventListener("click", async () => {
  if (!latestStatus) return;
  const ok = await runCalmChallenge({
    title: `申请临时续命 (+${latestStatus.settings.extendMinutes} 分钟)`,
    reasons: [
      `每天最多可临时续命 ${latestStatus.settings.dailyMaxExtensions} 次，确认后会增加今日额度并解除当前锁定`,
    ],
    seconds: latestStatus.settings.challengeSeconds,
  });
  if (!ok) return;

  const resp = await sendBg({ type: "REQUEST_EXTENSION", challengePassed: true });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
});

async function refresh() {
  const resp = await sendBg({ type: "GET_STATUS" });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
}

refresh();
setInterval(refresh, 1000);
