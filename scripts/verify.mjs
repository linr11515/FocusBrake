import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function collectJsFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === "dist") {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectJsFiles(full, out);
    } else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) {
      out.push(full);
    }
  }
  return out;
}

function main() {
  // 1. Validate manifest.json
  const manifestPath = path.join(ROOT, "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.manifest_version, 3, "manifest_version must be 3");
  assert.ok(/^\d+\.\d+\.\d+$/.test(manifest.version), "version must be semver x.y.z");
  assert.ok(manifest.default_locale, "default_locale must be set");

  const staticPaths = [
    manifest.background?.service_worker,
    manifest.action?.default_popup,
    manifest.options_page,
    "blocked.html",
    "blocked.js",
    "content.js",
    "popup.js",
    "options.js",
    ...Object.values(manifest.icons || {}),
  ].filter(Boolean);

  for (const rel of staticPaths) {
    const abs = path.join(ROOT, rel);
    assert.ok(fs.existsSync(abs), `Missing manifest-referenced file: ${rel}`);
  }

  // 2. Validate _locales/__MSG_*__ keys
  const msgRefs = [];
  const rawManifestText = JSON.stringify(manifest);
  for (const m of rawManifestText.matchAll(/__MSG_([A-Za-z0-9_]+)__/g)) {
    msgRefs.push(m[1]);
  }
  const enMsgs = JSON.parse(fs.readFileSync(path.join(ROOT, "_locales", "en", "messages.json"), "utf8"));
  const zhMsgs = JSON.parse(
    fs.readFileSync(path.join(ROOT, "_locales", "zh_CN", "messages.json"), "utf8")
  );
  for (const key of msgRefs) {
    assert.ok(enMsgs[key]?.message, `_locales/en missing key: ${key}`);
    assert.ok(zhMsgs[key]?.message, `_locales/zh_CN missing key: ${key}`);
  }

  // 3. Syntax-check every .js / .mjs file
  const jsFiles = collectJsFiles(ROOT);
  for (const file of jsFiles) {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  }

  console.log(
    `Verify OK: manifest v${manifest.version}, ${staticPaths.length} static paths, ${msgRefs.length} locale keys, ${jsFiles.length} JS/MJS syntax checks passed.`
  );
}

main();
