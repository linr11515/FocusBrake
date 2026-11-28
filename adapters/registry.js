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
import { pickLocalized } from "../shared/i18n.js";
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
    homeExcludedHosts: adapter.homeExcludedHosts || [],
    isHomepage: isSiteHomepageUrl(url),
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

export function buildPortalLinks(whitelist, lang = "en", limit = 6) {
  const links = [];
  const seenHref = new Set();
  const maxItems = Math.max(0, Number(limit) || 6);

  const pushUnique = (label, href) => {
    if (!href || seenHref.has(href) || links.length >= maxItems) return;
    seenHref.add(href);
    links.push({ label, href });
  };

  for (const c of whitelist?.creators || []) {
    if (links.length >= maxItems) break;
    const built = buildCreatorPortalLink(c);
    if (built) {
      const tag = pickLocalized(built.shortTag, lang);
      pushUnique(tag ? `${tag}: ${built.label}` : built.label, built.href);
    }
  }

  for (const item of whitelist?.urls || []) {
    if (links.length >= maxItems) break;
    const p = typeof item === "string" ? item.trim() : String(item?.pattern || "").trim();
    const l = typeof item === "string" ? p : String(item?.label || p).trim();
    if (!p) continue;
    if (/^BV[0-9A-Za-z]+$/i.test(p)) {
      pushUnique(`Bili: ${l}`, `https://www.bilibili.com/video/${p}`);
    } else if (/^yt:/i.test(p)) {
      pushUnique(`YT: ${l}`, `https://www.youtube.com/watch?v=${encodeURIComponent(p.slice(3))}`);
    } else {
      pushUnique(l, /^https?:\/\//i.test(p) ? p : `https://${p}`);
    }
  }

  return links;
}
