import assert from "node:assert/strict";
import {
  ADAPTERS,
  buildCreatorPortalLink,
  buildPortalLinks,
  getAdapterForUrl,
  getAdapterPublicInfo,
} from "../adapters/registry.js";
import { BUILTIN_LOCALES } from "../locales/registry.js";
import { DEFAULT_SETTINGS, SCENARIO_PRESETS } from "../shared/constants.js";
import {
  CHALLENGE_SENTENCES,
  MESSAGES,
  exportLocaleTemplate,
  getAvailableLocales,
  getChallengeSentence,
  getContentMessages,
  resolveLang,
  t,
  validateLocalePack,
} from "../shared/i18n.js";
import {
  advanceAllGroupsTick,
  aggregateHourlyStats,
  applyGroupEmergencyExtension,
  applyScenarioPreset,
  buildSiteSearchUrl,
  computeGroupRemaining,
  createInitialState,
  detectSiteAdapter,
  domainToMatchPatterns,
  ensureDayConsistency,
  findMatchingGroup,
  finishGroupSessionEarly,
  getAllMonitoredMatchPatterns,
  getCurrentDayKey,
  isRelaxingSettings,
  isSiteHomepageUrl,
  matchWhitelist,
  normalizeDomain,
  normalizeUrlWhitelistEntry,
  recordGroupBlockedAttempt,
  recordGroupIntentSaved,
  validateImportedConfig,
} from "../shared/logic.js";

function cloneSettings() {
  return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
}

function testI18nParity() {
  const enMsgKeys = Object.keys(MESSAGES.en).sort();
  const enContentKeys = Object.keys(getContentMessages("en")).sort();

  assert.equal(BUILTIN_LOCALES.length, 4, "Should have 4 built-in locales: en, zh, ja, ko");
  for (const loc of BUILTIN_LOCALES) {
    const code = loc.meta.code;
    assert.deepEqual(
      Object.keys(loc.messages).sort(),
      enMsgKeys,
      `MESSAGES.${code} must have identical keys to MESSAGES.en`
    );
    assert.deepEqual(
      Object.keys(loc.content).sort(),
      enContentKeys,
      `content.${code} must have identical keys to content.en`
    );
    assert.ok(loc.meta.challengeSentence.length > 0, `${code} must define challengeSentence`);
  }

  for (const adapter of ADAPTERS) {
    for (const field of ["name", "shortTag", "creatorLabel", "creatorPlaceholder"]) {
      for (const lang of ["en", "zh", "ja", "ko"]) {
        assert.ok(
          typeof adapter[field]?.[lang] === "string" && adapter[field][lang].length > 0,
          `Adapter ${adapter.id}.${field}.${lang} missing`
        );
      }
    }
  }

  assert.equal(resolveLang("auto", "zh-CN"), "zh");
  assert.equal(resolveLang("auto", "en-US"), "en");
  assert.equal(resolveLang("auto", "ja-JP"), "ja");
  assert.equal(resolveLang("auto", "ko-KR"), "ko");
  assert.equal(resolveLang("auto", "de-DE"), "en");
  assert.equal(resolveLang("en", "zh-CN"), "en");
  assert.equal(resolveLang("zh", "en-US"), "zh");
  assert.equal(resolveLang("ja", "en-US"), "ja");
  assert.equal(resolveLang("ko", "en-US"), "ko");

  assert.notEqual(getChallengeSentence("en"), getChallengeSentence("zh"));
  assert.notEqual(getChallengeSentence("ja"), getChallengeSentence("ko"));
  assert.equal(getChallengeSentence("zh"), CHALLENGE_SENTENCES.zh);
  assert.equal(getChallengeSentence("ja"), CHALLENGE_SENTENCES.ja);
  assert.equal(getChallengeSentence("ko"), CHALLENGE_SENTENCES.ko);
  assert.ok(t("popup.badgeReady", {}, "ja").length > 0);
  assert.ok(t("popup.badgeReady", {}, "ko").length > 0);
}

