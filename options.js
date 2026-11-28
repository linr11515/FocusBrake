import { runCalmChallenge } from "./shared/challenge.js";
import {
  DEFAULT_SETTINGS,
  PALETTE,
  SITE_PRESETS,
  STUDY_PARTITION_PRESETS,
} from "./shared/constants.js";
import {
  aggregateHourlyStats,
  extractSpaceUidFromUrl,
  extractYouTubeHandleFromUrl,
  isRelaxingSettings,
  normalizeDomain,
  normalizeUrlWhitelistEntry,
} from "./shared/logic.js";

const groupsContainer = document.getElementById("groups-container");
const btnAddGroup = document.getElementById("btn-add-group");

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

const creatorSiteSelect = document.getElementById("creator-site-select");
const creatorIdInput = document.getElementById("creator-id-input");
const creatorNameInput = document.getElementById("creator-name-input");
const btnAddCreator = document.getElementById("btn-add-creator");
const listCreator = document.getElementById("list-creator");

const presetChips = document.getElementById("preset-chips");
const partInput = document.getElementById("part-input");
const btnAddPart = document.getElementById("btn-add-part");
const listPartition = document.getElementById("list-partition");

const urlInput = document.getElementById("url-input");
const urlLabelInput = document.getElementById("url-label-input");
const btnAddUrl = document.getElementById("btn-add-url");
const listUrl = document.getElementById("list-url");

const kwInput = document.getElementById("kw-input");
const btnAddKw = document.getElementById("btn-add-kw");
const listKeyword = document.getElementById("list-keyword");

const analyticsSubtitle = document.getElementById("analytics-subtitle");
const analyticsKpis = document.getElementById("analytics-kpis");
const hourlyChartWrap = document.getElementById("hourly-chart-wrap");

const btnExport = document.getElementById("btn-export");
const fileImport = document.getElementById("file-import");
const toastMsg = document.getElementById("toast-msg");

let latestStatus = null;
let draftGroups = [];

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

function cloneGroups(groups) {
  return (groups || []).map((g) => ({
    ...g,
    domains: [...(g.domains || [])],
  }));
}

function readFormCandidate() {
  return {
    ...latestStatus.settings,
    groups: cloneGroups(draftGroups),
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
    intentGateSeconds: Math.max(1, Math.min(15, Number(inIntentSec.value) || 5)),
    studyMinutesPerReward: Math.max(5, Number(inStudyUnit.value) || 30),
    rewardMinutesPerUnit: Math.max(1, Number(inRewardUnit.value) || 5),
    maxDailyStudyRewardMin: Math.max(0, Number(inRewardCap.value) || 0),
  };
}

