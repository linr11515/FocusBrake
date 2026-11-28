# Changelog

All notable changes to FocusBrake will be documented in this file.

## [2.4.0] - 2026-11-28

### Changed
- **Single Source of Truth for Site Adapters (`adapters/` → `background.js` → `content.js`)**: Removed duplicated `SITE_RULES` and portal-link switch tables from `content.js`. `adapters/registry.js` (`getAdapterPublicInfo`, `buildPortalLinks`) and `background.js` now dynamically supply site metadata, DOM selectors, homepage exclusion rules, search URL templates, and localized study portal links directly to content scripts.
- **Automated Release Notes Pipeline (`scripts/extract_release_notes.py` & `.github/workflows/release.yml`)**: Releases now automatically extract the corresponding version section from `CHANGELOG.md` and generate bilingual Quick Install instructions plus `Full Changelog` compare links.

### Added
- **Content Script Resilience & SPA Reliability (`content.js`)**:
  - Added bundled Chinese (`FALLBACK_CONTENT_I18N.zh`) alongside English so Minimal Focus Homepage and floating HUD stay localized even before extension background reconnects.
  - Added debounced `MutationObserver` on SPA page title/body mutations to reliably capture asynchronous creator/title metadata on Bilibili, YouTube, Xiaohongshu, Zhihu, and similar SPAs.
  - Added `isRuntimeAlive()` checks and automatic listener/observer/overlay cleanup (`cleanupOnContextInvalidated`) on extension reload.
- **Storage Self-Healing & Cache Hygiene (`shared/storage.js`, `background.js`)**: Wrapped `loadSettings`/`loadState` in defensive recovery fallbacks, added periodic pruning of closed-tab caches in `ALARM_RECONCILE`, and reduced idle disk writes.
- **Zero-Dependency Real-Chromium MV3 E2E Testing (`tests/e2e.mjs` & `.github/workflows/ci.yml`)**: Added Playwright Chromium E2E tests (loading the real unpacked extension, testing 4-language live switching, custom JSON locale import with English fallback, Calm Challenge gating, and dynamic `content.js` + SSOT DOM extraction on mocked routes) running in an isolated CI job without adding `package.json` to the repo.

## [2.3.0] - 2026-11-28

### Added
- **Full Japanese (`ja`) & Korean (`ko`) Localizations**: Added complete translations in `locales/ja.js` and `locales/ko.js`, Chrome MV3 `_locales/ja/messages.json` and `_locales/ko/messages.json`, all 14 `adapters/*.js`, `SITE_PRESETS`, `SCENARIO_PRESETS`, plus `README_ja.md` and `README_ko.md`.
- **Universal Language Selector**: Replaced the binary EN/ZH toggle button with a unified `<select id="lang-select">` dropdown (`Auto`, `English`, `简体中文`, `日本語`, `한국어`, plus imported custom packs) across Popup, Options, and Blocked pages, synced live to open content overlays and the toolbar badge.
- **Modular `locales/` Engine & Shareable Community Language Packs**: Added `locales/{en,zh,ja,ko,registry}.js` and a new **Language & Shareable Community Language Packs** section in Options (`exportLocaleTemplate`, `validateLocalePack`) allowing users to customize wording or export/import shareable `.json` language packs with automatic English fallback and zero Calm Challenge friction.
- **Community Translation Tooling & Tests**: Added `.github/ISSUE_TEMPLATE/translation.yml`, a 5-minute language pack guide in `CONTRIBUTING.md`, updated `scripts/package_release.py` (`locales/`) and `scripts/verify.mjs`, and added 4-language parity + custom locale pack unit tests in `tests/logic.test.mjs`.

## [2.2.0] - 2026-11-28

### Added
- **Expanded Pluggable Site Adapters (6 → 14 Sites)**: Added 8 new deep adapters in `adapters/` (`zhihu.js`, `weibo.js`, `kuaishou.js`, `tiktok.js`, `instagram.js`, `twitch.js`, `facebook.js`, `hackernews.js`) with feed-page detection, deep author/channel/group/column whitelisting, and site-scoped search templates.
- Synchronized `content.js` DOM rules, portal link builders, `SITE_PRESETS`, EN/ZH i18n labels, and comprehensive unit tests covering all 14 adapters.

## [2.1.0] - 2026-11-28

### Added
- **Full Bilingual i18n (`shared/i18n.js` & `_locales/`)**: Complete English and Simplified Chinese interfaces across Popup, Options, Blocked page, Calm Challenge modal, Minimal Focus Homepage, Intent Gate, Warning Modals, Grace Banner, and Floating HUD. Automatically follows browser language (`auto`) with one-click `EN / 中文` toggle in UI headers.
- **Pluggable Site Adapter Architecture (`adapters/`)**: Extracted domain-specific logic into modular adapters (`bilibili.js`, `youtube.js`, `x.js`, `reddit.js`, `douyin.js`, `xiaohongshu.js`) via `adapters/registry.js`. Added deep creator/account/subreddit whitelist support and homepage detection for X/Twitter, Reddit, Douyin, and Xiaohongshu.
- **Curated Scenario Presets (`Grad & Research`, `Deep Work / Dev`, `Global Minimal`)**: One-click preset cards in Options with Calm Challenge enforcement when relaxing active rules.
- **Schema-Validated JSON Import/Export**: Wrapped v2.1.0 export format (`validateImportedConfig`) with domain normalization and safe range clamping.
- **CI, Automated Release & Open-Source Governance**: Added `scripts/verify.mjs`, `tests/logic.test.mjs`, `scripts/package_release.py`, GitHub Actions (`ci.yml`, `release.yml`), `PRIVACY.md`, `CONTRIBUTING.md`, Issue/PR templates, and `docs/social-preview.png`.

## [2.0.0] - 2026-11-28

### Added
- Multi-site domain support & **Group-based shared quotas** (`video` and `social` default groups + arbitrary custom domains) using dynamic `chrome.scripting.registerContentScripts`.
- Deep YouTube adapter (`@handle` channels, video IDs, homepage search gate).
- Universal URL prefix & case-insensitive title keyword whitelists.
- End Session Early button on Floating HUD & Popup.
- Bilingual `README.md` + `README_zh.md` with UI showcase screenshots.

## [1.2.0] - 2026-11-28

### Added
- Renamed project to **FocusBrake**, added homepage auto-pause, per-group analytics improvements, and Chrome compatibility refinements.

## [1.0.0] - 2026-11-27

### Added
- Initial release featuring Bilibili single-session + daily quotas, Minimal Homepage, 5s Mindful Intent Gate, 5m/1m warning modals, 10s grace banner, 30s no-paste Calm Challenge, Study-to-Earn whitelist credits, streak counter, and 24h vulnerability charts.