function testCustomLocalePacksAndSharing() {
  const partialFr = {
    schemaVersion: "1.3.0",
    type: "focusbrake-locale",
    meta: {
      code: "fr",
      name: "Français",
      htmlLang: "fr",
      challengeSentence: "Je prends une pause et je reste maître de mon temps.",
    },
    messages: {
      "popup.badgeReady": "Prêt",
      "options.saveBtn": "Enregistrer",
    },
    content: {
      mhTitle: "Accueil minimal de concentration",
    },
  };

  const valid = validateLocalePack(partialFr, "en");
  assert.equal(valid.ok, true);
  assert.equal(valid.pack.meta.code, "fr");
  assert.ok(valid.coverage > 0 && valid.coverage < 100);

  const customLocales = { fr: valid.pack };
  assert.equal(resolveLang("fr", "en-US", customLocales), "fr");
  assert.equal(resolveLang("auto", "fr-FR", customLocales), "fr");
  assert.equal(t("popup.badgeReady", {}, "fr", customLocales), "Prêt");
  // Missing keys fall back cleanly to English
  assert.equal(t("common.loading", {}, "fr", customLocales), "Loading…");
  assert.equal(getContentMessages("fr", customLocales).mhTitle, "Accueil minimal de concentration");
  assert.equal(getContentMessages("fr", customLocales).curtainTitle.length > 0, true);
  assert.ok(getAvailableLocales(customLocales).some((l) => l.code === "fr" && l.isCustom));

  // Built-in language code conflict or malformed packs rejected
  assert.equal(validateLocalePack({ meta: { code: "ja", name: "X" }, messages: { a: "b" } }, "en").ok, false);
  assert.equal(validateLocalePack({ meta: { code: "auto", name: "X" }, messages: { a: "b" } }, "en").ok, false);
  assert.equal(validateLocalePack({ meta: { code: "es", name: "Español" } }, "en").ok, false);

  const tpl = exportLocaleTemplate("ja");
  assert.equal(tpl.type, "focusbrake-locale");
  assert.equal(tpl.schemaVersion, "1.5.0");
  assert.equal(tpl.meta.code, "ja");
  assert.ok(Object.keys(tpl.messages).length > 50);
  assert.ok(Object.keys(tpl.content).length > 20);
}

function testAdapterSingleSourceOfTruthContracts() {
  for (const adapter of ADAPTERS) {
    const sampleUrl = adapter.homeRootUrl || `https://${adapter.domains[0]}/`;
    const pub = getAdapterPublicInfo(sampleUrl);
    assert.ok(pub, `getAdapterPublicInfo should resolve for ${adapter.id}`);
    assert.equal(pub.id, adapter.id);
    assert.ok(Array.isArray(pub.homePaths) && pub.homePaths.length > 0);
    assert.ok(Array.isArray(pub.homeExcludedHosts));
    assert.ok(pub.domSelectors && typeof pub.domSelectors === "object", `${adapter.id} missing domSelectors`);

    if (pub.domSelectors.titleSuffixRegex) {
      assert.doesNotThrow(
        () => new RegExp(pub.domSelectors.titleSuffixRegex, "i"),
        `${adapter.id}.domSelectors.titleSuffixRegex invalid`
      );
    }
    if (pub.domSelectors.creatorHrefRegex) {
      assert.doesNotThrow(
        () => new RegExp(pub.domSelectors.creatorHrefRegex, "i"),
        `${adapter.id}.domSelectors.creatorHrefRegex invalid`
      );
    }
  }

  const zhuanlanPub = getAdapterPublicInfo("https://zhuanlan.zhihu.com/p/123456");
  assert.equal(zhuanlanPub?.id, "zhihu");
  assert.equal(zhuanlanPub?.isHomepage, false);
  assert.ok(zhuanlanPub?.homeExcludedHosts.includes("zhuanlan.zhihu.com"));

  const portalLinks = buildPortalLinks(
    {
      creators: [
        { site: "youtube", id: "@3blue1brown", name: "3Blue1Brown" },
        { site: "youtube", id: "@3blue1brown", name: "3Blue1Brown Duplicate" },
        { site: "zhihu", id: "column:webdev", name: "WebDev Col" },
      ],
      urls: [
        "BV1xx411c7mD",
        { pattern: "yt:aircAruvnKk", label: "Deep Learning" },
        { pattern: "developer.mozilla.org/en-US/docs/Web", label: "MDN Web Docs" },
      ],
    },
    "ja",
    6
  );
  assert.equal(portalLinks.length, 5);
  assert.equal(portalLinks[0].href, "https://www.youtube.com/@3blue1brown");
  assert.ok(portalLinks[0].label.includes("3Blue1Brown"));
  assert.equal(portalLinks[1].href, "https://zhuanlan.zhihu.com/webdev");
  assert.equal(portalLinks[2].href, "https://www.bilibili.com/video/BV1xx411c7mD");
  assert.equal(portalLinks[3].href, "https://www.youtube.com/watch?v=aircAruvnKk");
  assert.equal(portalLinks[4].href, "https://developer.mozilla.org/en-US/docs/Web");
}