function fillFormFromSettings(rawSettings) {
  const s = { ...DEFAULT_SETTINGS, ...(rawSettings || {}) };
  draftGroups = cloneGroups(s.groups);
  renderGroups();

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

function renderGroups() {
  groupsContainer.innerHTML = "";
  const allPresets = [...SITE_PRESETS.video, ...SITE_PRESETS.social];

  draftGroups.forEach((g, idx) => {
    const card = document.createElement("div");
    card.className = "group-card";

    card.innerHTML = `
      <div class="group-card-head">
        <input type="checkbox" class="g-enabled" ${g.enabled !== false ? "checked" : ""} title="启用该分组" />
        <input type="text" class="group-name-in g-name" value="" />
        <button type="button" class="btn-del g-del" ${draftGroups.length <= 1 ? "disabled" : ""}>删组</button>
      </div>
      <div class="group-num-row">
        <label><span>单次(分)</span><input type="number" class="g-session" min="1" max="240" value="${g.sessionLimitMin}" /></label>
        <label><span>每日(分)</span><input type="number" class="g-daily" min="1" max="600" value="${g.dailyLimitMin}" /></label>
        <label><span>冷却(分)</span><input type="number" class="g-cooldown" min="1" max="240" value="${g.cooldownMin}" /></label>
      </div>
      <div class="domain-chips"></div>
      <div class="add-row">
        <input type="text" class="g-domain-in" placeholder="添加自定义域名（如 youtube.com / v2ex.com）" />
        <button type="button" class="btn-secondary g-add-dom">添加域名</button>
      </div>
      <div class="preset-mini-wrap"></div>
    `;

    const nameInput = card.querySelector(".g-name");
    nameInput.value = g.name;
    nameInput.addEventListener("input", () => {
      draftGroups[idx].name = nameInput.value;
      updateDiffBanner();
    });

    card.querySelector(".g-enabled").addEventListener("change", (e) => {
      draftGroups[idx].enabled = e.target.checked;
      updateDiffBanner();
    });
    card.querySelector(".g-session").addEventListener("input", (e) => {
      draftGroups[idx].sessionLimitMin = Math.max(1, Number(e.target.value) || 15);
      updateDiffBanner();
    });
    card.querySelector(".g-daily").addEventListener("input", (e) => {
      draftGroups[idx].dailyLimitMin = Math.max(1, Number(e.target.value) || 45);
      updateDiffBanner();
    });
    card.querySelector(".g-cooldown").addEventListener("input", (e) => {
      draftGroups[idx].cooldownMin = Math.max(1, Number(e.target.value) || 30);
      updateDiffBanner();
    });
    card.querySelector(".g-del").addEventListener("click", () => {
      if (draftGroups.length <= 1) return;
      draftGroups.splice(idx, 1);
      renderGroups();
      updateDiffBanner();
    });

    const chipsWrap = card.querySelector(".domain-chips");
    if ((g.domains || []).length === 0) {
      chipsWrap.innerHTML = `<span style="font-size:11px;color:#9e9e9e;">暂无域名，请从下方预设或输入框添加</span>`;
    } else {
      for (const dom of g.domains) {
        const chip = document.createElement("span");
        chip.className = "domain-chip";
        chip.innerHTML = `<span></span><button type="button" title="移除域名">×</button>`;
        chip.querySelector("span").textContent = dom;
        chip.querySelector("button").addEventListener("click", () => {
          draftGroups[idx].domains = draftGroups[idx].domains.filter((d) => d !== dom);
          renderGroups();
          updateDiffBanner();
        });
        chipsWrap.appendChild(chip);
      }
    }

    const domIn = card.querySelector(".g-domain-in");
    const addDom = (raw) => {
      const nd = normalizeDomain(raw);
      if (!nd) {
        showToast("请输入有效域名，例如 v2ex.com");
        return;
      }
      if (!draftGroups[idx].domains.includes(nd)) {
        draftGroups[idx].domains.push(nd);
        renderGroups();
        updateDiffBanner();
      }
      domIn.value = "";
    };
    card.querySelector(".g-add-dom").addEventListener("click", () => addDom(domIn.value));
    domIn.addEventListener("keydown", (e) => {
      if (e.key === "Enter") addDom(domIn.value);
    });

    const presetWrap = card.querySelector(".preset-mini-wrap");
    for (const p of allPresets) {
      if (g.domains.includes(p.domain)) continue;
      const pb = document.createElement("button");
      pb.type = "button";
      pb.className = "preset-mini";
      pb.textContent = `+ ${p.label}`;
      pb.addEventListener("click", () => addDom(p.domain));
      presetWrap.appendChild(pb);
    }

    groupsContainer.appendChild(card);
  });
}

function updateDiffBanner() {
  if (!latestStatus) return;
  const oldS = latestStatus.settings;
  const cand = readFormCandidate();
  const changed = JSON.stringify({ ...cand, whitelist: undefined }) !== JSON.stringify({ ...oldS, whitelist: undefined });

  diffBanner.classList.remove("tighten", "relax");
  if (!changed) {
    diffBanner.textContent = "当前分组与规则与生效配置一致";
    return;
  }

  const check = isRelaxingSettings(oldS, cand, latestStatus.anyGroupLocked);
  if (check.relaxing) {
    diffBanner.classList.add("relax");
    diffBanner.textContent = `包含放宽或删站项（需通过冷静门槛）：${check.reasons.join("；")}`;
  } else {
    diffBanner.classList.add("tighten");
    diffBanner.textContent = "仅新增受控站点或收紧限制，可直接保存并立即生效";
  }
}

function renderWhitelists() {
  if (!latestStatus) return;
  const wl = latestStatus.settings.whitelist;

  // Creators
  listCreator.innerHTML = "";
  const creators = wl.creators || [];
  if (creators.length === 0) {
    listCreator.innerHTML = `<li class="item-row" style="color:#9e9e9e;">暂无 UP 主 / YouTube 频道白名单</li>`;
  } else {
    for (const c of creators) {
      const siteTag = c.site === "youtube" ? "YT" : "B站";
      const li = document.createElement("li");
      li.className = "item-row";
      li.innerHTML = `<div class="item-meta"><strong></strong><span class="item-sub"></span></div><button type="button" class="btn-del">移除</button>`;
      li.querySelector("strong").textContent = `[${siteTag}] ${c.name || c.id}`;
      li.querySelector(".item-sub").textContent = c.id ? `ID: ${c.id}` : "";
      li.querySelector(".btn-del").addEventListener("click", async () => {
        const resp = await sendBg({
          type: "REMOVE_WHITELIST",
          kind: "creator",
          key: `${c.site || "bilibili"}:${c.id || c.name}`,
        });
        if (resp?.ok) {
          latestStatus = resp.status;
          renderAll();
        }
      });
      listCreator.appendChild(li);
    }
  }

  // Partitions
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
    listPartition.innerHTML = `<li class="item-row" style="color:#9e9e9e;">暂无 B 站分区白名单</li>`;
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

  // URLs
  listUrl.innerHTML = "";
  if (wl.urls.length === 0) {
    listUrl.innerHTML = `<li class="item-row" style="color:#9e9e9e;">暂无单视频或链接白名单</li>`;
  } else {
    for (const item of wl.urls) {
      const pattern = typeof item === "string" ? item : item.pattern;
      const label = typeof item === "string" ? item : item.label || item.pattern;
      const li = document.createElement("li");
      li.className = "item-row";
      li.innerHTML = `<div class="item-meta"><strong></strong><span class="item-sub"></span></div><button type="button" class="btn-del">移除</button>`;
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

  // Keywords
  listKeyword.innerHTML = "";
  const kws = wl.keywords || [];
  if (kws.length === 0) {
    listKeyword.innerHTML = `<li class="item-row" style="color:#9e9e9e;">暂无标题关键词白名单</li>`;
  } else {
    for (const k of kws) {
      const li = document.createElement("li");
      li.className = "item-row";
      li.innerHTML = `<div class="item-meta"><strong></strong></div><button type="button" class="btn-del">移除</button>`;
      li.querySelector("strong").textContent = k;
      li.querySelector(".btn-del").addEventListener("click", async () => {
        const resp = await sendBg({ type: "REMOVE_WHITELIST", kind: "keyword", key: k });
        if (resp?.ok) {
          latestStatus = resp.status;
          renderAll();
        }
      });
      listKeyword.appendChild(li);
    }
  }
}

function renderLockPill() {
  if (!latestStatus) return;
  const lockedNames = (latestStatus.groupSummaries || [])
    .filter((s) => s.groupState.lockMode !== "none")
    .map((s) => s.groupConfig.name);
  if (lockedNames.length > 0) {
    lockPill.textContent = `锁定中：${lockedNames.join("、")}`;
    lockPill.style.background = "#fef2f2";
    lockPill.style.color = PALETTE.urgent;
  } else {
    lockPill.textContent = "全部受控分组：正常模式";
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
  )}:00–${String((agg.peakHour + 1) % 24).padStart(2, "0")}:00（蓝色柱为刷受控站分钟数，红点为破戒被拦截次数）`;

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

    bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="3" fill="${fill}" opacity="0.9"><title>${String(h).padStart(2, "0")}:00 累计 ${mins}m · 拦截 ${blk} 次</title></rect>`;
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
  let challengePassed = false;
  if (latestStatus?.anyGroupLocked) {
    challengePassed = await runCalmChallenge({
      title: "锁定期间新增白名单",
      reasons: ["当前有分组正处于限制/冷却期间，新增白名单需要经过冷静确认"],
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

btnAddGroup.addEventListener("click", () => {
  const idx = draftGroups.length + 1;
  draftGroups.push({
    id: `custom_${Date.now().toString(36)}`,
    name: `自定义分组 ${idx}`,
    enabled: true,
    domains: [],
    sessionLimitMin: 15,
    dailyLimitMin: 30,
    cooldownMin: 30,
  });
  renderGroups();
  updateDiffBanner();
});

document.querySelectorAll(".tab").forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    tabBtn.classList.add("active");
    document.getElementById(`panel-${tabBtn.dataset.tab}`).classList.add("active");
  });
});

[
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
  const check = isRelaxingSettings(latestStatus.settings, candidate, latestStatus.anyGroupLocked);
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
    showToast("分组与规则已保存并生效");
  } else {
    showToast(resp?.error || "保存失败");
  }
});

