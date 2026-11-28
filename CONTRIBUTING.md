# Contributing to FocusBrake

Thank you for helping make FocusBrake a calmer, more effective focus companion!

## Local Development Setup

FocusBrake has **zero build steps and zero third-party runtime dependencies**.

1. Clone this repository.
2. Open `chrome://extensions/` (or `edge://extensions/`) and enable **Developer mode**.
3. Click **Load unpacked** and select the cloned `FocusBrake/` folder.
4. After editing files, click the reload button on the extension card and refresh any open monitored tabs.

### Verification Commands

Before opening a PR, run the zero-dependency checks (Node.js 18+ required):

```bash
node scripts/verify.mjs
node tests/logic.test.mjs
```

To verify clean release packaging and release notes extraction (requires Python 3.9+):

```bash
python3 scripts/package_release.py --out dist
python3 scripts/extract_release_notes.py --tag v2.4.0
```

To run optional real-Chromium MV3 E2E tests without polluting the repository with `package.json`:

```bash
mkdir -p /tmp/pw && npm --prefix /tmp/pw install --no-save playwright && /tmp/pw/node_modules/.bin/playwright install chromium
NODE_PATH=/tmp/pw/node_modules node tests/e2e.mjs
```

---

## 5-Minute Guide: Add a New Site Adapter

Want deep support (homepage feed hiding, homepage timer pause, creator/subreddit/topic whitelisting, and site-scoped search) for a new platform like Twitch, Instagram, or Hacker News?

### Step 1: Create `adapters/<site>.js`

Use an existing adapter (e.g. `adapters/reddit.js` or `adapters/x.js`) as a template and export an object matching this schema:

```js
import { hostMatches } from "./helpers.js";

export default {
  id: "mysite",
  name: { en: "MySite", zh: "我的站点", ja: "マイサイト", ko: "내 사이트" },
  shortTag: { en: "MS", zh: "MS", ja: "MS", ko: "MS" },
  domains: ["mysite.com"],
  creatorLabel: { en: "Creator", zh: "创作者", ja: "クリエイター", ko: "크리에이터" },
  creatorPlaceholder: {
    en: "Creator URL or @handle",
    zh: "创作者链接或 @handle",
    ja: "クリエイターURL または @handle",
    ko: "크리에이터 URL 또는 @handle",
  },
  whitelistReasonKey: "wl.creatorGeneric",
  searchTemplate: "https://mysite.com/search?q={q}",
  homeRootUrl: "https://mysite.com/",
  homePaths: ["/", "", "/index.html"],

  isHomepage(u) {
    if (!hostMatches(u.hostname, "mysite.com")) return false;
    const p = (u.pathname || "/").replace(/\/+$/, "") || "/";
    return this.homePaths.includes(p);
  },

  extractFromUrl(u) {
    // Return { creatorId, isWhitelistable, ... }
    return { creatorId: "", isWhitelistable: !this.isHomepage(u) };
  },

  normalizeCreatorId(raw) {
    return String(raw || "").trim();
  },

  matchCreator(pageMeta, rule) {
    // Return true if pageMeta matches rule
    return false;
  },

  buildCreatorUrl(id) {
    return id ? `https://mysite.com/${encodeURIComponent(id)}` : "";
  },

  domSelectors: {
    titleSuffixRegex: " - MySite$",
    title: ["h1"],
    creatorLink: ['a[href*="/user/"]'],
    creatorHrefRegex: "\\/user\\/([^/?#]+)",
  },
};
```

### Step 2: Register the Adapter in `adapters/registry.js`

Import your new adapter and add it to the `ADAPTERS` array in `adapters/registry.js`.

Because `background.js` passes `siteInfo` (`homePaths`, `homeExcludedHosts`, `searchTemplate`, `homeRootUrl`, `domSelectors`) and `portalLinks` directly from `adapters/registry.js` to `content.js`, **no duplicated edits in `content.js` are required**.

### Step 3: Add Unit Tests

Add URL detection, homepage detection, creator normalization, `domSelectors` regex checks, and whitelist matching assertions to `tests/logic.test.mjs`, then run `node scripts/verify.mjs` and `node tests/logic.test.mjs`.

---

## 5-Minute Guide: Add or Share a New Language Pack

FocusBrake supports both **zero-code shareable JSON packs** and **built-in PR translations**.

### Option A: Zero-Code Custom / Shareable JSON Language Pack

1. Open FocusBrake **Options → Language & Shareable Community Language Packs**.
2. Click **Export Locale Template JSON** to download `focusbrake-locale-template-<lang>.json`.
3. Edit:
   - `meta.code`: BCP-47 tag that does not collide with built-ins (`en`, `zh`, `ja`, `ko`), e.g. `"fr"`, `"es"`, `"de"`.
   - `meta.name`: Display name shown in the header dropdown, e.g. `"Français"`.
   - `meta.htmlLang`: Document language code (e.g. `"fr"`).
   - `meta.challengeSentence`: The Calm Challenge confirmation sentence in that language.
   - `messages` & `content`: Translate as many keys as you like (missing keys automatically fall back to English).
4. Test immediately by clicking **Import Language Pack JSON** in Options—it applies live across Popup, Options, Blocked pages, and open tabs without triggering the Calm Challenge.
5. Share your `.json` file with friends or open a **[Translation Issue](.github/ISSUE_TEMPLATE/translation.yml)** so the community can import it!

### Option B: Contribute a Built-in Language via PR

1. Add `locales/<code>.js` (using `locales/en.js` as reference) and `_locales/<code>/messages.json` (`extName`, `extDescription`).
2. Register the locale in `locales/registry.js`.
3. Add `<code>` keys to `adapters/*.js` (`name`, `shortTag`, `creatorLabel`, `creatorPlaceholder`) and `shared/constants.js` (`SITE_PRESETS`, `SCENARIO_PRESETS`).
4. Add `README_<code>.md` and update the top language switcher bar across README files.
5. Add the Chrome locale folder to `scripts/verify.mjs` and run `node scripts/verify.mjs && node tests/logic.test.mjs`.
