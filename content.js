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

  const FALLBACK_CONTENT_I18N = {
    en: {
      curtainTitle: "FocusBrake is verifying whitelist status…",
      curtainSub: "This group is resting / locked — only whitelisted study content is allowed",
      mhTitle: "Minimal Focus Homepage",
      mhSub: "Algorithmic recommendations hidden. Search directly or jump to your whitelisted study portals.",
      mhInputPlaceholder: "Search directly by keyword…",
      mhSearchBtn: "Search",
      mhStreak: "🔥 {n}d streak",
      mhBlocked: "🛡️ {n} blocked",
      mhReward: "🎓 Study +{n}m",
      mhQuota: "{name} · Session {session} · Daily {daily}",
      mhBypassPaused: "Temporarily view original homepage (timer paused)",
      mhBypassTiming: "Temporarily view original homepage (starts timer)",
      intentBadge: "{name} · Intent Gate ({sec}s)",
      intentTitle: "Wait — what is your intent right now?",
      intentDesc: "Pause briefly to separate purposeful study from mindless scrolling. Timer is paused.",
      intentInputPlaceholder: "Search study / tech topic directly…",
      intentSearchBtn: "Search",
      intentClose: "Never mind — close tab & get back to work",
      intentProceedWait: "Proceed for a break ({sec}s)",
      intentProceedReady: "Proceed for a break (start {min} min session)",
      intentStats: "{name} · Today {used}/{total} min · Blocked {blocked} · 🔥 {streak}d streak",
      warnBadge5: "{name} · Under 5 Min Left",
      warnBadge1: "{name} · Final 1 Min",
      warnTitle5: "Wrap up soon — break time is approaching",
      warnTitle1: "Tabs in this group will close automatically soon",
      warnDesc5: "{rem} remaining in this group. Start wrapping up your current item.",
      warnDesc1: "{sec}s grace window after timer hits zero, then non-whitelisted tabs in this group close.",
      warnAck5: "Got it, wrapping up",
      warnAck1: "Got it — final minute",
      warnRest: "Close Now & Rest",
      graceTitle: "Quota reached — closing non-whitelisted tabs soon",
      graceSub: "Save bookmarks or progress now; non-whitelisted tabs in this group will auto-close at zero.",
      graceCloseNow: "Close Now",
      graceReasonDaily: "{name} reached its {total}m daily limit — closing soon",
      graceReasonSession: "{name} finished {session}m session — entering {cooldown}m cooldown",
      hudCardTitle: "Drag to reposition",
      hudFinishBtn: "End Round · Cooldown",
      hudCollapseTitle: "Minimize to pill",
      hudExpandTitle: "Expand timer card",
      compactTitle: "Click to expand, drag to move",
      hudWhitelistLabel: "{name} · Whitelist",
      hudStudyMax: "Daily study bonus maxed (+{min}m)",
      hudStudyNext: "{min}m more study for +{reward}m",
      hudWhitelistAllow: "Whitelisted · Untimed",
      compactExempt: "Exempt",
      compactTagWl: "Whitelist",
      hudMinimal: "{name} · Minimal Home",
      hudHomePaused: "{name} · Home Paused",
      hudIntentWait: "{name} · Intent Gate",
      hudClosingSoon: "Closing Soon",
      hudGroupLeft: "{name} · {kind}",
      hudDailyLeft: "Daily",
      hudSessionLeft: "Session",
      hudFooter: "Daily left {daily} · 🔥 {streak}d",
      compactGrace: "Closing",
      compactPaused: "Paused",
      studyToastTitle: "🎓 Study Bonus Earned!",
      studyToastBody: "{name} study milestone reached! Daily bonus is now +{min} min",
      defaultGroupName: "Monitored Group",
    },
    zh: {
      curtainTitle: "FocusBrake 正在核验白名单状态…",
      curtainSub: "该分组处于休息/冷却期，仅放行白名单学习内容",
      mhTitle: "极简专注首页",
      mhSub: "已屏蔽推荐信息流。需要查资料请直接搜索，或点击下方白名单快捷入口。",
      mhInputPlaceholder: "输入关键词直接搜索…",
      mhSearchBtn: "搜索",
      mhStreak: "🔥 连续自律 {n} 天",
      mhBlocked: "🛡️ 本组拦截 {n} 次",
      mhReward: "🎓 学习抵扣 +{n}m",
      mhQuota: "{name} · 本次可用 {session} · 今日可用 {daily}",
      mhBypassPaused: "本次临时查看原版首页（首页不计时）",
      mhBypassTiming: "本次临时查看原版首页（进入计时）",
      intentBadge: "{name} · 意图拦截 {sec}秒",
      intentTitle: "等一下，这次打开想做什么？",
      intentDesc: "停顿几秒区分“查资料”和“无意识刷内容”。当前计时已暂停。",
      intentInputPlaceholder: "搜学习/技术关键词直接跳转…",
      intentSearchBtn: "去搜索",
      intentClose: "算了，关掉回去干活",
      intentProceedWait: "确定放松一下 ({sec}s)",
      intentProceedReady: "确定放松一下（开始本轮 {min} 分钟）",
      intentStats: "{name} · 今日已用 {used}/{total} 分钟 · 今日拦截 {blocked} 次 · 🔥 {streak} 天",
      warnBadge5: "{name} · 剩余不足 5 分钟",
      warnBadge1: "{name} · 最后 1 分钟",
      warnTitle5: "注意收尾，快到本轮休息时间了",
      warnTitle1: "即将到点自动关闭本组页面",
      warnDesc5: "本组可用剩余 {rem}，请逐步收尾当前内容。",
      warnDesc1: "倒计时归零后将给 {sec} 秒保存缓冲，随后自动关闭本组非白名单标签页。",
      warnAck5: "知道了，准备收尾",
      warnAck1: "收到，最后 1 分钟",
      warnRest: "提前关闭并休息",
      graceTitle: "时长已到，即将关闭当前分组页面",
      graceSub: "可趁最后几秒收藏或保存进度，倒计时结束将自动关闭本组非白名单标签页",
      graceCloseNow: "立即关闭",
      graceReasonDaily: "{name} 今日 {total} 分钟额度已用完，即将关闭",
      graceReasonSession: "{name} 单次 {session} 分钟已到，即将冷却 {cooldown} 分钟",
      hudCardTitle: "按住可拖拽位置",
      hudFinishBtn: "结束本轮 · 进冷却",
      hudCollapseTitle: "收起为胶囊",
      hudExpandTitle: "展开倒计时卡片",
      compactTitle: "点击展开详情，按住可拖拽",
      hudWhitelistLabel: "{name} · 白名单",
      hudStudyMax: "学习抵扣已满 +{min}m",
      hudStudyNext: "再学 {min}m 奖+{reward}m",
      hudWhitelistAllow: "免计时放行",
      compactExempt: "免计时",
      compactTagWl: "白名单",
      hudMinimal: "{name} · 极简首页",
      hudHomePaused: "{name} · 首页暂停",
      hudIntentWait: "{name} · 意图确认",
      hudClosingSoon: "即将自动关闭",
      hudGroupLeft: "{name} · {kind}",
      hudDailyLeft: "今日剩",
      hudSessionLeft: "本次剩",
      hudFooter: "今日剩 {daily} · 🔥{streak}天",
      compactGrace: "即将关闭",
      compactPaused: "暂停",
      studyToastTitle: "🎓 白名单学习抵扣到账",
      studyToastBody: "{name} 专注学习达标！今日额外额度已累计至 +{min} 分钟",
      defaultGroupName: "受控分组",
    },
  };

  let port = null;
  let lastUrl = location.href;
  let latestStatus = null;
  let lastAppliedLang = "";
  let compactMode = false;
  let toastTimer = null;
  let metaDebounceTimer = null;
  let urlPollIntervalId = null;
  let domObserver = null;
  let contextCleaned = false;
  let lastSentMetaSig = "";
  let checkingCurtainActive = false;
  let savedHtmlOverflow = null;
  const regexCache = new Map();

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

  function isRuntimeAlive() {
    if (contextCleaned) return false;
    try {
      return typeof chrome !== "undefined" && Boolean(chrome.runtime?.id);
    } catch {
      return false;
    }
  }

  function cleanupOnContextInvalidated() {
    if (contextCleaned) return;
    contextCleaned = true;
    if (urlPollIntervalId) {
      clearInterval(urlPollIntervalId);
      urlPollIntervalId = null;
    }
    if (intentTimerId) {
      clearInterval(intentTimerId);
      intentTimerId = null;
    }
    if (metaDebounceTimer) {
      clearTimeout(metaDebounceTimer);
      metaDebounceTimer = null;
    }
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (domObserver) {
      domObserver.disconnect();
      domObserver = null;
    }
    if (savedHtmlOverflow !== null && document.documentElement) {
      document.documentElement.style.overflow = savedHtmlOverflow;
      savedHtmlOverflow = null;
    }
    if (hostEl) {
      hostEl.remove();
      hostEl = null;
      shadow = null;
    }
  }

  function safeSendMessage(msg, cb) {
    if (!isRuntimeAlive()) {
      cleanupOnContextInvalidated();
      return;
    }
    try {
      chrome.runtime.sendMessage(msg, (resp) => {
        try {
          if (chrome.runtime?.lastError) {
            if (/context invalidated/i.test(chrome.runtime.lastError.message || "")) {
              cleanupOnContextInvalidated();
            }
            return;
          }
          if (typeof cb === "function") cb(resp);
        } catch {
          cleanupOnContextInvalidated();
        }
      });
    } catch {
      cleanupOnContextInvalidated();
    }
  }

  function compileRegex(pattern, flags = "i") {
    if (!pattern || typeof pattern !== "string") return null;
    const key = `${flags}:${pattern}`;
    if (regexCache.has(key)) return regexCache.get(key);
    try {
      const rx = new RegExp(pattern, flags);
      regexCache.set(key, rx);
      return rx;
    } catch {
      regexCache.set(key, null);
      return null;
    }
  }

  function resolveContentLang() {
    if (latestStatus?.lang) return latestStatus.lang;
    const sLang = latestStatus?.settings?.language;
    if (sLang && sLang !== "auto") return sLang;
    const nav = String(navigator.language || "en").toLowerCase();
    if (nav.startsWith("zh")) return "zh";
    if (nav.startsWith("ja")) return "ja";
    if (nav.startsWith("ko")) return "ko";
    return "en";
  }

  function ct(key, vars = {}) {
    const dict = latestStatus?.contentI18n;
    const fallbackDict =
      resolveContentLang() === "zh" ? FALLBACK_CONTENT_I18N.zh : FALLBACK_CONTENT_I18N.en;
    let tpl = (dict && dict[key]) || fallbackDict[key] || FALLBACK_CONTENT_I18N.en[key] || key;
    for (const [k, v] of Object.entries(vars)) {
      tpl = tpl.replaceAll(`{${k}}`, String(v));
    }
    return tpl;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
  }

  function isHomepageUrl(url) {
    if (
      latestStatus?.currentTabMeta?.url === url &&
      typeof latestStatus?.isCurrentPageHomepage === "boolean"
    ) {
      return latestStatus.isCurrentPageHomepage;
    }
    try {
      const u = new URL(url);
      const host = u.hostname.toLowerCase();
      const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
      const siteInfo = latestStatus?.siteInfo;
      if (siteInfo?.homeExcludedHosts?.some((ex) => host === ex || host.endsWith(`.${ex}`))) {
        return false;
      }
      const paths = siteInfo?.homePaths || ["/", "", "/index.html"];
      return paths.includes(p);
    } catch {
      return false;
    }
  }

  function buildSearchUrl(url, query) {
    const q = String(query || "").trim();
    const siteInfo = latestStatus?.siteInfo;
    if (siteInfo?.searchTemplate) {
      if (!q) return siteInfo.homeRootUrl || `https://${siteInfo.domains?.[0] || ""}/`;
      return siteInfo.searchTemplate.replace("{q}", encodeURIComponent(q));
    }
    let host = "";
    try {
      host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
      host = "";
    }
    if (!q) return host ? `https://${host}/` : "https://www.google.com/";
    const scoped = host ? `site:${host} ${q}` : q;
    return `https://www.google.com/search?q=${encodeURIComponent(scoped)}`;
  }

  function extractDomMeta() {
    const url = location.href;
    const siteInfo = latestStatus?.siteInfo || null;
    const site = siteInfo?.id || "generic";
    const selectors = siteInfo?.domSelectors || null;

    if (isHomepageUrl(url)) {
      return {
        url,
        site,
        title: document.title || "",
        creatorId: "",
        creatorName: "",
        partition: "",
      };
    }

    let title = document.title || "";
    let creatorId = "";
    let creatorName = "";
    let partition = "";

    if (selectors) {
      const titleSuffixRx = compileRegex(selectors.titleSuffixRegex, "i");
      if (titleSuffixRx) {
        title = title.replace(titleSuffixRx, "").trim();
      }
      for (const sel of selectors.title || []) {
        const el = document.querySelector(sel);
        if (el && el.textContent && el.textContent.trim()) {
          title = el.textContent.trim().slice(0, 120);
          break;
        }
      }

      const creatorHrefRx = compileRegex(selectors.creatorHrefRegex, "i");
      const prefix = selectors.creatorPrefix || "";
      const lowerSites = site === "youtube" || site === "x" || site === "reddit";

      if (creatorHrefRx) {
        const urlMatch = url.match(creatorHrefRx);
        if (urlMatch && urlMatch[1]) {
          creatorId = `${prefix}${urlMatch[1]}`;
          if (lowerSites) creatorId = creatorId.toLowerCase();
        }
      }

      for (const sel of selectors.creatorLink || []) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const href = el.getAttribute("href") || "";
        if (!creatorId && creatorHrefRx) {
          const hm = href.match(creatorHrefRx);
          if (hm && hm[1]) {
            creatorId = `${prefix}${hm[1]}`;
            if (lowerSites) creatorId = creatorId.toLowerCase();
          }
        }
        const txt = (el.textContent || "").trim();
        if (txt) creatorName = txt;
        if (creatorId || creatorName) break;
      }

      if (site === "reddit" && creatorId && !creatorName) {
        creatorName = creatorId;
      }

      for (const sel of selectors.partition || []) {
        const el = document.querySelector(sel);
        if (el && el.textContent) {
          partition = el.textContent.trim();
          if (partition) break;
        }
      }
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

  function applyContentI18n(force = false) {
    if (!shadow) return;
    const sig = `${resolveContentLang()}|${latestStatus?.contentI18n?.mhTitle || ""}`;
    if (!force && sig === lastAppliedLang) return;
    lastAppliedLang = sig;

    const map = {
      "fb-curtain-title": "curtainTitle",
      "fb-curtain-sub": "curtainSub",
      "fb-mh-title": "mhTitle",
      "fb-mh-sub": "mhSub",
      "fb-mh-search-btn": "mhSearchBtn",
      "fb-intent-title": "intentTitle",
      "fb-intent-desc": "intentDesc",
      "fb-intent-search-btn": "intentSearchBtn",
      "fb-intent-close": "intentClose",
      "fb-warn-rest": "warnRest",
      "fb-grace-title": "graceTitle",
      "fb-grace-sub": "graceSub",
      "fb-grace-close-now": "graceCloseNow",
      "fb-btn-finish-session": "hudFinishBtn",
    };
    for (const [id, key] of Object.entries(map)) {
      const el = shadow.getElementById(id);
      if (el) el.textContent = ct(key);
    }

    if (mhSearchInput) mhSearchInput.setAttribute("placeholder", ct("mhInputPlaceholder"));
    if (intentSearchInput) intentSearchInput.setAttribute("placeholder", ct("intentInputPlaceholder"));
    if (hudCardEl) hudCardEl.setAttribute("title", ct("hudCardTitle"));
    if (compactPillEl) compactPillEl.setAttribute("title", ct("compactTitle"));
    const collapseBtn = shadow.getElementById("fb-btn-collapse");
    const expandBtn = shadow.getElementById("fb-btn-expand");
    if (collapseBtn) collapseBtn.setAttribute("title", ct("hudCollapseTitle"));
    if (expandBtn) expandBtn.setAttribute("title", ct("hudExpandTitle"));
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
          background: radial-gradient(circle at top right, #eaf1f9 0%, #f1f4f8 58%, #e8edf4 100%);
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
          border: 1px solid rgba(15, 23, 42, 0.08);
          border-radius: 22px;
          box-shadow: 0 2px 4px rgba(15, 23, 42, 0.04), 0 24px 56px -12px rgba(15, 23, 42, 0.12);
          padding: 32px 30px;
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
          font-size: 11.5px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
          background: #e8f1fa;
          color: ${PALETTE.primary};
        }
        .fb-mh-pill.safe { background: rgba(5, 150, 105, 0.11); color: #059669; }
        .fb-mh-pill.warn { background: rgba(217, 119, 6, 0.12); color: #d97706; }
        .fb-mh-title { margin: 0 0 6px; font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: #0f172a; }
        .fb-mh-sub { margin: 0 0 20px; font-size: 13px; color: #475569; }
        .fb-mh-search { display: flex; gap: 10px; margin-bottom: 14px; }
        .fb-mh-search input {
          flex: 1;
          padding: 12px 15px;
          border-radius: 12px;
          border: 1px solid rgba(15, 23, 42, 0.14);
          background: #f6f8fb;
          font-size: 14px;
          color: #0f172a;
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
        }
        .fb-mh-search input:focus {
          background: #ffffff;
          border-color: ${PALETTE.primary};
          box-shadow: 0 0 0 3px rgba(12, 93, 165, 0.12);
        }
        .fb-mh-search button {
          padding: 0 22px;
          border-radius: 12px;
          border: none;
          background: ${PALETTE.primary};
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 2px 6px rgba(12, 93, 165, 0.25);
        }
        .fb-mh-quota { font-size: 12px; color: #475569; margin-bottom: 18px; }
        .fb-mh-portal { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-bottom: 18px; }
        .fb-mh-link {
          padding: 6px 12px;
          border-radius: 9px;
          border: 1px solid rgba(5, 150, 105, 0.25);
          background: rgba(5, 150, 105, 0.10);
          color: #065f46;
          text-decoration: none;
          font-size: 12px;
          font-weight: 650;
        }
        .fb-mh-link:hover { background: rgba(5, 150, 105, 0.17); }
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
          min-width: 200px;
          background: rgba(255, 255, 255, 0.90);
          backdrop-filter: blur(14px);
          border: 1px solid rgba(15, 23, 42, 0.08);
          border-radius: 14px;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06), 0 12px 30px -6px rgba(15, 23, 42, 0.18);
          overflow: hidden;
          cursor: grab;
          color: #0f172a;
        }
        .fb-hud-card:active,
        .fb-compact-pill:active { cursor: grabbing; }
        .fb-hud-accent { height: 3px; width: 100%; background: ${PALETTE.primary}; }
        .fb-hud-body { padding: 10px 12px 11px; }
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
          color: #475569;
          max-width: 192px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .fb-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: ${PALETTE.primary};
          flex-shrink: 0;
          animation: fbPulse 2s ease-in-out infinite;
        }
        .fb-toggle-btn {
          width: 20px;
          height: 20px;
          border-radius: 6px;
          border: 1px solid rgba(15, 23, 42, 0.08);
          background: #f6f8fb;
          color: #475569;
          font-size: 13px;
          line-height: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
          flex-shrink: 0;
        }
        .fb-toggle-btn:hover { background: #e6ebf2; }
        .fb-hud-time {
          font-size: 24px;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          letter-spacing: -0.03em;
          line-height: 1.12;
          color: ${PALETTE.primary};
        }
        .fb-hud-track {
          margin-top: 7px;
          height: 4px;
          width: 100%;
          border-radius: 999px;
          background: #e6ebf2;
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
          color: #475569;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 210px;
        }
        .fb-hud-finish {
          margin-top: 8px;
          width: 100%;
          padding: 5px 8px;
          border-radius: 8px;
          border: 1px solid rgba(217, 119, 6, 0.28);
          background: rgba(217, 119, 6, 0.11);
          color: #b45309;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          display: none;
        }
        .fb-hud-finish:hover { background: rgba(217, 119, 6, 0.18); }

        .fb-compact-pill {
          display: none;
          align-items: center;
          gap: 7px;
          padding: 7px 11px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.92);
          backdrop-filter: blur(12px);
          border: 1.5px solid ${PALETTE.primary};
          box-shadow: 0 4px 16px rgba(15, 23, 42, 0.15);
          cursor: grab;
          color: #0f172a;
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
          white-space: nowrap;
        }
      </style>

      <div class="fb-curtain" id="fb-curtain">
        <div id="fb-curtain-title" style="font-size:16px;font-weight:700;"></div>
        <div id="fb-curtain-sub" style="font-size:12px;color:#cbd5e1;"></div>
      </div>

      <div class="fb-minimal-home" id="fb-minimal-home">
        <div class="fb-mh-card">
          <div class="fb-mh-top">
            <span class="fb-mh-pill safe" id="fb-mh-streak"></span>
            <span class="fb-mh-pill warn" id="fb-mh-blocked"></span>
            <span class="fb-mh-pill" id="fb-mh-reward"></span>
          </div>
          <h2 class="fb-mh-title" id="fb-mh-title"></h2>
          <p class="fb-mh-sub" id="fb-mh-sub"></p>
          <div class="fb-mh-search">
            <input type="text" id="fb-mh-input" />
            <button type="button" id="fb-mh-search-btn"></button>
          </div>
          <div class="fb-mh-quota" id="fb-mh-quota"></div>
          <div class="fb-mh-portal" id="fb-mh-portal"></div>
          <button type="button" class="fb-mh-bypass" id="fb-mh-bypass"></button>
        </div>
      </div>

      <div class="fb-modal-backdrop fb-intent-backdrop" id="fb-intent-modal">
        <div class="fb-modal-card">
          <span class="fb-modal-badge" id="fb-intent-badge" style="background:#eff6ff;color:${PALETTE.primary};"></span>
          <h3 class="fb-modal-title" id="fb-intent-title"></h3>
          <p class="fb-modal-desc" id="fb-intent-desc"></p>
          <div class="fb-intent-stats" id="fb-intent-stats"></div>
          <div class="fb-intent-search">
            <input type="text" id="fb-intent-input" />
            <button type="button" id="fb-intent-search-btn"></button>
          </div>
          <div class="fb-modal-actions">
            <button type="button" class="fb-btn fb-btn-safe" id="fb-intent-close"></button>
            <button type="button" class="fb-btn fb-btn-primary" id="fb-intent-proceed" disabled></button>
          </div>
        </div>
      </div>

      <div class="fb-modal-backdrop fb-warn-backdrop" id="fb-warn-modal">
        <div class="fb-modal-card" id="fb-warn-card">
          <span class="fb-modal-badge" id="fb-warn-badge"></span>
          <h3 class="fb-modal-title" id="fb-warn-title"></h3>
          <p class="fb-modal-desc" id="fb-warn-desc"></p>
          <div class="fb-warn-timer" id="fb-warn-timer">--:--</div>
          <div class="fb-btn-row">
            <button type="button" class="fb-btn fb-btn-neutral" id="fb-warn-ack"></button>
            <button type="button" class="fb-btn fb-btn-danger" id="fb-warn-rest"></button>
          </div>
        </div>
      </div>

      <div class="fb-toast" id="fb-toast">
        <div class="fb-toast-title" id="fb-toast-title"></div>
        <div id="fb-toast-body"></div>
      </div>

      <div class="fb-grace-card" id="fb-grace-card">
        <div class="fb-grace-left">
          <div class="fb-grace-title" id="fb-grace-reason"></div>
          <div class="fb-grace-sub" id="fb-grace-sub"></div>
        </div>
        <div class="fb-grace-right">
          <div class="fb-grace-num" id="fb-grace-num">10</div>
          <button type="button" class="fb-grace-btn" id="fb-grace-close-now"></button>
        </div>
      </div>

      <div class="fb-widget-wrap" id="fb-widget-wrap">
        <div class="fb-hud-card" id="fb-hud-card">
          <div class="fb-hud-accent" id="fb-hud-accent"></div>
          <div class="fb-hud-body">
            <div class="fb-hud-top">
              <div class="fb-hud-status">
                <span class="fb-dot" id="fb-hud-dot"></span>
                <span id="fb-hud-label"></span>
              </div>
              <button type="button" class="fb-toggle-btn" id="fb-btn-collapse">−</button>
            </div>
            <div class="fb-hud-time" id="fb-hud-time">--:--</div>
            <div class="fb-hud-track">
              <div class="fb-hud-fill" id="fb-hud-fill"></div>
            </div>
            <div class="fb-hud-footer" id="fb-hud-footer"></div>
            <button type="button" class="fb-hud-finish" id="fb-btn-finish-session"></button>
          </div>
        </div>

        <div class="fb-compact-pill" id="fb-compact-pill">
          <span class="fb-dot" id="fb-compact-dot"></span>
          <span class="fb-compact-time" id="fb-compact-time">--:--</span>
          <span class="fb-compact-tag" id="fb-compact-tag"></span>
          <button type="button" class="fb-toggle-btn" id="fb-btn-expand">+</button>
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

    applyContentI18n(true);

    const doSearch = (kw) => {
      const groupId = getActiveGroupId();
      safeSendMessage({ type: "APPROVE_INTENT", groupId }, () => {
        location.href = buildSearchUrl(location.href, kw);
      });
    };

    shadow.getElementById("fb-mh-search-btn").addEventListener("click", () => doSearch(mhSearchInput.value));
    mhSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doSearch(mhSearchInput.value);
    });
    mhBypassBtn.addEventListener("click", () => {
      safeSendMessage({ type: "BYPASS_MINIMAL_HOME" }, (resp) => {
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
      safeSendMessage({ type: "INTENT_CLOSE_TAB", groupId: getActiveGroupId() });
    });
    intentProceedBtn.addEventListener("click", () => {
      if (intentProceedBtn.disabled) return;
      safeSendMessage({ type: "APPROVE_INTENT", groupId: getActiveGroupId() }, (resp) => {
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
      safeSendMessage({ type: "EARLY_REST_CLOSE", groupId: getActiveGroupId() });
    });

    shadow.getElementById("fb-grace-close-now").addEventListener("click", () => {
      safeSendMessage({ type: "CLOSE_NOW", groupId: getActiveGroupId() });
    });

    hudFinishBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    hudFinishBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      safeSendMessage({ type: "FINISH_SESSION_NOW", groupId: getActiveGroupId() });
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
      if (wasMoved && widgetPos && isRuntimeAlive()) {
        try {
          chrome.storage.local.set({ [CAPSULE_POS_KEY]: widgetPos }).catch(() => {});
        } catch {
          cleanupOnContextInvalidated();
        }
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
      intentBadgeEl.textContent = ct("intentBadge", {
        name: activeGroup?.name || ct("defaultGroupName"),
        sec: gateSec,
      });
    }
    intentModalEl.classList.add("show");
    pauseAllVideos();

    const sessionMin = activeGroup?.sessionLimitMin || 15;
    const updateBtn = () => {
      if (intentCountdown <= 0) {
        intentProceedBtn.disabled = false;
        intentProceedBtn.textContent = ct("intentProceedReady", { min: sessionMin });
      } else {
        intentProceedBtn.disabled = true;
        intentProceedBtn.textContent = ct("intentProceedWait", { sec: intentCountdown });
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
    mhStreakEl.textContent = ct("mhStreak", { n: state.streakDays || 0 });
    mhBlockedEl.textContent = ct("mhBlocked", { n: gs.blockedAttemptsToday || 0 });
    mhRewardEl.textContent = ct("mhReward", { n: gs.studyRewardMinToday || 0 });
    mhQuotaEl.textContent = ct("mhQuota", {
      name: activeGroup?.name || ct("defaultGroupName"),
      session: formatMMSS(remaining.sessionRemainingSec),
      daily: formatMMSS(remaining.dailyRemainingSec),
    });
    mhBypassBtn.textContent = settings.pauseOnHomeEnabled
      ? ct("mhBypassPaused")
      : ct("mhBypassTiming");

    mhPortalEl.innerHTML = "";
    const links = Array.isArray(latestStatus?.portalLinks) ? latestStatus.portalLinks : [];
    for (const item of links.slice(0, 6)) {
      if (!item?.href) continue;
      const a = document.createElement("a");
      a.className = "fb-mh-link";
      a.href = item.href;
      a.textContent = item.label || item.href;
      mhPortalEl.appendChild(a);
    }
  }

  function openWarnModal(kind, settings, activeGroup, remaining) {
    warnModalKind = kind;
    const is1m = kind === "1m";
    const color = is1m ? PALETTE.urgent : PALETTE.warning;
    const bg = is1m ? "#fef2f2" : "#fff7ed";
    const gName = activeGroup?.name || ct("defaultGroupName");

    warnCardEl.style.borderColor = color;
    warnBadgeEl.style.background = bg;
    warnBadgeEl.style.color = color;
    warnBadgeEl.textContent = ct(is1m ? "warnBadge1" : "warnBadge5", { name: gName });
    warnTitleEl.textContent = ct(is1m ? "warnTitle1" : "warnTitle5");
    warnDescEl.textContent = is1m
      ? ct("warnDesc1", { sec: settings.graceSeconds })
      : ct("warnDesc5", { rem: formatMMSS(remaining.effectiveRemainingSec) });
    warnTimerEl.style.color = color;
    warnTimerEl.textContent = formatMMSS(remaining.effectiveRemainingSec);
    warnAckBtn.textContent = ct(is1m ? "warnAck1" : "warnAck5");
    warnModalEl.classList.add("show");
  }

  function handleEvents(events, settings, activeGroup, gs, remaining) {
    if (!Array.isArray(events) || events.length === 0) return;
    const gid = activeGroup?.id || "";
    for (const ev of events) {
      if (ev.type === "LANGUAGE_CHANGED") {
        applyContentI18n(true);
        continue;
      }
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
            ct("studyToastTitle"),
            ct("studyToastBody", {
              name: activeGroup?.name || ct("defaultGroupName"),
              min: lastRewardMinShown,
            }),
            PALETTE.safe
          );
        }
      }
    }
  }

  function setCheckingCurtain(show) {
    ensureShadowRoot();
    mountHost();
    applyContentI18n();
    checkingCurtainActive = show;
    curtainEl.classList.toggle("show", show);
    if (show) pauseAllVideos();
  }

  function renderStatus() {
    if (!latestStatus || !latestStatus.currentMatchedGroupId) return;
    ensureShadowRoot();
    mountHost();
    applyContentI18n();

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
      const dailyBudgetMin =
        activeGroup.dailyLimitMin + (gs.dailyBonusMin || 0) + (gs.studyRewardMinToday || 0);
      intentStatsEl.textContent = ct("intentStats", {
        name: activeGroup.name,
        used: Math.floor(gs.dailyUsedSec / 60),
        total: dailyBudgetMin,
        blocked: gs.blockedAttemptsToday || 0,
        streak: state.streakDays || 0,
      });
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
          ? ct("graceReasonDaily", { name: activeGroup.name, total: totalDaily })
          : ct("graceReasonSession", {
              name: activeGroup.name,
              session: activeGroup.sessionLimitMin,
              cooldown: activeGroup.cooldownMin,
            });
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
      hudLabelEl.textContent = ct("hudWhitelistLabel", { name: activeGroup.name });
      hudTimeEl.textContent = formatMMSS(gs.studyUsedSecToday || 0);
      hudTimeEl.style.color = PALETTE.safe;
      const pct = settings.studyRewardEnabled
        ? Math.min(100, (remaining.studyProgressSec / Math.max(1, remaining.studyUnitSec)) * 100)
        : 100;
      hudFillEl.style.width = `${pct.toFixed(1)}%`;
      hudFillEl.style.background = PALETTE.safe;
      hudFooterEl.textContent = settings.studyRewardEnabled
        ? remaining.studyRewardCapReached
          ? ct("hudStudyMax", { min: gs.studyRewardMinToday })
          : ct("hudStudyNext", {
              min: Math.ceil(remaining.studyRemainingToNextRewardSec / 60),
              reward: settings.rewardMinutesPerUnit,
            })
        : currentWhitelistMatch.reason || ct("hudWhitelistAllow");
      hudFooterEl.style.color = PALETTE.safe;

      compactPillEl.style.borderColor = PALETTE.safe;
      compactDotEl.style.background = PALETTE.safe;
      compactTimeEl.textContent = ct("compactExempt");
      compactTagEl.textContent = ct("compactTagWl");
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
        ? ct("hudMinimal", { name: activeGroup.name })
        : pausedOnHome
          ? ct("hudHomePaused", { name: activeGroup.name })
          : needIntent
            ? ct("hudIntentWait", { name: activeGroup.name })
            : isGrace
              ? ct("hudClosingSoon")
              : ct("hudGroupLeft", {
                  name: activeGroup.name,
                  kind: remaining.effectiveReason === "daily" ? ct("hudDailyLeft") : ct("hudSessionLeft"),
                });
      hudTimeEl.textContent = isGrace ? `${remaining.graceRemainingSec}s` : formatMMSS(eff);
      hudTimeEl.style.color = accent;
      hudFillEl.style.width = `${pct.toFixed(1)}%`;
      hudFillEl.style.background = accent;
      hudFooterEl.textContent = ct("hudFooter", {
        daily: formatMMSS(remaining.dailyRemainingSec),
        streak: state.streakDays || 0,
      });
      hudFooterEl.style.color = PALETTE.dark;

      compactPillEl.style.borderColor = accent;
      compactDotEl.style.background = accent;
      compactTimeEl.textContent = isGrace ? `${remaining.graceRemainingSec}s` : formatMMSS(eff);
      compactTagEl.textContent = isGrace
        ? ct("compactGrace")
        : pausedOnHome
          ? ct("compactPaused")
          : remaining.effectiveReason === "daily"
            ? ct("hudDailyLeft")
            : ct("hudSessionLeft");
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

  function buildMetaSignature(meta) {
    return [
      meta.url || "",
      meta.site || "",
      meta.title || "",
      meta.creatorId || "",
      meta.creatorName || "",
      meta.partition || "",
    ].join("|");
  }

  function sendPageMeta(force = false) {
    if (!isRuntimeAlive()) {
      cleanupOnContextInvalidated();
      return;
    }
    const hadSiteInfo = Boolean(latestStatus?.siteInfo);
    const meta = extractDomMeta();
    const sig = buildMetaSignature(meta);
    if (!force && sig === lastSentMetaSig && hadSiteInfo) {
      return;
    }
    lastSentMetaSig = sig;
    safeSendMessage({ type: "PAGE_META_UPDATE", meta }, (resp) => {
      if (resp?.status) {
        latestStatus = resp.status;
        renderStatus();
        if (!hadSiteInfo && resp.status.siteInfo) {
          scheduleMetaSync(false);
        }
      }
    });
  }

  function requestInitialStatus() {
    if (!isRuntimeAlive()) {
      cleanupOnContextInvalidated();
      return;
    }
    safeSendMessage({ type: "GET_STATUS" }, (resp) => {
      if (!resp?.status) return;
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
      if (latestStatus.siteInfo) {
        scheduleMetaSync(false);
      }
    });
  }

  function scheduleMetaSync(force = false) {
    if (!isRuntimeAlive()) return;
    if (metaDebounceTimer) clearTimeout(metaDebounceTimer);
    metaDebounceTimer = setTimeout(() => sendPageMeta(force), 550);
  }

  function onUrlMaybeChanged() {
    if (!isRuntimeAlive()) {
      cleanupOnContextInvalidated();
      return;
    }
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      lastSentMetaSig = "";
      const lm = latestStatus?.activeGroupState?.lockMode;
      if (lm === "cooldown" || lm === "daily") {
        setCheckingCurtain(true);
      }
      sendPageMeta(true);
      setTimeout(() => sendPageMeta(false), 900);
    }
  }

  function connectPort() {
    if (!isRuntimeAlive()) {
      cleanupOnContextInvalidated();
      return;
    }
    try {
      port = chrome.runtime.connect({ name: "focusbrake-page" });
      port.onMessage.addListener((msg) => {
        if (msg?.type === "STATUS_PUSH" && msg.payload) {
          const hadSiteInfo = Boolean(latestStatus?.siteInfo);
          latestStatus = msg.payload;
          renderStatus();
          if (!hadSiteInfo && msg.payload.siteInfo) {
            scheduleMetaSync(false);
          }
        }
      });
      port.onDisconnect.addListener(() => {
        port = null;
        if (!isRuntimeAlive()) {
          cleanupOnContextInvalidated();
          return;
        }
        setTimeout(() => {
          if (isRuntimeAlive() && document.visibilityState !== "hidden") connectPort();
        }, 2000);
      });
    } catch {
      cleanupOnContextInvalidated();
    }
  }

  function setupDomObserver() {
    if (domObserver || typeof MutationObserver === "undefined") return;
    domObserver = new MutationObserver((mutations) => {
      if (!isRuntimeAlive()) {
        cleanupOnContextInvalidated();
        return;
      }
      if (document.hidden) return;
      if (minimalHomeEl && minimalHomeEl.classList.contains("show")) return;
      const relevant = mutations.some((m) => !hostEl || !hostEl.contains(m.target));
      if (!relevant) return;
      scheduleMetaSync(false);
    });
    if (document.head) {
      domObserver.observe(document.head, { childList: true, subtree: true, characterData: true });
    }
    if (document.body) {
      domObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (isRuntimeAlive()) {
    try {
      chrome.storage.local.get(CAPSULE_POS_KEY, (res) => {
        if (res && res[CAPSULE_POS_KEY]) {
          widgetPos = res[CAPSULE_POS_KEY];
          if (widgetWrapEl) applyWidgetPos(widgetPos.left, widgetPos.top);
        }
      });
    } catch {
      // Ignore storage read error
    }
  }

  if (document.documentElement) {
    ensureShadowRoot();
    mountHost();
  }

  requestInitialStatus();
  setTimeout(() => {
    if (!latestStatus && isRuntimeAlive()) requestInitialStatus();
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
  urlPollIntervalId = setInterval(onUrlMaybeChanged, 1000);

  document.addEventListener("fullscreenchange", () => {
    if (!isRuntimeAlive()) return;
    mountHost();
    renderStatus();
  });

  window.addEventListener("resize", () => {
    if (widgetPos) applyWidgetPos(widgetPos.left, widgetPos.top);
  });

  document.addEventListener("DOMContentLoaded", () => {
    if (!isRuntimeAlive()) return;
    ensureShadowRoot();
    mountHost();
    setupDomObserver();
    sendPageMeta(true);
    setTimeout(() => sendPageMeta(false), 1000);
  });

  if (document.readyState !== "loading") {
    ensureShadowRoot();
    mountHost();
    setupDomObserver();
    scheduleMetaSync(true);
  }
})();
