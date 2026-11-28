import { hostMatches } from "./helpers.js";

const HOME_PATHS = new Set(["", "/", "/index.html", "/explore", "/reels"]);
const RESERVED_PATHS = new Set([
  "",
  "explore",
  "reels",
  "reel",
  "direct",
  "accounts",
  "stories",
  "p",
  "tv",
  "about",
  "developer",
  "legal",
  "api",
  "search",
  "index.html",
]);

export default {
  id: "instagram",
  name: { en: "Instagram", zh: "Instagram", ja: "Instagram", ko: "Instagram" },
  shortTag: { en: "IG", zh: "IG", ja: "IG", ko: "IG" },
  domains: ["instagram.com"],
  creatorLabel: { en: "Account", zh: "Instagram 账号", ja: "アカウント", ko: "계정" },
  creatorPlaceholder: {
    en: "Profile URL or @handle (e.g. @nasa)",
    zh: "主页链接或 @handle（如 @nasa）",
    ja: "プロフィールURL または @handle（例：@nasa）",
    ko: "프로필 URL 또는 @handle (예: @nasa)",
  },
  whitelistReasonKey: "wl.creatorInstagram",
  searchTemplate: "https://www.instagram.com/explore/tags/{q}/",
  homeRootUrl: "https://www.instagram.com/",
  homePaths: ["/", "", "/index.html", "/explore", "/reels"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "instagram.com")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return HOME_PATHS.has(p);
  },

  extractFromUrl(u) {
    const path = u.pathname || "/";
    const seg = path.replace(/^\/+/, "").split("/")[0] || "";
    const lowerSeg = seg.toLowerCase();
    const creatorId =
      seg && !RESERVED_PATHS.has(lowerSeg) && /^[A-Za-z0-9._]{1,30}$/.test(seg)
        ? `@${lowerSeg}`
        : "";
    const isPost = /^\/(?:p|reel|tv|stories)\//i.test(path);
    return {
      creatorId,
      isWhitelistable: Boolean(creatorId || isPost),
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const urlMatch = trimmed.match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i);
    if (urlMatch && !RESERVED_PATHS.has(urlMatch[1].toLowerCase())) {
      return `@${urlMatch[1].toLowerCase()}`;
    }
    const clean = trimmed.replace(/^@/, "");
    if (/^[A-Za-z0-9._]{1,30}$/.test(clean) && !RESERVED_PATHS.has(clean.toLowerCase())) {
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
    if (cname && pageName && cname === pageName) return true;
    return false;
  },

  buildCreatorUrl(id) {
    const clean = String(id || "").trim().replace(/^@/, "");
    return clean ? `https://www.instagram.com/${encodeURIComponent(clean)}/` : "";
  },

  domSelectors: {
    titleSuffixRegex: " • Instagram.*$",
    title: ["header h2", "h1"],
    creatorLink: ['header a[href^="/"]'],
    creatorHrefRegex: "^\\/([A-Za-z0-9._]{1,30})(?:\\/|$)",
    creatorPrefix: "@",
  },
};
