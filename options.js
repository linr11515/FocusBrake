import { ADAPTERS, getAdapterById } from "./adapters/registry.js";
import { runCalmChallenge } from "./shared/challenge.js";
import {
  DEFAULT_SETTINGS,
  PALETTE,
  SCENARIO_PRESETS,
  SITE_PRESETS,
  STUDY_PARTITION_PRESETS,
} from "./shared/constants.js";
import {
  applyDomI18n,
  exportLocaleTemplate,
  getLocalePack,
  pickLocalized,
  populateLangSelect,
  resolveLang,
  t,
  validateLocalePack,
} from "./shared/i18n.js";
import {
  aggregateHourlyStats,
  applyScenarioPreset,
  isRelaxingSettings,
  normalizeDomain,
  normalizeUrlWhitelistEntry,
  validateImportedConfig,
} from "./shared/logic.js";

const groupsContainer = document.getElementById("groups-container");
const btnAddGroup = document.getElementById("btn-add-group");
const langSelect = document.getElementById("lang-select");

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

const presetsContainer = document.getElementById("presets-container");
const btnExport = document.getElementById("btn-export");
const fileImport = document.getElementById("file-import");
const btnExportLocale = document.getElementById("btn-export-locale");
const fileImportLocale = document.getElementById("file-import-locale");
const listCustomLocales = document.getElementById("list-custom-locales");
const toastMsg = document.getElementById("toast-msg");

let latestStatus = null;
let draftGroups = [];

function currentCustomLocales() {
  return latestStatus?.settings?.customLocales || {};
}

function currentLang() {
  if (latestStatus?.lang) return latestStatus.lang;
  return resolveLang(latestStatus?.settings?.language || "auto", null, currentCustomLocales());
}

function tr(key, vars = {}) {
  return t(key, vars, currentLang(), currentCustomLocales());
}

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

function appendEmptyRow(container, text) {
  const li = document.createElement("li");
  li.className = "item-row";
  li.style.color = "#9e9e9e";
  li.textContent = text;
  container.appendChild(li);
}

function cloneGroups(groups) {
  return (groups || []).map((g) => ({
    ...g,
    domains: [...(g.domains || [])],
  }));
}

function syncLanguageDom() {
  const lang = currentLang();
  const customLocales = currentCustomLocales();
  const pack = getLocalePack(lang, customLocales);
  document.documentElement.lang = pack.meta.htmlLang || lang;
  document.title = tr("options.pageTitle");
  applyDomI18n(document, lang, customLocales);
  populateLangSelect(langSelect, latestStatus?.settings?.language || "auto", lang, customLocales);

  // Update adapter <select> options & placeholder
  const prevSite = creatorSiteSelect.value || "bilibili";
  creatorSiteSelect.innerHTML = "";
  for (const adapter of ADAPTERS) {
    const opt = document.createElement("option");
    opt.value = adapter.id;
    opt.textContent = pickLocalized(adapter.name, lang);
    creatorSiteSelect.appendChild(opt);
  }
  creatorSiteSelect.value = getAdapterById(prevSite) ? prevSite : ADAPTERS[0].id;
  syncCreatorPlaceholder();
}

