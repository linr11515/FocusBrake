import assert from "node:assert/strict";
import { ADAPTERS, buildCreatorPortalLink, getAdapterForUrl } from "../adapters/registry.js";
import { DEFAULT_SETTINGS, SCENARIO_PRESETS } from "../shared/constants.js";
import { CHALLENGE_SENTENCES, MESSAGES, getChallengeSentence, resolveLang, t } from "../shared/i18n.js";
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
  const enKeys = Object.keys(MESSAGES.en).sort();
  const zhKeys = Object.keys(MESSAGES.zh).sort();
  assert.deepEqual(enKeys, zhKeys, "MESSAGES.en and MESSAGES.zh must have identical keys");
  assert.equal(resolveLang("auto", "zh-CN"), "zh");
  assert.equal(resolveLang("auto", "en-US"), "en");
  assert.equal(resolveLang("auto", "ja-JP"), "en");
  assert.equal(resolveLang("en", "zh-CN"), "en");
  assert.equal(resolveLang("zh", "en-US"), "zh");
  assert.notEqual(getChallengeSentence("en"), getChallengeSentence("zh"));
  assert.equal(getChallengeSentence("zh"), CHALLENGE_SENTENCES.zh);
  assert.ok(t("popup.badgeReady", {}, "en").length > 0);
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
  assert.equal(findMatchingGroup("https://scholar.google.com/", s.groups), null);

  const patterns = getAllMonitoredMatchPatterns(s.groups);
  assert.ok(patterns.includes("*://bilibili.com/*"));
  assert.ok(patterns.includes("*://*.youtube.com/*"));
  assert.ok(patterns.includes("*://zhihu.com/*"));
}

function testAllSixSiteAdapters() {
  assert.equal(ADAPTERS.length, 6);

  // Adapter detection
  assert.equal(detectSiteAdapter("https://www.bilibili.com/video/BV1xx411c7mD"), "bilibili");
  assert.equal(detectSiteAdapter("https://youtu.be/aircAruvnKk"), "youtube");
  assert.equal(detectSiteAdapter("https://x.com/karpathy"), "x");
  assert.equal(detectSiteAdapter("https://twitter.com/karpathy/status/123"), "x");
  assert.equal(detectSiteAdapter("https://www.reddit.com/r/AskPhysics/comments/abc"), "reddit");
  assert.equal(detectSiteAdapter("https://www.douyin.com/user/MS4wLjABAAAA123"), "douyin");
  assert.equal(detectSiteAdapter("https://www.xiaohongshu.com/user/profile/5a1b2c3d"), "xiaohongshu");
  assert.equal(detectSiteAdapter("https://www.zhihu.com/question/123"), "generic");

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
  assert.equal(isSiteHomepageUrl("https://www.reddit.com/r/AskPhysics/"), false);
  assert.equal(isSiteHomepageUrl("https://www.douyin.com/discover"), true);
  assert.equal(isSiteHomepageUrl("https://www.xiaohongshu.com/explore"), true);

  // Search URLs
  assert.equal(
    buildSiteSearchUrl("https://x.com/home", "quantum"),
    "https://x.com/search?q=quantum"
  );
  assert.equal(
    buildSiteSearchUrl("https://www.reddit.com/", "nv center"),
    "https://www.reddit.com/search/?q=nv%20center"
  );
  assert.equal(
    buildSiteSearchUrl("https://news.ycombinator.com/", "focus"),
    "https://www.google.com/search?q=site%3Anews.ycombinator.com%20focus"
  );

  // Adapter metadata + creator normalization + portal links
  const xAdapter = getAdapterForUrl("https://x.com/karpathy");
  assert.equal(xAdapter.normalizeCreatorId("https://x.com/Karpathy/status/999"), "@karpathy");
  assert.equal(
    buildCreatorPortalLink({ site: "x", id: "@karpathy", name: "Andrej Karpathy" }).href,
    "https://x.com/karpathy"
  );

  const redditAdapter = getAdapterForUrl("https://www.reddit.com/r/AskPhysics");
  assert.equal(redditAdapter.normalizeCreatorId("AskPhysics"), "r/askphysics");
  assert.equal(
    buildCreatorPortalLink({ site: "reddit", id: "r/askphysics", name: "r/AskPhysics" }).href,
    "https://www.reddit.com/r/askphysics/"
  );

  const dyAdapter = getAdapterForUrl("https://www.douyin.com/");
  assert.equal(dyAdapter.normalizeCreatorId("https://www.douyin.com/user/sec123"), "sec123");

  const xhsAdapter = getAdapterForUrl("https://www.xiaohongshu.com/explore");
  assert.equal(
    xhsAdapter.normalizeCreatorId("https://www.xiaohongshu.com/user/profile/uid999"),
    "uid999"
  );
}

