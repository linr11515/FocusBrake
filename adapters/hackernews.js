import { hostMatches } from "./helpers.js";

const HOME_PATHS = new Set([
  "",
  "/",
  "/index.html",
  "/news",
  "/newest",
  "/front",
  "/best",
  "/active",
  "/ask",
  "/show",
]);

export default {
  id: "hackernews",
  name: { en: "Hacker News", zh: "Hacker News", ja: "Hacker News", ko: "Hacker News" },
  shortTag: { en: "HN", zh: "HN", ja: "HN", ko: "HN" },
  domains: ["news.ycombinator.com"],
  creatorLabel: { en: "Submitter", zh: "作者账号", ja: "投稿ユーザー", ko: "작성자" },
  creatorPlaceholder: {
    en: "User URL or username (e.g. pg)",
    zh: "用户链接或用户名（如 pg）",
    ja: "ユーザーURL またはユーザー名（例：pg）",
    ko: "사용자 URL 또는 사용자명 (예: pg)",
  },
  whitelistReasonKey: "wl.creatorHackernews",
  searchTemplate: "https://hn.algolia.com/?q={q}",
  homeRootUrl: "https://news.ycombinator.com/",
  homePaths: ["/", "", "/index.html", "/news", "/newest", "/front", "/best", "/active", "/ask", "/show"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "news.ycombinator.com")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return HOME_PATHS.has(p);
  },

  extractFromUrl(u) {
    const p = (u.pathname || "/").replace(/\/+$/, "");
    if (p === "/user") {
      const uid = (u.searchParams.get("id") || "").trim().toLowerCase();
      return { creatorId: uid, creatorName: uid, isWhitelistable: Boolean(uid) };
    }
    if (p === "/item") {
      const itemId = (u.searchParams.get("id") || "").trim();
      return { creatorId: "", postId: itemId, isWhitelistable: Boolean(itemId) };
    }
    return { creatorId: "", isWhitelistable: !this.isHomepage(u) };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const urlMatch = trimmed.match(/news\.ycombinator\.com\/user\?id=([A-Za-z0-9_-]+)/i);
    if (urlMatch) return urlMatch[1].toLowerCase();
    return /^[A-Za-z0-9_-]+$/.test(trimmed) ? trimmed.toLowerCase() : "";
  },

  matchCreator(pageMeta, rule) {
    let urlUser = "";
    try {
      urlUser = pageMeta.url ? this.extractFromUrl(new URL(pageMeta.url)).creatorId : "";
    } catch {
      urlUser = "";
    }
    const pageUser = String(pageMeta.creatorId || urlUser || "").trim().toLowerCase();
    const pageName = String(pageMeta.creatorName || "").trim().toLowerCase();
    const cid = this.normalizeCreatorId(rule?.id || "").toLowerCase();
    const cname = String(rule?.name || "").trim().toLowerCase();
    if (cid && pageUser && cid === pageUser) return true;
    if (cname && pageName && cname === pageName) return true;
    return false;
  },

  buildCreatorUrl(id) {
    const clean = String(id || "").trim();
    return clean ? `https://news.ycombinator.com/user?id=${encodeURIComponent(clean)}` : "";
  },

  domSelectors: {
    titleSuffixRegex: " \\| Hacker News$",
    title: [".titleline > a"],
    creatorLink: ["a.hnuser"],
    creatorHrefRegex: "user\\?id=([A-Za-z0-9_-]+)",
  },
};
