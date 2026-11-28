# Changelog

All notable changes to FocusBrake will be documented in this file.

## [1.5.1] - 2026-11-28

### English

#### Fixed
- **Homepage Feed Scraping & Whole-Site Whitelist Prevention (`content.js`, `background.js`, `popup.js`)**:
  - Skipped creator/partition DOM extraction on monitored homepages and discovery feeds (e.g. Bilibili, YouTube, Xiaohongshu, Zhihu, Reddit) so recommended feed cards are never mistaken for the current page.
  - Hid the Popup Quick Whitelist card on homepage feeds and rejected homepage root URLs in `ADD_WHITELIST` (`url` mode) to prevent accidental whole-site whitelisting.
- **Zero-Scrollbar Popup Fit (`popup.css`, `popup.js`)**: Tightened card spacing, hero ring size, and chart proportions when Quick Whitelist is shown so Popup stays comfortably within Chrome's 600px vertical limit without triggering a scrollbar.
- **Security & Edge-Case Hardening (`blocked.js`, `options.js`, `popup.js`, `shared/storage.js`)**: Replaced `innerHTML` string interpolations of localized/custom text with safe DOM `textContent` construction, removed hardcoded fallback URL in `blocked.js`, guarded zero-activity analytics subtitles, and localized default group names on fresh installs.

#### Changed
- **General-Purpose Polish (`locales/`, `shared/constants.js`, `adapters/reddit.js`, `docs/`)**: Replaced domain-specific placeholders and updated the study preset (`focus_study` / **Focus & Study**) with general-purpose study & developer examples across UI, tests, documentation, and updated `v1.5.1` showcase screenshots.

### 中文

#### 问题修复 (Fixed)
- **修复受控网站首页误抓推荐流与误放行全站隐患（`content.js`、`background.js`、`popup.js`）**：
  - 在 B站、YouTube、小红书、知乎、Reddit 等受控网站首页及推荐流页面不再抓取列表中的作者与分区信息，避免将推荐视频/帖子的作者误识别为当前页面。
  - 浏览首页时自动隐藏 Popup「当前页面一键白名单」卡片，并在后台拦截把受控站首页根路径加入单页 URL 白名单的操作，杜绝误点放行整站。
- **消除 Popup 超高纵向滚动条（`popup.css`、`popup.js`）**：展示一键白名单时自动微调卡片间距、环形仪表与图表高度，确保在 Chrome 600px 最大弹窗高度内完整呈现、无右侧滚动条与裁切。
- **安全与边界细节加固（`blocked.js`、`options.js`、`popup.js`、`shared/storage.js`）**：将多处动态文案与自定义语言包的 `innerHTML` 拼接改为安全 DOM `textContent` 渲染；移除 `blocked.js` 无参数时的硬编码站点跳转；修复无活动数据时 24h 分析误报「00:00–01:00 最高频」的问题，并为首次安装按系统语言初始化默认分组名称。

#### 变更 (Changed)
- **通用化文案、预设与文档视觉统一（`locales/`、`shared/constants.js`、`adapters/reddit.js`、`docs/`）**：将输入框占位提示、情景预设（`focus_study` / **专注学习模式**）、单元测试示例与全套展示截图统一精简为通用学习/编程示例，同步刷新 `v1.5.1` 双语展示素材。

## [1.5.0] - 2026-11-28

### English

#### Changed
- **Apple / Linear Crisp Light Visual Redesign (`popup`, `options`, `blocked`, `content.js`)**:
  - Upgraded the canvas, surface cards, and recessed wells into a clear 3-tier visual hierarchy (`#F1F4F8` canvas → elevated white `#FFFFFF` cards with hairline borders & soft shadows → `#F6F8FB` recessed wells).
  - Replaced double-bordered group pills in Popup with a **macOS-style Segmented Control** (`#E6EBF2` recessed track) and de-duplicated the header subtitle on non-monitored tabs.
  - Replaced raw system emojis across Popup insights & group pills with crisp 1.75px inline SVG icons and subtle tinted circular badges, and synchronized the crisp light palette + frosted glass floating HUD across `options.css`, `blocked.css`, and `content.js`.
- **Chart Proportion & Readability (`popup.js`)**: Added subtle horizontal guide grids, `<linearGradient>` rounded bars, highlighted Today labels, and smart vertical auto-scaling so low-usage days aren't flattened under high daily quota caps.

