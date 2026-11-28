import { hostMatches } from "./helpers.js";

export default {
  id: "xiaohongshu",
  name: { en: "Xiaohongshu", zh: "小红书", ja: "Xiaohongshu", ko: "Xiaohongshu" },
  shortTag: { en: "XHS", zh: "小红书", ja: "XHS", ko: "XHS" },
  domains: ["xiaohongshu.com"],
  creatorLabel: { en: "Creator", zh: "小红书博主", ja: "クリエイター", ko: "크리에이터" },
  creatorPlaceholder: {
    en: "Profile URL / user ID or creator name",
    zh: "博主主页链接 / 用户 ID 或昵称",
    ja: "プロフィールURL / ID または表示名",
    ko: "프로필 URL / ID 또는 닉네임",
  },
  whitelistReasonKey: "wl.creatorXhs",
  searchTemplate: "https://www.xiaohongshu.com/search_result?keyword={q}",
  homeRootUrl: "https://www.xiaohongshu.com/explore",
  homePaths: ["/", "", "/index.html", "/explore"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "xiaohongshu.com")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return p === "/" || p === "/index.html" || p === "/explore";
  },

  extractFromUrl(u) {
    const userMatch = (u.pathname || "").match(/\/user\/profile\/([A-Za-z0-9_-]+)/i);
    const noteMatch = (u.pathname || "").match(/\/explore\/([A-Za-z0-9_-]+)/i);
    const creatorId = userMatch ? userMatch[1] : "";
    return {
      creatorId,
      postId: noteMatch ? noteMatch[1] : "",
      isWhitelistable: Boolean(creatorId || noteMatch),
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const m = trimmed.match(/xiaohongshu\.com\/user\/profile\/([A-Za-z0-9_-]+)/i);
    return m ? m[1] : trimmed;
  },

  matchCreator(pageMeta, rule) {
    const pageId = String(pageMeta.creatorId || "").trim();
    const pageName = String(pageMeta.creatorName || "").trim().toLowerCase();
    const cid = String(rule?.id || "").trim();
    const cname = String(rule?.name || "").trim().toLowerCase();
    if (cid && pageId && cid === pageId) return true;
    if (cname && pageName && cname === pageName) return true;
    if (cid && !pageId && pageName && cid.toLowerCase() === pageName) return true;
    return false;
  },

  buildCreatorUrl(id) {
    const clean = String(id || "").trim();
    return clean ? `https://www.xiaohongshu.com/user/profile/${encodeURIComponent(clean)}` : "";
  },

  domSelectors: {
    titleSuffixRegex: " - 小红书$",
    title: ["#detail-title", ".title", "h1"],
    creatorLink: ['a[href*="/user/profile/"]'],
    creatorHrefRegex: "\\/user\\/profile\\/([A-Za-z0-9_-]+)",
  },
};
