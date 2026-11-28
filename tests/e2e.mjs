import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function loadPlaywright() {
  try {
    return await import("playwright");
  } catch {
    // Fall back to NODE_PATH / /tmp/pw for zero-package.json setups in ESM
  }

  const bases = [
    ...String(process.env.NODE_PATH || "")
      .split(path.delimiter)
      .filter(Boolean)
      .map((dir) => path.join(dir, "_resolve.js")),
    "/tmp/pw/node_modules/_resolve.js",
  ];
  for (const base of bases) {
    try {
      const req = createRequire(base);
      const mod = req("playwright");
      if (mod?.chromium) return mod;
    } catch {
      // Try next candidate
    }
  }

  throw new Error(
    "Playwright is not installed in NODE_PATH. Run:\n" +
      "  mkdir -p /tmp/pw && npm --prefix /tmp/pw install --no-save playwright && /tmp/pw/node_modules/.bin/playwright install chromium\n" +
      "  NODE_PATH=/tmp/pw/node_modules node tests/e2e.mjs"
  );
}

async function runE2E() {
  const { chromium } = await loadPlaywright();
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
  const expectedVerTag = `v${manifest.version}`;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "focusbrake-e2e-"));
  const userDataDir = path.join(tmpDir, "profile");
  const packPath = path.join(tmpDir, "fr-pack.json");

  fs.writeFileSync(
    packPath,
    JSON.stringify(
      {
        schemaVersion: "1.5.0",
        type: "focusbrake-locale",
        meta: {
          code: "fr",
          name: "Français",
          htmlLang: "fr",
          challengeSentence: "Je confirme que cet ajustement est reflechi.",
        },
        messages: {
          "options.saveRules": "Enregistrer les regles",
        },
        content: {
          mhTitle: "Accueil minimal de concentration",
        },
      },
      null,
      2
    ),
    "utf8"
  );

  let context;
  try {
    context = await chromium.launchPersistentContext(userDataDir, {
      channel: "chromium",
      headless: true,
      args: [
        `--disable-extensions-except=${ROOT}`,
        `--load-extension=${ROOT}`,
      ],
    });

    let [sw] = context.serviceWorkers();
    if (!sw) {
      sw = await context.waitForEvent("serviceworker", { timeout: 15000 });
    }
    const extId = new URL(sw.url()).host;
    assert.ok(extId && extId.length >= 16, `Unexpected extension ID: ${extId}`);

    const pageErrors = [];
    const trackErrors = (page, label) => {
      page.on("pageerror", (err) => pageErrors.push(`${label}: ${err.message}`));
    };

    // 1. Popup UI & 4-language live switching
    const popup = await context.newPage();
    trackErrors(popup, "popup");
    await popup.goto(`chrome-extension://${extId}/popup.html`);
    await popup.waitForFunction(() => {
      const sel = document.getElementById("lang-select");
      return Boolean(sel && sel.options.length >= 5);
    });

    const verText = await popup.locator(".ver-tag").textContent();
    assert.equal(verText?.trim(), expectedVerTag);
    assert.equal(await popup.locator("#hero-ring-svg").count(), 1);
    assert.equal(await popup.locator(".insight-icon").count(), 3);

    for (const [code, expectedHtmlLang] of [
      ["ja", "ja"],
      ["ko", "ko"],
      ["zh", "zh-CN"],
      ["en", "en"],
    ]) {
      await popup.selectOption("#lang-select", code);
      await popup.waitForFunction(
        (exp) => document.documentElement.lang === exp,
        expectedHtmlLang
      );
    }

    // 2. Options custom shareable language pack import + English fallback
    const options = await context.newPage();
    trackErrors(options, "options");
    await options.goto(`chrome-extension://${extId}/options.html`);
    await options.waitForFunction(() => {
      const sel = document.getElementById("lang-select");
      return Boolean(sel && sel.options.length >= 5);
    });

    await options.setInputFiles("#file-import-locale", packPath);
    await options.waitForFunction(
      () =>
        document.documentElement.lang === "fr" &&
        (document.getElementById("list-custom-locales")?.textContent || "").includes("Français (fr)")
    );
    assert.equal((await options.locator("#btn-save").textContent())?.trim(), "Enregistrer les regles");
    assert.equal((await options.locator("#btn-export").textContent())?.trim(), "Export JSON");
    assert.equal(await options.locator(".bg-ch-backdrop").count(), 0);

    // 3. Calm Challenge enforcement when relaxing session limit
    const firstSessionInput = options.locator(".g-session").first();
    const prevSession = Number(await firstSessionInput.inputValue());
    await firstSessionInput.fill(String(prevSession + 10));
    await options.click("#btn-save");
    await options.waitForSelector(".bg-ch-backdrop");
    assert.equal(await options.locator(".bg-ch-btn-confirm").isDisabled(), true);
    await options.click(".bg-ch-btn-cancel");
    await options.click("#btn-reset-form");

    // 4. Add custom domain via Options UI + verify dynamic content script & SSOT adapter on mocked HTTPS routes
    await options.selectOption("#lang-select", "zh");
    await options.waitForFunction(() => document.documentElement.lang === "zh-CN");

    await options.locator(".g-domain-in").first().fill("focus-e2e.example");
    await options.locator(".g-add-dom").first().click();
    await options.click("#btn-save");
    await options.waitForFunction(async () => {
      const scripts = await chrome.scripting.getRegisteredContentScripts();
      return scripts.some((s) => (s.matches || []).includes("*://focus-e2e.example/*"));
    });

    await context.route("https://www.zhihu.com/**", async (route) => {
      const url = route.request().url();
      const body = url.includes("/question/")
        ? `<!doctype html><html><head><title>TypeScript Generics Guide - 知乎</title></head><body>
             <h1 class="QuestionHeader-title">TypeScript Generics Guide</h1>
             <div class="AuthorInfo-head"><a class="UserLink-link" href="/people/dev-studio">DevStudio</a></div>
           </body></html>`
        : `<!doctype html><html><head><title>知乎 - 首页</title></head><body><h1>Zhihu Home</h1></body></html>`;
      await route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body });
    });

    await context.route("https://focus-e2e.example/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/html; charset=utf-8",
        body: `<!doctype html><html><head><title>Custom E2E Site</title></head><body><h1>Feed</h1></body></html>`,
      });
    });

    // 4a. Built-in Zhihu homepage -> Minimal Focus Homepage in Chinese & Floating HUD
    const zhihuHome = await context.newPage();
    trackErrors(zhihuHome, "zhihu-home");
    await zhihuHome.goto("https://www.zhihu.com/");
    await zhihuHome.waitForFunction(() => {
      const root = document.querySelector("focusbrake-root")?.shadowRoot;
      return Boolean(root?.querySelector(".fb-minimal-home.show") && root?.querySelector(".fb-hud-card"));
    });
    const mhTitle = await zhihuHome.evaluate(
      () => document.querySelector("focusbrake-root")?.shadowRoot?.getElementById("fb-mh-title")?.textContent
    );
    assert.equal(mhTitle, "极简专注首页");

    // 4b. Built-in Zhihu question page -> SSOT DOM extraction pushes creatorId to background
    await zhihuHome.goto("https://www.zhihu.com/question/987654");
    await zhihuHome.waitForFunction(() => {
      const root = document.querySelector("focusbrake-root")?.shadowRoot;
      return Boolean(root && !root.querySelector(".fb-minimal-home.show"));
    });
    await options.waitForFunction(async () => {
      const [tab] = await chrome.tabs.query({ url: "https://www.zhihu.com/question/*" });
      if (!tab) return false;
      const resp = await new Promise((resolve) =>
        chrome.runtime.sendMessage({ type: "GET_STATUS", tabId: tab.id }, (r) => resolve(r))
      );
      return (
        resp?.ok &&
        resp?.status?.siteInfo?.id === "zhihu" &&
        resp?.status?.currentTabMeta?.creatorId === "dev-studio" &&
        resp?.status?.currentTabMeta?.creatorName === "DevStudio"
      );
    });

    // Check popup detects active zhihu question creator via SSOT background->popup flow
    await zhihuHome.bringToFront();
    const popupCheck = await context.newPage();
    trackErrors(popupCheck, "popup-zhihu");
    await popupCheck.goto(`chrome-extension://${extId}/popup.html`);
    await popupCheck.waitForFunction(() => {
      const el = document.getElementById("status-subtitle");
      return Boolean(el && el.textContent);
    });

    // 4c. Custom added domain focus-e2e.example -> dynamically injected content.js mounts HUD & Minimal Home
    const customPage = await context.newPage();
    trackErrors(customPage, "custom-site");
    await customPage.goto("https://focus-e2e.example/");
    await customPage.waitForFunction(() => {
      const root = document.querySelector("focusbrake-root")?.shadowRoot;
      return Boolean(root?.querySelector(".fb-minimal-home.show") && root?.querySelector(".fb-hud-card"));
    });

    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join("; ")}`);
    console.log("ALL FOCUSBRAKE REAL-CHROMIUM MV3 E2E TESTS PASSED!");
  } finally {
    if (context) await context.close().catch(() => {});
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

runE2E().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
