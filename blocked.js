import { buildCreatorPortalLink } from "./adapters/registry.js";
import { runCalmChallenge } from "./shared/challenge.js";
import { PALETTE } from "./shared/constants.js";
import { applyDomI18n, pickLocalized, resolveLang, t } from "./shared/i18n.js";
import { formatHHMMSS, formatMMSS } from "./shared/logic.js";

const lockPillEl = document.getElementById("lock-pill");
const lockTitleEl = document.getElementById("lock-title");
const btnLangToggle = document.getElementById("btn-lang-toggle");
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
const fromUrl = params.get("from") || "https://www.bilibili.com";

let latestStatus = null;
let lastRenderedLang = "";

function currentLang() {
  if (latestStatus?.lang) return latestStatus.lang;
  return resolveLang(latestStatus?.settings?.language || "auto");
}

function sendBg(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => {
      resolve(resp || { ok: false });
    });
  });
}

function syncStaticI18n(lang) {
  if (lastRenderedLang === lang) return;
  lastRenderedLang = lang;
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = t("blocked.pageTitle", {}, lang);
  applyDomI18n(document, lang);
  btnLangToggle.textContent = t("common.langToggle", {}, lang);
  btnLangToggle.title = t("common.langToggleTitle", {}, lang);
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
        ? t("blocked.portalEmptyHint", { hints: hints.join(" / ") }, lang)
        : t("blocked.portalNoRules", {}, lang);
    portalLinksEl.innerHTML = `<span class="portal-empty">${hintText}</span>`;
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

  usageSummaryEl.textContent = t(
    "blocked.usageSummary",
    { name: activeGroup.name, used: dailyUsedMin, total: dailyBudgetMin, hour: resetStr },
    lang
  );

  const studyHint = settings.studyRewardEnabled
    ? t(
        "blocked.studyHint",
        { unit: settings.studyMinutesPerReward, reward: settings.rewardMinutesPerUnit },
        lang
      )
    : "";
  streakSummaryEl.textContent = t(
    "blocked.streakSummary",
    {
      blocked: gs.blockedAttemptsToday || 0,
      streak: state.streakDays || 0,
      studyHint,
    },
    lang
  );

  const extLeft = Math.max(0, settings.dailyMaxExtensions - state.extensionsUsedToday);
  btnExtend.textContent = t(
    "blocked.btnExtend",
    { min: settings.extendMinutes, left: extLeft },
    lang
  );
  btnExtend.disabled = extLeft <= 0 || gs.lockMode === "none";

  if (gs.lockMode === "cooldown") {
    lockPillEl.textContent = t(
      "blocked.pillCooldown",
      { name: activeGroup.name, limit: activeGroup.sessionLimitMin },
      lang
    );
    lockPillEl.style.background = "#fef2f2";
    lockPillEl.style.color = PALETTE.urgent;
    lockTitleEl.textContent = t("blocked.titleCooldown", {}, lang);
    countdownLabelEl.textContent = t("blocked.labelCooldown", {}, lang);
    countdownValueEl.textContent = formatMMSS(remaining.cooldownRemainingSec);
    countdownValueEl.style.color = PALETTE.urgent;
    btnBack.style.display = "none";
    btnExtend.style.display = "inline-block";
  } else if (gs.lockMode === "daily") {
    lockPillEl.textContent = t("blocked.pillDaily", { name: activeGroup.name }, lang);
    lockPillEl.style.background = "#fef2f2";
    lockPillEl.style.color = PALETTE.urgent;
    lockTitleEl.textContent = t("blocked.titleDaily", {}, lang);
    countdownLabelEl.textContent = t("blocked.labelDaily", { hour: resetStr }, lang);
    countdownValueEl.textContent = formatHHMMSS(Math.max(0, Math.ceil((nextResetAt - nowMs) / 1000)));
    countdownValueEl.style.color = PALETTE.urgent;
    btnBack.style.display = "none";
    btnExtend.style.display = "inline-block";
  } else {
    lockPillEl.textContent = t("blocked.pillUnlocked", { name: activeGroup.name }, lang);
    lockPillEl.style.background = "#ecfdf5";
    lockPillEl.style.color = PALETTE.safe;
    lockTitleEl.textContent = t("blocked.titleUnlocked", {}, lang);
    countdownLabelEl.textContent = t("blocked.labelUnlocked", {}, lang);
    countdownValueEl.textContent = formatMMSS(remaining.effectiveRemainingSec);
    countdownValueEl.style.color = PALETTE.safe;
    btnBack.style.display = "inline-block";
    btnExtend.style.display = "none";
  }

  renderPortalLinks(settings, lang);
}

btnLangToggle.addEventListener("click", async () => {
  if (!latestStatus?.settings) return;
  const nextLang = currentLang() === "zh" ? "en" : "zh";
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
  location.href = /^https?:\/\//i.test(fromUrl) ? fromUrl : "https://www.bilibili.com";
});

btnExtend.addEventListener("click", async () => {
  if (!latestStatus?.activeGroup) return;
  const lang = currentLang();
  const gid = latestStatus.activeGroup.id;
  const ok = await runCalmChallenge({
    lang,
    title: t(
      "popup.extendModalTitle",
      { name: latestStatus.activeGroup.name, min: latestStatus.settings.extendMinutes },
      lang
    ),
    reasons: [
      t("popup.extendModalReason", { max: latestStatus.settings.dailyMaxExtensions }, lang),
    ],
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
