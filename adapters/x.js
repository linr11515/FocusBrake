import { hostMatches } from "./helpers.js";

const RESERVED_PATHS = new Set([
  "",
  "home",
  "explore",
  "search",
  "notifications",
  "messages",
  "settings",
  "i",
  "compose",
  "login",
  "signup",
  "intent",
  "hashtag",
  "index.html",
]);

export default {
  id: "x",
  name: { en: "X / Twitter", zh: "X / Twitter", ja: "X / Twitter", ko: "X / Twitter" },
  shortTag: { en: "X", zh: "X", ja: "X", ko: "X" },
  domains: ["x.com", "twitter.com"],
  creatorLabel: { en: "Account", zh: "账号", ja: "アカウント", ko: "계정" },
  creatorPlaceholder: {
    en: "Account URL or @handle (e.g. @karpathy)",
    zh: "主页链接或 @handle（如 @karpathy）",
    ja: "アカウントURL または @handle（例：@karpathy）",
    ko: "계정 URL 또는 @handle (예: @karpathy)",
  },
  whitelistReasonKey: "wl.creatorX",
  searchTemplate: "https://x.com/search?q={q}",
  homeRootUrl: "https://x.com/",
  homePaths: ["/", "", "/index.html", "/home", "/explore"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "x.com") && !hostMatches(u.hostname, "twitter.com")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return p === "/" || p === "/index.html" || p === "/home" || p === "/explore";
  },

  extractFromUrl(u) {
    const seg = (u.pathname || "/").replace(/^\/+/, "").split("/")[0] || "";
    const lowerSeg = seg.toLowerCase();
    const creatorId =
      seg && !RESERVED_PATHS.has(lowerSeg) && /^[A-Za-z0-9_]{1,20}$/.test(seg)
        ? `@${lowerSeg}`
        : "";
    return {
      creatorId,
      isWhitelistable: Boolean(creatorId),
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const urlMatch = trimmed.match(/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,20})/i);
    if (urlMatch && !RESERVED_PATHS.has(urlMatch[1].toLowerCase())) {
      return `@${urlMatch[1].toLowerCase()}`;
    }
    const clean = trimmed.replace(/^@/, "");
    if (/^[A-Za-z0-9_]{1,20}$/.test(clean) && !RESERVED_PATHS.has(clean.toLowerCase())) {
      return `@${clean.toLowerCase()}`;
    }
    return "";
  },

  matchCreator(pageMeta, rule) {
    let urlHandle = "";
    try {
      urlHandle = pageMeta.url ? this.extractFromUrl(new URL(pageMeta.url)).creatorId : "";
    } catch {
      urlHandle = "";
    }
    const pageHandle = String(pageMeta.creatorId || urlHandle || "").trim().toLowerCase();
    const pageName = String(pageMeta.creatorName || "").trim().toLowerCase();
    const cid = this.normalizeCreatorId(rule?.id || "") || String(rule?.id || "").trim().toLowerCase();
    const cname = String(rule?.name || "").trim().toLowerCase();
    if (cid && pageHandle && cid === pageHandle) return true;
    if (!cid && cname && pageName && cname === pageName) return true;
    return false;
  },

  buildCreatorUrl(id) {
    const clean = String(id || "").trim().replace(/^@/, "");
    return clean ? `https://x.com/${encodeURIComponent(clean)}` : "";
  },

  domSelectors: {
    titleSuffixRegex: " \\/ X$",
    title: ['[data-testid="tweetText"]'],
    creatorLink: ['[data-testid="User-Name"] a[href^="/"]'],
    creatorHrefRegex: "^\\/([A-Za-z0-9_]{1,20})(?:\\/|$)",
    creatorPrefix: "@",
  },
};
