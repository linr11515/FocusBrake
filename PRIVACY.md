# Privacy Policy & Permission Audit

FocusBrake is built for students, researchers, and engineers who want full control over their attention without surrendering browsing history.

## 1. Local-First by Design

- **Zero Telemetry & Zero Analytics**: FocusBrake never collects, logs, sells, or uploads browsing history, timer statistics, streaks, or whitelist rules to any server.
- **100% Local Storage**: All settings, group quotas, 7-day usage metrics, 24-hour vulnerability profiles, and floating HUD coordinates live exclusively in your browser via `chrome.storage.local`.

## 2. Only One Read-Only Anonymous API Call

When—and only when—you visit a Bilibili video URL (`/video/BV...` or `/video/av...`), `background.js` performs an anonymous (`credentials: "omit"`, no cookies) read-only `GET` request to Bilibili's public metadata endpoint:

- `https://api.bilibili.com/x/web-interface/view?bvid=...`

Why? So FocusBrake can accurately read the video's **Uploader UID**, **co-creators (`staff`)**, and **Bilibili main/sub-partition (`tid` / `tname`)** before DOM hydration finishes—making Bilibili whitelist matching instantaneous and leak-proof. No personal cookies, tokens, or Bilibili account details are ever sent.

## 3. Extension Permissions Explained (`manifest.json`)

Every permission requested in `manifest.json` is strictly limited to FocusBrake's core behavior:

| Permission | Purpose |
| :--- | :--- |
| `storage` | Persists groups, whitelist rules, HUD position, daily quotas, streaks, and 24h local charts in `chrome.storage.local`. |
| `tabs` | Reads active tab URL to match against monitored groups, redirects locked non-whitelisted tabs to `blocked.html`, and auto-closes group tabs after grace countdown. |
| `alarms` | Keeps countdown reconciliation, grace termination, cooldown unlocking, and daily quota reset reliable even when the Manifest V3 service worker sleeps. |
| `idle` | Detects whether you are actively at the keyboard/screen (60s threshold) so quotas are not consumed when you step away. |
| `scripting` | Dynamically registers `content.js` only for the domains inside your enabled groups via `chrome.scripting.registerContentScripts`. |
| `<all_urls>` | Required because FocusBrake lets you add **any arbitrary custom domain** (e.g. `news.ycombinator.com`, `twitch.tv`, forums) at runtime without rebuilding the extension. `content.js` is only injected on domains matching your active groups. |

## 4. Self-Auditing

Because FocusBrake has **zero build steps and zero external npm packages**, you can audit every single line of executed code directly inside this repository (`background.js`, `content.js`, `adapters/*.js`, `shared/*.js`).