#### Added
- **Hero SVG Progress Ring Gauge (`popup.html`, `popup.js`, `popup.css`)**: Added a live tabular-nums circular countdown ring gauge beside the primary timer with smooth `stroke-dashoffset` animation and semantic state colors.

### 中文

#### 变更 (Changed)
- **Apple / Linear 清爽浅色风全扩展视觉重塑（`popup`、`options`、`blocked` 与页面浮层 `content.js`）**：
  - 建立三层清晰表面层级（`#F1F4F8` 浅灰画布 → `#FFFFFF` 微阴影浮起主卡 → `#F6F8FB` 内嵌信息槽），彻底拉开板块纵深感。
  - Popup 顶部分组栏改为 **macOS 风格分段控制器（Segmented Control）** 凹槽轨道，去除重复分组名的副标题冗余截断。
  - 统一去除高饱和原生 Emoji，替换为低饱和语义底色 + 精细线性 SVG 图标；同步升级设置页、拦截页与页面内磨砂玻璃悬浮 HUD 的排版、圆角与焦点光环。
- **图表纵横比例与可读性优化（`popup.js`）**：新增虚线参考网格、渐变圆角柱与「今日」高亮标签；当日限远高于近期实际使用分钟数时自动优化纵轴比例，避免柱子被压平。

#### 新增 (Added)
- **Hero 环形倒计时进度仪表（`popup.html`、`popup.js`、`popup.css`）**：在主倒计时右侧新增平滑过渡的 SVG 环形剩余百分比仪表，随剩余时长、白名单与冷却状态动态变色。

## [1.4.0] - 2026-11-28

### English

#### Changed
- **Single Source of Truth for Site Adapters (`adapters/` → `background.js` → `content.js`)**: Removed duplicated `SITE_RULES` and portal-link switch tables from `content.js`. `adapters/registry.js` (`getAdapterPublicInfo`, `buildPortalLinks`) and `background.js` now dynamically supply site metadata, DOM selectors, homepage exclusion rules, search URL templates, and localized study portal links directly to content scripts.
- **Automated Release Notes Pipeline (`scripts/extract_release_notes.py` & `.github/workflows/release.yml`)**: Releases now automatically extract the corresponding version section from `CHANGELOG.md` and generate bilingual Quick Install instructions plus `Full Changelog` compare links.

#### Added
- **Content Script Resilience & SPA Reliability (`content.js`)**:
  - Added bundled Chinese (`FALLBACK_CONTENT_I18N.zh`) alongside English so Minimal Focus Homepage and floating HUD stay localized even before extension background reconnects.
  - Added debounced `MutationObserver` on SPA page title/body mutations to reliably capture asynchronous creator/title metadata on Bilibili, YouTube, Xiaohongshu, Zhihu, and similar SPAs.
  - Added `isRuntimeAlive()` checks and automatic listener/observer/overlay cleanup (`cleanupOnContextInvalidated`) on extension reload.
- **Storage Self-Healing & Cache Hygiene (`shared/storage.js`, `background.js`)**: Wrapped `loadSettings`/`loadState` in defensive recovery fallbacks, added periodic pruning of closed-tab caches in `ALARM_RECONCILE`, and reduced idle disk writes.
- **Zero-Dependency Real-Chromium MV3 E2E Testing (`tests/e2e.mjs` & `.github/workflows/ci.yml`)**: Added Playwright Chromium E2E tests (loading the real unpacked extension, testing 4-language live switching, custom JSON locale import with English fallback, Calm Challenge gating, and dynamic `content.js` + SSOT DOM extraction on mocked routes) running in an isolated CI job without adding `package.json` to the repo.

### 中文

#### 变更 (Changed)
- **站点适配器单一数据源重构（`adapters/` → `background.js` → `content.js`）**：移除 `content.js` 中冗余的 `SITE_RULES` 与 `buildCreatorPortalHrefAndTag`；改由 `adapters/registry.js`（`getAdapterPublicInfo`、`buildPortalLinks`）及 `background.js` 统一下发站点 DOM 选择器、首页排除域名、搜索模板、首页判定与按语言本地化的白名单快捷入口，新增网站仅需维护 `adapters/` 一处。
- **发布说明自动化提取（`scripts/extract_release_notes.py` 与 `.github/workflows/release.yml`）**：打标签发布时自动从 `CHANGELOG.md` 提取对应版本的中英更新详情，并附上快速安装指引与 `Full Changelog` 对比链接。

