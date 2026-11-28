import { hostMatches } from "./helpers.js";

const HOME_PATHS = new Set(["", "/", "/index.html", "/foryou", "/following", "/explore"]);

export default {
  id: "tiktok",
  name: { en: "TikTok", zh: "TikTok", ja: "TikTok", ko: "TikTok" },
  shortTag: { en: "TT", zh: "TT", ja: "TT", ko: "TT" },
  domains: ["tiktok.com"],
  creatorLabel: { en: "Creator", zh: "TikTok 作者", ja: "クリエイター", ko: "크리에이터" },
  creatorPlaceholder: {
    en: "Profile URL or @handle (e.g. @3blue1brown)",
    zh: "作者主页链接或 @handle",
    ja: "プロフィールURL または @handle",
    ko: "프로필 URL 또는 @handle",
  },
  whitelistReasonKey: "wl.creatorTiktok",
  searchTemplate: "https://www.tiktok.com/search?q={q}",
  homeRootUrl: "https://www.tiktok.com/",
  homePaths: ["/", "", "/index.html", "/foryou", "/following", "/explore"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "tiktok.com")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return HOME_PATHS.has(p);
  },

  extractFromUrl(u) {
    const hm = (u.pathname || "").match(/^\/(@[A-Za-z0-9._-]+)/);
    const creatorId = hm ? hm[1].toLowerCase() : "";
    const isVideo = /\/video\/\d+/i.test(u.pathname || "");
    return {
      creatorId,
      isWhitelistable: Boolean(creatorId || isVideo),
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const urlMatch = trimmed.match(/tiktok\.com\/(@[A-Za-z0-9._-]+)/i);
    if (urlMatch) return urlMatch[1].toLowerCase();
    const clean = trimmed.replace(/^@/, "");
    return /^[A-Za-z0-9._-]+$/.test(clean) ? `@${clean.toLowerCase()}` : "";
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
    const clean = String(id || "").trim();
    if (!clean) return "";
    return `https://www.tiktok.com/${clean.startsWith("@") ? clean : `@${clean}`}`;
  },

  domSelectors: {
    titleSuffixRegex: " \\| TikTok$",
    title: ['[data-e2e="browse-video-desc"]', "h1"],
    creatorLink: ['a[href^="/@"]'],
    creatorHrefRegex: "^\\/(@[A-Za-z0-9._-]+)",
  },
};
