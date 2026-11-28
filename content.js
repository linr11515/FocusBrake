(() => {
  if (window.__focusbrakeInitialized) return;
  window.__focusbrakeInitialized = true;

  const PALETTE = {
    primary: "#0C5DA5",
    safe: "#00B945",
    warning: "#FF9500",
    urgent: "#FF2C00",
    accent: "#845B97",
    dark: "#474747",
    ink: "#1F2937",
    muted: "#9E9E9E",
  };

  const CAPSULE_POS_KEY = "focusbrake_capsule_pos_v2";
  const SITE_SEARCH_TEMPLATES = {
    "bilibili.com": "https://search.bilibili.com/all?keyword={q}",
    "youtube.com": "https://www.youtube.com/results?search_query={q}",
    "douyin.com": "https://www.douyin.com/search/{q}",
    "xiaohongshu.com": "https://www.xiaohongshu.com/search_result?keyword={q}",
    "zhihu.com": "https://www.zhihu.com/search?type=content&q={q}",
    "weibo.com": "https://s.weibo.com/weibo?q={q}",
    "x.com": "https://x.com/search?q={q}",
    "reddit.com": "https://www.reddit.com/search/?q={q}",
  };

  let port = null;
  let lastUrl = location.href;
  let latestStatus = null;
  let compactMode = false;
  let toastTimer = null;
  let metaDebounceTimer = null;
  let checkingCurtainActive = false;
  let savedHtmlOverflow = null;

  let intentTimerId = null;
  let intentCountdown = 0;
  let intentOpen = false;
  let warnModalKind = "";
  let lastShownWarnEvent = "";
  let lastRewardMinShown = 0;

  let hostEl = null;
  let shadow = null;
  let curtainEl = null;
  let minimalHomeEl = null;
  let mhStreakEl = null;
  let mhBlockedEl = null;
  let mhRewardEl = null;
  let mhQuotaEl = null;
  let mhSearchInput = null;
  let mhPortalEl = null;
  let mhBypassBtn = null;
  let intentModalEl = null;
  let intentBadgeEl = null;
  let intentStatsEl = null;
  let intentSearchInput = null;
  let intentProceedBtn = null;
  let warnModalEl = null;
  let warnCardEl = null;
  let warnBadgeEl = null;
  let warnTitleEl = null;
  let warnDescEl = null;
  let warnTimerEl = null;
  let warnAckBtn = null;

  let widgetWrapEl = null;
  let hudCardEl = null;
  let accentBarEl = null;
  let hudDotEl = null;
  let hudLabelEl = null;
  let hudTimeEl = null;
  let hudFillEl = null;
  let hudFooterEl = null;
  let hudFinishBtn = null;
  let compactPillEl = null;
  let compactDotEl = null;
  let compactTimeEl = null;
  let compactTagEl = null;
  let toastEl = null;
  let graceCardEl = null;
  let graceNumEl = null;
  let graceReasonEl = null;

  let widgetPos = null;
  let dragState = null;

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
  }

  function hostMatches(hostname, domain) {
    const h = String(hostname || "").toLowerCase();
    return h === domain || h.endsWith(`.${domain}`);
  }

  function detectSite(url) {
    try {
      const h = new URL(url).hostname.toLowerCase();
      if (hostMatches(h, "bilibili.com")) return "bilibili";
      if (hostMatches(h, "youtube.com") || hostMatches(h, "youtu.be")) return "youtube";
      return "generic";
    } catch {
      return "generic";
    }
  }

  function isHomepageUrl(url) {
    try {
      const u = new URL(url);
      const h = u.hostname.toLowerCase();
      const p = u.pathname || "/";
      if (hostMatches(h, "xiaohongshu.com") && p === "/explore") return true;
      if (hostMatches(h, "x.com") && p === "/home") return true;
      return p === "/" || p === "" || p === "/index.html";
    } catch {
      return false;
    }
  }

  function buildSearchUrl(url, query) {
    const q = String(query || "").trim();
    let host = "";
    try {
      host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
      host = "";
    }
    for (const [domain, tpl] of Object.entries(SITE_SEARCH_TEMPLATES)) {
      if (hostMatches(host, domain)) {
        if (!q) {
          return domain === "bilibili.com"
            ? "https://search.bilibili.com/"
            : `https://www.${domain}/`;
        }
        return tpl.replace("{q}", encodeURIComponent(q));
      }
    }
    if (!q) return host ? `https://${host}/` : "https://www.google.com/";
    const scoped = host ? `site:${host} ${q}` : q;
    return `https://www.google.com/search?q=${encodeURIComponent(scoped)}`;
  }

  function extractDomMeta() {
    const url = location.href;
    const site = detectSite(url);
    let title = document.title || "";
    let creatorId = "";
    let creatorName = "";
    let partition = "";

    if (site === "bilibili") {
      title = title.replace(/_哔哩哔哩_bilibili$/i, "").trim();
      const spaceMatch = url.match(/space\.bilibili\.com\/(\d+)/i);
      if (spaceMatch) creatorId = spaceMatch[1];

      const upLink =
        document.querySelector(".up-info-container a.up-name") ||
        document.querySelector(".up-detail-top a.up-name") ||
        document.querySelector(".members-info-container a.staff-name") ||
        document.querySelector('a[href*="space.bilibili.com/"]');
      if (upLink) {
        const href = upLink.getAttribute("href") || "";
        const m = href.match(/space\.bilibili\.com\/(\d+)/i);
        if (m && !creatorId) creatorId = m[1];
        const txt = (upLink.textContent || "").trim();
        if (txt) creatorName = txt;
      }

      const tagLink =
        document.querySelector(".video-tag-container .tag-link[href*='/v/']") ||
        document.querySelector(".video-info-detail .tag-link") ||
        document.querySelector(".channel-link");
      if (tagLink) partition = (tagLink.textContent || "").trim();

      const h1 = document.querySelector("h1.video-title");
      if (h1 && h1.textContent) title = h1.textContent.trim();
    } else if (site === "youtube") {
      title = title.replace(/ - YouTube$/i, "").trim();
      const handleMatch = url.match(/youtube\.com\/(@[A-Za-z0-9._-]+)/i);
      if (handleMatch) creatorId = handleMatch[1].toLowerCase();

      const chLink =
        document.querySelector("ytd-video-owner-renderer ytd-channel-name a") ||
        document.querySelector("#owner #channel-name a") ||
        document.querySelector("ytd-channel-name a");
      if (chLink) {
        const href = chLink.getAttribute("href") || "";
        const hm = href.match(/\/(@[A-Za-z0-9._-]+)/i);
        if (hm && !creatorId) creatorId = hm[1].toLowerCase();
        const txt = (chLink.textContent || "").trim();
        if (txt) creatorName = txt;
      }

      const h1 =
        document.querySelector("h1.ytd-watch-metadata yt-formatted-string") ||
        document.querySelector("h1.ytd-watch-metadata");
      if (h1 && h1.textContent) title = h1.textContent.trim();
    }

    return { url, site, title, creatorId, creatorName, partition };
  }

  function pauseAllVideos() {
    document.querySelectorAll("video").forEach((v) => {
      try {
        if (!v.paused) v.pause();
      } catch {
        // Ignore
      }
    });
  }

  function getActiveGroupId() {
    return latestStatus?.currentMatchedGroupId || latestStatus?.activeGroup?.id || "";
  }

  function ensureShadowRoot() {
    if (hostEl && shadow) return;
    document.querySelectorAll("focusbrake-root, bilibrake-root, biliguard-root").forEach((el) => el.remove());
    hostEl = document.createElement("focusbrake-root");
    hostEl.style.display = "block";
    hostEl.style.position = "fixed";
    hostEl.style.top = "0";
    hostEl.style.left = "0";
    hostEl.style.width = "0";
    hostEl.style.height = "0";
    hostEl.style.overflow = "visible";
    hostEl.style.zIndex = "2147483647";
    hostEl.style.pointerEvents = "none";

    shadow = hostEl.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        * {
          box-sizing: border-box;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
        }
        @keyframes fbPulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.25); opacity: 0.7; }
        }
        .fb-curtain {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.94);
          color: #ffffff;
          display: none;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 10px;
          font-size: 14px;
          pointer-events: auto;
          z-index: 2147483647;
        }
        .fb-curtain.show { display: flex; }

        .fb-minimal-home {
          position: fixed;
          inset: 0;
          background: radial-gradient(circle at top right, #eff6ff 0%, #f8fafc 58%, #f1f5f9 100%);
          color: ${PALETTE.ink};
          display: none;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 24px;
          pointer-events: auto;
          z-index: 2147483640;
          overflow-y: auto;
        }
        .fb-minimal-home.show { display: flex; }
        .fb-mh-card {
          width: min(620px, 100%);
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          box-shadow: 0 20px 50px rgba(15, 23, 42, 0.08);
          padding: 30px 28px;
          text-align: center;
        }
        .fb-mh-top {
          display: flex;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 14px;
        }
        .fb-mh-pill {
          font-size: 12px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
          background: #eff6ff;
          color: ${PALETTE.primary};
        }
        .fb-mh-pill.safe { background: #ecfdf5; color: ${PALETTE.safe}; }
        .fb-mh-pill.warn { background: #fff7ed; color: ${PALETTE.warning}; }
        .fb-mh-title { margin: 0 0 6px; font-size: 24px; font-weight: 800; color: ${PALETTE.ink}; }
        .fb-mh-sub { margin: 0 0 20px; font-size: 13px; color: ${PALETTE.dark}; }
        .fb-mh-search { display: flex; gap: 10px; margin-bottom: 14px; }
        .fb-mh-search input {
          flex: 1;
          padding: 12px 15px;
          border-radius: 12px;
          border: 1.5px solid #cbd5e1;
          font-size: 14px;
          outline: none;
        }
        .fb-mh-search input:focus { border-color: ${PALETTE.primary}; }
        .fb-mh-search button {
          padding: 0 20px;
          border-radius: 12px;
          border: none;
          background: ${PALETTE.primary};
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
        }
        .fb-mh-quota { font-size: 12px; color: ${PALETTE.dark}; margin-bottom: 18px; }
        .fb-mh-portal { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-bottom: 18px; }
        .fb-mh-link {
          padding: 6px 11px;
          border-radius: 8px;
          border: 1px solid #bbf7d0;
          background: #f0fdf4;
          color: #166534;
          text-decoration: none;
          font-size: 12px;
          font-weight: 600;
        }
        .fb-mh-link:hover { background: #dcfce7; }
        .fb-mh-bypass {
          border: none;
          background: none;
          color: ${PALETTE.muted};
          font-size: 12px;
          cursor: pointer;
          text-decoration: underline;
        }
        .fb-mh-bypass:hover { color: ${PALETTE.dark}; }

        .fb-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.58);
          backdrop-filter: blur(6px);
          display: none;
          align-items: center;
          justify-content: center;
          padding: 16px;
          pointer-events: auto;
        }
        .fb-intent-backdrop { z-index: 2147483645; }
        .fb-warn-backdrop { z-index: 2147483646; }
        .fb-modal-backdrop.show { display: flex; }

        .fb-modal-card {
          width: min(440px, 100%);
          background: #ffffff;
          border-radius: 16px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 22px 50px rgba(15, 23, 42, 0.25);
          padding: 22px;
          color: ${PALETTE.ink};
        }
        .fb-modal-badge {
          display: inline-block;
          padding: 3px 10px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
          margin-bottom: 8px;
        }
        .fb-modal-title { margin: 0 0 6px; font-size: 18px; font-weight: 800; }
        .fb-modal-desc { margin: 0 0 12px; font-size: 13px; line-height: 1.5; color: ${PALETTE.dark}; }
        .fb-intent-stats {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 9px 12px;
          font-size: 12px;
          color: ${PALETTE.dark};
          margin-bottom: 12px;
        }
        .fb-intent-search { display: flex; gap: 8px; margin-bottom: 14px; }
        .fb-intent-search input {
          flex: 1;
          padding: 9px 11px;
          border-radius: 9px;
          border: 1px solid #cbd5e1;
          font-size: 13px;
          outline: none;
        }
        .fb-intent-search button {
          padding: 0 14px;
          border-radius: 9px;
          border: none;
          background: ${PALETTE.primary};
          color: #ffffff;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .fb-modal-actions { display: flex; flex-direction: column; gap: 8px; }
        .fb-btn-row { display: flex; gap: 8px; }
        .fb-btn-row button { flex: 1; }
        .fb-btn {
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          border: 1px solid transparent;
        }
        .fb-btn-safe { background: #ecfdf5; border-color: #a7f3d0; color: #065f46; }
        .fb-btn-primary { background: ${PALETTE.primary}; color: #ffffff; }
        .fb-btn-primary:disabled { background: #cbd5e1; color: #64748b; cursor: not-allowed; }
        .fb-btn-danger { background: ${PALETTE.urgent}; color: #ffffff; }
        .fb-btn-neutral { background: #f1f5f9; border-color: #cbd5e1; color: ${PALETTE.dark}; }
        .fb-warn-timer {
          text-align: center;
          font-size: 36px;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          margin: 10px 0 16px;
        }

        .fb-widget-wrap {
          position: fixed;
          top: 78px;
          right: 20px;
          pointer-events: auto;
          user-select: none;
          -webkit-user-select: none;
          transition: opacity 0.2s ease;
          z-index: 2147483644;
        }
        .fb-widget-wrap.dimmed { opacity: 0.3; }
        .fb-widget-wrap.dimmed:hover { opacity: 1; }
        .fb-hud-card {
          min-width: 176px;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(10px);
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          box-shadow: 0 10px 28px rgba(15, 23, 42, 0.16);
          overflow: hidden;
          cursor: grab;
          color: ${PALETTE.ink};
        }
        .fb-hud-card:active,
        .fb-compact-pill:active { cursor: grabbing; }
        .fb-hud-accent { height: 3px; width: 100%; background: ${PALETTE.primary}; }
        .fb-hud-body { padding: 9px 12px 10px; }
        .fb-hud-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 4px;
        }
        .fb-hud-status {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 700;
          color: ${PALETTE.dark};
          max-width: 150px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .fb-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: ${PALETTE.primary};
          flex-shrink: 0;
          animation: fbPulse 2s ease-in-out infinite;
        }
        .fb-toggle-btn {
          width: 20px;
          height: 20px;
          border-radius: 6px;
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          color: ${PALETTE.dark};
          font-size: 13px;
          line-height: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
          flex-shrink: 0;
        }
        .fb-toggle-btn:hover { background: #e2e8f0; }
        .fb-hud-time {
          font-size: 22px;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          letter-spacing: 0.4px;
          line-height: 1.15;
          color: ${PALETTE.primary};
        }
        .fb-hud-track {
          margin-top: 6px;
          height: 4px;
          width: 100%;
          border-radius: 999px;
          background: #e2e8f0;
          overflow: hidden;
        }
        .fb-hud-fill {
          height: 100%;
          width: 100%;
          border-radius: 999px;
          background: ${PALETTE.primary};
          transition: width 0.3s ease, background-color 0.25s ease;
        }
        .fb-hud-footer {
          margin-top: 6px;
          font-size: 11px;
          color: ${PALETTE.dark};
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 185px;
        }
        .fb-hud-finish {
          margin-top: 7px;
          width: 100%;
          padding: 4px 8px;
          border-radius: 7px;
          border: 1px solid #fed7aa;
          background: #fff7ed;
          color: #c2410c;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          display: none;
        }
        .fb-hud-finish:hover { background: #ffedd5; }

        .fb-compact-pill {
          display: none;
          align-items: center;
          gap: 7px;
          padding: 7px 11px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(8px);
          border: 1.5px solid ${PALETTE.primary};
          box-shadow: 0 6px 20px rgba(15, 23, 42, 0.16);
          cursor: grab;
          color: ${PALETTE.ink};
          font-size: 13px;
          line-height: 1;
          white-space: nowrap;
        }
        .fb-compact-time {
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          font-size: 13px;
          white-space: nowrap;
        }
        .fb-compact-tag {
          font-size: 11px;
          padding: 2px 6px;
          border-radius: 999px;
          background: #eff6ff;
          color: ${PALETTE.primary};
          font-weight: 600;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .fb-toast {
          position: fixed;
          top: 20px;
          right: 20px;
          max-width: 320px;
          background: #ffffff;
          border-left: 4px solid ${PALETTE.safe};
          border-radius: 10px;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.2);
          padding: 11px 14px;
          font-size: 13px;
          color: ${PALETTE.ink};
          pointer-events: auto;
          display: none;
          z-index: 2147483647;
        }
        .fb-toast.show { display: block; }
        .fb-toast-title { font-weight: 700; margin-bottom: 3px; }

        .fb-grace-card {
          position: fixed;
          top: 24px;
          left: 50%;
          transform: translateX(-50%);
          width: min(450px, calc(100vw - 24px));
          background: rgba(255, 255, 255, 0.98);
          border: 2px solid ${PALETTE.urgent};
          border-radius: 14px;
          box-shadow: 0 16px 42px rgba(255, 44, 0, 0.25);
          padding: 14px 18px;
          display: none;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          pointer-events: auto;
          z-index: 2147483647;
        }
        .fb-grace-card.show { display: flex; }
        .fb-grace-left { display: flex; flex-direction: column; gap: 4px; }
        .fb-grace-title { font-size: 14px; font-weight: 700; color: ${PALETTE.urgent}; }
        .fb-grace-sub { font-size: 12px; color: ${PALETTE.dark}; line-height: 1.4; }
        .fb-grace-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
        .fb-grace-num {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: ${PALETTE.urgent};
          color: #ffffff;
          font-size: 20px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          font-variant-numeric: tabular-nums;
        }
        .fb-grace-btn {
          padding: 8px 12px;
          border-radius: 8px;
          border: none;
          background: ${PALETTE.ink};
          color: #ffffff;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }
      </style>

      <div class="fb-curtain" id="fb-curtain">
        <div style="font-size:16px;font-weight:700;">FocusBrake 正在核验白名单状态…</div>
        <div style="font-size:12px;color:#cbd5e1;">该分组处于休息/冷却期，仅放行白名单学习内容</div>
      </div>

      <div class="fb-minimal-home" id="fb-minimal-home">
        <div class="fb-mh-card">
          <div class="fb-mh-top">
            <span class="fb-mh-pill safe" id="fb-mh-streak">🔥 连续自律 0 天</span>
            <span class="fb-mh-pill warn" id="fb-mh-blocked">🛡️ 本组拦截 0 次</span>
            <span class="fb-mh-pill" id="fb-mh-reward">🎓 学习抵扣 +0m</span>
          </div>
          <h2 class="fb-mh-title">极简专注首页</h2>
          <p class="fb-mh-sub">已屏蔽推荐信息流。需要查资料请直接搜索，或点击下方白名单快捷入口。</p>
          <div class="fb-mh-search">
            <input type="text" id="fb-mh-input" placeholder="输入关键词直接搜索…" />
            <button type="button" id="fb-mh-search-btn">搜索</button>
          </div>
          <div class="fb-mh-quota" id="fb-mh-quota">本次可用 --:-- · 今日可用 --:--</div>
          <div class="fb-mh-portal" id="fb-mh-portal"></div>
          <button type="button" class="fb-mh-bypass" id="fb-mh-bypass">本次临时查看原版首页</button>
        </div>
      </div>

      <div class="fb-modal-backdrop fb-intent-backdrop" id="fb-intent-modal">
        <div class="fb-modal-card">
          <span class="fb-modal-badge" id="fb-intent-badge" style="background:#eff6ff;color:${PALETTE.primary};">意图拦截 · 5秒冷静确认</span>
          <h3 class="fb-modal-title">等一下，这次打开想做什么？</h3>
          <p class="fb-modal-desc">停顿几秒区分“查资料”和“无意识刷内容”。当前计时已暂停。</p>
          <div class="fb-intent-stats" id="fb-intent-stats"></div>
          <div class="fb-intent-search">
            <input type="text" id="fb-intent-input" placeholder="搜学习/技术关键词直接跳转…" />
            <button type="button" id="fb-intent-search-btn">去搜索</button>
          </div>
          <div class="fb-modal-actions">
            <button type="button" class="fb-btn fb-btn-safe" id="fb-intent-close">算了，关掉回去干活</button>
            <button type="button" class="fb-btn fb-btn-primary" id="fb-intent-proceed" disabled>确定放松一下 (5s)</button>
          </div>
        </div>
      </div>

      <div class="fb-modal-backdrop fb-warn-backdrop" id="fb-warn-modal">
        <div class="fb-modal-card" id="fb-warn-card">
          <span class="fb-modal-badge" id="fb-warn-badge">临期提醒</span>
          <h3 class="fb-modal-title" id="fb-warn-title">即将到达使用上限</h3>
          <p class="fb-modal-desc" id="fb-warn-desc"></p>
          <div class="fb-warn-timer" id="fb-warn-timer">--:--</div>
          <div class="fb-btn-row">
            <button type="button" class="fb-btn fb-btn-neutral" id="fb-warn-ack">知道了，准备收尾</button>
            <button type="button" class="fb-btn fb-btn-danger" id="fb-warn-rest">提前关闭并休息</button>
          </div>
        </div>
      </div>

      <div class="fb-toast" id="fb-toast">
        <div class="fb-toast-title" id="fb-toast-title"></div>
        <div id="fb-toast-body"></div>
      </div>

      <div class="fb-grace-card" id="fb-grace-card">
        <div class="fb-grace-left">
          <div class="fb-grace-title" id="fb-grace-reason">时长已到，即将关闭当前分组页面</div>
          <div class="fb-grace-sub">可趁最后几秒收藏或保存进度，倒计时结束将自动关闭本组非白名单标签页</div>
        </div>
        <div class="fb-grace-right">
          <div class="fb-grace-num" id="fb-grace-num">10</div>
          <button type="button" class="fb-grace-btn" id="fb-grace-close-now">立即关闭</button>
        </div>
      </div>

      <div class="fb-widget-wrap" id="fb-widget-wrap">
        <div class="fb-hud-card" id="fb-hud-card" title="按住可拖拽位置">
          <div class="fb-hud-accent" id="fb-hud-accent"></div>
          <div class="fb-hud-body">
            <div class="fb-hud-top">
              <div class="fb-hud-status">
                <span class="fb-dot" id="fb-hud-dot"></span>
                <span id="fb-hud-label">本次剩余</span>
              </div>
              <button type="button" class="fb-toggle-btn" id="fb-btn-collapse" title="收起为胶囊">−</button>
            </div>
            <div class="fb-hud-time" id="fb-hud-time">--:--</div>
            <div class="fb-hud-track">
              <div class="fb-hud-fill" id="fb-hud-fill"></div>
            </div>
            <div class="fb-hud-footer" id="fb-hud-footer">今日剩 --:--</div>
            <button type="button" class="fb-hud-finish" id="fb-btn-finish-session">结束本轮 · 进冷却</button>
          </div>
        </div>

        <div class="fb-compact-pill" id="fb-compact-pill" title="点击展开详情，按住可拖拽">
          <span class="fb-dot" id="fb-compact-dot"></span>
          <span class="fb-compact-time" id="fb-compact-time">--:--</span>
          <span class="fb-compact-tag" id="fb-compact-tag">本次</span>
          <button type="button" class="fb-toggle-btn" id="fb-btn-expand" title="展开倒计时卡片">+</button>
        </div>
      </div>
    `;

    curtainEl = shadow.getElementById("fb-curtain");
    minimalHomeEl = shadow.getElementById("fb-minimal-home");
    mhStreakEl = shadow.getElementById("fb-mh-streak");
    mhBlockedEl = shadow.getElementById("fb-mh-blocked");
    mhRewardEl = shadow.getElementById("fb-mh-reward");
    mhQuotaEl = shadow.getElementById("fb-mh-quota");
    mhSearchInput = shadow.getElementById("fb-mh-input");
    mhPortalEl = shadow.getElementById("fb-mh-portal");
    mhBypassBtn = shadow.getElementById("fb-mh-bypass");

    intentModalEl = shadow.getElementById("fb-intent-modal");
    intentBadgeEl = shadow.getElementById("fb-intent-badge");
    intentStatsEl = shadow.getElementById("fb-intent-stats");
    intentSearchInput = shadow.getElementById("fb-intent-input");
    intentProceedBtn = shadow.getElementById("fb-intent-proceed");

    warnModalEl = shadow.getElementById("fb-warn-modal");
    warnCardEl = shadow.getElementById("fb-warn-card");
    warnBadgeEl = shadow.getElementById("fb-warn-badge");
    warnTitleEl = shadow.getElementById("fb-warn-title");
    warnDescEl = shadow.getElementById("fb-warn-desc");
    warnTimerEl = shadow.getElementById("fb-warn-timer");
    warnAckBtn = shadow.getElementById("fb-warn-ack");

    widgetWrapEl = shadow.getElementById("fb-widget-wrap");
    hudCardEl = shadow.getElementById("fb-hud-card");
    accentBarEl = shadow.getElementById("fb-hud-accent");
    hudDotEl = shadow.getElementById("fb-hud-dot");
    hudLabelEl = shadow.getElementById("fb-hud-label");
    hudTimeEl = shadow.getElementById("fb-hud-time");
    hudFillEl = shadow.getElementById("fb-hud-fill");
    hudFooterEl = shadow.getElementById("fb-hud-footer");
    hudFinishBtn = shadow.getElementById("fb-btn-finish-session");
    compactPillEl = shadow.getElementById("fb-compact-pill");
    compactDotEl = shadow.getElementById("fb-compact-dot");
    compactTimeEl = shadow.getElementById("fb-compact-time");
    compactTagEl = shadow.getElementById("fb-compact-tag");
    toastEl = shadow.getElementById("fb-toast");
    graceCardEl = shadow.getElementById("fb-grace-card");
    graceNumEl = shadow.getElementById("fb-grace-num");
    graceReasonEl = shadow.getElementById("fb-grace-reason");

    const doSearch = (kw) => {
      const groupId = getActiveGroupId();
      chrome.runtime.sendMessage({ type: "APPROVE_INTENT", groupId }, () => {
        location.href = buildSearchUrl(location.href, kw);
      });
    };

    shadow.getElementById("fb-mh-search-btn").addEventListener("click", () => doSearch(mhSearchInput.value));
    mhSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doSearch(mhSearchInput.value);
    });
    mhBypassBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "BYPASS_MINIMAL_HOME" }, (resp) => {
        if (resp?.status) {
          latestStatus = resp.status;
          renderStatus();
        }
      });
    });

    shadow.getElementById("fb-intent-search-btn").addEventListener("click", () =>
      doSearch(intentSearchInput.value)
    );
    intentSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doSearch(intentSearchInput.value);
    });
    shadow.getElementById("fb-intent-close").addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "INTENT_CLOSE_TAB", groupId: getActiveGroupId() }, () => {});
    });
    intentProceedBtn.addEventListener("click", () => {
      if (intentProceedBtn.disabled) return;
      chrome.runtime.sendMessage({ type: "APPROVE_INTENT", groupId: getActiveGroupId() }, (resp) => {
        closeIntentModal();
        if (resp?.status) {
          latestStatus = resp.status;
          renderStatus();
        }
      });
    });

    warnAckBtn.addEventListener("click", () => {
      warnModalKind = "";
      warnModalEl.classList.remove("show");
    });
    shadow.getElementById("fb-warn-rest").addEventListener("click", () => {
      warnModalKind = "";
      warnModalEl.classList.remove("show");
      chrome.runtime.sendMessage({ type: "EARLY_REST_CLOSE", groupId: getActiveGroupId() }, () => {});
    });

    shadow.getElementById("fb-grace-close-now").addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "CLOSE_NOW", groupId: getActiveGroupId() }, () => {});
    });

    hudFinishBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    hudFinishBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      chrome.runtime.sendMessage({ type: "FINISH_SESSION_NOW", groupId: getActiveGroupId() }, () => {});
    });

    const collapseBtn = shadow.getElementById("fb-btn-collapse");
    const expandBtn = shadow.getElementById("fb-btn-expand");
    collapseBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    collapseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      compactMode = true;
      updateModeVisibility();
    });
    expandBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    expandBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      compactMode = false;
      updateModeVisibility();
    });

    widgetWrapEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      if (e.target && e.target.closest("button")) return;
      const rect = widgetWrapEl.getBoundingClientRect();
      dragState = {
        startX: e.clientX,
        startY: e.clientY,
        origLeft: rect.left,
        origTop: rect.top,
        moved: false,
      };
      widgetWrapEl.setPointerCapture(e.pointerId);
    });
    widgetWrapEl.addEventListener("pointermove", (e) => {
      if (!dragState) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      if (!dragState.moved && Math.hypot(dx, dy) > 5) dragState.moved = true;
      if (dragState.moved) applyWidgetPos(dragState.origLeft + dx, dragState.origTop + dy);
    });
    widgetWrapEl.addEventListener("pointerup", (e) => {
      if (!dragState) return;
      const wasMoved = dragState.moved;
      dragState = null;
      try {
        widgetWrapEl.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      if (wasMoved && widgetPos) {
        chrome.storage.local.set({ [CAPSULE_POS_KEY]: widgetPos }).catch(() => {});
      } else if (compactMode) {
        compactMode = false;
        updateModeVisibility();
      }
    });

    updateModeVisibility();
    mountHost();
  }

  function updateModeVisibility() {
    if (!hudCardEl || !compactPillEl) return;
    hudCardEl.style.display = compactMode ? "none" : "block";
    compactPillEl.style.display = compactMode ? "inline-flex" : "none";
    if (widgetPos) applyWidgetPos(widgetPos.left, widgetPos.top);
  }

  function applyWidgetPos(left, top) {
    if (!widgetWrapEl) return;
    const w = widgetWrapEl.offsetWidth || 176;
    const h = widgetWrapEl.offsetHeight || 92;
    const clampedLeft = Math.max(8, Math.min(window.innerWidth - w - 8, left));
    const clampedTop = Math.max(8, Math.min(window.innerHeight - h - 8, top));
    widgetPos = { left: clampedLeft, top: clampedTop };
    widgetWrapEl.style.left = `${clampedLeft}px`;
    widgetWrapEl.style.top = `${clampedTop}px`;
    widgetWrapEl.style.right = "auto";
    widgetWrapEl.style.bottom = "auto";
  }

  function mountHost() {
    if (!hostEl) return;
    const container = document.fullscreenElement || document.documentElement;
    if (container && hostEl.parentElement !== container) {
      container.appendChild(hostEl);
    }
    if (widgetPos) applyWidgetPos(widgetPos.left, widgetPos.top);
  }

  function showToast(title, body, borderColor) {
    if (!toastEl) return;
    shadow.getElementById("fb-toast-title").textContent = title;
    shadow.getElementById("fb-toast-body").textContent = body;
    toastEl.style.borderLeftColor = borderColor;
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 6000);
  }

  function openIntentModal(settings, activeGroup) {
    if (intentOpen) return;
    intentOpen = true;
    const gateSec = Math.max(1, Number(settings.intentGateSeconds) || 5);
    intentCountdown = gateSec;
    if (intentBadgeEl) {
      intentBadgeEl.textContent = `${activeGroup?.name || "受控分组"} · 意图拦截 ${gateSec}秒`;
    }
    intentModalEl.classList.add("show");
    pauseAllVideos();

    const sessionMin = activeGroup?.sessionLimitMin || 15;
    const updateBtn = () => {
      if (intentCountdown <= 0) {
        intentProceedBtn.disabled = false;
        intentProceedBtn.textContent = `确定放松一下（开始本轮 ${sessionMin} 分钟）`;
      } else {
        intentProceedBtn.disabled = true;
        intentProceedBtn.textContent = `确定放松一下 (${intentCountdown}s)`;
      }
    };
    updateBtn();

    if (intentTimerId) clearInterval(intentTimerId);
    intentTimerId = setInterval(() => {
      if (document.hidden) return;
      if (intentCountdown > 0) {
        intentCountdown -= 1;
        updateBtn();
      } else {
        clearInterval(intentTimerId);
        intentTimerId = null;
      }
    }, 1000);
  }

  function closeIntentModal() {
    if (!intentOpen) return;
    intentOpen = false;
    if (intentTimerId) {
      clearInterval(intentTimerId);
      intentTimerId = null;
    }
    if (intentModalEl) intentModalEl.classList.remove("show");
  }

  function setMinimalHomeVisible(show) {
    if (!minimalHomeEl) return;
    minimalHomeEl.classList.toggle("show", show);
    if (document.documentElement) {
      if (show) {
        if (savedHtmlOverflow === null) savedHtmlOverflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = "hidden";
      } else if (savedHtmlOverflow !== null) {
        document.documentElement.style.overflow = savedHtmlOverflow;
        savedHtmlOverflow = null;
      }
    }
  }

  function renderMinimalHome(settings, state, activeGroup, gs, remaining) {
    mhStreakEl.textContent = `🔥 连续自律 ${state.streakDays || 0} 天`;
    mhBlockedEl.textContent = `🛡️ 本组拦截 ${gs.blockedAttemptsToday || 0} 次`;
    mhRewardEl.textContent = `🎓 学习抵扣 +${gs.studyRewardMinToday || 0}m`;
    mhQuotaEl.textContent = `${activeGroup?.name || "当前分组"} · 本次可用 ${formatMMSS(
      remaining.sessionRemainingSec
    )} · 今日可用 ${formatMMSS(remaining.dailyRemainingSec)}`;
    mhBypassBtn.textContent = settings.pauseOnHomeEnabled
      ? "本次临时查看原版首页（首页不计时）"
      : "本次临时查看原版首页（进入计时）";

    mhPortalEl.innerHTML = "";
    const links = [];
    for (const c of settings.whitelist?.creators || []) {
      if (c.site === "youtube" && c.id) {
        links.push({
          label: `YT：${c.name || c.id}`,
          href: `https://www.youtube.com/${c.id.startsWith("@") ? c.id : `@${c.id}`}`,
        });
      } else if (c.id) {
        links.push({
          label: `UP：${c.name || c.id}`,
          href: `https://space.bilibili.com/${c.id}`,
        });
      }
    }
    for (const item of settings.whitelist?.urls || []) {
      const p = typeof item === "string" ? item : item.pattern;
      const l = typeof item === "string" ? item : item.label || item.pattern;
      if (/^BV[0-9A-Za-z]+$/i.test(p)) {
        links.push({ label: `视频：${l}`, href: `https://www.bilibili.com/video/${p}` });
      } else if (/^yt:/i.test(p)) {
        links.push({ label: `YT：${l}`, href: `https://www.youtube.com/watch?v=${p.slice(3)}` });
      } else if (p) {
        links.push({ label: l, href: /^https?:\/\//i.test(p) ? p : `https://${p}` });
      }
    }

    for (const item of links.slice(0, 6)) {
      const a = document.createElement("a");
      a.className = "fb-mh-link";
      a.href = item.href;
      a.textContent = item.label;
      mhPortalEl.appendChild(a);
    }
  }

  function openWarnModal(kind, settings, activeGroup, remaining) {
    warnModalKind = kind;
    const is1m = kind === "1m";
    const color = is1m ? PALETTE.urgent : PALETTE.warning;
    const bg = is1m ? "#fef2f2" : "#fff7ed";
    const gName = activeGroup?.name || "当前分组";

    warnCardEl.style.borderColor = color;
    warnBadgeEl.style.background = bg;
    warnBadgeEl.style.color = color;
    warnBadgeEl.textContent = is1m ? `${gName} · 最后 1 分钟` : `${gName} · 剩余不足 5 分钟`;
    warnTitleEl.textContent = is1m ? "即将到点自动关闭本组页面" : "注意收尾，快到本轮休息时间了";
    warnDescEl.textContent = is1m
      ? `倒计时归零后将给 ${settings.graceSeconds} 秒保存缓冲，随后自动关闭本组非白名单标签页。`
      : `本组可用剩余 ${formatMMSS(remaining.effectiveRemainingSec)}，请逐步收尾当前内容。`;
    warnTimerEl.style.color = color;
    warnTimerEl.textContent = formatMMSS(remaining.effectiveRemainingSec);
    warnAckBtn.textContent = is1m ? "收到，最后 1 分钟" : "知道了，准备收尾";
    warnModalEl.classList.add("show");
  }

  function handleEvents(events, settings, activeGroup, gs, remaining) {
    if (!Array.isArray(events) || events.length === 0) return;
    const gid = activeGroup?.id || "";
    for (const ev of events) {
      if (ev.groupId && gid && ev.groupId !== gid) continue;
      if (
        ev.type === "VOLUNTARY_SESSION_RESET" ||
        ev.type === "COOLDOWN_ENDED" ||
        ev.type === "EXTENSION_GRANTED" ||
        ev.type === "DAY_RESET"
      ) {
        lastShownWarnEvent = "";
        warnModalKind = "";
        if (warnModalEl) warnModalEl.classList.remove("show");
      }
      if (ev.type === "WARN_5MIN" && lastShownWarnEvent !== "WARN_5MIN" && lastShownWarnEvent !== "WARN_1MIN") {
        lastShownWarnEvent = "WARN_5MIN";
        if (settings.popupWarnEnabled) openWarnModal("5m", settings, activeGroup, remaining);
      } else if (ev.type === "WARN_1MIN" && lastShownWarnEvent !== "WARN_1MIN") {
        lastShownWarnEvent = "WARN_1MIN";
        if (settings.popupWarnEnabled) openWarnModal("1m", settings, activeGroup, remaining);
      } else if (ev.type === "STUDY_REWARD_EARNED") {
        if ((gs.studyRewardMinToday || 0) > lastRewardMinShown) {
          lastRewardMinShown = gs.studyRewardMinToday || 0;
          showToast(
            "🎓 白名单学习抵扣到账",
            `${activeGroup?.name || "当前分组"}专注学习达标！今日额外额度已累计至 +${lastRewardMinShown} 分钟`,
            PALETTE.safe
          );
        }
      }
    }
  }

  function setCheckingCurtain(show) {
    ensureShadowRoot();
    mountHost();
    checkingCurtainActive = show;
    curtainEl.classList.toggle("show", show);
    if (show) pauseAllVideos();
  }

  function renderStatus() {
    if (!latestStatus || !latestStatus.currentMatchedGroupId) return;
    ensureShadowRoot();
    mountHost();

    const {
      state,
      settings,
      activeGroup,
      activeGroupState: gs,
      remaining,
      currentWhitelistMatch,
      minimalHomeBypassed,
      isPausedOnHomepage,
      events,
    } = latestStatus;

    if (!activeGroup || !gs) return;
    handleEvents(events, settings, activeGroup, gs, remaining);

    const isWhitelisted = Boolean(currentWhitelistMatch?.matched);
    const isGrace = gs.lockMode === "grace";
    const isLocked = gs.lockMode === "cooldown" || gs.lockMode === "daily";

    if (checkingCurtainActive && (!isLocked || isWhitelisted)) {
      setCheckingCurtain(false);
    }

    const pausedOnHome =
      Boolean(isPausedOnHomepage) ||
      (gs.lockMode === "none" && Boolean(settings.pauseOnHomeEnabled) && isHomepageUrl(location.href));

    const showMinimalHome =
      Boolean(settings.minimalHomeEnabled) &&
      isHomepageUrl(location.href) &&
      gs.lockMode === "none" &&
      !minimalHomeBypassed;
    setMinimalHomeVisible(showMinimalHome);
    if (showMinimalHome) {
      renderMinimalHome(settings, state, activeGroup, gs, remaining);
    }

    const needIntent =
      Boolean(settings.intentGateEnabled) &&
      !gs.intentApprovedForSession &&
      gs.lockMode === "none" &&
      !isWhitelisted &&
      !pausedOnHome &&
      !showMinimalHome;
    if (needIntent) {
      intentStatsEl.textContent = `${activeGroup.name} · 今日已用 ${Math.floor(
        gs.dailyUsedSec / 60
      )}/${activeGroup.dailyLimitMin + (gs.dailyBonusMin || 0) + (gs.studyRewardMinToday || 0)} 分钟 · 今日拦截 ${
        gs.blockedAttemptsToday || 0
      } 次 · 🔥 ${state.streakDays || 0} 天`;
      openIntentModal(settings, activeGroup);
    } else {
      closeIntentModal();
    }

    if (warnModalKind) {
      if (isGrace || isLocked || isWhitelisted) {
        warnModalKind = "";
        warnModalEl.classList.remove("show");
      } else {
        warnTimerEl.textContent = formatMMSS(remaining.effectiveRemainingSec);
      }
    }

    if (isGrace) {
      const totalDaily =
        activeGroup.dailyLimitMin + (gs.dailyBonusMin || 0) + (gs.studyRewardMinToday || 0);
      const reasonMsg =
        gs.lockReason === "daily"
          ? `${activeGroup.name} 今日 ${totalDaily} 分钟额度已用完，即将关闭`
          : `${activeGroup.name} 单次 ${activeGroup.sessionLimitMin} 分钟已到，即将冷却 ${activeGroup.cooldownMin} 分钟`;
      graceReasonEl.textContent = reasonMsg;
      graceNumEl.textContent = String(remaining.graceRemainingSec);
      graceCardEl.classList.add("show");
    } else {
      graceCardEl.classList.remove("show");
    }

    if (isWhitelisted) {
      accentBarEl.style.background = PALETTE.safe;
      hudDotEl.style.background = PALETTE.safe;
      hudDotEl.style.animation = "fbPulse 2s ease-in-out infinite";
      hudLabelEl.textContent = `${activeGroup.name} · 白名单`;
      hudTimeEl.textContent = formatMMSS(gs.studyUsedSecToday || 0);
      hudTimeEl.style.color = PALETTE.safe;
      const pct = settings.studyRewardEnabled
        ? Math.min(100, (remaining.studyProgressSec / Math.max(1, remaining.studyUnitSec)) * 100)
        : 100;
      hudFillEl.style.width = `${pct.toFixed(1)}%`;
      hudFillEl.style.background = PALETTE.safe;
      hudFooterEl.textContent = settings.studyRewardEnabled
        ? remaining.studyRewardCapReached
          ? `学习抵扣已满 +${gs.studyRewardMinToday}m`
          : `再学 ${Math.ceil(remaining.studyRemainingToNextRewardSec / 60)}m 奖+${settings.rewardMinutesPerUnit}m`
        : currentWhitelistMatch.reason || "免计时放行";
      hudFooterEl.style.color = PALETTE.safe;

      compactPillEl.style.borderColor = PALETTE.safe;
      compactDotEl.style.background = PALETTE.safe;
      compactTimeEl.textContent = "免计时";
      compactTagEl.textContent = "白名单";
      compactTagEl.style.background = "#ecfdf5";
      compactTagEl.style.color = PALETTE.safe;
      hudFinishBtn.style.display = "none";
    } else {
      const eff = remaining.effectiveRemainingSec;
      let accent = PALETTE.primary;
      let bg = "#eff6ff";
      if (isGrace || eff <= 60) {
        accent = PALETTE.urgent;
        bg = "#fef2f2";
      } else if (eff <= 300) {
        accent = PALETTE.warning;
        bg = "#fff7ed";
      } else if (pausedOnHome) {
        accent = "#64748B";
        bg = "#f1f5f9";
      }

      const totalBudgetSec =
        remaining.effectiveReason === "daily" ? remaining.dailyTotalSec : remaining.sessionTotalSec;
      const pct = isGrace ? 0 : Math.max(0, Math.min(100, (eff / Math.max(1, totalBudgetSec)) * 100));

      accentBarEl.style.background = accent;
      hudDotEl.style.background = accent;
      hudDotEl.style.animation =
        pausedOnHome || showMinimalHome || needIntent ? "none" : "fbPulse 2s ease-in-out infinite";
      hudLabelEl.textContent = showMinimalHome
        ? `${activeGroup.name} · 极简首页`
        : pausedOnHome
          ? `${activeGroup.name} · 首页暂停`
          : needIntent
            ? `${activeGroup.name} · 意图确认`
            : isGrace
              ? "即将自动关闭"
              : `${activeGroup.name} · ${remaining.effectiveReason === "daily" ? "今日剩" : "本次剩"}`;
      hudTimeEl.textContent = isGrace ? `${remaining.graceRemainingSec}s` : formatMMSS(eff);
      hudTimeEl.style.color = accent;
      hudFillEl.style.width = `${pct.toFixed(1)}%`;
      hudFillEl.style.background = accent;
      hudFooterEl.textContent = `今日剩 ${formatMMSS(remaining.dailyRemainingSec)} · 🔥${state.streakDays || 0}天`;
      hudFooterEl.style.color = PALETTE.dark;

      compactPillEl.style.borderColor = accent;
      compactDotEl.style.background = accent;
      compactTimeEl.textContent = isGrace ? `${remaining.graceRemainingSec}s` : formatMMSS(eff);
      compactTagEl.textContent = isGrace
        ? "即将关闭"
        : pausedOnHome
          ? "暂停"
          : remaining.effectiveReason === "daily"
            ? "今日"
            : "本次";
      compactTagEl.style.background = bg;
      compactTagEl.style.color = accent;
      hudFinishBtn.style.display =
        gs.lockMode === "none" && !showMinimalHome && !needIntent && gs.sessionUsedSec > 0
          ? "block"
          : "none";
    }

    const inFullscreen = Boolean(document.fullscreenElement);
    const shouldDim = inFullscreen && !isGrace && !isWhitelisted && remaining.effectiveRemainingSec > 60;
    widgetWrapEl.classList.toggle("dimmed", shouldDim);
  }

  function sendPageMeta() {
    const meta = extractDomMeta();
    try {
      chrome.runtime.sendMessage({ type: "PAGE_META_UPDATE", meta }, (resp) => {
        if (chrome.runtime.lastError) return;
        if (resp?.status) {
          latestStatus = resp.status;
          renderStatus();
        }
      });
    } catch {
      // Extension context invalidated
    }
  }

  function requestInitialStatus() {
    try {
      chrome.runtime.sendMessage({ type: "GET_STATUS" }, (resp) => {
        if (chrome.runtime.lastError || !resp?.status) return;
        latestStatus = resp.status;
        const lm = latestStatus.activeGroupState?.lockMode;
        if (
          latestStatus.currentMatchedGroupId &&
          (lm === "cooldown" || lm === "daily") &&
          !latestStatus.currentWhitelistMatch?.matched
        ) {
          setCheckingCurtain(true);
        }
        renderStatus();
      });
    } catch {
      // Ignore
    }
  }

  function scheduleMetaSync() {
    if (metaDebounceTimer) clearTimeout(metaDebounceTimer);
    metaDebounceTimer = setTimeout(() => sendPageMeta(), 180);
  }

  function onUrlMaybeChanged() {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      const lm = latestStatus?.activeGroupState?.lockMode;
      if (lm === "cooldown" || lm === "daily") {
        setCheckingCurtain(true);
      }
      sendPageMeta();
      setTimeout(sendPageMeta, 900);
    }
  }

  function connectPort() {
    try {
      port = chrome.runtime.connect({ name: "focusbrake-page" });
      port.onMessage.addListener((msg) => {
        if (msg?.type === "STATUS_PUSH" && msg.payload) {
          latestStatus = msg.payload;
          renderStatus();
        }
      });
      port.onDisconnect.addListener(() => {
        port = null;
        setTimeout(() => {
          if (document.visibilityState !== "hidden") connectPort();
        }, 2000);
      });
    } catch {
      // Ignore
    }
  }

  try {
    chrome.storage.local.get(CAPSULE_POS_KEY, (res) => {
      if (res && res[CAPSULE_POS_KEY]) {
        widgetPos = res[CAPSULE_POS_KEY];
        if (widgetWrapEl) applyWidgetPos(widgetPos.left, widgetPos.top);
      }
    });
  } catch {
    // Ignore
  }

  if (document.documentElement) {
    ensureShadowRoot();
    mountHost();
  }

  requestInitialStatus();
  setTimeout(() => {
    if (!latestStatus) requestInitialStatus();
  }, 800);

  connectPort();

  const origPushState = history.pushState;
  const origReplaceState = history.replaceState;
  history.pushState = function (...args) {
    const ret = origPushState.apply(this, args);
    onUrlMaybeChanged();
    return ret;
  };
  history.replaceState = function (...args) {
    const ret = origReplaceState.apply(this, args);
    onUrlMaybeChanged();
    return ret;
  };
  window.addEventListener("popstate", onUrlMaybeChanged);
  setInterval(onUrlMaybeChanged, 1000);

  document.addEventListener("fullscreenchange", () => {
    mountHost();
    renderStatus();
  });

  window.addEventListener("resize", () => {
    if (widgetPos) applyWidgetPos(widgetPos.left, widgetPos.top);
  });

  document.addEventListener("DOMContentLoaded", () => {
    ensureShadowRoot();
    mountHost();
    sendPageMeta();
    setTimeout(sendPageMeta, 1000);
  });

  if (document.readyState !== "loading") {
    ensureShadowRoot();
    mountHost();
    scheduleMetaSync();
  }
})();
