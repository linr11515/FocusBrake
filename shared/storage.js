import { DEFAULT_GROUP_NAMES, DEFAULT_GROUPS, DEFAULT_SETTINGS } from "./constants.js";
import { isValidLangCode, pickLocalized, resolveLang, validateLocalePack } from "./i18n.js";
import { createInitialState, ensureDayConsistency, normalizeDomain } from "./logic.js";

const SETTINGS_KEY = "focusbrake_settings";
const STATE_KEY = "focusbrake_state";
const CAPSULE_POS_KEY = "focusbrake_capsule_pos_v2";

function cloneDefaultGroups(lang = "en") {
  return DEFAULT_GROUPS.map((g) => ({
    ...g,
    name: pickLocalized(DEFAULT_GROUP_NAMES[g.id], lang) || g.name,
    domains: [...g.domains],
  }));
}

export function normalizeLanguageSetting(val) {
  const s = String(val || "auto").trim().toLowerCase();
  if (s === "auto") return "auto";
  return isValidLangCode(s) ? s : "auto";
}

export function sanitizeCustomLocales(rawMap) {
  const out = {};
  if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return out;
  for (const [code, pack] of Object.entries(rawMap)) {
    const res = validateLocalePack({ ...pack, meta: { ...(pack?.meta || {}), code: pack?.meta?.code || code } });
    if (res.ok && res.pack) {
      out[res.pack.meta.code] = res.pack;
    }
  }
  return out;
}

export function mergeSettings(raw) {
  const s = raw || {};
  const wl = s.whitelist || {};

  let creators = Array.isArray(wl.creators) ? wl.creators : [];
  if (creators.length === 0 && Array.isArray(wl.upIds) && wl.upIds.length > 0) {
    creators = wl.upIds.map((u) => ({
      site: "bilibili",
      id: String(u.uid || "").trim(),
      name: String(u.name || "").trim(),
    }));
  }

  const normalizedLang = normalizeLanguageSetting(s.language);
  const sanitizedCustom = sanitizeCustomLocales(s.customLocales);
  const resolvedLang = resolveLang(normalizedLang, null, sanitizedCustom);

  const groups =
    Array.isArray(s.groups) && s.groups.length > 0
      ? s.groups.map((g, idx) => ({
          id: String(g?.id || `group_${idx + 1}`),
          name: String(g?.name || `Group ${idx + 1}`),
          enabled: g?.enabled !== false,
          domains: Array.from(
            new Set((Array.isArray(g?.domains) ? g.domains : []).map(normalizeDomain).filter(Boolean))
          ),
          sessionLimitMin: Math.max(1, Number(g?.sessionLimitMin) || 15),
          dailyLimitMin: Math.max(1, Number(g?.dailyLimitMin) || 45),
          cooldownMin: Math.max(1, Number(g?.cooldownMin) || 30),
        }))
      : cloneDefaultGroups(resolvedLang);

  return {
    ...DEFAULT_SETTINGS,
    ...s,
    language: normalizedLang,
    customLocales: sanitizedCustom,
    groups,
    whitelist: {
      creators,
      partitions: Array.isArray(wl.partitions) ? wl.partitions : [],
      urls: Array.isArray(wl.urls) ? wl.urls : [],
      keywords: Array.isArray(wl.keywords) ? wl.keywords : [],
    },
  };
}

export async function loadSettings() {
  try {
    const res = await chrome.storage.local.get(SETTINGS_KEY);
    return mergeSettings(res?.[SETTINGS_KEY]);
  } catch {
    return mergeSettings({});
  }
}

export async function saveSettings(settings) {
  const merged = mergeSettings(settings);
  await chrome.storage.local.set({ [SETTINGS_KEY]: merged });
  return merged;
}

export async function loadState(settings, nowMs = Date.now()) {
  try {
    const res = await chrome.storage.local.get(STATE_KEY);
    const raw = res?.[STATE_KEY];
    if (!raw || typeof raw !== "object") {
      const init = createInitialState(nowMs, settings);
      await chrome.storage.local.set({ [STATE_KEY]: init });
      return init;
    }
    const consistent = ensureDayConsistency(raw, settings, nowMs);
    await chrome.storage.local.set({ [STATE_KEY]: consistent });
    return consistent;
  } catch {
    const init = createInitialState(nowMs, settings);
    try {
      await chrome.storage.local.set({ [STATE_KEY]: init });
    } catch {
      // Ignore write error on recovery
    }
    return init;
  }
}

export async function saveState(state) {
  await chrome.storage.local.set({ [STATE_KEY]: state });
  return state;
}

export async function loadCapsulePos() {
  const res = await chrome.storage.local.get(CAPSULE_POS_KEY);
  return res[CAPSULE_POS_KEY] || null;
}
