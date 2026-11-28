import { hostMatches } from "./helpers.js";

const HOME_PATHS = new Set(["", "/", "/index.html", "/follow", "/hot", "/zvideo"]);

export default {
  id: "zhihu",
  name: { en: "Zhihu", zh: "知乎", ja: "Zhihu", ko: "Zhihu" },
  shortTag: { en: "Zhihu", zh: "知乎", ja: "Zhihu", ko: "Zhihu" },
  domains: ["zhihu.com"],
  creatorLabel: { en: "Author / Topic", zh: "答主 / 专栏 / 话题", ja: "投稿者 / トピック", ko: "작성자 / 주제" },
  creatorPlaceholder: {
    en: "Profile URL, /people/slug, /topic/id, or column",
    zh: "主页/专栏/话题链接或 ID（如 /people/xxx）",
    ja: "プロフィール・トピックURL または ID",
    ko: "프로필 / 토픽 URL 또는 ID",
  },
  whitelistReasonKey: "wl.creatorZhihu",
  searchTemplate: "https://www.zhihu.com/search?type=content&q={q}",
  homeRootUrl: "https://www.zhihu.com/",
  homePaths: ["/", "", "/index.html", "/follow", "/hot", "/zvideo"],
  homeExcludedHosts: ["zhuanlan.zhihu.com"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "zhihu.com")) return false;
    if (u.hostname.toLowerCase().startsWith("zhuanlan.")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return HOME_PATHS.has(p);
  },

  extractFromUrl(u) {
    const host = u.hostname.toLowerCase();
    const path = (u.pathname || "/").replace(/\/+$/, "");
    if (host.startsWith("zhuanlan.")) {
      const seg = path.replace(/^\/+/, "").split("/")[0] || "";
      if (seg && seg !== "p") {
        return { creatorId: `column:${seg.toLowerCase()}`, isWhitelistable: true };
      }
      return { creatorId: "", isWhitelistable: path.startsWith("/p/") };
    }
    const ppl = path.match(/^\/(?:people|org)\/([^/?#]+)/i);
    if (ppl) return { creatorId: ppl[1].toLowerCase(), isWhitelistable: true };
    const topic = path.match(/^\/topic\/(\d+)/i);
    if (topic) return { creatorId: `topic:${topic[1]}`, isWhitelistable: true };
    const isContent = /^\/(?:question|zvideo|p)\//i.test(path);
    return { creatorId: "", isWhitelistable: isContent };
  },

  normalizeCreatorId(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const ppl = trimmed.match(/zhihu\.com\/(?:people|org)\/([^/?#]+)/i);
    if (ppl) return ppl[1].toLowerCase();
    const col = trimmed.match(/zhuanlan\.zhihu\.com\/([^/?#]+)/i);
    if (col && col[1] !== "p") return `column:${col[1].toLowerCase()}`;
    const topic = trimmed.match(/zhihu\.com\/topic\/(\d+)/i);
    if (topic) return `topic:${topic[1]}`;
    return trimmed.replace(/^\/+/, "");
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
    if (cid && !pageId && pageName && cid === pageName) return true;
    return false;
  },

  buildCreatorUrl(id) {
    const clean = String(id || "").trim();
    if (!clean) return "";
    if (clean.startsWith("column:")) {
      return `https://zhuanlan.zhihu.com/${encodeURIComponent(clean.slice(7))}`;
    }
    if (clean.startsWith("topic:")) {
      return `https://www.zhihu.com/topic/${encodeURIComponent(clean.slice(6))}`;
    }
    return `https://www.zhihu.com/people/${encodeURIComponent(clean)}`;
  },

  domSelectors: {
    titleSuffixRegex: " - 知乎$",
    title: ["h1.QuestionHeader-title", "h1.Post-Title", "h1"],
    creatorLink: [".AuthorInfo-head a.UserLink-link", 'a[href*="/people/"]'],
    creatorHrefRegex: "\\/(?:people|org)\\/([^/?#]+)",
  },
};
