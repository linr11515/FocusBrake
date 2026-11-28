import { hostMatches } from "./helpers.js";

const HOME_PATHS = new Set(["", "/", "/index.html", "/directory", "/directory/following"]);
const RESERVED_PATHS = new Set([
  "",
  "directory",
  "videos",
  "downloads",
  "jobs",
  "turbo",
  "p",
  "settings",
  "subscriptions",
  "inventory",
  "wallet",
  "search",
  "drops",
  "moderator",
  "u",
  "popout",
  "index.html",
]);

export default {
  id: "twitch",
  name: { en: "Twitch", zh: "Twitch", ja: "Twitch", ko: "Twitch" },
  shortTag: { en: "Twitch", zh: "Twitch", ja: "Twitch", ko: "Twitch" },
  domains: ["twitch.tv"],
  creatorLabel: { en: "Channel", zh: "Twitch 频道", ja: "チャンネル", ko: "채널" },
  creatorPlaceholder: {
    en: "Channel URL or name (e.g. theprimeagen)",
    zh: "频道链接或名称（如 theprimeagen）",
    ja: "チャンネルURL またはチャンネル名",
    ko: "채널 URL 또는 이름 (예: theprimeagen)",
  },
  whitelistReasonKey: "wl.creatorTwitch",
  searchTemplate: "https://www.twitch.tv/search?term={q}",
  homeRootUrl: "https://www.twitch.tv/",
  homePaths: ["/", "", "/index.html", "/directory", "/directory/following"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "twitch.tv")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return HOME_PATHS.has(p);
  },

  extractFromUrl(u) {
    const path = u.pathname || "/";
    const seg = path.replace(/^\/+/, "").split("/")[0] || "";
    const lowerSeg = seg.toLowerCase();
    const creatorId =
      seg && !RESERVED_PATHS.has(lowerSeg) && /^[A-Za-z0-9_]{2,25}$/.test(seg) ? lowerSeg : "";
    const isVod = /^\/videos\/\d+/i.test(path);
    return {
      creatorId,
      isWhitelistable: Boolean(creatorId || isVod),
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const urlMatch = trimmed.match(/twitch\.tv\/([A-Za-z0-9_]{2,25})/i);
    if (urlMatch && !RESERVED_PATHS.has(urlMatch[1].toLowerCase())) {
      return urlMatch[1].toLowerCase();
    }
    const clean = trimmed.replace(/^@/, "");
    if (/^[A-Za-z0-9_]{2,25}$/.test(clean) && !RESERVED_PATHS.has(clean.toLowerCase())) {
      return clean.toLowerCase();
    }
    return "";
  },

  matchCreator(pageMeta, rule) {
    let urlChan = "";
    try {
      urlChan = pageMeta.url ? this.extractFromUrl(new URL(pageMeta.url)).creatorId : "";
    } catch {
      urlChan = "";
    }
    const pageChan = String(pageMeta.creatorId || urlChan || "").trim().toLowerCase();
    const pageName = String(pageMeta.creatorName || "").trim().toLowerCase();
    const cid = this.normalizeCreatorId(rule?.id || "") || String(rule?.id || "").trim().toLowerCase();
    const cname = String(rule?.name || "").trim().toLowerCase();
    if (cid && pageChan && cid === pageChan) return true;
    if (cname && pageName && cname === pageName) return true;
    return false;
  },

  buildCreatorUrl(id) {
    const clean = String(id || "").trim().replace(/^@/, "");
    return clean ? `https://www.twitch.tv/${encodeURIComponent(clean)}` : "";
  },

  domSelectors: {
    titleSuffixRegex: " - Twitch$",
    title: ['[data-a-target="stream-title"]', "h2[title]", "h1"],
    creatorLink: ['#live-channel-stream-information a[href^="/"]', ".channel-info-content a[href^='/']"],
    creatorHrefRegex: "^\\/([A-Za-z0-9_]{2,25})(?:\\/|$)",
  },
};