function syncCreatorPlaceholder() {
  const lang = currentLang();
  const adapter = getAdapterById(creatorSiteSelect.value) || ADAPTERS[0];
  creatorIdInput.placeholder = pickLocalized(adapter.creatorPlaceholder, lang);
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
  const lang = currentLang();
  groupsContainer.innerHTML = "";
  const allPresets = [...SITE_PRESETS.video, ...SITE_PRESETS.social];

  draftGroups.forEach((g, idx) => {
    const card = document.createElement("div");
    card.className = "group-card";

    card.innerHTML = `
      <div class="group-card-head">
        <input type="checkbox" class="g-enabled" ${g.enabled !== false ? "checked" : ""} />
        <input type="text" class="group-name-in g-name" value="" />
        <button type="button" class="btn-del g-del" ${draftGroups.length <= 1 ? "disabled" : ""}></button>
      </div>
      <div class="group-num-row">
        <label><span class="lbl-session"></span><input type="number" class="g-session" min="1" max="240" value="${g.sessionLimitMin}" /></label>
        <label><span class="lbl-daily"></span><input type="number" class="g-daily" min="1" max="600" value="${g.dailyLimitMin}" /></label>
        <label><span class="lbl-cooldown"></span><input type="number" class="g-cooldown" min="1" max="240" value="${g.cooldownMin}" /></label>
      </div>
      <div class="domain-chips"></div>
      <div class="add-row">
        <input type="text" class="g-domain-in" />
        <button type="button" class="btn-secondary g-add-dom"></button>
      </div>
      <div class="preset-mini-wrap"></div>
    `;

    card.querySelector(".g-enabled").title = tr("options.enableGroupTitle");
    card.querySelector(".g-del").textContent = tr("options.deleteGroup");
    card.querySelector(".lbl-session").textContent = tr("options.sessionLabel");
    card.querySelector(".lbl-daily").textContent = tr("options.dailyLabel");
    card.querySelector(".lbl-cooldown").textContent = tr("options.cooldownLabel");
    card.querySelector(".g-domain-in").placeholder = tr("options.domainPlaceholder");
    card.querySelector(".g-add-dom").textContent = tr("options.addDomain");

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
      const emptySpan = document.createElement("span");
      emptySpan.style.fontSize = "11px";
      emptySpan.style.color = "#9e9e9e";
      emptySpan.textContent = tr("options.emptyDomains");
      chipsWrap.appendChild(emptySpan);
    } else {
      for (const dom of g.domains) {
        const chip = document.createElement("span");
        chip.className = "domain-chip";
        chip.innerHTML = `<span></span><button type="button">×</button>`;
        chip.querySelector("span").textContent = dom;
        chip.querySelector("button").title = tr("options.removeDomainTitle");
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
        showToast(tr("options.invalidDomain"));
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
      pb.textContent = `+ ${pickLocalized(p.label, lang)}`;
      pb.addEventListener("click", () => addDom(p.domain));
      presetWrap.appendChild(pb);
    }

    groupsContainer.appendChild(card);
  });
}

function updateDiffBanner() {
  if (!latestStatus) return;
  const lang = currentLang();
  const customLocales = currentCustomLocales();
  const oldS = latestStatus.settings;
  const cand = readFormCandidate();
  const changed =
    JSON.stringify({ ...cand, whitelist: undefined }) !== JSON.stringify({ ...oldS, whitelist: undefined });

  diffBanner.classList.remove("tighten", "relax");
  if (!changed) {
    diffBanner.textContent = tr("options.diffUnchanged");
    return;
  }

  const check = isRelaxingSettings(oldS, cand, latestStatus.anyGroupLocked, lang, customLocales);
  if (check.relaxing) {
    const sep = getLocalePack(lang, customLocales).meta.listSep || "; ";
    diffBanner.classList.add("relax");
    diffBanner.textContent = tr("options.diffRelax", { reasons: check.reasons.join(sep) });
  } else {
    diffBanner.classList.add("tighten");
    diffBanner.textContent = tr("options.diffTighten");
  }
}

