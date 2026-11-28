(() => {
  if (window.__bilibrakeInitialized) return;
  window.__bilibrakeInitialized = true;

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

  const CAPSULE_POS_KEY = "bilibrake_capsule_pos_v2";

  let port = null;
  let lastUrl = location.href;
  let latestStatus = null;
  let compactMode = false;
  let toastTimer = null;
  let metaDebounceTimer = null;
  let checkingCurtainActive = false;
  let savedHtmlOverflow = null;

  // Minimal home / Intent / Warning modal state
  let intentTimerId = null;
  let intentCountdown = 0;
  let intentOpen = false;
  let warnModalKind = ""; // "" | "5m" | "1m"
  let lastShownWarnEvent = "";
  let lastRewardMinShown = 0;

  // Shadow DOM refs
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
  let intentModalEl = null;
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

  let widgetPos = null; // { left, top }
  let dragState = null;

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
  }

  function isHomepageUrl(url) {
    try {
      const u = new URL(url);
      if (u.hostname !== "www.bilibili.com" && u.hostname !== "bilibili.com") return false;
      return u.pathname === "/" || u.pathname === "" || u.pathname === "/index.html";
    } catch {
      return false;
    }
  }

  function extractDomMeta() {
    const url = location.href;
    let title = document.title || "";
    title = title.replace(/_哔哩哔哩_bilibili$/i, "").trim();

    let upUid = "";
    let upName = "";
    let partition = "";

    const spaceMatch = url.match(/space\.bilibili\.com\/(\d+)/i);
    if (spaceMatch) {
      upUid = spaceMatch[1];
    }

    const upLink =
      document.querySelector(".up-info-container a.up-name") ||
      document.querySelector(".up-detail-top a.up-name") ||
      document.querySelector(".members-info-container a.staff-name") ||
      document.querySelector('a[href*="space.bilibili.com/"]');
    if (upLink) {
      const href = upLink.getAttribute("href") || "";
      const m = href.match(/space\.bilibili\.com\/(\d+)/i);
      if (m && !upUid) upUid = m[1];
      const txt = (upLink.textContent || "").trim();
      if (txt) upName = txt;
    }

    const tagLink =
      document.querySelector(".video-tag-container .tag-link[href*='/v/']") ||
      document.querySelector(".video-info-detail .tag-link") ||
      document.querySelector(".channel-link");
    if (tagLink) {
      partition = (tagLink.textContent || "").trim();
    }

    const h1 = document.querySelector("h1.video-title");
    if (h1 && h1.textContent) {
      title = h1.textContent.trim();
    }

    return { url, title, upUid, upName, partition };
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

  function ensureShadowRoot() {
    if (hostEl && shadow) return;
    document.querySelectorAll("bilibrake-root, biliguard-root").forEach((el) => el.remove());
    hostEl = document.createElement("bilibrake-root");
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
        @keyframes bgPulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.25); opacity: 0.7; }
        }
        .bg-curtain {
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
        .bg-curtain.show { display: flex; }

        /* Minimal Homepage Overlay */
        .bg-minimal-home {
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
        .bg-minimal-home.show { display: flex; }
        .bg-mh-card {
          width: min(620px, 100%);
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          box-shadow: 0 20px 50px rgba(15, 23, 42, 0.08);
          padding: 30px 28px;
          text-align: center;
        }
        .bg-mh-top {
          display: flex;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 14px;
        }
        .bg-mh-pill {
          font-size: 12px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
          background: #eff6ff;
          color: ${PALETTE.primary};
        }
        .bg-mh-pill.safe {
          background: #ecfdf5;
          color: ${PALETTE.safe};
        }
        .bg-mh-pill.warn {
          background: #fff7ed;
          color: ${PALETTE.warning};
        }
        .bg-mh-title {
          margin: 0 0 6px;
          font-size: 24px;
          font-weight: 800;
          color: ${PALETTE.ink};
        }
        .bg-mh-sub {
          margin: 0 0 20px;
          font-size: 13px;
          color: ${PALETTE.dark};
        }
        .bg-mh-search {
          display: flex;
          gap: 10px;
          margin-bottom: 14px;
        }
        .bg-mh-search input {
          flex: 1;
          padding: 12px 15px;
          border-radius: 12px;
          border: 1.5px solid #cbd5e1;
          font-size: 14px;
          outline: none;
        }
        .bg-mh-search input:focus {
          border-color: ${PALETTE.primary};
        }
        .bg-mh-search button {
          padding: 0 20px;
          border-radius: 12px;
          border: none;
          background: ${PALETTE.primary};
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
        }
        .bg-mh-quota {
          font-size: 12px;
          color: ${PALETTE.dark};
          margin-bottom: 18px;
        }
        .bg-mh-portal {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px;
          margin-bottom: 18px;
        }
        .bg-mh-link {
          padding: 6px 11px;
          border-radius: 8px;
          border: 1px solid #bbf7d0;
          background: #f0fdf4;
          color: #166534;
          text-decoration: none;
          font-size: 12px;
          font-weight: 600;
        }
        .bg-mh-link:hover { background: #dcfce7; }
        .bg-mh-bypass {
          border: none;
          background: none;
          color: ${PALETTE.muted};
          font-size: 12px;
          cursor: pointer;
          text-decoration: underline;
        }
        .bg-mh-bypass:hover { color: ${PALETTE.dark}; }

        /* Mindful Intent Modal */
        .bg-modal-backdrop {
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
        .bg-intent-backdrop { z-index: 2147483645; }
        .bg-warn-backdrop { z-index: 2147483646; }
        .bg-modal-backdrop.show { display: flex; }

        .bg-modal-card {
          width: min(440px, 100%);
          background: #ffffff;
          border-radius: 16px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 22px 50px rgba(15, 23, 42, 0.25);
          padding: 22px;
          color: ${PALETTE.ink};
        }
        .bg-modal-badge {
          display: inline-block;
          padding: 3px 10px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
          margin-bottom: 8px;
        }
        .bg-modal-title {
          margin: 0 0 6px;
          font-size: 18px;
          font-weight: 800;
        }
        .bg-modal-desc {
          margin: 0 0 12px;
          font-size: 13px;
          line-height: 1.5;
          color: ${PALETTE.dark};
        }
        .bg-intent-stats {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 9px 12px;
          font-size: 12px;
          color: ${PALETTE.dark};
          margin-bottom: 12px;
        }
        .bg-intent-search {
          display: flex;
          gap: 8px;
          margin-bottom: 14px;
        }
        .bg-intent-search input {
          flex: 1;
          padding: 9px 11px;
          border-radius: 9px;
          border: 1px solid #cbd5e1;
          font-size: 13px;
          outline: none;
        }
        .bg-intent-search button {
          padding: 0 14px;
          border-radius: 9px;
          border: none;
          background: ${PALETTE.primary};
          color: #ffffff;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .bg-modal-actions {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .bg-btn-row {
          display: flex;
          gap: 8px;
        }
        .bg-btn-row button {
          flex: 1;
        }
        .bg-btn {
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          border: 1px solid transparent;
        }
        .bg-btn-safe {
          background: #ecfdf5;
          border-color: #a7f3d0;
          color: #065f46;
        }
        .bg-btn-primary {
          background: ${PALETTE.primary};
          color: #ffffff;
        }
        .bg-btn-primary:disabled {
          background: #cbd5e1;
          color: #64748b;
          cursor: not-allowed;
        }
        .bg-btn-danger {
          background: ${PALETTE.urgent};
          color: #ffffff;
        }
        .bg-btn-neutral {
          background: #f1f5f9;
          border-color: #cbd5e1;
          color: ${PALETTE.dark};
        }

        .bg-warn-timer {
          text-align: center;
          font-size: 36px;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          margin: 10px 0 16px;
        }

        /* Floating HUD Widget */
        .bg-widget-wrap {
          position: fixed;
          top: 78px;
          right: 20px;
          pointer-events: auto;
          user-select: none;
          -webkit-user-select: none;
          transition: opacity 0.2s ease;
          z-index: 2147483644;
        }
        .bg-widget-wrap.dimmed { opacity: 0.3; }
        .bg-widget-wrap.dimmed:hover { opacity: 1; }
        .bg-hud-card {
          min-width: 168px;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(10px);
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          box-shadow: 0 10px 28px rgba(15, 23, 42, 0.16);
          overflow: hidden;
          cursor: grab;
          color: ${PALETTE.ink};
        }
        .bg-hud-card:active,
        .bg-compact-pill:active { cursor: grabbing; }
        .bg-hud-accent {
          height: 3px;
          width: 100%;
          background: ${PALETTE.primary};
        }
        .bg-hud-body { padding: 9px 12px 10px; }
        .bg-hud-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 4px;
        }
        .bg-hud-status {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 700;
          color: ${PALETTE.dark};
        }
        .bg-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: ${PALETTE.primary};
          flex-shrink: 0;
          animation: bgPulse 2s ease-in-out infinite;
        }
        .bg-toggle-btn {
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
        }
        .bg-toggle-btn:hover { background: #e2e8f0; }
        .bg-hud-time {
          font-size: 22px;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          letter-spacing: 0.4px;
          line-height: 1.15;
          color: ${PALETTE.primary};
        }
        .bg-hud-track {
          margin-top: 6px;
          height: 4px;
          width: 100%;
          border-radius: 999px;
          background: #e2e8f0;
          overflow: hidden;
        }
        .bg-hud-fill {
          height: 100%;
          width: 100%;
          border-radius: 999px;
          background: ${PALETTE.primary};
          transition: width 0.3s ease, background-color 0.25s ease;
        }
        .bg-hud-footer {
          margin-top: 6px;
          font-size: 11px;
          color: ${PALETTE.dark};
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 175px;
        }
        .bg-hud-finish {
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
        .bg-hud-finish:hover {
          background: #ffedd5;
        }
        .bg-compact-pill {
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
        .bg-compact-time {
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          font-size: 13px;
          white-space: nowrap;
        }
        .bg-compact-tag {
          font-size: 11px;
          padding: 2px 6px;
          border-radius: 999px;
          background: #eff6ff;
          color: ${PALETTE.primary};
          font-weight: 600;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .bg-toast {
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
        .bg-toast.show { display: block; }
        .bg-toast-title { font-weight: 700; margin-bottom: 3px; }

        .bg-grace-card {
          position: fixed;
          top: 24px;
          left: 50%;
          transform: translateX(-50%);
          width: min(440px, calc(100vw - 24px));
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
        .bg-grace-card.show { display: flex; }
        .bg-grace-left { display: flex; flex-direction: column; gap: 4px; }
        .bg-grace-title { font-size: 14px; font-weight: 700; color: ${PALETTE.urgent}; }
        .bg-grace-sub { font-size: 12px; color: ${PALETTE.dark}; line-height: 1.4; }
        .bg-grace-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
        .bg-grace-num {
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
        .bg-grace-btn {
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

      <div class="bg-curtain" id="bg-curtain">
        <div style="font-size:16px;font-weight:700;">BiliBrake 正在核验白名单状态…</div>
        <div style="font-size:12px;color:#cbd5e1;">处于休息/冷却期，仅放行白名单学习视频</div>
      </div>

      <!-- Minimal Homepage -->
      <div class="bg-minimal-home" id="bg-minimal-home">
        <div class="bg-mh-card">
          <div class="bg-mh-top">
            <span class="bg-mh-pill safe" id="bg-mh-streak">🔥 连续自律 0 天</span>
            <span class="bg-mh-pill warn" id="bg-mh-blocked">🛡️ 今日拦截 0 次</span>
            <span class="bg-mh-pill" id="bg-mh-reward">🎓 学习抵扣 +0m</span>
          </div>
          <h2 class="bg-mh-title">极简专注首页</h2>
          <p class="bg-mh-sub">已屏蔽推荐信息流。需要查资料请直接搜索，或点击下方白名单快捷入口。</p>
          <div class="bg-mh-search">
            <input type="text" id="bg-mh-input" placeholder="输入关键词搜索 B 站视频 / 课程…" />
            <button type="button" id="bg-mh-search-btn">搜索</button>
          </div>
          <div class="bg-mh-quota" id="bg-mh-quota">本次可用 --:-- · 今日可用 --:--</div>
          <div class="bg-mh-portal" id="bg-mh-portal"></div>
          <button type="button" class="bg-mh-bypass" id="bg-mh-bypass">本次临时查看原版 B 站首页（进入计时）</button>
        </div>
      </div>

      <!-- Mindful Intent Gate -->
      <div class="bg-modal-backdrop bg-intent-backdrop" id="bg-intent-modal">
        <div class="bg-modal-card">
          <span class="bg-modal-badge" id="bg-intent-badge" style="background:#eff6ff;color:${PALETTE.primary};">意图拦截 · 5秒冷静确认</span>
          <h3 class="bg-modal-title">等一下，这次打开 B 站想做什么？</h3>
          <p class="bg-modal-desc">停顿几秒区分“查资料”和“无意识刷视频”。当前计时已暂停。</p>
          <div class="bg-intent-stats" id="bg-intent-stats"></div>
          <div class="bg-intent-search">
            <input type="text" id="bg-intent-input" placeholder="搜学习/技术关键词直接跳转…" />
            <button type="button" id="bg-intent-search-btn">去搜索</button>
          </div>
          <div class="bg-modal-actions">
            <button type="button" class="bg-btn bg-btn-safe" id="bg-intent-close">算了，关掉回去干活</button>
            <button type="button" class="bg-btn bg-btn-primary" id="bg-intent-proceed" disabled>确定放松一下 (3s)</button>
          </div>
        </div>
      </div>

      <!-- 5m / 1m Warning Modal -->
      <div class="bg-modal-backdrop bg-warn-backdrop" id="bg-warn-modal">
        <div class="bg-modal-card" id="bg-warn-card">
          <span class="bg-modal-badge" id="bg-warn-badge">临期提醒</span>
          <h3 class="bg-modal-title" id="bg-warn-title">即将到达使用上限</h3>
          <p class="bg-modal-desc" id="bg-warn-desc"></p>
          <div class="bg-warn-timer" id="bg-warn-timer">--:--</div>
          <div class="bg-btn-row">
            <button type="button" class="bg-btn bg-btn-neutral" id="bg-warn-ack">知道了，准备收尾</button>
            <button type="button" class="bg-btn bg-btn-danger" id="bg-warn-rest">提前关闭并休息</button>
          </div>
        </div>
      </div>

      <div class="bg-toast" id="bg-toast">
        <div class="bg-toast-title" id="bg-toast-title"></div>
        <div id="bg-toast-body"></div>
      </div>

      <div class="bg-grace-card" id="bg-grace-card">
        <div class="bg-grace-left">
          <div class="bg-grace-title" id="bg-grace-reason">时长已到，即将关闭 B 站</div>
          <div class="bg-grace-sub">可趁最后几秒收藏视频，倒计时结束将自动关闭所有非白名单标签页</div>
        </div>
        <div class="bg-grace-right">
          <div class="bg-grace-num" id="bg-grace-num">10</div>
          <button type="button" class="bg-grace-btn" id="bg-grace-close-now">立即关闭</button>
        </div>
      </div>

      <div class="bg-widget-wrap" id="bg-widget-wrap">
        <div class="bg-hud-card" id="bg-hud-card" title="按住可拖拽位置">
          <div class="bg-hud-accent" id="bg-hud-accent"></div>
          <div class="bg-hud-body">
            <div class="bg-hud-top">
              <div class="bg-hud-status">
                <span class="bg-dot" id="bg-hud-dot"></span>
                <span id="bg-hud-label">本次剩余</span>
              </div>
              <button type="button" class="bg-toggle-btn" id="bg-btn-collapse" title="收起为胶囊">−</button>
            </div>
            <div class="bg-hud-time" id="bg-hud-time">--:--</div>
            <div class="bg-hud-track">
              <div class="bg-hud-fill" id="bg-hud-fill"></div>
            </div>
            <div class="bg-hud-footer" id="bg-hud-footer">今日剩 --:--</div>
            <button type="button" class="bg-hud-finish" id="bg-btn-finish-session">结束本轮 · 进冷却</button>
          </div>
        </div>

        <div class="bg-compact-pill" id="bg-compact-pill" title="点击展开详情，按住可拖拽">
          <span class="bg-dot" id="bg-compact-dot"></span>
          <span class="bg-compact-time" id="bg-compact-time">--:--</span>
          <span class="bg-compact-tag" id="bg-compact-tag">本次</span>
          <button type="button" class="bg-toggle-btn" id="bg-btn-expand" title="展开倒计时卡片">+</button>
        </div>
      </div>
    `;

    curtainEl = shadow.getElementById("bg-curtain");
    minimalHomeEl = shadow.getElementById("bg-minimal-home");
    mhStreakEl = shadow.getElementById("bg-mh-streak");
    mhBlockedEl = shadow.getElementById("bg-mh-blocked");
    mhRewardEl = shadow.getElementById("bg-mh-reward");
    mhQuotaEl = shadow.getElementById("bg-mh-quota");
    mhSearchInput = shadow.getElementById("bg-mh-input");
    mhPortalEl = shadow.getElementById("bg-mh-portal");

    intentModalEl = shadow.getElementById("bg-intent-modal");
    intentStatsEl = shadow.getElementById("bg-intent-stats");
    intentSearchInput = shadow.getElementById("bg-intent-input");
    intentProceedBtn = shadow.getElementById("bg-intent-proceed");

    warnModalEl = shadow.getElementById("bg-warn-modal");
    warnCardEl = shadow.getElementById("bg-warn-card");
    warnBadgeEl = shadow.getElementById("bg-warn-badge");
    warnTitleEl = shadow.getElementById("bg-warn-title");
    warnDescEl = shadow.getElementById("bg-warn-desc");
    warnTimerEl = shadow.getElementById("bg-warn-timer");
    warnAckBtn = shadow.getElementById("bg-warn-ack");

    widgetWrapEl = shadow.getElementById("bg-widget-wrap");
    hudCardEl = shadow.getElementById("bg-hud-card");
    accentBarEl = shadow.getElementById("bg-hud-accent");
    hudDotEl = shadow.getElementById("bg-hud-dot");
    hudLabelEl = shadow.getElementById("bg-hud-label");
    hudTimeEl = shadow.getElementById("bg-hud-time");
    hudFillEl = shadow.getElementById("bg-hud-fill");
    hudFooterEl = shadow.getElementById("bg-hud-footer");
    hudFinishBtn = shadow.getElementById("bg-btn-finish-session");
    compactPillEl = shadow.getElementById("bg-compact-pill");
    compactDotEl = shadow.getElementById("bg-compact-dot");
    compactTimeEl = shadow.getElementById("bg-compact-time");
    compactTagEl = shadow.getElementById("bg-compact-tag");
    toastEl = shadow.getElementById("bg-toast");
    graceCardEl = shadow.getElementById("bg-grace-card");
    graceNumEl = shadow.getElementById("bg-grace-num");
    graceReasonEl = shadow.getElementById("bg-grace-reason");

    // Minimal Home Actions
    const doSearch = (kw) => {
      const q = (kw || "").trim();
      chrome.runtime.sendMessage({ type: "APPROVE_INTENT" }, () => {
        if (q) {
          location.href = `https://search.bilibili.com/all?keyword=${encodeURIComponent(q)}`;
        } else {
          location.href = "https://search.bilibili.com/";
        }
      });
    };

    shadow.getElementById("bg-mh-search-btn").addEventListener("click", () => {
      doSearch(mhSearchInput.value);
    });
    mhSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doSearch(mhSearchInput.value);
    });
    shadow.getElementById("bg-mh-bypass").addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "BYPASS_MINIMAL_HOME" }, (resp) => {
        if (resp?.status) {
          latestStatus = resp.status;
          renderStatus();
        }
      });
    });

    // Intent Gate Actions
    shadow.getElementById("bg-intent-search-btn").addEventListener("click", () => {
      doSearch(intentSearchInput.value);
    });
    intentSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doSearch(intentSearchInput.value);
    });
    shadow.getElementById("bg-intent-close").addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "INTENT_CLOSE_TAB" }, () => {});
    });
    intentProceedBtn.addEventListener("click", () => {
      if (intentProceedBtn.disabled) return;
      chrome.runtime.sendMessage({ type: "APPROVE_INTENT" }, (resp) => {
        closeIntentModal();
        if (resp?.status) {
          latestStatus = resp.status;
          renderStatus();
        }
      });
    });

    // Warning Modal Actions
    warnAckBtn.addEventListener("click", () => {
      warnModalKind = "";
      warnModalEl.classList.remove("show");
    });
    shadow.getElementById("bg-warn-rest").addEventListener("click", () => {
      warnModalKind = "";
      warnModalEl.classList.remove("show");
      chrome.runtime.sendMessage({ type: "EARLY_REST_CLOSE" }, () => {});
    });

    // Grace & HUD actions
    shadow.getElementById("bg-grace-close-now").addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "CLOSE_NOW" }, () => {});
    });

    hudFinishBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    hudFinishBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      chrome.runtime.sendMessage({ type: "FINISH_SESSION_NOW" }, () => {});
    });

    const collapseBtn = shadow.getElementById("bg-btn-collapse");
    const expandBtn = shadow.getElementById("bg-btn-expand");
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

    // Pointer drag on HUD widget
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
      if (dragState.moved) {
        applyWidgetPos(dragState.origLeft + dx, dragState.origTop + dy);
      }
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
    const w = widgetWrapEl.offsetWidth || 168;
    const h = widgetWrapEl.offsetHeight || 90;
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
    shadow.getElementById("bg-toast-title").textContent = title;
    shadow.getElementById("bg-toast-body").textContent = body;
    toastEl.style.borderLeftColor = borderColor;
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 6000);
  }

  function openIntentModal(settings, state, remaining) {
    if (intentOpen) return;
    intentOpen = true;
    const gateSec = Math.max(1, Number(settings.intentGateSeconds) || 5);
    intentCountdown = gateSec;
    const badgeEl = shadow.getElementById("bg-intent-badge");
    if (badgeEl) badgeEl.textContent = `意图拦截 · ${gateSec}秒冷静确认`;
    intentModalEl.classList.add("show");
    pauseAllVideos();

    const updateBtn = () => {
      if (intentCountdown <= 0) {
        intentProceedBtn.disabled = false;
        intentProceedBtn.textContent = `确定放松一下（开始本次 ${settings.sessionLimitMin} 分钟）`;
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
        if (savedHtmlOverflow === null) {
          savedHtmlOverflow = document.documentElement.style.overflow;
        }
        document.documentElement.style.overflow = "hidden";
      } else if (savedHtmlOverflow !== null) {
        document.documentElement.style.overflow = savedHtmlOverflow;
        savedHtmlOverflow = null;
      }
    }
  }

  function renderMinimalHome(settings, state, remaining) {
    mhStreakEl.textContent = `🔥 连续自律 ${state.streakDays || 0} 天`;
    mhBlockedEl.textContent = `🛡️ 今日拦截 ${state.blockedAttemptsToday || 0} 次`;
    mhRewardEl.textContent = `🎓 学习抵扣 +${state.studyRewardMinToday || 0}m`;
    mhQuotaEl.textContent = `本次可用 ${formatMMSS(remaining.sessionRemainingSec)} · 今日可用 ${formatMMSS(
      remaining.dailyRemainingSec
    )}`;
    const bypassBtn = shadow.getElementById("bg-mh-bypass");
    if (bypassBtn) {
      bypassBtn.textContent = settings.pauseOnHomeEnabled
        ? "本次临时查看原版 B 站首页（首页不计时）"
        : "本次临时查看原版 B 站首页（进入计时）";
    }

    mhPortalEl.innerHTML = "";
    const links = [];
    for (const u of settings.whitelist?.upIds || []) {
      if (u.uid) {
        links.push({ label: `UP：${u.name || u.uid}`, href: `https://space.bilibili.com/${u.uid}` });
      }
    }
    for (const item of settings.whitelist?.urls || []) {
      const p = typeof item === "string" ? item : item.pattern;
      const l = typeof item === "string" ? item : item.label || item.pattern;
      if (/^BV[0-9A-Za-z]+$/i.test(p)) {
        links.push({ label: `视频：${l}`, href: `https://www.bilibili.com/video/${p}` });
      } else if (p) {
        links.push({ label: l, href: /^https?:\/\//i.test(p) ? p : `https://${p}` });
      }
    }

    for (const item of links.slice(0, 6)) {
      const a = document.createElement("a");
      a.className = "bg-mh-link";
      a.href = item.href;
      a.textContent = item.label;
      mhPortalEl.appendChild(a);
    }
  }

  function openWarnModal(kind, settings, remaining) {
    warnModalKind = kind;
    const is1m = kind === "1m";
    const color = is1m ? PALETTE.urgent : PALETTE.warning;
    const bg = is1m ? "#fef2f2" : "#fff7ed";

    warnCardEl.style.borderColor = color;
    warnBadgeEl.style.background = bg;
    warnBadgeEl.style.color = color;
    warnBadgeEl.textContent = is1m ? "最后 1 分钟强提醒" : "剩余不足 5 分钟";
    warnTitleEl.textContent = is1m ? "即将到点自动关闭 B 站" : "注意收尾，快到本轮休息时间了";
    warnDescEl.textContent = is1m
      ? `倒计时归零后将给 ${settings.graceSeconds} 秒收藏缓冲，随后自动关闭所有非白名单标签页。`
      : `本次剩余与今日剩余中较小值为 ${formatMMSS(remaining.effectiveRemainingSec)}，请逐步收尾当前视频。`;
    warnTimerEl.style.color = color;
    warnTimerEl.textContent = formatMMSS(remaining.effectiveRemainingSec);
    warnAckBtn.textContent = is1m ? "收到，最后 1 分钟" : "知道了，准备收尾";
    warnModalEl.classList.add("show");
  }

  function handleEvents(events, settings, state, remaining) {
    if (!Array.isArray(events) || events.length === 0) return;
    for (const ev of events) {
      if (ev === "VOLUNTARY_SESSION_RESET" || ev === "COOLDOWN_ENDED" || ev === "EXTENSION_GRANTED" || ev === "DAY_RESET") {
        lastShownWarnEvent = "";
        warnModalKind = "";
        if (warnModalEl) warnModalEl.classList.remove("show");
      }
      if (ev === "WARN_5MIN" && lastShownWarnEvent !== "WARN_5MIN" && lastShownWarnEvent !== "WARN_1MIN") {
        lastShownWarnEvent = "WARN_5MIN";
        if (settings.popupWarnEnabled) {
          openWarnModal("5m", settings, remaining);
        }
      } else if (ev === "WARN_1MIN" && lastShownWarnEvent !== "WARN_1MIN") {
        lastShownWarnEvent = "WARN_1MIN";
        if (settings.popupWarnEnabled) {
          openWarnModal("1m", settings, remaining);
        }
      } else if (ev === "STUDY_REWARD_EARNED") {
        if ((state.studyRewardMinToday || 0) > lastRewardMinShown) {
          lastRewardMinShown = state.studyRewardMinToday || 0;
          showToast(
            "🎓 白名单学习抵扣到账",
            `专注学习达标！今日可用额度已额外奖励至 +${lastRewardMinShown} 分钟`,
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
    if (!latestStatus) return;
    ensureShadowRoot();
    mountHost();

    const { state, settings, remaining, currentWhitelistMatch, minimalHomeBypassed, events } = latestStatus;
    handleEvents(events, settings, state, remaining);

    const isWhitelisted = Boolean(currentWhitelistMatch?.matched);
    const isGrace = state.lockMode === "grace";
    const isLocked = state.lockMode === "cooldown" || state.lockMode === "daily";

    if (checkingCurtainActive && (!isLocked || isWhitelisted)) {
      setCheckingCurtain(false);
    }

    // 1. Minimal Homepage check
    const pausedOnHome =
      Boolean(latestStatus.isPausedOnHomepage) ||
      (state.lockMode === "none" && Boolean(settings.pauseOnHomeEnabled) && isHomepageUrl(location.href));

    const showMinimalHome =
      Boolean(settings.minimalHomeEnabled) &&
      isHomepageUrl(location.href) &&
      state.lockMode === "none" &&
      !minimalHomeBypassed;
    setMinimalHomeVisible(showMinimalHome);
    if (showMinimalHome) {
      renderMinimalHome(settings, state, remaining);
    }

    // 2. Mindful Intent Gate check
    const needIntent =
      Boolean(settings.intentGateEnabled) &&
      !state.intentApprovedForSession &&
      state.lockMode === "none" &&
      !isWhitelisted &&
      !pausedOnHome &&
      !showMinimalHome;
    if (needIntent) {
      intentStatsEl.textContent = `今日已刷 ${Math.floor(state.dailyUsedSec / 60)} 分钟 · 今日拦截 ${
        state.blockedAttemptsToday || 0
      } 次 · 🔥 连续自律 ${state.streakDays || 0} 天`;
      openIntentModal(settings, state, remaining);
    } else {
      closeIntentModal();
    }

    // 3. Keep 5m / 1m Warning Modal synced or auto-dismissed on grace/lock/whitelist
    if (warnModalKind) {
      if (isGrace || isLocked || isWhitelisted) {
        warnModalKind = "";
        warnModalEl.classList.remove("show");
      } else {
        warnTimerEl.textContent = formatMMSS(remaining.effectiveRemainingSec);
      }
    }

    // 4. Grace ultimatum card
    if (isGrace) {
      const totalDaily = settings.dailyLimitMin + (state.dailyBonusMin || 0) + (state.studyRewardMinToday || 0);
      const reasonMsg =
        state.lockReason === "daily"
          ? `今日 ${totalDaily} 分钟额度已用完，即将关闭页面`
          : `单次 ${settings.sessionLimitMin} 分钟已到，即将进入 ${settings.cooldownMin} 分钟冷却`;
      graceReasonEl.textContent = reasonMsg;
      graceNumEl.textContent = String(remaining.graceRemainingSec);
      graceCardEl.classList.add("show");
    } else {
      graceCardEl.classList.remove("show");
    }

    // 5. Floating HUD Card
    if (isWhitelisted) {
      accentBarEl.style.background = PALETTE.safe;
      hudDotEl.style.background = PALETTE.safe;
      hudLabelEl.textContent = "白名单学习中";
      hudTimeEl.textContent = formatMMSS(state.studyUsedSecToday || 0);
      hudTimeEl.style.color = PALETTE.safe;
      const pct = settings.studyRewardEnabled
        ? Math.min(100, (remaining.studyProgressSec / Math.max(1, remaining.studyUnitSec)) * 100)
        : 100;
      hudFillEl.style.width = `${pct.toFixed(1)}%`;
      hudFillEl.style.background = PALETTE.safe;
      hudFooterEl.textContent = settings.studyRewardEnabled
        ? remaining.studyRewardCapReached
          ? `学习抵扣已满 +${state.studyRewardMinToday}m`
          : `再学 ${Math.ceil(remaining.studyRemainingToNextRewardSec / 60)}m 奖+${settings.rewardMinutesPerUnit}m`
        : currentWhitelistMatch.reason || "免计时放行";
      hudFooterEl.style.color = PALETTE.safe;

      hudDotEl.style.animation = "bgPulse 2s ease-in-out infinite";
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
      hudDotEl.style.animation = pausedOnHome || showMinimalHome || needIntent ? "none" : "bgPulse 2s ease-in-out infinite";
      hudLabelEl.textContent = showMinimalHome
        ? "极简首页(暂停)"
        : pausedOnHome
          ? "首页不计时(暂停)"
          : needIntent
            ? "意图确认(暂停)"
            : isGrace
              ? "即将自动关闭"
              : remaining.effectiveReason === "daily"
                ? "今日可用剩余"
                : "本次可用剩余";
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
        state.lockMode === "none" && !showMinimalHome && !needIntent && state.sessionUsedSec > 0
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
        const lm = latestStatus.state.lockMode;
        if ((lm === "cooldown" || lm === "daily") && !latestStatus.currentWhitelistMatch?.matched) {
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
      if (latestStatus && (latestStatus.state.lockMode === "cooldown" || latestStatus.state.lockMode === "daily")) {
        setCheckingCurtain(true);
      }
      sendPageMeta();
      setTimeout(sendPageMeta, 900);
    }
  }

  function connectPort() {
    try {
      port = chrome.runtime.connect({ name: "bili-page" });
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