function testDomainAndGroupMatching() {
  assert.equal(normalizeDomain("https://www.YouTube.com/watch?v=123"), "youtube.com");
  assert.equal(normalizeDomain("space.bilibili.com:443/946974"), "space.bilibili.com");
  assert.equal(normalizeDomain("not a domain"), "");

  assert.deepEqual(domainToMatchPatterns("x.com"), ["*://x.com/*", "*://*.x.com/*"]);

  const s = cloneSettings();
  const videoGroup = findMatchingGroup("https://www.bilibili.com/video/BV1xx411c7mD", s.groups);
  assert.equal(videoGroup?.id, "video");
  const ytGroup = findMatchingGroup("https://www.youtube.com/watch?v=aircAruvnKk", s.groups);
  assert.equal(ytGroup?.id, "video");
  const xhsGroup = findMatchingGroup("https://www.xiaohongshu.com/explore", s.groups);
  assert.equal(xhsGroup?.id, "social");
  assert.equal(findMatchingGroup("https://docs.python.org/", s.groups), null);

  const patterns = getAllMonitoredMatchPatterns(s.groups);
  assert.ok(patterns.includes("*://bilibili.com/*"));
  assert.ok(patterns.includes("*://*.youtube.com/*"));
  assert.ok(patterns.includes("*://zhihu.com/*"));
}

