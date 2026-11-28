import { hostMatches } from "./helpers.js";

const HOME_PATHS = new Set([
  "",
  "/",
  "/index.html",
  "/watch",
  "/reel",
  "/reels",
  "/gaming",
  "/marketplace",
]);
const RESERVED_PATHS = new Set([
  "",
  "watch",
  "reel",
  "reels",
  "gaming",
  "marketplace",
  "groups",
  "events",
  "pages",
  "friends",
  "notifications",
  "messages",
  "settings",
  "login",
  "recover",
  "help",
  "share",
  "sharer.php",
  "photo",
  "video",
  "stories",
  "profile.php",
  "index.html",
]);

export default {
  id: "facebook",
  name: { en: "Facebook", zh: "Facebook", ja: "Facebook", ko: "Facebook" },
  shortTag: { en: "FB", zh: "FB", ja: "FB", ko: "FB" },
  domains: ["facebook.com", "fb.com"],
  creatorLabel: { en: "Page / Group", zh: "主页 / 小组", ja: "ページ / グループ", ko: "페이지 / 그룹" },
  creatorPlaceholder: {
    en: "Page handle or /groups/{id}",
    zh: "主页链接或 /groups/{id}",
    ja: "ページハンドルまたは /groups/{id}",
    ko: "페이지 핸들 또는 /groups/{id}",
  },
  whitelistReasonKey: "wl.creatorFacebook",
  searchTemplate: "https://www.facebook.com/search/top?q={q}",
  homeRootUrl: "https://www.facebook.com/",
  homePaths: ["/", "", "/index.html", "/watch", "/reel", "/reels", "/gaming", "/marketplace"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "facebook.com") && !hostMatches(u.hostname, "fb.com")) {
      return false;
    }
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return HOME_PATHS.has(p);
  },

  extractFromUrl(u) {
    const path = u.pathname || "/";
    const grp = path.match(/^\/groups\/([A-Za-z0-9._-]+)/i);
    if (grp) {
      return { creatorId: `group:${grp[1].toLowerCase()}`, isWhitelistable: true };
    }
    const seg = path.replace(/^\/+/, "").split("/")[0] || "";
    const lowerSeg = seg.toLowerCase();
    const creatorId =
      seg && !RESERVED_PATHS.has(lowerSeg) && /^[A-Za-z0-9._-]{2,}$/.test(seg) ? lowerSeg : "";
    return {
      creatorId,
      isWhitelistable: Boolean(creatorId || !this.isHomepage(u)),
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const grp = trimmed.match(/(?:facebook|fb)\.com\/groups\/([A-Za-z0-9._-]+)/i);
    if (grp) return `group:${grp[1].toLowerCase()}`;
    const urlMatch = trimmed.match(/(?:facebook|fb)\.com\/([A-Za-z0-9._-]+)/i);
    if (urlMatch && !RESERVED_PATHS.has(urlMatch[1].toLowerCase())) {
      return urlMatch[1].toLowerCase();
    }
    if (trimmed.startsWith("group:")) return trimmed.toLowerCase();
    return trimmed.replace(/^@/, "").toLowerCase();
  },

  matchCreator(pageMeta, rule) {
    let urlCid = "";
    try {
      urlCid = pageMeta.url ? this.extractFromUrl(new URL(pageMeta.url)).creatorId : "";
    } catch {
      urlCid = "";
    }
    const pageId = String(pageMeta.creatorId || urlCid || "").trim().toLowerCase();
    const pageName = String(pageMeta.creatorName || "").trim().toLowerCase();
    const cid = this.normalizeCreatorId(rule?.id || "").toLowerCase();
    const cname = String(rule?.name || "").trim().toLowerCase();
    if (cid && pageId && cid === pageId) return true;
    if (cname && pageName && cname === pageName) return true;
    return false;
  },

  buildCreatorUrl(id) {
    const clean = String(id || "").trim();
    if (!clean) return "";
    if (clean.startsWith("group:")) {
      return `https://www.facebook.com/groups/${encodeURIComponent(clean.slice(6))}`;
    }
    return `https://www.facebook.com/${encodeURIComponent(clean.replace(/^@/, ""))}`;
  },

  domSelectors: {
    titleSuffixRegex: " \\| Facebook$",
    title: ["h1"],
    creatorLink: ['a[href*="/groups/"]'],
    creatorHrefRegex: "\\/groups\\/([A-Za-z0-9._-]+)",
    creatorPrefix: "group:",
  },
};
