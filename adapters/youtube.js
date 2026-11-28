import { extractYouTubeIds, hostMatches } from "./helpers.js";

export default {
  id: "youtube",
  name: { en: "YouTube", zh: "YouTube", ja: "YouTube", ko: "YouTube" },
  shortTag: { en: "YT", zh: "YT", ja: "YT", ko: "YT" },
  domains: ["youtube.com", "youtu.be"],
  creatorLabel: { en: "Channel", zh: "频道", ja: "チャンネル", ko: "채널" },
  creatorPlaceholder: {
    en: "Channel URL or @handle (e.g. @3blue1brown)",
    zh: "频道链接或 @handle（如 @3blue1brown）",
    ja: "チャンネルURL または @handle（例：@3blue1brown）",
    ko: "채널 URL 또는 @handle (예: @3blue1brown)",
  },
  whitelistReasonKey: "wl.creatorYoutube",
  searchTemplate: "https://www.youtube.com/results?search_query={q}",
  homeRootUrl: "https://www.youtube.com/",
  homePaths: ["/", "", "/index.html"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "youtube.com")) return false;
    const p = u.pathname || "/";
    return p === "/" || p === "" || p === "/index.html";
  },

  extractFromUrl(u) {
    const { videoId, handle } = extractYouTubeIds(u);
    return {
      videoId,
      creatorId: handle,
      isWhitelistable: Boolean(videoId || handle),
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (/^@[A-Za-z0-9._-]+$/.test(trimmed)) return trimmed.toLowerCase();
    const m = trimmed.match(/youtube\.com\/(@[A-Za-z0-9._-]+)/i);
    return m ? m[1].toLowerCase() : "";
  },

  matchCreator(pageMeta, rule) {
    const handleFromUrl = this.normalizeCreatorId(pageMeta.url || "");
    const handle = String(pageMeta.creatorId || handleFromUrl || "").trim().toLowerCase();
    const channelName = String(pageMeta.creatorName || "").trim().toLowerCase();
    const cid = String(rule?.id || "").trim().toLowerCase();
    const cname = String(rule?.name || "").trim().toLowerCase();
    if (cid && handle && cid === handle) return true;
    if (cname && channelName && cname === channelName) return true;
    return false;
  },

  buildCreatorUrl(id) {
    const clean = String(id || "").trim();
    if (!clean) return "";
    return `https://www.youtube.com/${clean.startsWith("@") ? clean : `@${clean}`}`;
  },

  domSelectors: {
    titleSuffixRegex: " - YouTube$",
    title: ["h1.ytd-watch-metadata yt-formatted-string", "h1.ytd-watch-metadata"],
    creatorLink: [
      "ytd-video-owner-renderer ytd-channel-name a",
      "#owner #channel-name a",
      "ytd-channel-name a",
    ],
    creatorHrefRegex: "\\/(@[A-Za-z0-9._-]+)",
  },
};