function testAllFourteenSiteAdapters() {
  assert.equal(ADAPTERS.length, 14);

  // Adapter detection (all 14 + generic fallback)
  assert.equal(detectSiteAdapter("https://www.bilibili.com/video/BV1xx411c7mD"), "bilibili");
  assert.equal(detectSiteAdapter("https://youtu.be/aircAruvnKk"), "youtube");
  assert.equal(detectSiteAdapter("https://x.com/karpathy"), "x");
  assert.equal(detectSiteAdapter("https://twitter.com/karpathy/status/123"), "x");
  assert.equal(detectSiteAdapter("https://www.reddit.com/r/learnprogramming/comments/abc"), "reddit");
  assert.equal(detectSiteAdapter("https://www.douyin.com/user/MS4wLjABAAAA123"), "douyin");
  assert.equal(detectSiteAdapter("https://www.xiaohongshu.com/user/profile/5a1b2c3d"), "xiaohongshu");
  assert.equal(detectSiteAdapter("https://www.zhihu.com/question/123"), "zhihu");
  assert.equal(detectSiteAdapter("https://zhuanlan.zhihu.com/p/456"), "zhihu");
  assert.equal(detectSiteAdapter("https://weibo.com/u/123456"), "weibo");
  assert.equal(detectSiteAdapter("https://www.kuaishou.com/profile/ks123"), "kuaishou");
  assert.equal(detectSiteAdapter("https://www.tiktok.com/@3blue1brown"), "tiktok");
  assert.equal(detectSiteAdapter("https://www.instagram.com/nasa/"), "instagram");
  assert.equal(detectSiteAdapter("https://www.twitch.tv/theprimeagen"), "twitch");
  assert.equal(detectSiteAdapter("https://www.facebook.com/groups/webdev"), "facebook");
  assert.equal(detectSiteAdapter("https://news.ycombinator.com/item?id=999"), "hackernews");
  assert.equal(detectSiteAdapter("https://v2ex.com/t/12345"), "generic");

  // Homepage detection across adapters
  assert.equal(isSiteHomepageUrl("https://www.bilibili.com/"), true);
  assert.equal(isSiteHomepageUrl("https://www.bilibili.com/video/BV1xx411c7mD"), false);
  assert.equal(isSiteHomepageUrl("https://www.youtube.com/"), true);
  assert.equal(isSiteHomepageUrl("https://www.youtube.com/watch?v=123"), false);
  assert.equal(isSiteHomepageUrl("https://x.com/home"), true);
  assert.equal(isSiteHomepageUrl("https://x.com/explore"), true);
  assert.equal(isSiteHomepageUrl("https://x.com/karpathy"), false);
  assert.equal(isSiteHomepageUrl("https://www.reddit.com/r/popular"), true);
  assert.equal(isSiteHomepageUrl("https://www.reddit.com/r/all"), true);
  assert.equal(isSiteHomepageUrl("https://www.reddit.com/r/learnprogramming/"), false);
  assert.equal(isSiteHomepageUrl("https://www.douyin.com/discover"), true);
  assert.equal(isSiteHomepageUrl("https://www.xiaohongshu.com/explore"), true);
  assert.equal(isSiteHomepageUrl("https://www.zhihu.com/hot"), true);
  assert.equal(isSiteHomepageUrl("https://zhuanlan.zhihu.com/p/456"), false);
  assert.equal(isSiteHomepageUrl("https://weibo.com/hot"), true);
  assert.equal(isSiteHomepageUrl("https://s.weibo.com/weibo?q=ai"), false);
  assert.equal(isSiteHomepageUrl("https://www.kuaishou.com/brilliant"), true);
  assert.equal(isSiteHomepageUrl("https://www.tiktok.com/foryou"), true);
  assert.equal(isSiteHomepageUrl("https://www.instagram.com/reels/"), true);
  assert.equal(isSiteHomepageUrl("https://www.instagram.com/nasa/"), false);
  assert.equal(isSiteHomepageUrl("https://www.twitch.tv/directory/following"), true);
  assert.equal(isSiteHomepageUrl("https://www.twitch.tv/theprimeagen"), false);
  assert.equal(isSiteHomepageUrl("https://www.facebook.com/watch"), true);
  assert.equal(isSiteHomepageUrl("https://www.facebook.com/groups/webdev"), false);
  assert.equal(isSiteHomepageUrl("https://news.ycombinator.com/news"), true);
  assert.equal(isSiteHomepageUrl("https://news.ycombinator.com/item?id=999"), false);

  // Search URLs
  assert.equal(
    buildSiteSearchUrl("https://x.com/home", "typescript"),
    "https://x.com/search?q=typescript"
  );
  assert.equal(
    buildSiteSearchUrl("https://www.reddit.com/", "web basics"),
    "https://www.reddit.com/search/?q=web%20basics"
  );
  assert.equal(
    buildSiteSearchUrl("https://news.ycombinator.com/", "focus"),
    "https://hn.algolia.com/?q=focus"
  );
  assert.equal(
    buildSiteSearchUrl("https://www.twitch.tv/", "coding"),
    "https://www.twitch.tv/search?term=coding"
  );
  assert.equal(
    buildSiteSearchUrl("https://v2ex.com/", "focus"),
    "https://www.google.com/search?q=site%3Av2ex.com%20focus"
  );

  // Adapter metadata + creator normalization + portal links
  const xAdapter = getAdapterForUrl("https://x.com/karpathy");
  assert.equal(xAdapter.normalizeCreatorId("https://x.com/Karpathy/status/999"), "@karpathy");
  assert.equal(
    buildCreatorPortalLink({ site: "x", id: "@karpathy", name: "Andrej Karpathy" }).href,
    "https://x.com/karpathy"
  );

  const redditAdapter = getAdapterForUrl("https://www.reddit.com/r/learnprogramming");
  assert.equal(redditAdapter.normalizeCreatorId("learnprogramming"), "r/learnprogramming");
  assert.equal(
    buildCreatorPortalLink({ site: "reddit", id: "r/learnprogramming", name: "r/learnprogramming" }).href,
    "https://www.reddit.com/r/learnprogramming/"
  );

  const dyAdapter = getAdapterForUrl("https://www.douyin.com/");
  assert.equal(dyAdapter.normalizeCreatorId("https://www.douyin.com/user/sec123"), "sec123");

  const xhsAdapter = getAdapterForUrl("https://www.xiaohongshu.com/explore");
  assert.equal(
    xhsAdapter.normalizeCreatorId("https://www.xiaohongshu.com/user/profile/uid999"),
    "uid999"
  );

  const zhihuAdapter = getAdapterForUrl("https://www.zhihu.com/");
  assert.equal(zhihuAdapter.normalizeCreatorId("https://www.zhihu.com/people/ZhangSan"), "zhangsan");
  assert.equal(zhihuAdapter.normalizeCreatorId("https://zhuanlan.zhihu.com/c_12345"), "column:c_12345");
  assert.equal(
    buildCreatorPortalLink({ site: "zhihu", id: "column:c_12345", name: "Column" }).href,
    "https://zhuanlan.zhihu.com/c_12345"
  );

  const weiboAdapter = getAdapterForUrl("https://weibo.com/");
  assert.equal(weiboAdapter.normalizeCreatorId("https://weibo.com/u/7654321"), "7654321");

  const ksAdapter = getAdapterForUrl("https://www.kuaishou.com/");
  assert.equal(ksAdapter.normalizeCreatorId("https://www.kuaishou.com/profile/ks777"), "ks777");

  const ttAdapter = getAdapterForUrl("https://www.tiktok.com/");
  assert.equal(ttAdapter.normalizeCreatorId("https://www.tiktok.com/@CodeLab"), "@codelab");

  const igAdapter = getAdapterForUrl("https://www.instagram.com/");
  assert.equal(igAdapter.normalizeCreatorId("https://www.instagram.com/NASA/"), "@nasa");

  const twAdapter = getAdapterForUrl("https://www.twitch.tv/");
  assert.equal(twAdapter.normalizeCreatorId("https://www.twitch.tv/ThePrimeagen"), "theprimeagen");

  const fbAdapter = getAdapterForUrl("https://www.facebook.com/");
  assert.equal(fbAdapter.normalizeCreatorId("https://www.facebook.com/groups/FrontendTips"), "group:frontendtips");

  const hnAdapter = getAdapterForUrl("https://news.ycombinator.com/");
  assert.equal(hnAdapter.normalizeCreatorId("https://news.ycombinator.com/user?id=PG"), "pg");
}

