import { extractBilibiliIds, hostMatches } from "./helpers.js";

export default {
  id: "bilibili",
  name: { en: "Bilibili", zh: "B站", ja: "Bilibili", ko: "Bilibili" },
  shortTag: { en: "Bili", zh: "B站", ja: "Bili", ko: "Bili" },
  domains: ["bilibili.com"],
  creatorLabel: { en: "Creator (UP)", zh: "UP 主", ja: "投稿者 (UP)", ko: "업로더 (UP)" },
  creatorPlaceholder: {
    en: "Space URL or UID (e.g. 946974)",
    zh: "UID 或主页链接（如 946974）",
    ja: "Space URL または UID（例：946974）",
    ko: "Space URL 또는 UID (예: 946974)",
  },
  whitelistReasonKey: "wl.creatorBilibili",
  searchTemplate: "https://search.bilibili.com/all?keyword={q}",
  homeRootUrl: "https://search.bilibili.com/",
  homePaths: ["/", "", "/index.html"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "bilibili.com")) return false;
    const p = u.pathname || "/";
    return p === "/" || p === "" || p === "/index.html";
  },

  extractFromUrl(u) {
    const { bvid, avid, spaceUid } = extractBilibiliIds(u.href);
    return {
      bvid,
      avid,
      creatorId: spaceUid,
      isWhitelistable: Boolean(bvid || avid || spaceUid),
    };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (/^\d+$/.test(trimmed)) return trimmed;
    const m = trimmed.match(/space\.bilibili\.com\/(\d+)/i);
    return m ? m[1] : "";
  },

  matchCreator(pageMeta, rule) {
    const metaUids = new Set();
    const primaryUid = pageMeta.creatorId || pageMeta.upUid;
    if (primaryUid !== undefined && primaryUid !== null && String(primaryUid).trim()) {
      metaUids.add(String(primaryUid).trim());
    }
    for (const id of pageMeta.staffUids || []) {
      if (id !== undefined && id !== null && String(id).trim()) {
        metaUids.add(String(id).trim());
      }
    }
    const { spaceUid } = extractBilibiliIds(pageMeta.url || "");
    if (spaceUid) metaUids.add(spaceUid);

    const metaNames = new Set();
    const primaryName = pageMeta.creatorName || pageMeta.upName;
    if (primaryName && typeof primaryName === "string") {
      metaNames.add(primaryName.trim().toLowerCase());
    }
    for (const n of pageMeta.staffNames || []) {
      if (n && typeof n === "string") metaNames.add(n.trim().toLowerCase());
    }

    const cid = rule?.id ? String(rule.id).trim() : "";
    const cname = rule?.name ? String(rule.name).trim() : "";
    if (cid && metaUids.has(cid)) return true;
    if (!cid && cname && metaNames.has(cname.toLowerCase())) return true;
    return false;
  },

  buildCreatorUrl(id) {
    const clean = String(id || "").trim();
    return clean ? `https://space.bilibili.com/${encodeURIComponent(clean)}` : "";
  },

  domSelectors: {
    titleSuffixRegex: "_哔哩哔哩_bilibili$",
    title: ["h1.video-title"],
    creatorLink: [
      ".up-info-container a.up-name",
      ".up-detail-top a.up-name",
      ".members-info-container a.staff-name",
      'a[href*="space.bilibili.com/"]',
    ],
    creatorHrefRegex: "space\\.bilibili\\.com\\/(\\d+)",
    partition: [
      ".video-tag-container .tag-link[href*='/v/']",
      ".video-info-detail .tag-link",
      ".channel-link",
    ],
  },
};
