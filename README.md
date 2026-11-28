<div align="center">

<img src="icons/icon128.png" width="84" alt="FocusBrake Logo" />

# FocusBrake

**Mindful Multi-Site Anti-Addiction & Focus Limiter for Chrome & Edge (Manifest V3)**

**English** | [简体中文](README_zh.md) | [日本語](README_ja.md) | [한국어](README_ko.md)

[![CI](https://img.shields.io/github/actions/workflow/status/linr11515/FocusBrake/ci.yml?branch=main&label=CI&logo=github)](https://github.com/linr11515/FocusBrake/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/linr11515/FocusBrake?label=Release&color=0C5DA5)](https://github.com/linr11515/FocusBrake/releases)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0C5DA5.svg)](manifest.json)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-00B945.svg)](PRIVACY.md)
[![Local First](https://img.shields.io/badge/Privacy-100%25%20Local--First-00B945.svg)](PRIVACY.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-474747.svg)](LICENSE)

*Shared group quotas · Homepage auto-pause · Minimal search-only homepage · 5s Intent Gate · Study-to-Earn whitelist · 30s no-paste Calm Challenge · EN / 中文 / 日本語 / 한국어 + Shareable Language Packs*

</div>

---

## Why FocusBrake?

Most site blockers fail for one of two reasons:
1. **Too brutal**: they block useful tutorials, lectures, and technical docs alongside mindless rabbit holes—forcing you to disable the blocker completely.
2. **Too weak**: you simply switch platforms (YouTube → X → Reddit) or click "+15 min" in settings with zero friction.

**FocusBrake** replaces blunt blocking with **Mindful Friction + Group-Shared Quotas**:

- **Shared Group Quotas**: Put `youtube.com`, `bilibili.com`, and `twitch.tv` into one *Video* group (or `x.com`, `reddit.com`, `xiaohongshu.com` into one *Social* group). Quotas are tracked per group, stopping platform-hopping cold.
- **Homepage Auto-Pause**: Browsing a monitored site's homepage doesn't silently drain your active session timer while looking up what to watch.
- **Minimal Focus Homepage**: Covers algorithmic feeds cleanly with a search box + direct links to your whitelisted creators/courses.
- **Mindful Intent Gate**: Before starting a non-whitelisted session, pause for 5 seconds with a direct study-search shortcut—turning automatic habits into deliberate choices.
- **Study-to-Earn Whitelist**: Whitelisted creators, channels, subreddits, partitions, URLs, and title keywords run **untimed even during cooldowns**—and studying can earn extra group entertainment minutes (e.g., 30 min study → +5 min, capped daily).
- **30s No-Paste Calm Challenge**: Tightening limits takes effect immediately; relaxing quotas, adding extensions, or importing looser rules requires waiting 30 seconds (pauses if hidden) and manually typing a confirmation phrase without paste.
- **End Round Early**: Stuck with 40 seconds left before your next task? Hit **End Round · Cooldown** to lock immediately and finish resetting.
- **4 Built-in Languages + Shareable Community Language Packs**: Use the `Auto / English / 简体中文 / 日本語 / 한국어` dropdown in Popup, Options, and Blocked pages (synced live to open content overlays), or export/import shareable `.json` language packs in Options with automatic English fallback.

---

## How FocusBrake Compares

| Feature | **FocusBrake** | LeechBlock NG | StayFocusd | Unhook |
| :--- | :---: | :---: | :---: | :---: |
| Multi-site shared group quotas | ✅ | ✅ | ⚠️ (Nuclear only) | ❌ (YouTube only) |
| Homepage auto-pause + Minimal search cover | ✅ | ❌ | ❌ | ✅ (Hide feeds) |
| Deep creator / channel / subreddit whitelist | ✅ | ❌ | ❌ | ❌ |
| **Study-to-Earn** extra quota from whitelist | ✅ | ❌ | ❌ | ❌ |
| **30s No-Paste Calm Challenge** (asymmetric rules) | ✅ | ⚠️ (Simple delay) | ⚠️ (Nuclear lock) | ❌ |
| **Mindful Intent Gate** (search-before-scroll) | ✅ | ❌ | ❌ | ❌ |
| 24h Peak Vulnerability & Blocked Attempts Chart | ✅ | ❌ | ❌ | ❌ |
| Zero external build / Zero dependencies / Local-only | ✅ | ✅ | ❌ | ✅ |

---

## Pluggable Site Adapters & Custom Domains

Any arbitrary domain (e.g. `v2ex.com`, `tieba.baidu.com`, `douban.com`, or custom forums) can be added to any group via dynamic `chrome.scripting.registerContentScripts`, with universal URL-prefix & title-keyword whitelisting. In addition, **14 built-in deep adapters** live in [`adapters/`](adapters/registry.js):

| Adapter | Covered Domains | Deep Whitelist Support | Homepage / Feed Pause |
| :--- | :--- | :--- | :--- |
| **YouTube** (`youtube.js`) | `youtube.com`, `youtu.be` | `@handle` channels, channel names, video IDs | `/` |
| **Bilibili** (`bilibili.js`) | `bilibili.com` | UP UID, co-creators (`staff`), main/sub partitions, `BV`/`av` | `/` |
| **X / Twitter** (`x.js`) | `x.com`, `twitter.com` | `@handle` accounts (excluding system routes) | `/`, `/home`, `/explore` |
| **Reddit** (`reddit.js`) | `reddit.com`, `old.reddit.com` | `r/<subreddit>` technical & study communities | `/`, `/r/popular`, `/r/all` |
| **Douyin** (`douyin.js`) | `douyin.com` | Creator IDs & nicknames | `/`, `/discover`, `/recommend` |
| **Xiaohongshu** (`xiaohongshu.js`) | `xiaohongshu.com` | Profile IDs & creator nicknames | `/`, `/explore` |
| **Zhihu** (`zhihu.js`) | `zhihu.com`, `zhuanlan.zhihu.com` | `/people/*`, `/topic/*`, `zhuanlan.zhihu.com` columns | `/`, `/follow`, `/hot`, `/zvideo` |
| **Weibo** (`weibo.js`) | `weibo.com`, `s.weibo.com` | `/u/{uid}`, `/n/{name}`, blogger nicknames | `/`, `/hot`, `/mygroups`, `/newlogin` |
| **Kuaishou** (`kuaishou.js`) | `kuaishou.com` | `/profile/{id}` & creator nicknames | `/`, `/brilliant`, `/new-reco` |
| **TikTok** (`tiktok.js`) | `tiktok.com` | `@handle` creator profiles & display names | `/`, `/foryou`, `/following`, `/explore` |
| **Instagram** (`instagram.js`) | `instagram.com` | `@handle` public profiles & accounts | `/`, `/explore`, `/reels` |
| **Twitch** (`twitch.tv` / `twitch.js`) | `twitch.tv` | Channel names & live/VOD streamers | `/`, `/directory`, `/directory/following` |
| **Facebook** (`facebook.js`) | `facebook.com`, `fb.com` | Study `/groups/{id}` & public pages | `/`, `/watch`, `/reel`, `/gaming`, `/marketplace` |
| **Hacker News** (`hackernews.js`) | `news.ycombinator.com` | `/user?id={user}` submitter profiles & Algolia search | `/`, `/news`, `/newest`, `/front`, `/best`, `/ask`, `/show` |

Want to support another platform? See our **[5-Minute Adapter Guide](CONTRIBUTING.md)**.

---

## Scenario Presets & Portable Configs

Switch curated templates in one click inside **Options → Scenario Presets & Config Backup**:
- **Focus & Study** (`Study`): `bilibili.com / youtube.com / douyin.com` + `xiaohongshu.com / zhihu.com / weibo.com / reddit.com`, Study-to-Earn enabled, and pre-seeded learning keywords.
- **Deep Work / Dev** (`Engineering`): Short 8–10 min windows + 45 min cooldowns across `youtube.com / bilibili.com / twitch.tv` & `x.com / reddit.com / zhihu.com / v2ex.com`.
- **Global Minimal** (`Global`): Tailored for `youtube.com / twitch.tv / tiktok.com` & `x.com / reddit.com / instagram.com`.
- **Schema-Validated JSON Import/Export**: Back up or share presets with friends—importing looser quotas still passes through the Calm Challenge.

---

## Languages & Community Translations

- **Built-in Languages**: `English`, `简体中文`, `日本語`, and `한국어` (auto-detected from browser UI language, or pinned manually via the header selector).
- **Zero-Code Community Sharing**: Go to **Options → Language & Shareable Community Language Packs**, click **Export Locale Template JSON**, translate the strings, and share the `.json` file—anyone can load it via **Import Language Pack JSON** without rebuilding or triggering the Calm Challenge (missing keys safely fall back to English).
- **Contribute a Built-in Language**: Open a PR following [CONTRIBUTING.md](CONTRIBUTING.md) or submit a pack using the [Translation Issue Template](.github/ISSUE_TEMPLATE/translation.yml).

---

## Screenshots

### 1. Popup Dashboard (Group Switching, Quick Whitelist & 7d / 24h Charts)
<p align="center">
  <img src="docs/images/en/01-popup-dashboard.png" width="380" alt="FocusBrake Popup Dashboard" />
</p>

### 2. Draggable Floating HUD (Fullscreen Auto-Dim, Pill Collapse & End Round)
![Floating HUD](docs/images/en/02-floating-hud.png)

### 3. Minimal Focus Homepage (Hide Algorithmic Feeds, Keep Direct Study Search)
![Minimal Homepage](docs/images/en/03-minimal-homepage.png)

### 4. Multi-Group Rules, Scenario Presets, Unified Whitelist & 24h Analytics
![Options and Analytics](docs/images/en/04-options-analytics.png)

### 5. Cooldown Interstitial & Whitelisted Study Portals
![Blocked Page](docs/images/en/05-blocked-page.png)

### 6. Anti-Impulse Calm Challenge (30s Delay + No-Paste Phrase Verification)
![Calm Challenge](docs/images/en/06-calm-challenge.png)

---

## Installation

1. Download **`FocusBrake-vX.Y.Z.zip`** from the [GitHub Releases](https://github.com/linr11515/FocusBrake/releases) page (optional integrity check via `SHA256SUMS.txt`).
2. Extract the `.zip` into a permanent local folder (do **not** delete it after loading).
3. Open `chrome://extensions/` (Chrome) or `edge://extensions/` (Edge).
4. Enable **Developer mode** in the top-right corner.
5. Click **Load unpacked** and select the extracted folder (containing `manifest.json`).
6. Pin **FocusBrake** to your toolbar and customize your groups, presets, or language (`English / 中文 / 日本語 / 한국어`, or a custom `.json` language pack)!

---

## Frequently Asked Questions (FAQ)

### Is FocusBrake a free, open-source alternative to Cold Turkey, Freedom, StayFocusd, LeechBlock NG, or Unhook?

Yes. FocusBrake is a 100% free, MIT-licensed Manifest V3 extension for Chrome and Edge. It requires no account, no subscription, and no external build or third-party dependencies, and keeps all rules and analytics strictly local on your device.

### How do I limit YouTube, Bilibili, Reddit, X, or TikTok without blocking tutorials and study channels?

Add deep whitelist rules for specific creators, `@handle` channels, UP owners, `r/<subreddit>` communities, Bilibili partitions, URL prefixes, or title keywords. Whitelisted study pages run untimed even while the rest of the group is in cooldown, and **Study-to-Earn** can convert study time into capped extra entertainment minutes.

### How does FocusBrake stop platform-hopping and hide distracting recommendation feeds?

Instead of isolated per-site timers, FocusBrake tracks shared single-session, daily, and cooldown quotas across an entire site group (e.g., Video or Social). Its **Minimal Focus Homepage** covers algorithmic recommendation feeds with a clean search box and whitelisted study portals, while **Homepage Auto-Pause** pauses the countdown while you pick what to watch.

### What stops me from impulsively bypassing my own limits?

Opening a non-whitelisted page triggers a **5-second Mindful Intent Gate** with a study-search shortcut. Relaxing quotas, deleting monitored sites, extending limits, or importing looser configurations requires completing a **30-second No-Paste Calm Challenge** (the timer pauses if the tab is hidden, and you must manually type a confirmation phrase without pasting).

### Which browsers, websites, and languages are supported?

FocusBrake works on **Google Chrome** and **Microsoft Edge** (Manifest V3). It ships with **14 built-in deep site adapters** (YouTube, Bilibili, X/Twitter, Reddit, Douyin, Xiaohongshu, Zhihu, Weibo, Kuaishou, TikTok, Instagram, Twitch, Facebook, and Hacker News), supports **any custom domain**, and includes **English**, **简体中文**, **日本語**, and **한국어** plus zero-code shareable `.json` community language packs.

---

## Privacy, Development & Contributing

- **100% Auditable & Local-First**: Zero build steps, zero third-party npm packages, zero telemetry. Full permission & network audit in [PRIVACY.md](PRIVACY.md).
- **Automated Verification & Packaging**:
  ```bash
  node scripts/verify.mjs
  node tests/logic.test.mjs
  python3 scripts/package_release.py --out dist
  ```
- **Contribute**: PRs for new site adapters, community language packs, and UX improvements are warmly welcomed! See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).

## License

[MIT License](LICENSE)