function testWhitelistAllAdapters() {
  const wl = {
    creators: [
      { site: "bilibili", id: "946974", name: "毕导" },
      { site: "youtube", id: "@3blue1brown", name: "3Blue1Brown" },
      { site: "x", id: "@karpathy", name: "Karpathy" },
      { site: "reddit", id: "r/learnprogramming", name: "r/learnprogramming" },
      { site: "douyin", id: "sec_sci", name: "科普号" },
      { site: "xiaohongshu", id: "xhs_prof", name: "学习笔记" },
      { site: "zhihu", id: "zhangsan", name: "张三" },
      { site: "weibo", id: "7654321", name: "教程君" },
      { site: "kuaishou", id: "ks777", name: "编程实验" },
      { site: "tiktok", id: "@codelab", name: "CodeLab" },
      { site: "instagram", id: "@nasa", name: "NASA" },
      { site: "twitch", id: "theprimeagen", name: "ThePrimeagen" },
      { site: "facebook", id: "group:frontendtips", name: "Frontend Tips" },
      { site: "hackernews", id: "pg", name: "pg" },
    ],
    partitions: ["知识", "科学科普"],
    urls: [
      { pattern: "BV1xx411c7mD", label: "Tutorial" },
      { pattern: "yt:aircAruvnKk", label: "Neural Nets" },
      { pattern: "zhihu.com/column/webdev", label: "Zhihu Column" },
    ],
    keywords: ["Tutorial", "教程"],
  };

  assert.equal(
    matchWhitelist({ site: "bilibili", creatorId: "946974", url: "https://www.bilibili.com/video/BV999" }, wl, "en")
      .matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "youtube", creatorId: "@3Blue1Brown", url: "https://www.youtube.com/watch?v=x" }, wl, "en")
      .matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "x", url: "https://x.com/karpathy/status/123" }, wl, "en").matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "x", url: "https://x.com/randomuser/status/123" }, wl, "en").matched,
    false
  );
  assert.equal(
    matchWhitelist({ site: "reddit", url: "https://www.reddit.com/r/learnprogramming/comments/123" }, wl, "en").matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "douyin", creatorId: "sec_sci", url: "https://www.douyin.com/video/1" }, wl, "en").matched,
    true
  );
  assert.equal(
    matchWhitelist(
      { site: "xiaohongshu", creatorName: "学习笔记", url: "https://www.xiaohongshu.com/explore/abc" },
      wl,
      "en"
    ).matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "zhihu", url: "https://www.zhihu.com/people/zhangsan/posts" }, wl, "zh").matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "weibo", creatorId: "7654321", url: "https://weibo.com/7654321/abc" }, wl, "zh").matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "kuaishou", creatorId: "ks777", url: "https://www.kuaishou.com/short-video/1" }, wl, "zh")
      .matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "tiktok", url: "https://www.tiktok.com/@codelab/video/1" }, wl, "en").matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "instagram", url: "https://www.instagram.com/nasa/reel/123" }, wl, "en").matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "twitch", url: "https://www.twitch.tv/theprimeagen" }, wl, "en").matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "facebook", url: "https://www.facebook.com/groups/frontendtips" }, wl, "en").matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "hackernews", url: "https://news.ycombinator.com/user?id=pg" }, wl, "en").matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "generic", title: "Web Dev Tutorial Series", url: "https://v2ex.com/t/1" }, wl, "zh")
      .type,
    "keyword"
  );
  assert.equal(
    normalizeUrlWhitelistEntry("https://youtu.be/aircAruvnKk?t=12"),
    "yt:aircAruvnKk"
  );
}