function testWhitelistAllAdapters() {
  const wl = {
    creators: [
      { site: "bilibili", id: "946974", name: "毕导" },
      { site: "youtube", id: "@3blue1brown", name: "3Blue1Brown" },
      { site: "x", id: "@karpathy", name: "Karpathy" },
      { site: "reddit", id: "r/askphysics", name: "r/AskPhysics" },
      { site: "douyin", id: "sec_sci", name: "科普号" },
      { site: "xiaohongshu", id: "xhs_prof", name: "科研笔记" },
    ],
    partitions: ["知识", "科学科普"],
    urls: [
      { pattern: "BV1xx411c7mD", label: "Quantum" },
      { pattern: "yt:aircAruvnKk", label: "Neural Nets" },
      { pattern: "zhihu.com/column/quantum", label: "Zhihu Column" },
    ],
    keywords: ["Quantum", "论文"],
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
    matchWhitelist({ site: "reddit", url: "https://www.reddit.com/r/AskPhysics/comments/123" }, wl, "en").matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "douyin", creatorId: "sec_sci", url: "https://www.douyin.com/video/1" }, wl, "en").matched,
    true
  );
  assert.equal(
    matchWhitelist(
      { site: "xiaohongshu", creatorName: "科研笔记", url: "https://www.xiaohongshu.com/explore/abc" },
      wl,
      "en"
    ).matched,
    true
  );
  assert.equal(
    matchWhitelist({ site: "generic", title: "NV Center Quantum Optics", url: "https://zhihu.com/question/1" }, wl, "zh")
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

  // Switching language alone must NOT count as relaxing
  const langChanged = { ...cloneSettings(), language: "en" };
  assert.equal(isRelaxingSettings(base, langChanged, true, "en").relaxing, false);

  // Removing a domain triggers relaxation
  const removedSite = cloneSettings();
  removedSite.groups[0].domains = ["bilibili.com"];
  const relaxRes = isRelaxingSettings(base, removedSite, false, "en");
  assert.equal(relaxRes.relaxing, true);
  assert.ok(relaxRes.reasons.some((r) => r.includes("youtube.com")));

  // Scenario preset preserves existing whitelist keywords while merging suggested ones
  base.whitelist.keywords = ["MyCustomKeyword"];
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
      schemaVersion: "2.1.0",
      settings: {
        resetHour: 99,
        graceSeconds: 1,
        groups: [{ id: "g1", name: "Study", domains: ["https://www.X.com/home", "bad domain"] }],
        whitelist: { keywords: ["Quantum", ""] },
      },
    },
    "en"
  );
  assert.equal(validWrap.ok, true);
  assert.equal(validWrap.settings.resetHour, 23);
  assert.equal(validWrap.settings.graceSeconds, 3);
  assert.deepEqual(validWrap.settings.groups[0].domains, ["x.com"]);
  assert.deepEqual(validWrap.settings.whitelist.keywords, ["Quantum"]);
}

testI18nParity();
testDomainAndGroupMatching();
testAllSixSiteAdapters();
testWhitelistAllAdapters();
testMultiGroupIsolationAndLifecycle();
testFinishEarlyExtensionStudyRewardAndStreak();
testPresetsImportValidationAndRelaxChecks();

console.log("ALL FOCUSBRAKE V2.1 LOGIC, ADAPTER & I18N TESTS PASSED!");
