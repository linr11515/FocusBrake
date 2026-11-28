import en from "./en.js";
import ja from "./ja.js";
import ko from "./ko.js";
import zh from "./zh.js";

export const BUILTIN_LOCALES = [en, zh, ja, ko];

export const BUILTIN_LOCALE_MAP = {
  en,
  zh,
  ja,
  ko,
};

export function getBuiltinLocale(code) {
  return BUILTIN_LOCALE_MAP[code] || null;
}