function testMultiGroupIsolationAndLifecycle() {
  const s = cloneSettings();
  const t0 = new Date(2026, 10, 28, 10, 0, 0).getTime();
  let state = createInitialState(t0, s);

  for (let i = 0; i < 60; i += 1) {
    ({ state } = advanceAllGroupsTick(state, s, t0 + i * 5000, 5, {
      groupId: "video",
      isActiveNonWhitelisted: true,
      isActiveWhitelisted: false,
    }));
  }
  assert.equal(state.groups.video.sessionUsedSec, 300);
  assert.equal(state.groups.social.sessionUsedSec, 0);

  let gotGrace = false;
  let now = t0 + 300000;
  for (let i = 0; i < 130; i += 1) {
    const res = advanceAllGroupsTick(state, s, now, 5, {
      groupId: "video",
      isActiveNonWhitelisted: true,
      isActiveWhitelisted: false,
    });
    state = res.state;
    if (res.events.some((e) => e.type === "ENTER_GRACE" && e.groupId === "video")) {
      gotGrace = true;
      break;
    }
    now += 5000;
  }
  assert.equal(gotGrace, true);
  assert.equal(state.groups.video.lockMode, "grace");

  const closeRes = advanceAllGroupsTick(state, s, state.groups.video.graceEndsAt + 100, 1, {
    groupId: "video",
    isActiveNonWhitelisted: false,
    isActiveWhitelisted: false,
  });
  state = closeRes.state;
  assert.equal(state.groups.video.lockMode, "cooldown");
  assert.equal(state.groups.social.lockMode, "none");

  const unlockRes = advanceAllGroupsTick(state, s, state.groups.video.cooldownEndsAt + 100, 1, {});
  state = unlockRes.state;
  assert.equal(state.groups.video.lockMode, "none");
  assert.equal(state.groups.video.sessionUsedSec, 0);
}

function testFinishEarlyExtensionStudyRewardAndStreak() {
  const s = cloneSettings();
  const t0 = new Date(2026, 10, 28, 14, 0, 0).getTime();
  let state = createInitialState(t0, s);
  state.groups.social.sessionUsedSec = 120;
  state.groups.social.dailyUsedSec = 120;

  const early = finishGroupSessionEarly(state, s, "social", t0);
  state = early.state;
  assert.equal(early.ok, true);
  assert.equal(state.groups.social.lockMode, "cooldown");

  const ext = applyGroupEmergencyExtension(state, s, "social", t0 + 1000, "en");
  assert.equal(ext.ok, true);
  state = ext.state;
  assert.equal(state.groups.social.lockMode, "none");
  assert.equal(state.extensionsUsedToday, 1);

  const denied = applyGroupEmergencyExtension(state, s, "social", t0 + 2000, "en");
  assert.equal(denied.ok, false);

  for (let i = 0; i < 360; i += 1) {
    ({ state } = advanceAllGroupsTick(state, s, t0 + 5000 + i * 5000, 5, {
      groupId: "video",
      isActiveNonWhitelisted: false,
      isActiveWhitelisted: true,
    }));
  }
  assert.equal(state.groups.video.studyRewardMinToday, 5);
  assert.equal(computeGroupRemaining(state.groups.video, s.groups[0], s, t0).dailyTotalSec, 50 * 60);

  // Streak passes only when extensionsUsedToday === 0 and within limit
  const d1 = new Date(2026, 10, 28, 10, 0, 0).getTime();
  let st = createInitialState(d1, s);
  st.groups.video.dailyUsedSec = 600;
  const d2 = new Date(2026, 10, 29, 9, 0, 0).getTime();
  st = ensureDayConsistency(st, s, d2);
  assert.equal(st.dayKey, getCurrentDayKey(d2, s.resetHour));
  assert.equal(st.streakDays, 1);

  st = recordGroupBlockedAttempt(st, s, "video", d2 + 1000);
  st = recordGroupIntentSaved(st, s, "video", d2 + 2000);
  const agg = aggregateHourlyStats(st, s, d2 + 2000, 7);
  assert.equal(agg.totalBlocked, 1);
  assert.equal(agg.totalIntentSaved, 1);
}

