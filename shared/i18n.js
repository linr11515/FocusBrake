import { BUILTIN_LOCALES, BUILTIN_LOCALE_MAP, getBuiltinLocale } from "../locales/registry.js";

const BASE_LOCALE = BUILTIN_LOCALE_MAP.en;
const LANG_CODE_REGEX = /^[a-z]{2,8}(?:-[a-z0-9]{2,8})?$/i;

export const CHALLENGE_SENTENCES = Object.fromEntries(
  BUILTIN_LOCALES.map((loc) => [loc.meta.code, loc.meta.challengeSentence])
);

export const MESSAGES = Object.fromEntries(
  BUILTIN_LOCALES.map((loc) => [loc.meta.code, loc.messages])
);

export function isValidLangCode(code) {
  return typeof code === "string" && LANG_CODE_REGEX.test(code.trim()) && code.trim().toLowerCase() !== "auto";
}

export function getAvailableLocales(customLocales = {}) {
  const list = BUILTIN_LOCALES.map((loc) => ({
    code: loc.meta.code,
    name: loc.meta.name,
    isCustom: false,
  }));
  if (customLocales && typeof customLocales === "object") {
    for (const [code, pack] of Object.entries(customLocales)) {
      if (!pack?.meta?.name || BUILTIN_LOCALE_MAP[code]) continue;
      list.push({
        code,
        name: pack.meta.name,
        isCustom: true,
        coverage: pack.coverage ?? null,
      });
    }
  }
  return list;
}

export function resolveLang(langSetting = "auto", browserLangOverride = null, customLocales = {}) {
  const customMap = customLocales && typeof customLocales === "object" ? customLocales : {};
  const clean = String(langSetting || "auto").trim().toLowerCase();

  if (clean && clean !== "auto") {
    if (BUILTIN_LOCALE_MAP[clean] || customMap[clean]) return clean;
    const prefix = clean.split("-")[0];
    if (BUILTIN_LOCALE_MAP[prefix] || customMap[prefix]) return prefix;
  }

  let nav = browserLangOverride;
  if (!nav) {
    try {
      nav =
        (typeof chrome !== "undefined" && chrome?.i18n?.getUILanguage?.()) ||
        (typeof navigator !== "undefined" && navigator?.language) ||
        "en";
    } catch {
      nav = "en";
    }
  }

  const navLower = String(nav || "en").trim().toLowerCase();
  if (BUILTIN_LOCALE_MAP[navLower] || customMap[navLower]) return navLower;
  const navPrefix = navLower.split("-")[0];
  if (BUILTIN_LOCALE_MAP[navPrefix] || customMap[navPrefix]) return navPrefix;
  if (navLower.startsWith("zh")) return "zh";
  if (navLower.startsWith("ja")) return "ja";
  if (navLower.startsWith("ko")) return "ko";
  return "en";
}

export function getLocalePack(lang = "en", customLocales = {}) {
  const clean = String(lang || "en").trim().toLowerCase();
  const customPack =
    customLocales && typeof customLocales === "object" ? customLocales[clean] : null;
  const target = customPack || getBuiltinLocale(clean) || BASE_LOCALE;
  if (target === BASE_LOCALE) return BASE_LOCALE;

  return {
    meta: {
      ...BASE_LOCALE.meta,
      ...(target.meta || {}),
    },
    messages: {
      ...BASE_LOCALE.messages,
      ...(target.messages || {}),
    },
    content: {
      ...BASE_LOCALE.content,
      ...(target.content || {}),
    },
  };
}

export function getContentMessages(lang = "en", customLocales = {}) {
  return getLocalePack(lang, customLocales).content;
}

export function t(key, vars = {}, lang = "en", customLocales = {}) {
  const pack = getLocalePack(lang, customLocales);
  let template = pack.messages[key] ?? BASE_LOCALE.messages[key] ?? key;
  if (vars && typeof vars === "object") {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}

export function pickLocalized(val, lang = "en") {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    const clean = String(lang || "en").toLowerCase();
    const prefix = clean.split("-")[0];
    return val[clean] ?? val[prefix] ?? val.en ?? val.zh ?? Object.values(val)[0] ?? "";
  }
  return String(val ?? "");
}

export function getChallengeSentence(lang = "en", customLocales = {}) {
  return getLocalePack(lang, customLocales).meta.challengeSentence || BASE_LOCALE.meta.challengeSentence;
}

export function applyDomI18n(root, lang = "en", customLocales = {}) {
  if (!root) return;
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = t(key, {}, lang, customLocales);
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (key) el.setAttribute("placeholder", t(key, {}, lang, customLocales));
  });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const key = el.getAttribute("data-i18n-title");
    if (key) el.setAttribute("title", t(key, {}, lang, customLocales));
  });
}

