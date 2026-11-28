import { hostMatches } from "./helpers.js";

export default {
  id: "douyin",
  name: { en: "Douyin", zh: "抖音", ja: "Douyin", ko: "Douyin" },
  shortTag: { en: "DY", zh: "抖音", ja: "DY", ko: "DY" },
  domains: ["douyin.com"],
  creatorLabel: { en: "Creator", zh: "抖音作者", ja: "クリエイター", ko: "크리에이터" },
  creatorPlaceholder: {
    en: "User URL / sec_uid or creator name",
    zh: "作者主页链接 / sec_uid 或作者昵称",
    ja: "ユーザーURL / sec_uid または表示名",
    ko: "사용자 URL / sec_uid 또는 닉네임",
  },
  whitelistReasonKey: "wl.creatorDouyin",
  searchTemplate: "https://www.douyin.com/search/{q}",
  homeRootUrl: "https://www.douyin.com/",
  homePaths: ["/", "", "/index.html", "/discover", "/recommend"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "douyin.com")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return p === "/" || p === "/index.html" || p === "/discover" || p === "/recommend";
  },

  extractFromUrl(u) {
    const userMatch = (u.pathname || "").match(/\/user\/([A-Za-z0-9_-]+)/i);
    const videoMatch = (u.pathname || "").match(/\/video\/(\d+)/i);
    const creatorId = userMatch ? userMatch[1] : "";
    return {
      creatorId,
      postId: videoMatch ? videoMatch[1] : "",
      isWhitelistable: Boolean(creatorId || videoMatch),
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const m = trimmed.match(/douyin\.com\/user\/([A-Za-z0-9_-]+)/i);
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
    return clean ? `https://www.douyin.com/user/${encodeURIComponent(clean)}` : "";
  },

  domSelectors: {
    titleSuffixRegex: " - 抖音$",
    title: ["h1"],
    creatorLink: ['a[href*="/user/"]'],
    creatorHrefRegex: "\\/user\\/([A-Za-z0-9_-]+)",
  },
};
