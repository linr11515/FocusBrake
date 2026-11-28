# Changelog

All notable changes to FocusBrake will be documented in this file.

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
