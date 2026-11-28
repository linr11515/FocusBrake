import { runCalmChallenge } from "./shared/challenge.js";
import { DEFAULT_SETTINGS, PALETTE, STUDY_PARTITION_PRESETS } from "./shared/constants.js";
import {
  aggregateHourlyStats,
  extractSpaceUidFromUrl,
  isRelaxingSettings,
  normalizeUrlWhitelistEntry,
} from "./shared/logic.js";

const inSession = document.getElementById("in-session");
const inDaily = document.getElementById("in-daily");
const inCooldown = document.getElementById("in-cooldown");
const inReset = document.getElementById("in-reset");
const inGrace = document.getElementById("in-grace");
const inExtendMin = document.getElementById("in-extend-min");
const inExtendMax = document.getElementById("in-extend-max");
const inChallengeSec = document.getElementById("in-challenge-sec");

const inPauseHome = document.getElementById("in-pause-home");
const inMinimalHome = document.getElementById("in-minimal-home");
const inIntentGate = document.getElementById("in-intent-gate");
const inPopupWarn = document.getElementById("in-popup-warn");
const inStudyReward = document.getElementById("in-study-reward");
const inIntentSec = document.getElementById("in-intent-sec");
const inStudyUnit = document.getElementById("in-study-unit");
const inRewardUnit = document.getElementById("in-reward-unit");
const inRewardCap = document.getElementById("in-reward-cap");

const diffBanner = document.getElementById("diff-banner");
const lockPill = document.getElementById("lock-pill");
const btnResetForm = document.getElementById("btn-reset-form");
const btnSave = document.getElementById("btn-save");

const upUidInput = document.getElementById("up-uid-input");
const upNameInput = document.getElementById("up-name-input");
const btnAddUp = document.getElementById("btn-add-up");
const listUp = document.getElementById("list-up");

const presetChips = document.getElementById("preset-chips");
const partInput = document.getElementById("part-input");
const btnAddPart = document.getElementById("btn-add-part");
const listPartition = document.getElementById("list-partition");

const urlInput = document.getElementById("url-input");
const urlLabelInput = document.getElementById("url-label-input");
const btnAddUrl = document.getElementById("btn-add-url");
const listUrl = document.getElementById("list-url");

const analyticsSubtitle = document.getElementById("analytics-subtitle");
const analyticsKpis = document.getElementById("analytics-kpis");
const hourlyChartWrap = document.getElementById("hourly-chart-wrap");

const btnExport = document.getElementById("btn-export");
const fileImport = document.getElementById("file-import");
const toastMsg = document.getElementById("toast-msg");

let latestStatus = null;

function sendBg(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => {
      resolve(resp || { ok: false });
    });
  });
}

function showToast(text) {
  toastMsg.textContent = text;
  toastMsg.classList.add("show");
  setTimeout(() => toastMsg.classList.remove("show"), 2600);
}

function readFormCandidate() {
  return {
    ...latestStatus.settings,
    sessionLimitMin: Math.max(1, Number(inSession.value) || 15),
    dailyLimitMin: Math.max(1, Number(inDaily.value) || 45),
    cooldownMin: Math.max(1, Number(inCooldown.value) || 30),
    resetHour: Math.max(0, Math.min(23, Math.floor(Number(inReset.value) || 0))),
    graceSeconds: Math.max(3, Number(inGrace.value) || 10),
    extendMinutes: Math.max(1, Number(inExtendMin.value) || 10),
    dailyMaxExtensions: Math.max(0, Number(inExtendMax.value) || 0),
    challengeSeconds: Math.max(5, Number(inChallengeSec.value) || 30),
    pauseOnHomeEnabled: Boolean(inPauseHome.checked),
    minimalHomeEnabled: Boolean(inMinimalHome.checked),
    intentGateEnabled: Boolean(inIntentGate.checked),
    popupWarnEnabled: Boolean(inPopupWarn.checked),
    studyRewardEnabled: Boolean(inStudyReward.checked),
    intentGateSeconds: Math.max(1, Math.min(15, Number(inIntentSec.value) || 3)),
    studyMinutesPerReward: Math.max(5, Number(inStudyUnit.value) || 30),
    rewardMinutesPerUnit: Math.max(1, Number(inRewardUnit.value) || 5),
    maxDailyStudyRewardMin: Math.max(0, Number(inRewardCap.value) || 0),
  };
}

