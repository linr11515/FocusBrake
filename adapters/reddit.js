import { hostMatches } from "./helpers.js";

const GLOBAL_SUBREDDITS = new Set(["popular", "all"]);

export default {
  id: "reddit",
  name: { en: "Reddit", zh: "Reddit", ja: "Reddit", ko: "Reddit" },
  shortTag: { en: "Reddit", zh: "Reddit", ja: "Reddit", ko: "Reddit" },
  domains: ["reddit.com", "old.reddit.com"],
  creatorLabel: { en: "Subreddit", zh: "Subreddit 版块", ja: "Subreddit", ko: "Subreddit" },
  creatorPlaceholder: {
    en: "Subreddit URL or r/name (e.g. r/learnprogramming)",
    zh: "版块链接或 r/名称（如 r/learnprogramming）",
    ja: "Subreddit URL または r/name（例：r/learnprogramming）",
    ko: "Subreddit URL 또는 r/name (예: r/learnprogramming)",
  },
  whitelistReasonKey: "wl.creatorReddit",
  searchTemplate: "https://www.reddit.com/search/?q={q}",
  homeRootUrl: "https://www.reddit.com/",
  homePaths: ["/", "", "/index.html", "/r/popular", "/r/all"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "reddit.com")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return p === "/" || p === "/index.html" || p === "/r/popular" || p === "/r/all";
  },

  extractFromUrl(u) {
    const m = (u.pathname || "/").match(/^\/r\/([A-Za-z0-9_]+)/i);
    if (!m) return { creatorId: "", isWhitelistable: false };
    const sub = m[1].toLowerCase();
    if (GLOBAL_SUBREDDITS.has(sub)) {
      return { creatorId: "", isWhitelistable: false };
    }
    return {
      creatorId: `r/${sub}`,
      creatorName: `r/${m[1]}`,
      isWhitelistable: true,
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const urlMatch = trimmed.match(/reddit\.com\/r\/([A-Za-z0-9_]+)/i);
    if (urlMatch && !GLOBAL_SUBREDDITS.has(urlMatch[1].toLowerCase())) {
      return `r/${urlMatch[1].toLowerCase()}`;
    }
    const clean = trimmed.replace(/^\/?r\//i, "").split("/")[0];
    if (/^[A-Za-z0-9_]{2,}$/.test(clean) && !GLOBAL_SUBREDDITS.has(clean.toLowerCase())) {
      return `r/${clean.toLowerCase()}`;
    }
    return "";
  },

  matchCreator(pageMeta, rule) {
    let fromUrl = "";
    try {
      fromUrl = pageMeta.url ? this.extractFromUrl(new URL(pageMeta.url)).creatorId : "";
    } catch {
      fromUrl = "";
    }
    const pageSub = (this.normalizeCreatorId(pageMeta.creatorId || "") || fromUrl).toLowerCase();
    const ruleSub = this.normalizeCreatorId(rule?.id || rule?.name || "").toLowerCase();
    return Boolean(ruleSub && pageSub && ruleSub === pageSub);
  },

  buildCreatorUrl(id) {
    const clean = this.normalizeCreatorId(id);
    return clean ? `https://www.reddit.com/${clean}/` : "";
  },

  domSelectors: {
    titleSuffixRegex: " : [^:]+$",
    title: ['h1[slot="title"]', "shreddit-title", "h1"],
    creatorLink: ['a[href*="/r/"]'],
    creatorHrefRegex: "\\/r\\/([A-Za-z0-9_]+)",
    creatorPrefix: "r/",
  },
};