function testPresetsImportValidationAndRelaxChecks() {
  assert.equal(SCENARIO_PRESETS.length, 3);
  const base = cloneSettings();

  // Switching language or importing custom language packs alone must NOT count as relaxing
  const langChanged = {
    ...cloneSettings(),
    language: "ja",
    customLocales: {
      fr: {
        meta: { code: "fr", name: "Français" },
        messages: { "popup.badgeReady": "Prêt" },
        content: {},
      },
    },
  };
  assert.equal(isRelaxingSettings(base, langChanged, true, "en").relaxing, false);

  // Removing a domain triggers relaxation
  const removedSite = cloneSettings();
  removedSite.groups[0].domains = ["bilibili.com"];
  const relaxRes = isRelaxingSettings(base, removedSite, false, "en");
  assert.equal(relaxRes.relaxing, true);
  assert.ok(relaxRes.reasons.some((r) => r.includes("youtube.com")));

  // Scenario preset preserves existing whitelist keywords while merging suggested ones
  base.whitelist.keywords = ["MyCustomKeyword"];
  const studyPreset = applyScenarioPreset(base, "focus_study", "en");
  assert.ok(studyPreset);
  assert.ok(studyPreset.whitelist.keywords.includes("Tutorial"));
  assert.ok(studyPreset.whitelist.keywords.includes("Course"));

  const presetApplied = applyScenarioPreset(base, "deep_work", "en");
  assert.equal(presetApplied.groups.length, 2);
  assert.ok(presetApplied.groups[1].domains.includes("x.com"));
  assert.ok(presetApplied.whitelist.keywords.includes("MyCustomKeyword"));
  assert.ok(presetApplied.whitelist.keywords.includes("Rust"));

  // Import validation: valid wrapped & legacy formats + clamping + rejection
  assert.equal(validateImportedConfig(null, "en").ok, false);
  assert.equal(validateImportedConfig({ groups: [] }, "en").ok, false);
  const validWrap = validateImportedConfig(
    {
      schemaVersion: "1.1.0",
      settings: {
        resetHour: 99,
        graceSeconds: 1,
        groups: [{ id: "g1", name: "Study", domains: ["https://www.X.com/home", "bad domain"] }],
        whitelist: { keywords: ["Tutorial", ""] },
      },
    },
    "en"
  );
  assert.equal(validWrap.ok, true);
  assert.equal(validWrap.settings.resetHour, 23);
  assert.equal(validWrap.settings.graceSeconds, 3);
  assert.deepEqual(validWrap.settings.groups[0].domains, ["x.com"]);
  assert.deepEqual(validWrap.settings.whitelist.keywords, ["Tutorial"]);
}

testI18nParity();
testCustomLocalePacksAndSharing();
testAdapterSingleSourceOfTruthContracts();
testDomainAndGroupMatching();
testAllFourteenSiteAdapters();
testWhitelistAllAdapters();
testMultiGroupIsolationAndLifecycle();
testFinishEarlyExtensionStudyRewardAndStreak();
testPresetsImportValidationAndRelaxChecks();

console.log("ALL FOCUSBRAKE V1.5 LOGIC, ADAPTER, SSOT, LOCALE PACK & I18N TESTS PASSED!");