export function populateLangSelect(selectEl, langSetting = "auto", resolvedLang = "en", customLocales = {}) {
  if (!selectEl) return;
  const available = getAvailableLocales(customLocales);
  selectEl.innerHTML = "";

  const autoOpt = document.createElement("option");
  autoOpt.value = "auto";
  autoOpt.textContent = t("common.langAuto", {}, resolvedLang, customLocales);
  selectEl.appendChild(autoOpt);

  for (const loc of available) {
    const opt = document.createElement("option");
    opt.value = loc.code;
    opt.textContent = loc.isCustom ? `${loc.name} (${loc.code})` : loc.name;
    selectEl.appendChild(opt);
  }

  const wanted = String(langSetting || "auto").toLowerCase();
  const hasWanted = wanted === "auto" || available.some((l) => l.code === wanted);
  selectEl.value = hasWanted ? wanted : "auto";
  selectEl.title = t("common.langSelectTitle", {}, resolvedLang, customLocales);
}

/**
 * Validates and normalizes an imported custom/community language pack JSON.
 * Supports partial translations by falling back to English (`locales/en.js`) at runtime.
 */
export function validateLocalePack(raw, uiLang = "en", customLocales = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: t("err.localeInvalid", {}, uiLang, customLocales) };
  }

  const rawMeta = raw.meta && typeof raw.meta === "object" ? raw.meta : {};
  const code = String(rawMeta.code || raw.code || "").trim().toLowerCase();
  const name = String(rawMeta.name || raw.name || "").trim().slice(0, 40);

  if (!isValidLangCode(code) || !name) {
    return { ok: false, error: t("err.localeInvalid", {}, uiLang, customLocales) };
  }
  if (BUILTIN_LOCALE_MAP[code]) {
    return {
      ok: false,
      error: t("err.localeBuiltinConflict", { code }, uiLang, customLocales),
    };
  }

  const rawMessages = raw.messages && typeof raw.messages === "object" ? raw.messages : null;
  const rawContent = raw.content && typeof raw.content === "object" ? raw.content : null;
  if (!rawMessages && !rawContent) {
    return { ok: false, error: t("err.localeInvalid", {}, uiLang, customLocales) };
  }

  const cleanMessages = {};
  if (rawMessages) {
    for (const [k, v] of Object.entries(rawMessages)) {
      if (typeof k === "string" && typeof v === "string" && v.length > 0) {
        cleanMessages[k] = v;
      }
    }
  }

  const cleanContent = {};
  if (rawContent) {
    for (const [k, v] of Object.entries(rawContent)) {
      if (typeof k === "string" && typeof v === "string" && v.length > 0) {
        cleanContent[k] = v;
      }
    }
  }

  const totalMsgKeys = Object.keys(BASE_LOCALE.messages).length;
  const totalContentKeys = Object.keys(BASE_LOCALE.content).length;
  const coveredMsg = Object.keys(BASE_LOCALE.messages).filter((k) => cleanMessages[k]).length;
  const coveredContent = Object.keys(BASE_LOCALE.content).filter((k) => cleanContent[k]).length;
  const totalKeys = totalMsgKeys + totalContentKeys;
  const coverage = Math.round(((coveredMsg + coveredContent) / Math.max(1, totalKeys)) * 100);

  if (coveredMsg + coveredContent === 0 && Object.keys(cleanMessages).length === 0) {
    return { ok: false, error: t("err.localeInvalid", {}, uiLang, customLocales) };
  }

  const pack = {
    meta: {
      code,
      name,
      htmlLang: String(rawMeta.htmlLang || code).trim().slice(0, 16) || code,
      badgeCooldown: String(rawMeta.badgeCooldown || BASE_LOCALE.meta.badgeCooldown).trim().slice(0, 4) || "OFF",
      badgeWhitelist: String(rawMeta.badgeWhitelist || BASE_LOCALE.meta.badgeWhitelist).trim().slice(0, 4) || "WL",
      listSep: String(rawMeta.listSep || BASE_LOCALE.meta.listSep),
      challengeSentence:
        String(rawMeta.challengeSentence || "").trim() || BASE_LOCALE.meta.challengeSentence,
    },
    coverage,
    messages: cleanMessages,
    content: cleanContent,
  };

  return { ok: true, pack, coverage };
}

/**
 * Exports a clean shareable language pack JSON template from any active built-in or custom locale.
 */
export function exportLocaleTemplate(lang = "en", customLocales = {}) {
  const pack = getLocalePack(lang, customLocales);
  return {
    schemaVersion: "1.5.0",
    type: "focusbrake-locale",
    meta: { ...pack.meta },
    messages: { ...pack.messages },
    content: { ...pack.content },
  };
}
