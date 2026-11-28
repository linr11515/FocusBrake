import { DEFAULT_SETTINGS } from "./constants.js";
import { createInitialState, ensureDayConsistency } from "./logic.js";

const SETTINGS_KEY = "bilibrake_settings";
const STATE_KEY = "bilibrake_state";
const CAPSULE_POS_KEY = "bilibrake_capsule_pos_v2";

export function mergeSettings(raw) {
  const s = raw || {};
  const wl = s.whitelist || {};
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    whitelist: {
      upIds: Array.isArray(wl.upIds) ? wl.upIds : [],
      partitions: Array.isArray(wl.partitions) ? wl.partitions : [],
      urls: Array.isArray(wl.urls) ? wl.urls : [],
    },
  };
}

export async function loadSettings() {
  const res = await chrome.storage.local.get(SETTINGS_KEY);
  return mergeSettings(res[SETTINGS_KEY]);
}

export async function saveSettings(settings) {
  const merged = mergeSettings(settings);
  await chrome.storage.local.set({ [SETTINGS_KEY]: merged });
  return merged;
}

export async function loadState(settings, nowMs = Date.now()) {
  const res = await chrome.storage.local.get(STATE_KEY);
  const raw = res[STATE_KEY];
  if (!raw) {
    const init = createInitialState(nowMs, settings.resetHour);
    await chrome.storage.local.set({ [STATE_KEY]: init });
    return init;
  }
  const consistent = ensureDayConsistency(raw, settings, nowMs);
  await chrome.storage.local.set({ [STATE_KEY]: consistent });
  return consistent;
}

export async function saveState(state) {
  await chrome.storage.local.set({ [STATE_KEY]: state });
  return state;
}

export async function loadCapsulePos() {
  const res = await chrome.storage.local.get(CAPSULE_POS_KEY);
  return res[CAPSULE_POS_KEY] || null;
}