btnAddCreator.addEventListener("click", async () => {
  const site = creatorSiteSelect.value;
  const raw = creatorIdInput.value.trim();
  const name = creatorNameInput.value.trim();
  const id =
    site === "youtube" ? extractYouTubeHandleFromUrl(raw) || raw : extractSpaceUidFromUrl(raw);
  if (!id && !name) {
    showToast("请输入 UP 主 UID / @handle 或名称");
    return;
  }
  const ok = await addWhitelistWithGate("creator", { site, id, name: name || id });
  if (ok) {
    creatorIdInput.value = "";
    creatorNameInput.value = "";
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
    showToast("请输入有效的视频号或链接");
    return;
  }
  const label = urlLabelInput.value.trim() || pattern;
  const ok = await addWhitelistWithGate("url", { pattern, label });
  if (ok) {
    urlInput.value = "";
    urlLabelInput.value = "";
  }
});

btnAddKw.addEventListener("click", async () => {
  const kw = kwInput.value.trim();
  if (!kw) return;
  const ok = await addWhitelistWithGate("keyword", kw);
  if (ok) kwInput.value = "";
});

btnExport.addEventListener("click", () => {
  if (!latestStatus) return;
  const blob = new Blob([JSON.stringify(latestStatus.settings, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "focusbrake-settings.json";
  a.click();
  URL.revokeObjectURL(url);
});

fileImport.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file || !latestStatus) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const check = isRelaxingSettings(latestStatus.settings, parsed, latestStatus.anyGroupLocked);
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
