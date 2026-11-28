import { hostMatches } from "./helpers.js";

const HOME_PATHS = new Set(["", "/", "/index.html", "/brilliant", "/new-reco"]);

export default {
  id: "kuaishou",
  name: { en: "Kuaishou", zh: "快手", ja: "Kuaishou", ko: "Kuaishou" },
  shortTag: { en: "KS", zh: "快手", ja: "KS", ko: "KS" },
  domains: ["kuaishou.com"],
  creatorLabel: { en: "Creator", zh: "快手作者", ja: "クリエイター", ko: "크리에이터" },
  creatorPlaceholder: {
    en: "Profile URL (/profile/id) or creator name",
    zh: "作者主页链接（/profile/ID）或昵称",
    ja: "プロフィールURL (/profile/id) または表示名",
    ko: "프로필 URL (/profile/id) 또는 닉네임",
  },
  whitelistReasonKey: "wl.creatorKuaishou",
  searchTemplate: "https://www.kuaishou.com/search/video?searchKey={q}",
  homeRootUrl: "https://www.kuaishou.com/",
  homePaths: ["/", "", "/index.html", "/brilliant", "/new-reco"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "kuaishou.com")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return HOME_PATHS.has(p);
  },

  extractFromUrl(u) {
    const prof = (u.pathname || "").match(/\/profile\/([A-Za-z0-9_-]+)/i);
    const vid = (u.pathname || "").match(/\/short-video\/([A-Za-z0-9_-]+)/i);
    const creatorId = prof ? prof[1] : "";
    return {
      creatorId,
      postId: vid ? vid[1] : "",
      isWhitelistable: Boolean(creatorId || vid),
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const m = trimmed.match(/kuaishou\.com\/profile\/([A-Za-z0-9_-]+)/i);
    return m ? m[1] : trimmed;
  },

  matchCreator(pageMeta, rule) {
    const pageId = String(pageMeta.creatorId || "").trim().toLowerCase();
    const pageName = String(pageMeta.creatorName || "").trim().toLowerCase();
    const cid = this.normalizeCreatorId(rule?.id || "").toLowerCase();
    const cname = String(rule?.name || "").trim().toLowerCase();
    if (cid && pageId && cid === pageId) return true;
    if (cname && pageName && cname === pageName) return true;
    if (cid && !pageId && pageName && cid === pageName) return true;
    return false;
  },

  buildCreatorUrl(id) {
    const clean = String(id || "").trim();
    return clean ? `https://www.kuaishou.com/profile/${encodeURIComponent(clean)}` : "";
  },

  domSelectors: {
    titleSuffixRegex: " - 快手$",
    title: [".video-info-title", "h1"],
    creatorLink: ['a[href*="/profile/"]'],
    creatorHrefRegex: "\\/profile\\/([A-Za-z0-9_-]+)",
  },
};
