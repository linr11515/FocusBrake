export function hostMatches(hostname, domain) {
  const h = String(hostname || "").toLowerCase();
  const d = String(domain || "").toLowerCase().replace(/^www\./, "");
  if (!h || !d) return false;
  return h === d || h.endsWith(`.${d}`);
}

export function extractBilibiliIds(urlStr) {
  const s = String(urlStr || "");
  const bv = s.match(/\/video\/(BV[0-9A-Za-z]+)/i);
  const av = s.match(/\/video\/av(\d+)/i);
  const uid = s.match(/space\.bilibili\.com\/(\d+)/i);
  return {
    bvid: bv ? `BV${bv[1].slice(2)}` : "",
    avid: av ? av[1] : "",
    spaceUid: uid ? uid[1] : "",
  };
}

export function extractYouTubeIds(urlObj) {
  if (!urlObj) return { videoId: "", handle: "" };
  const host = urlObj.hostname.toLowerCase();
  let videoId = "";
  if (hostMatches(host, "youtu.be")) {
    videoId = urlObj.pathname.replace(/^\/+/, "").split("/")[0] || "";
  } else if (hostMatches(host, "youtube.com")) {
    if (urlObj.pathname === "/watch") {
      videoId = urlObj.searchParams.get("v") || "";
    } else {
      const m = urlObj.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{6,})/);
      if (m) videoId = m[1];
    }
  }
  const hm = urlObj.pathname.match(/^\/(@[A-Za-z0-9._-]+)/);
  return {
    videoId,
    handle: hm ? hm[1].toLowerCase() : "",
  };
}