function renderWhitelists() {
  if (!latestStatus) return;
  const lang = currentLang();
  const wl = latestStatus.settings.whitelist;

  // Creators across all built-in adapters
  listCreator.innerHTML = "";
  const creators = wl.creators || [];
  if (creators.length === 0) {
    appendEmptyRow(listCreator, tr("options.creatorEmpty"));
  } else {
    for (const c of creators) {
      const adapter = getAdapterById(c.site || "bilibili");
      const siteTag = adapter ? pickLocalized(adapter.shortTag, lang) : String(c.site || "");
      const li = document.createElement("li");
      li.className = "item-row";
      li.innerHTML = `<div class="item-meta"><strong></strong><span class="item-sub"></span></div><button type="button" class="btn-del"></button>`;
      li.querySelector("strong").textContent = `[${siteTag}] ${c.name || c.id}`;
      li.querySelector(".item-sub").textContent = c.id ? `ID: ${c.id}` : "";
      li.querySelector(".btn-del").textContent = tr("common.remove");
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

  // Bilibili Partitions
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
    appendEmptyRow(listPartition, tr("options.partEmpty"));
  } else {
    for (const p of wl.partitions) {
      const li = document.createElement("li");
      li.className = "item-row";
      li.innerHTML = `<div class="item-meta"><strong></strong></div><button type="button" class="btn-del"></button>`;
      li.querySelector("strong").textContent = p;
      li.querySelector(".btn-del").textContent = tr("common.remove");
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
    appendEmptyRow(listUrl, tr("options.urlEmpty"));
  } else {
    for (const item of wl.urls) {
      const pattern = typeof item === "string" ? item : item.pattern;
      const label = typeof item === "string" ? item : item.label || item.pattern;
      const li = document.createElement("li");
      li.className = "item-row";
      li.innerHTML = `<div class="item-meta"><strong></strong><span class="item-sub"></span></div><button type="button" class="btn-del"></button>`;
      li.querySelector("strong").textContent = label;
      li.querySelector(".item-sub").textContent = pattern !== label ? pattern : "";
      li.querySelector(".btn-del").textContent = tr("common.remove");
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
    appendEmptyRow(listKeyword, tr("options.kwEmpty"));
  } else {
    for (const k of kws) {
      const li = document.createElement("li");
      li.className = "item-row";
      li.innerHTML = `<div class="item-meta"><strong></strong></div><button type="button" class="btn-del"></button>`;
      li.querySelector("strong").textContent = k;
      li.querySelector(".btn-del").textContent = tr("common.remove");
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

function renderPresets() {
  if (!presetsContainer) return;
  const lang = currentLang();
  presetsContainer.innerHTML = "";

  for (const preset of SCENARIO_PRESETS) {
    const card = document.createElement("div");
    card.className = "preset-card";
    const allDomains = preset.groups.flatMap((g) => g.domains);

    card.innerHTML = `
      <div>
        <div class="preset-card-head">
          <span class="preset-card-title"></span>
          <span class="preset-badge"></span>
        </div>
        <p class="preset-card-desc" style="margin-top:6px;"></p>
        <div class="preset-card-domains" style="margin-top:8px;"></div>
      </div>
      <button type="button" class="btn-secondary preset-apply-btn" style="width:100%;"></button>
    `;

    card.querySelector(".preset-card-title").textContent = pickLocalized(preset.name, lang);
    card.querySelector(".preset-badge").textContent = pickLocalized(preset.badge, lang);
    card.querySelector(".preset-card-desc").textContent = pickLocalized(preset.desc, lang);

    const domWrap = card.querySelector(".preset-card-domains");
    for (const dom of allDomains) {
      const tag = document.createElement("span");
      tag.className = "preset-dom-tag";
      tag.textContent = dom;
      domWrap.appendChild(tag);
    }

    const applyBtn = card.querySelector(".preset-apply-btn");
    applyBtn.textContent = tr("options.presetApplyBtn");
    applyBtn.addEventListener("click", async () => {
      if (!latestStatus) return;
      const customLocales = currentCustomLocales();
      const candidate = applyScenarioPreset(latestStatus.settings, preset.id, lang, customLocales);
      if (!candidate) return;
      const check = isRelaxingSettings(
        latestStatus.settings,
        candidate,
        latestStatus.anyGroupLocked,
        lang,
        customLocales
      );
      let challengePassed = false;
      if (check.relaxing) {
        challengePassed = await runCalmChallenge({
          lang,
          customLocales,
          title: tr("options.relaxModalTitle"),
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
        showToast(tr("options.presetApplied", { name: pickLocalized(preset.name, lang) }));
      } else {
        showToast(resp?.error || tr("options.saveFail"));
      }
    });

    presetsContainer.appendChild(card);
  }
}

function renderCustomLocales() {
  if (!listCustomLocales || !latestStatus) return;
  const customLocales = currentCustomLocales();
  const entries = Object.entries(customLocales);
  const activeCode = currentLang();
  listCustomLocales.innerHTML = "";

  if (entries.length === 0) {
    appendEmptyRow(listCustomLocales, tr("options.langCustomEmpty"));
    return;
  }

  for (const [code, pack] of entries) {
    const li = document.createElement("li");
    li.className = "item-row";
    li.innerHTML = `
      <div class="item-meta">
        <strong></strong>
        <span class="locale-badge"></span>
        <span class="item-sub"></span>
      </div>
      <div class="locale-actions"></div>
    `;
    li.querySelector("strong").textContent = `${pack.meta?.name || code} (${code})`;
    li.querySelector(".locale-badge").textContent = tr("options.langCustomBadge");
    if (typeof pack.coverage === "number") {
      li.querySelector(".item-sub").textContent = tr("options.langCoverage", { pct: pack.coverage });
    }

    const actions = li.querySelector(".locale-actions");
    if (activeCode === code) {
      const pill = document.createElement("span");
      pill.className = "locale-active-pill";
      pill.textContent = tr("options.langActivePill");
      actions.appendChild(pill);
    } else {
      const useBtn = document.createElement("button");
      useBtn.type = "button";
      useBtn.className = "btn-secondary";
      useBtn.textContent = tr("options.langActivateBtn");
      useBtn.addEventListener("click", async () => {
        const resp = await sendBg({
          type: "UPDATE_SETTINGS",
          settings: { ...latestStatus.settings, language: code },
          challengePassed: false,
        });
        if (resp?.ok && resp.status) {
          latestStatus = resp.status;
          renderAll();
        }
      });
      actions.appendChild(useBtn);
    }

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-del";
    delBtn.textContent = tr("common.remove");
    delBtn.addEventListener("click", async () => {
      const nextCustom = { ...currentCustomLocales() };
      delete nextCustom[code];
      const nextLangSetting =
        latestStatus.settings.language === code ? "auto" : latestStatus.settings.language;
      const resp = await sendBg({
        type: "UPDATE_SETTINGS",
        settings: {
          ...latestStatus.settings,
          language: nextLangSetting,
          customLocales: nextCustom,
        },
        challengePassed: false,
      });
      if (resp?.ok && resp.status) {
        latestStatus = resp.status;
        renderAll();
        showToast(tr("options.langRemovedToast", { code }));
      }
    });
    actions.appendChild(delBtn);

    listCustomLocales.appendChild(li);
  }
}

function renderLockPill() {
  if (!latestStatus) return;
  const lockedNames = (latestStatus.groupSummaries || [])
    .filter((s) => s.groupState.lockMode !== "none")
    .map((s) => s.groupConfig.name);
  if (lockedNames.length > 0) {
    lockPill.textContent = tr("options.lockActive", { names: lockedNames.join(", ") });
    lockPill.style.background = "#fef2f2";
    lockPill.style.color = PALETTE.urgent;
  } else {
    lockPill.textContent = tr("options.lockAllNormal");
    lockPill.style.background = "#eff6ff";
    lockPill.style.color = PALETTE.primary;
  }
}

function renderAnalytics() {
  if (!latestStatus) return;
  const { state, settings, nowMs } = latestStatus;
  const agg = aggregateHourlyStats(state, settings, nowMs, 7);
  const hasAnyActivity =
    agg.usageMinByHour.some((v) => v > 0) || agg.blockedByHour.some((v) => v > 0);

  analyticsSubtitle.textContent = hasAnyActivity
    ? tr("options.analyticsSubtitle", {
        start: String(agg.peakHour).padStart(2, "0"),
        end: String((agg.peakHour + 1) % 24).padStart(2, "0"),
      })
    : tr("options.analyticsSubtitleEmpty");

  analyticsKpis.innerHTML = "";
  const kpiTexts = [
    tr("options.kpiStreak", { n: state.streakDays || 0, best: state.bestStreakDays || 0 }),
    tr("options.kpiBlocked", { n: agg.totalBlocked }),
    tr("options.kpiIntent", { n: agg.totalIntentSaved }),
    tr("options.kpiStudy", { n: agg.totalStudyMin }),
  ];
  for (const text of kpiTexts) {
    const span = document.createElement("span");
    span.className = "kpi-pill";
    span.textContent = text;
    analyticsKpis.appendChild(span);
  }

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

    bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="3" fill="${fill}" opacity="0.9"><title>${String(h).padStart(2, "0")}:00 ${mins}m · ${blk} blocked</title></rect>`;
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
  syncLanguageDom();
  renderGroups();
  renderLockPill();
  renderWhitelists();
  renderPresets();
  renderCustomLocales();
  renderAnalytics();
  updateDiffBanner();
}

async function addWhitelistWithGate(kind, item) {
  const lang = currentLang();
  const customLocales = currentCustomLocales();
  let challengePassed = false;
  if (latestStatus?.anyGroupLocked) {
    challengePassed = await runCalmChallenge({
      lang,
      customLocales,
      title: tr("popup.wlGateTitle"),
      reasons: [tr("popup.wlGateReason")],
      seconds: latestStatus.settings.challengeSeconds,
    });
    if (!challengePassed) return false;
  }

  const resp = await sendBg({ type: "ADD_WHITELIST", kind, item, challengePassed });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderAll();
    showToast(tr("options.wlAddedToast"));
    return true;
  }
  if (resp?.error) {
    showToast(resp.error);
  }
  return false;
}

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
    fillFormFromSettings(latestStatus.settings);
    renderAll();
  }
});

creatorSiteSelect.addEventListener("change", syncCreatorPlaceholder);

btnAddGroup.addEventListener("click", () => {
  const idx = draftGroups.length + 1;
  draftGroups.push({
    id: `custom_${Date.now().toString(36)}`,
    name: tr("options.customGroupDefault", { idx }),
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
    document.querySelectorAll(".tab").forEach((tEl) => tEl.classList.remove("active"));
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
  const lang = currentLang();
  const customLocales = currentCustomLocales();
  const candidate = readFormCandidate();
  const check = isRelaxingSettings(
    latestStatus.settings,
    candidate,
    latestStatus.anyGroupLocked,
    lang,
    customLocales
  );
  let challengePassed = false;

  if (check.relaxing) {
    challengePassed = await runCalmChallenge({
      lang,
      customLocales,
      title: tr("options.relaxModalTitle"),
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
    showToast(tr("options.saveSuccess"));
  } else {
    showToast(resp?.error || tr("options.saveFail"));
  }
});

btnAddCreator.addEventListener("click", async () => {
  const site = creatorSiteSelect.value;
  const adapter = getAdapterById(site);
  const raw = creatorIdInput.value.trim();
  const name = creatorNameInput.value.trim();
  const normalized =
    adapter && typeof adapter.normalizeCreatorId === "function" ? adapter.normalizeCreatorId(raw) : raw;
  const id = normalized || raw;
  if (!id && !name) {
    showToast(tr("options.creatorInvalid"));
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
    showToast(tr("options.urlInvalid"));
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
  const payload = {
    schemaVersion: "1.5.0",
    exportedAt: new Date().toISOString(),
    settings: latestStatus.settings,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "focusbrake-settings-v1.5.0.json";
  a.click();
  URL.revokeObjectURL(url);
});

fileImport.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file || !latestStatus) return;
  const lang = currentLang();
  const customLocales = currentCustomLocales();
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const validated = validateImportedConfig(parsed, lang, customLocales);
    if (!validated.ok) {
      showToast(validated.error || tr("options.importFail"));
      fileImport.value = "";
      return;
    }

    const check = isRelaxingSettings(
      latestStatus.settings,
      validated.settings,
      latestStatus.anyGroupLocked,
      lang,
      customLocales
    );
    let challengePassed = false;
    if (check.relaxing) {
      challengePassed = await runCalmChallenge({
        lang,
        customLocales,
        title: tr("options.importModalTitle"),
        reasons: check.reasons,
        seconds: latestStatus.settings.challengeSeconds,
      });
      if (!challengePassed) {
        fileImport.value = "";
        return;
      }
    }
    const resp = await sendBg({
      type: "UPDATE_SETTINGS",
      settings: validated.settings,
      challengePassed,
    });
    if (resp?.ok && resp.status) {
      latestStatus = resp.status;
      fillFormFromSettings(latestStatus.settings);
      renderAll();
      showToast(tr("options.importSuccess"));
    } else {
      showToast(resp?.error || tr("options.importFail"));
    }
  } catch {
    showToast(tr("options.importInvalidJson"));
  } finally {
    fileImport.value = "";
  }
});

btnExportLocale.addEventListener("click", () => {
  const lang = currentLang();
  const payload = exportLocaleTemplate(lang, currentCustomLocales());
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `focusbrake-locale-template-${lang}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

fileImportLocale.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file || !latestStatus) return;
  const lang = currentLang();
  const customLocales = currentCustomLocales();
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const validated = validateLocalePack(parsed, lang, customLocales);
    if (!validated.ok || !validated.pack) {
      showToast(validated.error || tr("options.importFail"));
      return;
    }
    const code = validated.pack.meta.code;
    const nextCustom = {
      ...customLocales,
      [code]: validated.pack,
    };
    const resp = await sendBg({
      type: "UPDATE_SETTINGS",
      settings: {
        ...latestStatus.settings,
        language: code,
        customLocales: nextCustom,
      },
      challengePassed: false,
    });
    if (resp?.ok && resp.status) {
      latestStatus = resp.status;
      renderAll();
      showToast(
        tr("options.langImportSuccess", {
          name: validated.pack.meta.name,
          code,
          pct: validated.coverage ?? validated.pack.coverage ?? 100,
        })
      );
    } else {
      showToast(resp?.error || tr("options.importFail"));
    }
  } catch {
    showToast(tr("options.importInvalidJson"));
  } finally {
    fileImportLocale.value = "";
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
    syncLanguageDom();
    fillFormFromSettings(latestStatus.settings);
    renderAll();
  }
}

init();