function fillFormFromSettings(rawSettings) {
  const s = { ...DEFAULT_SETTINGS, ...(rawSettings || {}) };
  inSession.value = s.sessionLimitMin;
  inDaily.value = s.dailyLimitMin;
  inCooldown.value = s.cooldownMin;
  inReset.value = s.resetHour;
  inGrace.value = s.graceSeconds;
  inExtendMin.value = s.extendMinutes;
  inExtendMax.value = s.dailyMaxExtensions;
  inChallengeSec.value = s.challengeSeconds;

  inPauseHome.checked = Boolean(s.pauseOnHomeEnabled);
  inMinimalHome.checked = Boolean(s.minimalHomeEnabled);
  inIntentGate.checked = Boolean(s.intentGateEnabled);
  inPopupWarn.checked = Boolean(s.popupWarnEnabled);
  inStudyReward.checked = Boolean(s.studyRewardEnabled);
  inIntentSec.value = s.intentGateSeconds;
  inStudyUnit.value = s.studyMinutesPerReward;
  inRewardUnit.value = s.rewardMinutesPerUnit;
  inRewardCap.value = s.maxDailyStudyRewardMin;
  updateDiffBanner();
}

function updateDiffBanner() {
  if (!latestStatus) return;
  const oldS = latestStatus.settings;
  const cand = readFormCandidate();
  const keys = [
    "sessionLimitMin",
    "dailyLimitMin",
    "cooldownMin",
    "resetHour",
    "graceSeconds",
    "extendMinutes",
    "dailyMaxExtensions",
    "challengeSeconds",
    "pauseOnHomeEnabled",
    "minimalHomeEnabled",
    "intentGateEnabled",
    "popupWarnEnabled",
    "studyRewardEnabled",
    "intentGateSeconds",
    "studyMinutesPerReward",
    "rewardMinutesPerUnit",
    "maxDailyStudyRewardMin",
  ];
  const changed = keys.some((k) => cand[k] !== oldS[k]);

  diffBanner.classList.remove("tighten", "relax");
  if (!changed) {
    diffBanner.textContent = "当前表单与生效配置一致";
    return;
  }

  const check = isRelaxingSettings(oldS, cand, latestStatus.state.lockMode);
  if (check.relaxing) {
    diffBanner.classList.add("relax");
    diffBanner.textContent = `包含放宽项（需通过冷静门槛）：${check.reasons.join("；")}`;
  } else {
    diffBanner.classList.add("tighten");
    diffBanner.textContent = "仅收紧限制或无放宽项，可直接保存并立即生效";
  }
}