#### 新增 (Added)
- **页面脚本稳定性与 SPA 适配加固（`content.js`）**：
  - 内置中文词典兜底（`FALLBACK_CONTENT_I18N.zh`），避免扩展热更新重连前极简首页和悬浮窗意外回退英文。
  - 新增 `MutationObserver` 防抖监听 SPA 页面标题/作者节点异步加载，提升 B站、YouTube、小红书、知乎等站点信息识别率。
  - 新增 `isRuntimeAlive()` 检测与扩展上下文失效自动清理（`cleanupOnContextInvalidated`），热重载时优雅解绑监听器、定时器与遮罩 DOM。
- **存储自愈与后台缓存清理（`shared/storage.js`、`background.js`）**：为配置与状态读取增加异常兜底恢复，定期清理已关闭标签页缓存并减少空闲期写盘。
- **零侵入真实 Chromium MV3 端到端测试（`tests/e2e.mjs` 与 `.github/workflows/ci.yml`）**：在不引入根目录 `package.json` 的前提下，通过 CI 隔离目录运行 Playwright 真实浏览器 E2E 测试（实测 4 语实时切换、自定义语言包导入与英文回退、冷静挑战拦截、自定义域名注入与知乎 DOM 抓取全链路）。

## [1.3.0] - 2026-11-28

### English

#### Added
- **Full Japanese (`ja`) & Korean (`ko`) Localizations**: Added complete translations in `locales/ja.js` and `locales/ko.js`, Chrome MV3 `_locales/ja/messages.json` and `_locales/ko/messages.json`, all 14 `adapters/*.js`, `SITE_PRESETS`, `SCENARIO_PRESETS`, plus `README_ja.md` and `README_ko.md`.
- **Universal Language Selector**: Replaced the binary EN/ZH toggle button with a unified `<select id="lang-select">` dropdown (`Auto`, `English`, `简体中文`, `日本語`, `한국어`, plus imported custom packs) across Popup, Options, and Blocked pages, synced live to open content overlays and the toolbar badge.
- **Modular `locales/` Engine & Shareable Community Language Packs**: Added `locales/{en,zh,ja,ko,registry}.js` and a new **Language & Shareable Community Language Packs** section in Options (`exportLocaleTemplate`, `validateLocalePack`) allowing users to customize wording or export/import shareable `.json` language packs with automatic English fallback and zero Calm Challenge friction.
- **Community Translation Tooling & Tests**: Added `.github/ISSUE_TEMPLATE/translation.yml`, a 5-minute language pack guide in `CONTRIBUTING.md`, updated `scripts/package_release.py` (`locales/`) and `scripts/verify.mjs`, and added 4-language parity + custom locale pack unit tests in `tests/logic.test.mjs`.

### 中文

#### 新增 (Added)
- **原生全量日文（`ja`）与韩文（`ko`）适配**：新增 `locales/ja.js`、`locales/ko.js`、Chrome `_locales/ja/ko` 清单、14 个站点适配器与预设词条的日韩翻译，以及 `README_ja.md` / `README_ko.md`。
- **全界面统一下拉语言选择器**：Popup、设置页与拦截页顶部统一采用 `<select id="lang-select">`（`自动 / English / 简体中文 / 日本語 / 한국어 / 自定义社区语言包`），切换后实时广播同步至所有已打开页面与工具栏徽标。
- **模块化词库与社区可分享语言包（`locales/`）**：新增 `Language & Shareable Community Language Packs` 设置卡片，支持一键导出标准 `.json` 语言模板、自改文案或导入他人分享的多语言包（缺省词条自动回退英文、导入与切换均不触发冷静门槛）。
- **协作模板、打包与单测完善**：新增 `.github/ISSUE_TEMPLATE/translation.yml`、5 分钟语言包贡献指南、`scripts/package_release.py` 打包纳管 `locales/` 及 4 语全量一致性单测。

## [1.2.0] - 2026-11-28

### English

