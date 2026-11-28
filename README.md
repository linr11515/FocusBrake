<div align="center">

# FocusBrake — Multi-Site Anti-Addiction & Mindful Focus Extension

**English** | [简体中文](README_zh.md)

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0C5DA5)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Chrome & Edge](https://img.shields.io/badge/Chrome%20%2F%20Edge-Supported-00B945)](https://github.com/linr11515/FocusBrake/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-845B97)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-474747)](#installation)

*A lightweight, zero-dependency browser extension that keeps you in control across **Bilibili, YouTube, Douyin, Xiaohongshu, Zhihu, Weibo**, and any custom website — with group-shared quotas, a draggable floating countdown HUD, homepage pause, minimal focus homepage, mindful intent gate, anti-impulse calm challenge, and study-to-earn credits.*

</div>

---

## Why FocusBrake?

Most website blockers only know how to block an entire domain after a fixed timer — they cannot tell a quantum physics lecture on Bilibili/YouTube apart from entertainment feeds, and closing Bilibili often just pushes you to open Douyin or Xiaohongshu instead.

**FocusBrake** solves both problems with **Group-Based Quotas** and **Content-Aware Whitelists**, while inserting thoughtful psychological friction before impulsive clicks.

---

## Visual Showcase

<table>
  <tr>
    <td align="center" width="38%">
      <img src="docs/images/01-popup-dashboard.png" alt="FocusBrake Popup Dashboard" width="320" /><br />
      <sub><b>Multi-Group Popup Dashboard</b> — Group switcher, live countdown, early finish button, streak/blocks/study credits, quick whitelist & 7-day chart</sub>
    </td>
    <td align="center" width="62%">
      <img src="docs/images/02-floating-hud.png" alt="Floating Countdown HUD" width="100%" /><br />
      <sub><b>Draggable Floating Countdown HUD</b> — Top-right frosted card (collapsible to a compact pill, auto-dims in fullscreen) with one-click <i>Finish Session & Cooldown</i></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/images/03-minimal-homepage.png" alt="Minimal Focus Homepage" width="100%" /><br />
      <sub><b>Minimal Focus Homepage</b> — Strips algorithmic recommendation feeds, leaving site search, streak status & whitelist study portals</sub>
    </td>
    <td align="center">
      <img src="docs/images/05-blocked-page.png" alt="Cooldown Rest Page" width="100%" /><br />
      <sub><b>Group-Scoped Rest Interception Page</b> — Live cooldown timer, blocked-attempt counter, and direct access to whitelisted learning channels</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/images/06-calm-challenge.png" alt="Anti-Impulse Calm Challenge" width="100%" /><br />
      <sub><b>30-Second No-Paste Calm Challenge</b> — Required when relaxing limits, removing monitored sites, adding whitelists while locked, or requesting emergency extension</sub>
    </td>
    <td align="center">
      <img src="docs/images/04-options-analytics.png" alt="Options & 24h Analytics" width="100%" /><br />
      <sub><b>Group Manager, 4-Tab Whitelist & 24h Analytics</b> — Full customization plus 24-hour browsing & blocked-attempt distribution chart</sub>
    </td>
  </tr>
</table>

---

## Key Features

### 1. Group-Based Quotas & Dynamic Injection
- **Out-of-the-Box Groups** (fully customizable):
  - **🎬 Video Entertainment** (`bilibili.com`, `youtube.com`, `douyin.com`): `15 min` session / `45 min` daily / `30 min` cooldown.
  - **💬 Social & Feeds** (`xiaohongshu.com`, `zhihu.com`, `weibo.com`): `10 min` session / `25 min` daily / `30 min` cooldown.
- **Anti-Hopping Protection**: Sites in the same group share one timer pool and lock together.
- **Any Custom Domain**: One-click presets (Tencent Video, iQIYI, Youku, Twitch, X/Twitter, Reddit, Tieba, Douban) or enter any custom hostname. Content scripts are dynamically registered *only* for monitored domains — zero overhead on work/research tabs.
- **Active-Focus Counting**: Only ticks when the browser window is focused, the monitored tab is active, and the system is not idle.

### 2. Deep Adapters & Universal Whitelists
- **Bilibili Adapter**: Recognizes creators (UID / space URL / co-creators), parent & sub partitions (e.g., selecting `知识` covers `科学科普`, `校园学习`, etc.), and BV video IDs via Bilibili public metadata.
- **YouTube Adapter**: Recognizes `@handle` channels, channel names, and individual video / Shorts IDs.
- **Universal Engine (All Sites)**: Supports **URL prefix** and **page title keyword** whitelists (e.g. `Quantum`, `Python`, `Lecture`, `Tutorial`). Whitelisted pages never consume entertainment quota and stay accessible during cooldowns.

### 3. Mindful Browsing & Friction Loops
- **Pause on Homepage**: Browsing a monitored site's homepage to pick a video pauses the countdown so you aren't rushed.
- **Minimal Focus Homepage** *(toggleable)*: Replaces recommendation feeds with a clean search bar and direct links to whitelisted study creators/videos.
- **5-Second Mindful Intent Gate**: Opening a non-whitelisted page in a new session pauses video playback and asks whether you're here to search for study material, close the tab, or intentionally start a leisure session.
- **Finish Session Early**: One-click `结束本轮 · 进冷却` finishes the current session immediately and starts cooldown without wasting unspent daily budget.
- **5m / 1m Warning Modals + 10s Grace Banner**: High-visibility warnings before closing, plus a non-blocking 10-second grace banner so you can bookmark/save before non-whitelisted tabs in that group auto-close.
- **30-Second No-Paste Calm Challenge**: Tightening rules saves immediately; relaxing limits, deleting monitored domains, or extending time requires a 30s countdown (pauses if hidden) and typing a confirmation sentence manually.

### 4. Study Rewards, Streaks & Analytics
- **Study-to-Earn Credits**: Watching whitelisted learning content earns bonus entertainment minutes for that group (default: `30 min` study → `+5 min`, capped at `15 min/day`).
- **Self-Discipline Streak**: Increments daily at `08:00` (configurable) when every enabled group stays within its quota without using emergency extensions.
- **7-Day & 24-Hour Analytics**: Tracks daily usage, blocked impulsive visits, intent-gate saves, and 24-hour peak usage/blocking distribution.

---

## Installation

### Option 1: Download Release ZIP (Recommended)

1. Download `FocusBrake-v2.0.0.zip` from the [Releases](https://github.com/linr11515/FocusBrake/releases) page and extract it to a permanent folder (e.g. `D:\Tools\FocusBrake`).
2. Open `chrome://extensions/` in Chrome (or `edge://extensions/` in Edge).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked**, select the extracted `FocusBrake` folder, and pin the icon to your toolbar.

### Option 2: Load from Source

```bash
git clone https://github.com/linr11515/FocusBrake.git
```

No `npm install` or build step is required — pure Manifest V3 HTML/CSS/JS. Load the cloned directory directly.

---

## Privacy & Disclaimer

- **100% Local Storage**: All timers, settings, whitelists, and analytics stay strictly inside `chrome.storage.local`. No telemetry or browsing history is ever uploaded. The only external request is Bilibili's public `api.bilibili.com/x/web-interface/view` endpoint when resolving Bilibili video creators/partitions for whitelist matching.
- **Disclaimer**: FocusBrake is an independent open-source productivity tool and is not affiliated with Bilibili, YouTube, or any third-party platform.

## License

[MIT License](LICENSE)