function renderWhitelists() {
  if (!latestStatus) return;
  const wl = latestStatus.settings.whitelist;

  listUp.innerHTML = "";
  if (wl.upIds.length === 0) {
    listUp.innerHTML = `<li class="item-row" style="color:#9e9e9e;">暂无 UP 主白名单</li>`;
  } else {
    for (const u of wl.upIds) {
      const li = document.createElement("li");
      li.className = "item-row";
      li.innerHTML = `
        <div class="item-meta">
          <strong></strong>
          <span class="item-sub"></span>
        </div>
        <button type="button" class="btn-del">移除</button>
      `;
      li.querySelector("strong").textContent = u.name || `UID:${u.uid}`;
      li.querySelector(".item-sub").textContent = u.uid ? `UID: ${u.uid}` : "";
      li.querySelector(".btn-del").addEventListener("click", async () => {
        const resp = await sendBg({ type: "REMOVE_WHITELIST", kind: "up", key: u.uid || u.name });
        if (resp?.ok) {
          latestStatus = resp.status;
          renderAll();
          showToast("已移除 UP 主白名单");
        }
      });
      listUp.appendChild(li);
    }
  }

  presetChips.innerHTML = "";
  for (const p of STUDY_PARTITION_PRESETS) {
    const active = wl.partitions.includes(p);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `preset-chip ${active ? "active" : ""}`;
    btn.textContent = active ? `✓ ${p}` : `+ ${p}`;
    btn.addEventListener("click", async () => {
      if (active) {
        const resp = await sendBg({ type: "REMOVE_WHITELIST", kind: "partition", key: p });
        if (resp?.ok) {
          latestStatus = resp.status;
          renderAll();
        }
      } else {
        await addWhitelistWithGate("partition", p);
      }
    });
    presetChips.appendChild(btn);
  }

  listPartition.innerHTML = "";
  if (wl.partitions.length === 0) {
    listPartition.innerHTML = `<li class="item-row" style="color:#9e9e9e;">暂无分区白名单</li>`;
  } else {
    for (const p of wl.partitions) {
      const li = document.createElement("li");
      li.className = "item-row";
      li.innerHTML = `<div class="item-meta"><strong></strong></div><button type="button" class="btn-del">移除</button>`;
      li.querySelector("strong").textContent = p;
      li.querySelector(".btn-del").addEventListener("click", async () => {
        const resp = await sendBg({ type: "REMOVE_WHITELIST", kind: "partition", key: p });
        if (resp?.ok) {
          latestStatus = resp.status;
          renderAll();
        }
      });
      listPartition.appendChild(li);
    }
  }

  listUrl.innerHTML = "";
  if (wl.urls.length === 0) {
    listUrl.innerHTML = `<li class="item-row" style="color:#9e9e9e;">暂无单视频或链接白名单</li>`;
  } else {
    for (const item of wl.urls) {
      const pattern = typeof item === "string" ? item : item.pattern;
      const label = typeof item === "string" ? item : item.label || item.pattern;
      const li = document.createElement("li");
      li.className = "item-row";
      li.innerHTML = `
        <div class="item-meta">
          <strong></strong>
          <span class="item-sub"></span>
        </div>
        <button type="button" class="btn-del">移除</button>
      `;
      li.querySelector("strong").textContent = label;
      li.querySelector(".item-sub").textContent = pattern !== label ? pattern : "";
      li.querySelector(".btn-del").addEventListener("click", async () => {
        const resp = await sendBg({ type: "REMOVE_WHITELIST", kind: "url", key: pattern });
        if (resp?.ok) {
          latestStatus = resp.status;
          renderAll();
        }
      });
      listUrl.appendChild(li);
    }
  }
}

function renderLockPill() {
  if (!latestStatus) return;
  const lm = latestStatus.state.lockMode;
  if (lm === "cooldown") {
    lockPill.textContent = "当前：冷却锁定中";
    lockPill.style.background = "#fef2f2";
    lockPill.style.color = PALETTE.urgent;
  } else if (lm === "daily") {
    lockPill.textContent = "当前：今日额度已满";
    lockPill.style.background = "#fef2f2";
    lockPill.style.color = PALETTE.urgent;
  } else if (lm === "grace") {
    lockPill.textContent = "当前：最后缓冲倒计时";
    lockPill.style.background = "#fff7ed";
    lockPill.style.color = PALETTE.warning;
  } else {
    lockPill.textContent = "当前：正常计时模式";
    lockPill.style.background = "#eff6ff";
    lockPill.style.color = PALETTE.primary;
  }
}

