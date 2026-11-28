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

To verify clean release packaging (requires Python 3.9+):

```bash
python3 scripts/package_release.py --out dist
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
  name: { en: "MySite", zh: "我的站点" },
  shortTag: { en: "MS", zh: "MS" },
  domains: ["mysite.com"],
  creatorLabel: { en: "Creator", zh: "创作者" },
  creatorPlaceholder: {
    en: "Creator URL or @handle",
    zh: "创作者链接或 @handle",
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

### Step 3: Mirror DOM Rules in `content.js`

Because `content.js` runs as a dynamically registered classic content script without a bundler, add your site's `SITE_RULES` entry in `content.js` and portal builder case in `buildCreatorPortalHrefAndTag()`.

### Step 4: Add Unit Tests

Add URL detection, homepage detection, creator normalization, and whitelist matching assertions to `tests/logic.test.mjs`, then run `node scripts/verify.mjs` and `node tests/logic.test.mjs`.
