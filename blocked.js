import { buildCreatorPortalLink } from "./adapters/registry.js";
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
import { formatHHMMSS, formatMMSS } from "./shared/logic.js";

const lockPillEl = document.getElementById("lock-pill");
const lockTitleEl = document.getElementById("lock-title");
const langSelect = document.getElementById("lang-select");
const countdownLabelEl = document.getElementById("countdown-label");
const countdownValueEl = document.getElementById("countdown-value");
const usageSummaryEl = document.getElementById("usage-summary");
const streakSummaryEl = document.getElementById("streak-summary");
const portalLinksEl = document.getElementById("portal-links");
const btnOptions = document.getElementById("btn-options");
const btnBack = document.getElementById("btn-back");
const btnExtend = document.getElementById("btn-extend");

const params = new URLSearchParams(location.search);
const groupId = params.get("group") || "";
const rawFromParam = params.get("from") || "";
const fromUrl = /^https?:\/\//i.test(rawFromParam) ? rawFromParam : "";

let latestStatus = null;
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
  document.title = t("blocked.pageTitle", {}, lang, custom);
  applyDomI18n(document, lang, custom);
  populateLangSelect(langSelect, langSetting, lang, custom);
}

function renderPortalLinks(settings, lang) {
  portalLinksEl.innerHTML = "";
  const items = [];

  for (const c of settings.whitelist?.creators || []) {
    const built = buildCreatorPortalLink(c);
    if (built) {
      items.push({
        label: `${pickLocalized(built.shortTag, lang)}：${built.label}`,
        href: built.href,
      });
    }
  }

  for (const item of settings.whitelist?.urls || []) {
    const pattern = typeof item === "string" ? item : item.pattern;
    const label = typeof item === "string" ? item : item.label || item.pattern;
    if (/^BV[0-9A-Za-z]+$/i.test(pattern)) {
      items.push({ label: `Bili: ${label}`, href: `https://www.bilibili.com/video/${pattern}` });
    } else if (/^yt:/i.test(pattern)) {
      items.push({ label: `YT: ${label}`, href: `https://www.youtube.com/watch?v=${pattern.slice(3)}` });
    } else if (pattern) {
      const href = /^https?:\/\//i.test(pattern) ? pattern : `https://${pattern}`;
      items.push({ label, href });
    }
  }

  if (items.length === 0) {
    const parts = settings.whitelist?.partitions || [];
    const kws = settings.whitelist?.keywords || [];
    const hints = [];
    if (parts.length > 0) hints.push(parts.join(", "));
    if (kws.length > 0) hints.push(kws.join(", "));
    const hintText =
      hints.length > 0
        ? tr("blocked.portalEmptyHint", { hints: hints.join(" / ") })
        : tr("blocked.portalNoRules");
    const emptySpan = document.createElement("span");
    emptySpan.className = "portal-empty";
    emptySpan.textContent = hintText;
    portalLinksEl.appendChild(emptySpan);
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
  const lang = currentLang();
  syncStaticI18n(lang);

  const { nowMs, state, settings, activeGroup, activeGroupState: gs, remaining, nextResetAt } = latestStatus;
  if (!activeGroup || !gs) return;

  const dailyUsedMin = (gs.dailyUsedSec / 60).toFixed(1);
  const dailyBudgetMin =
    activeGroup.dailyLimitMin + (gs.dailyBonusMin || 0) + (gs.studyRewardMinToday || 0);
  const resetStr = String(settings.resetHour).padStart(2, "0");

  usageSummaryEl.textContent = tr("blocked.usageSummary", {
    name: activeGroup.name,
    used: dailyUsedMin,
    total: dailyBudgetMin,
    hour: resetStr,
  });

  const studyHint = settings.studyRewardEnabled
    ? tr("blocked.studyHint", {
        unit: settings.studyMinutesPerReward,
        reward: settings.rewardMinutesPerUnit,
      })
    : "";
  streakSummaryEl.textContent = tr("blocked.streakSummary", {
    blocked: gs.blockedAttemptsToday || 0,
    streak: state.streakDays || 0,
    studyHint,
  });

  const extLeft = Math.max(0, settings.dailyMaxExtensions - state.extensionsUsedToday);
  btnExtend.textContent = tr("blocked.btnExtend", {
    min: settings.extendMinutes,
    left: extLeft,
  });
  btnExtend.disabled = extLeft <= 0 || gs.lockMode === "none";

  if (gs.lockMode === "cooldown") {
    lockPillEl.textContent = tr("blocked.pillCooldown", {
      name: activeGroup.name,
      limit: activeGroup.sessionLimitMin,
    });
    lockPillEl.style.background = "#fef2f2";
    lockPillEl.style.color = PALETTE.urgent;
    lockTitleEl.textContent = tr("blocked.titleCooldown");
    countdownLabelEl.textContent = tr("blocked.labelCooldown");
    countdownValueEl.textContent = formatMMSS(remaining.cooldownRemainingSec);
    countdownValueEl.style.color = PALETTE.urgent;
    btnBack.style.display = "none";
    btnExtend.style.display = "inline-block";
  } else if (gs.lockMode === "daily") {
    lockPillEl.textContent = tr("blocked.pillDaily", { name: activeGroup.name });
    lockPillEl.style.background = "#fef2f2";
    lockPillEl.style.color = PALETTE.urgent;
    lockTitleEl.textContent = tr("blocked.titleDaily");
    countdownLabelEl.textContent = tr("blocked.labelDaily", { hour: resetStr });
    countdownValueEl.textContent = formatHHMMSS(Math.max(0, Math.ceil((nextResetAt - nowMs) / 1000)));
    countdownValueEl.style.color = PALETTE.urgent;
    btnBack.style.display = "none";
    btnExtend.style.display = "inline-block";
  } else {
    const fallbackBack =
      fromUrl || (activeGroup?.domains?.[0] ? `https://${activeGroup.domains[0]}/` : "");
    lockPillEl.textContent = tr("blocked.pillUnlocked", { name: activeGroup.name });
    lockPillEl.style.background = "#ecfdf5";
    lockPillEl.style.color = PALETTE.safe;
    lockTitleEl.textContent = tr("blocked.titleUnlocked");
    countdownLabelEl.textContent = tr("blocked.labelUnlocked");
    countdownValueEl.textContent = formatMMSS(remaining.effectiveRemainingSec);
    countdownValueEl.style.color = PALETTE.safe;
    btnBack.style.display = fallbackBack ? "inline-block" : "none";
    btnExtend.style.display = "none";
  }

  renderPortalLinks(settings, lang);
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
    renderStatus();
  }
});

btnOptions.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

btnBack.addEventListener("click", () => {
  const fallbackDomain = latestStatus?.activeGroup?.domains?.[0];
  const target =
    fromUrl || (fallbackDomain ? `https://${fallbackDomain}/` : "");
  if (target) {
    location.href = target;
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

  const resp = await sendBg({ type: "REQUEST_EXTENSION", groupId: gid, challengePassed: true });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
});

async function refresh() {
  const resp = await sendBg({ type: "GET_STATUS", groupId: groupId || null });
  if (resp?.ok && resp.status) {
    latestStatus = resp.status;
    renderStatus();
  }
}

refresh();
setInterval(refresh, 1000);
