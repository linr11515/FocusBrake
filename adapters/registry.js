import bilibili from "./bilibili.js";
import douyin from "./douyin.js";
import facebook from "./facebook.js";
import hackernews from "./hackernews.js";
import instagram from "./instagram.js";
import kuaishou from "./kuaishou.js";
import reddit from "./reddit.js";
import tiktok from "./tiktok.js";
import twitch from "./twitch.js";
import weibo from "./weibo.js";
import x from "./x.js";
import xiaohongshu from "./xiaohongshu.js";
import youtube from "./youtube.js";
import zhihu from "./zhihu.js";
import { hostMatches } from "./helpers.js";

export const ADAPTERS = [
  bilibili,
  youtube,
  x,
  reddit,
  douyin,
  xiaohongshu,
  zhihu,
  weibo,
  kuaishou,
  tiktok,
  instagram,
  twitch,
  facebook,
  hackernews,
];

const ADAPTER_BY_ID = new Map(ADAPTERS.map((a) => [a.id, a]));

export function getAdapterById(id) {
  return ADAPTER_BY_ID.get(id) || null;
}

export function getAdapterForUrl(url) {
  if (!url || typeof url !== "string") return null;
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  for (const adapter of ADAPTERS) {
    if ((adapter.domains || []).some((d) => hostMatches(host, d))) {
      return adapter;
    }
  }
  return null;
}

export function detectSiteAdapter(url) {
  return getAdapterForUrl(url)?.id || "generic";
}

export function isSiteHomepageUrl(url) {
  if (!url || typeof url !== "string") return false;
  let u;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;
  const adapter = getAdapterForUrl(url);
  if (adapter && typeof adapter.isHomepage === "function") {
    return Boolean(adapter.isHomepage(u));
  }
  const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
  return p === "/" || p === "/index.html";
}

export function buildSiteSearchUrl(url, query) {
  const q = String(query || "").trim();
  const adapter = getAdapterForUrl(url);
  if (adapter) {
    if (!q) return adapter.homeRootUrl || `https://${adapter.domains[0]}/`;
    return adapter.searchTemplate.replace("{q}", encodeURIComponent(q));
  }

  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    host = "";
  }
  if (!q) {
    return host ? `https://${host}/` : "https://www.google.com/";
  }
  const scoped = host ? `site:${host} ${q}` : q;
  return `https://www.google.com/search?q=${encodeURIComponent(scoped)}`;
}

export function extractAdapterContextFromUrl(url) {
  const adapter = getAdapterForUrl(url);
  if (!adapter) {
    return {
      site: "generic",
      creatorId: "",
      creatorName: "",
      bvid: "",
      avid: "",
      videoId: "",
      isWhitelistable: !isSiteHomepageUrl(url),
    };
  }
  let u;
  try {
    u = new URL(url);
  } catch {
    return {
      site: adapter.id,
      creatorId: "",
      creatorName: "",
      bvid: "",
      avid: "",
      videoId: "",
      isWhitelistable: false,
    };
  }
  const extracted = typeof adapter.extractFromUrl === "function" ? adapter.extractFromUrl(u) : {};
  return {
    site: adapter.id,
    creatorId: extracted.creatorId || "",
    creatorName: extracted.creatorName || "",
    bvid: extracted.bvid || "",
    avid: extracted.avid || "",
    videoId: extracted.videoId || "",
    isWhitelistable: Boolean(extracted.isWhitelistable),
  };
}

export function getAdapterPublicInfo(url) {
  const adapter = getAdapterForUrl(url);
  if (!adapter) return null;
  return {
    id: adapter.id,
    name: adapter.name,
    shortTag: adapter.shortTag,
    domains: adapter.domains,
    creatorLabel: adapter.creatorLabel,
    searchTemplate: adapter.searchTemplate,
    homeRootUrl: adapter.homeRootUrl,
    homePaths: adapter.homePaths || ["/", "", "/index.html"],
    domSelectors: adapter.domSelectors || null,
  };
}

export function buildCreatorPortalLink(creatorRule) {
  if (!creatorRule) return null;
  const site = creatorRule.site || "bilibili";
  const adapter = getAdapterById(site);
  const id = String(creatorRule.id || "").trim();
  const name = String(creatorRule.name || "").trim();
  if (!adapter || !id) return null;
  const href = typeof adapter.buildCreatorUrl === "function" ? adapter.buildCreatorUrl(id) : "";
  if (!href) return null;
  return {
    site,
    shortTag: adapter.shortTag,
    label: name || id,
    href,
  };
}