#### Added
- **Expanded Pluggable Site Adapters (6 → 14 Sites)**: Added 8 new deep adapters in `adapters/` (`zhihu.js`, `weibo.js`, `kuaishou.js`, `tiktok.js`, `instagram.js`, `twitch.js`, `facebook.js`, `hackernews.js`) with feed-page detection, deep author/channel/group/column whitelisting, and site-scoped search templates.
- Synchronized `content.js` DOM rules, portal link builders, `SITE_PRESETS`, EN/ZH i18n labels, and comprehensive unit tests covering all 14 adapters.

### 中文

#### 新增 (Added)
- **可插拔站点适配器翻倍扩充（6 → 14 站）**：在 `adapters/` 新增知乎、微博、快手、TikTok、Instagram、Twitch、Facebook 与 Hacker News 8 个深度适配器，支持推荐页自动暂停/极简首页、作者/频道/小组/专栏深层白名单及站内直搜。
- 同步更新推荐站点预设 `SITE_PRESETS`、中英多语标签与覆盖 14 个适配器的完整单元测试。

## [1.1.0] - 2026-11-28

### English

#### Added
- **Full Bilingual i18n (`shared/i18n.js` & `_locales/`)**: Complete English and Simplified Chinese interfaces across Popup, Options, Blocked page, Calm Challenge modal, Minimal Focus Homepage, Intent Gate, Warning Modals, Grace Banner, and Floating HUD. Automatically follows browser language (`auto`) with one-click `EN / 中文` toggle in UI headers.
- **Pluggable Site Adapter Architecture (`adapters/`)**: Extracted domain-specific logic into modular adapters (`bilibili.js`, `youtube.js`, `x.js`, `reddit.js`, `douyin.js`, `xiaohongshu.js`) via `adapters/registry.js`. Added deep creator/account/subreddit whitelist support and homepage detection for X/Twitter, Reddit, Douyin, and Xiaohongshu.
- **Curated Scenario Presets (`Focus & Study`, `Deep Work / Dev`, `Global Minimal`)**: One-click preset cards in Options with Calm Challenge enforcement when relaxing active rules.
- **Schema-Validated JSON Import/Export**: Wrapped v1.1.0 export format (`validateImportedConfig`) with domain normalization and safe range clamping.
- **CI, Automated Release & Open-Source Governance**: Added `scripts/verify.mjs`, `tests/logic.test.mjs`, `scripts/package_release.py`, GitHub Actions (`ci.yml`, `release.yml`), `PRIVACY.md`, `CONTRIBUTING.md`, Issue/PR templates, and `docs/social-preview.png`.

### 中文

#### 新增 (Added)
- **全扩展原生中英双语化（`shared/i18n.js` 与 `_locales/`）**：完整覆盖 Popup、设置页、拦截页、冷静挑战、极简首页、意图门控、弹窗提醒、缓冲条与悬浮计时卡，支持跟随系统与顶部一键切换。
- **可插拔站点适配器架构（`adapters/`）**：内置 B站、YouTube、X/Twitter、Reddit、抖音、小红书 6 大模块化适配器，提供作者/频道/Subreddit 白名单与首页识别。
- **一键场景预设与配置备份**：提供「专注学习」「程序员深度工作」「全球极简」预设及带 Schema 校验的安全 JSON 导入导出（放宽规则需冷静挑战）。
- **开源工程化基建**：新增静态检查与单测、自动化打包脚本、GitHub CI/Release 工作流、`PRIVACY.md`、`CONTRIBUTING.md` 及社区 Issue/PR 模板。

## [1.0.0] - 2026-11-28

### English

#### Added
- Core anti-addiction foundation: single-session & daily group-shared quotas, arbitrary custom domain injection, homepage auto-pause, Minimal Focus Homepage, 5s Mindful Intent Gate, 5m/1m warning modals, 10s grace banner, End Session Early, 30s no-paste Calm Challenge, Study-to-Earn whitelist credits (YouTube `@handle`, Bilibili UID/partitions, URL & title keywords), streak counter, 24h vulnerability charts, and bilingual `README.md` / `README_zh.md`.

### 中文

#### 新增 (Added)
- **多站点分组共享配额与核心专注体系**：支持 FocusBrake 核心单次/每日配额、首页自动暂停、极简专注首页、5 秒意图拦截、5m/1m 提醒、10 秒保存缓冲、提前结束本轮、30 秒防粘贴冷静门槛、白名单学习抵扣、连续自律天数、24 小时脆弱时段分布图及中英双语 README 文档。
