import { hostMatches } from "./helpers.js";

const HOME_PATHS = new Set(["", "/", "/index.html", "/hot", "/mygroups", "/newlogin"]);

export default {
  id: "weibo",
  name: { en: "Weibo", zh: "微博", ja: "Weibo", ko: "Weibo" },
  shortTag: { en: "WB", zh: "微博", ja: "WB", ko: "WB" },
  domains: ["weibo.com", "s.weibo.com"],
  creatorLabel: { en: "Blogger", zh: "微博博主", ja: "投稿者", ko: "블로거" },
  creatorPlaceholder: {
    en: "Profile URL /u/uid or /n/name",
    zh: "博主主页链接（/u/UID 或 /n/昵称）",
    ja: "プロフィールURL (/u/uid または /n/name)",
    ko: "프로필 URL (/u/uid 또는 /n/name)",
  },
  whitelistReasonKey: "wl.creatorWeibo",
  searchTemplate: "https://s.weibo.com/weibo?q={q}",
  homeRootUrl: "https://weibo.com/",
  homePaths: ["/", "", "/index.html", "/hot", "/mygroups", "/newlogin"],
  homeExcludedHosts: ["s.weibo.com"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "weibo.com")) return false;
    if (u.hostname.toLowerCase().startsWith("s.")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return HOME_PATHS.has(p);
  },

  extractFromUrl(u) {
    const uid = (u.pathname || "").match(/^\/u\/(\d+)/i);
    if (uid) return { creatorId: uid[1], isWhitelistable: true };
    const nameMatch = (u.pathname || "").match(/^\/n\/([^/?#]+)/i);
    if (nameMatch) {
      let decoded = nameMatch[1];
      try {
        decoded = decodeURIComponent(decoded);
      } catch {
        // Keep raw
      }
      return { creatorId: decoded, creatorName: decoded, isWhitelistable: true };
    }
    return { creatorId: "", isWhitelistable: !this.isHomepage(u) };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const uid = trimmed.match(/weibo\.com\/u\/(\d+)/i);
    if (uid) return uid[1];
    const n = trimmed.match(/weibo\.com\/n\/([^/?#]+)/i);
    if (n) {
      try {
        return decodeURIComponent(n[1]);
      } catch {
        return n[1];
      }
    }
    return trimmed;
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
    if (!clean) return "";
    return /^\d+$/.test(clean)
      ? `https://weibo.com/u/${encodeURIComponent(clean)}`
      : `https://weibo.com/n/${encodeURIComponent(clean)}`;
  },

  domSelectors: {
    titleSuffixRegex: " - 微博$",
    title: ["h1"],
    creatorLink: ['a[href*="/u/"]', 'a[href*="/n/"]'],
    creatorHrefRegex: "\\/u\\/(\\d+)",
  },
};