function renderAnalytics() {
  if (!latestStatus) return;
  const { state, settings, nowMs } = latestStatus;
  const agg = aggregateHourlyStats(state, settings, nowMs, 7);

  analyticsSubtitle.textContent = `近 7 天最高频时段：${String(agg.peakHour).padStart(
    2,
    "0"
  )}:00–${String((agg.peakHour + 1) % 24).padStart(2, "0")}:00（蓝色柱为刷 B 站分钟数，红点为破戒被拦截次数）`;

  analyticsKpis.innerHTML = `
    <span class="kpi-pill">🔥 连续自律<strong>${state.streakDays || 0} 天</strong>（最佳 ${state.bestStreakDays || 0} 天）</span>
    <span class="kpi-pill">🛡️ 7日拦截<strong>${agg.totalBlocked} 次</strong></span>
    <span class="kpi-pill">✋ 意图劝退<strong>${agg.totalIntentSaved} 次</strong></span>
    <span class="kpi-pill">🎓 7日学习<strong>${agg.totalStudyMin} 分钟</strong></span>
  `;

  const maxMin = Math.max(...agg.usageMinByHour, 10);
  const W = 880;
  const H = 160;
  const padL = 16;
  const padR = 16;
  const padT = 22;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const step = plotW / 24;
  const barW = Math.min(24, step * 0.62);

  let bars = "";
  for (let h = 0; h < 24; h += 1) {
    const mins = agg.usageMinByHour[h];
    const blk = agg.blockedByHour[h];
    const barH = mins > 0 ? Math.max(3, (mins / maxMin) * plotH) : 2;
    const x = padL + h * step + (step - barW) / 2;
    const y = padT + plotH - barH;
    const fill = mins > 0 ? PALETTE.primary : "#E2E8F0";

    bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="3" fill="${fill}" opacity="0.9"><title>${String(h).padStart(2, "0")}:00 刷B站 ${mins}m · 拦截 ${blk} 次</title></rect>`;
    if (mins > 0) {
      bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="${PALETTE.dark}">${Math.round(mins)}</text>`;
    }
    if (blk > 0) {
      const cy = Math.max(10, y - 14);
      bars += `<circle cx="${(x + barW / 2).toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" fill="${PALETTE.urgent}" />`;
      bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${(cy + 3).toFixed(1)}" text-anchor="middle" font-size="8" fill="#ffffff" font-weight="700">${blk}</text>`;
    }
    bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${(H - 6).toFixed(1)}" text-anchor="middle" font-size="10" fill="${PALETTE.muted}">${String(h).padStart(2, "0")}</text>`;
  }

  hourlyChartWrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#CBD5E1" stroke-width="1" />
      ${bars}
    </svg>
  `;
}

function renderAll() {
  renderLockPill();
  renderWhitelists();
  renderAnalytics();
  updateDiffBanner();
}

async function addWhitelistWithGate(kind, item) {
  const isLocked = latestStatus?.state?.lockMode !== "none";
  let challengePassed = false;
  if (isLocked) {
    challengePassed = await runCalmChallenge({
      title: "锁定期间新增白名单",
      reasons: ["当前正处于限制/冷却期间，新增白名单需要经过冷静确认"],
      seconds: latestStatus.settings.challengeSeconds,
    });
    if (!challengePassed) return false;
  }

  const resp = await sendBg({ type: "ADD_WHITELIST", kind, item, challengePassed });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderAll();
    showToast("已添加到白名单");
    return true;
  }
  return false;
}

document.querySelectorAll(".tab").forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    tabBtn.classList.add("active");
    document.getElementById(`panel-${tabBtn.dataset.tab}`).classList.add("active");
  });
});

[
  inSession,
  inDaily,
  inCooldown,
  inReset,
  inGrace,
  inExtendMin,
  inExtendMax,
  inChallengeSec,
  inIntentSec,
  inStudyUnit,
  inRewardUnit,
  inRewardCap,
].forEach((el) => el.addEventListener("input", updateDiffBanner));

[inPauseHome, inMinimalHome, inIntentGate, inPopupWarn, inStudyReward].forEach((el) =>
  el.addEventListener("change", updateDiffBanner)
);

btnResetForm.addEventListener("click", () => {
  if (latestStatus) fillFormFromSettings(latestStatus.settings);
});

btnSave.addEventListener("click", async () => {
  if (!latestStatus) return;
  const candidate = readFormCandidate();
  const check = isRelaxingSettings(latestStatus.settings, candidate, latestStatus.state.lockMode);
  let challengePassed = false;

  if (check.relaxing) {
    challengePassed = await runCalmChallenge({
      title: "放宽防沉迷规则确认",
      reasons: check.reasons,
      seconds: latestStatus.settings.challengeSeconds,
    });
    if (!challengePassed) return;
  }

  const resp = await sendBg({
    type: "UPDATE_SETTINGS",
    settings: candidate,
    challengePassed,
  });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    fillFormFromSettings(latestStatus.settings);
    renderAll();
    showToast("设置已保存并生效");
  } else {
    showToast(resp?.error || "保存失败");
  }
});

btnAddUp.addEventListener("click", async () => {
  const raw = upUidInput.value.trim();
  const name = upNameInput.value.trim();
  const uid = extractSpaceUidFromUrl(raw);
  if (!uid && !name) {
    showToast("请输入 UP 主 UID 或空间链接");
    return;
  }
  const ok = await addWhitelistWithGate("up", { uid, name: name || `UID:${uid}` });
  if (ok) {
    upUidInput.value = "";
    upNameInput.value = "";
  }
});

btnAddPart.addEventListener("click", async () => {
  const p = partInput.value.trim();
  if (!p) return;
  const ok = await addWhitelistWithGate("partition", p);
  if (ok) partInput.value = "";
});

btnAddUrl.addEventListener("click", async () => {
  const raw = urlInput.value.trim();
  const pattern = normalizeUrlWhitelistEntry(raw);
  if (!pattern) {
    showToast("请输入有效的 BV 号或 B 站链接");
    return;
  }
  const label = urlLabelInput.value.trim() || pattern;
  const ok = await addWhitelistWithGate("url", { pattern, label });
  if (ok) {
    urlInput.value = "";
    urlLabelInput.value = "";
  }
});

btnExport.addEventListener("click", () => {
  if (!latestStatus) return;
  const blob = new Blob([JSON.stringify(latestStatus.settings, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "bilibrake-settings.json";
  a.click();
  URL.revokeObjectURL(url);
});

fileImport.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file || !latestStatus) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const check = isRelaxingSettings(latestStatus.settings, parsed, latestStatus.state.lockMode);
    let challengePassed = false;
    if (check.relaxing) {
      challengePassed = await runCalmChallenge({
        title: "导入包含放宽项的配置",
        reasons: check.reasons,
        seconds: latestStatus.settings.challengeSeconds,
      });
      if (!challengePassed) {
        fileImport.value = "";
        return;
      }
    }
    const resp = await sendBg({ type: "UPDATE_SETTINGS", settings: parsed, challengePassed });
    if (resp?.ok && resp.status) {
      latestStatus = resp.status;
      fillFormFromSettings(latestStatus.settings);
      renderAll();
      showToast("配置导入成功");
    } else {
      showToast(resp?.error || "配置导入失败");
    }
  } catch {
    showToast("JSON 文件格式无效");
  } finally {
    fileImport.value = "";
  }
});

async function init() {
  const resp = await sendBg({ type: "GET_STATUS" });
  if (resp?.ok && resp.status) {
    latestStatus = {
      ...resp.status,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(resp.status.settings || {}),
        whitelist: {
          ...DEFAULT_SETTINGS.whitelist,
          ...(resp.status.settings?.whitelist || {}),
        },
      },
    };
    fillFormFromSettings(latestStatus.settings);
    renderAll();
  }
}

init();
