<div align="center">

<img src="icons/icon128.png" width="84" alt="FocusBrake Logo" />

# FocusBrake

**轻量级、多语言可分享、支持任意自定义网站的多分组防沉迷专注刹车扩展（Chrome / Edge Manifest V3）**

[English](README.md) | **简体中文** | [日本語](README_ja.md) | [한국어](README_ko.md)

[![CI](https://img.shields.io/github/actions/workflow/status/linr11515/FocusBrake/ci.yml?branch=main&label=CI&logo=github)](https://github.com/linr11515/FocusBrake/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/linr11515/FocusBrake?label=Release&color=0C5DA5)](https://github.com/linr11515/FocusBrake/releases)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0C5DA5.svg)](manifest.json)
[![零依赖](https://img.shields.io/badge/%E4%BE%9D%E8%B5%96-%E9%9B%B6%E7%AC%AC%E4%B8%89%E6%96%B9%E4%BE%9D%E8%B5%96-00B945.svg)](PRIVACY.md)
[![纯本地](https://img.shields.io/badge/%E9%9A%90%E7%A7%81-100%25%20%E6%9C%AC%E5%9C%B0%E5%AD%98%E5%82%A8-00B945.svg)](PRIVACY.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-474747.svg)](LICENSE)

*按分组共享配额 · 首页不计时 · 极简专注首页 · 5 秒意图拦截 · 白名单学习抵扣 · 30 秒冷静门槛 · 中/英/日/韩与可分享语言包*

</div>

---

## 为什么做 FocusBrake？

绝大多数防沉迷插件要么**一刀切**（把查资料、看网课和无意义刷推荐混在一起封杀），要么**太好绕过**（B站看完了立刻切去 YouTube / 小红书 / X 接着刷，或者顺手进设置就把限制调高）。

**FocusBrake** 采用 **按分组共享配额 + 反冲动行为设计（Mindful Friction）**：

- **按分组共享配额**：将 `bilibili.com`、`youtube.com`、`douyin.com` 放入同一个「视频娱乐组」，将 `xiaohongshu.com`、`zhihu.com`、`weibo.com` 放入「社区摸鱼组」——同组共享单次、每日与冷却额度，彻底堵住换平台续刷；同时支持添加任意自定义域名。
- **首页不计时**：停留在受控网站首页挑选想看的内容时，自动暂停倒计时，不浪费宝贵配额。
- **极简专注首页**：遮盖首页推荐瀑布流，只保留全站直达搜索框与白名单学习快捷入口。
- **5 秒意图拦截**：进入非白名单内容前先停顿几秒，提供站内学习关键词直搜和一键关闭劝退。
- **白名单免计时 + 学习抵扣**：白名单创作者、频道、Subreddit、B站分区、URL 前缀与标题关键词全站免计时且锁定期间照常放行；专注看白名单内容还能赚取本组娱乐额度（如每学 30 分钟奖 +5 分钟）。
- **30 秒防粘贴冷静门槛**：收紧限制或新增受控网站立即生效；放宽规则、删站、续命或导入更宽松配置必须等满 30 秒（切离页面暂停）并手动输入完整确认句（禁止粘贴）。
- **提前结束本轮**：还剩最后几十秒但随时想停下来开启下一个任务？在悬浮卡片或 Popup 点一下 **结束本轮 · 进冷却** 即可立刻关页复位。
- **多语言切换 + 社区可分享语言包**：原生内置 `English / 简体中文 / 日本語 / 한국어` 4 语下拉切换（Popup、设置页、拦截页及已打开标签页实时同步）；在设置页还可导出标准 `.json` 语言模板、修改任意提示文案，或直接导入他人分享的社区语言包。

---

## 与同类防沉迷扩展对比

| 核心特性 | **FocusBrake** | LeechBlock NG | StayFocusd | Unhook |
| :--- | :---: | :---: | :---: | :---: |
| 多网站按分组共享单次/每日/冷却配额 | ✅ | ✅ | ⚠️（仅核弹锁） | ❌（仅 YouTube） |
| 首页不计时 + 极简搜索专注首页 | ✅ | ❌ | ❌ | ✅（仅隐藏推荐流） |
| 深度创作者 / 频道 / 版块 / B站分区白名单 | ✅ | ❌ | ❌ | ❌ |
| **学习抵扣（看白名单内容赚额外额度）** | ✅ | ❌ | ❌ | ❌ |
| **30 秒禁粘贴冷静门槛**（单向非对称防绕过） | ✅ | ⚠️（普通延迟） | ⚠️（核弹锁死） | ❌ |
| **5 秒意图拦截**（区分查资料与瞎逛） | ✅ | ❌ | ❌ | ❌ |
| 24 小时破戒拦截热点与学习时数复盘图 | ✅ | ❌ | ❌ | ❌ |
| 零构建黑盒 / 零第三方依赖 / 100% 本地审计 | ✅ | ✅ | ❌ | ✅ |

---

## 可插拔站点适配器与自定义网站

任意域名（如 `v2ex.com`、`tieba.baidu.com`、`douban.com` 或任意论坛网站）均可直接加入任意分组并享通用 URL 前缀与标题关键词白名单。此外，[`adapters/`](adapters/registry.js) 内置 **14 个深度站点适配器**：

| 适配器 | 覆盖域名 | 深度白名单能力 | 首页不计时/极简首页路径 |
| :--- | :--- | :--- | :--- |
| **B站** (`bilibili.js`) | `bilibili.com` | UP 主 UID、合作团队 `staff`、主/子分区、`BV`/`av` | `/` |
| **YouTube** (`youtube.js`) | `youtube.com`, `youtu.be` | `@handle` 频道、频道名称、视频 ID | `/` |
| **X / Twitter** (`x.js`) | `x.com`, `twitter.com` | `@handle` 账号（自动过滤系统保留路径） | `/`, `/home`, `/explore` |
| **Reddit** (`reddit.js`) | `reddit.com`, `old.reddit.com` | `r/<subreddit>` 学习/技术子版块 | `/`, `/r/popular`, `/r/all` |
| **抖音** (`douyin.js`) | `douyin.com` | 作者 ID / `sec_uid` 与昵称匹配 | `/`, `/discover`, `/recommend` |
| **小红书** (`xiaohongshu.js`) | `xiaohongshu.com` | 博主主页 ID 与昵称匹配 | `/`, `/explore` |
| **知乎** (`zhihu.js`) | `zhihu.com`, `zhuanlan.zhihu.com` | `/people/*` 答主、`/topic/*` 话题、知乎专栏与昵称 | `/`, `/follow`, `/hot`, `/zvideo` |
| **微博** (`weibo.js`) | `weibo.com`, `s.weibo.com` | `/u/{uid}`、`/n/{name}` 博主与昵称匹配 | `/`, `/hot`, `/mygroups`, `/newlogin` |
| **快手** (`kuaishou.js`) | `kuaishou.com` | `/profile/{id}` 作者主页与昵称匹配 | `/`, `/brilliant`, `/new-reco` |
| **TikTok** (`tiktok.js`) | `tiktok.com` | `@handle` 创作者主页与昵称匹配 | `/`, `/foryou`, `/following`, `/explore` |
| **Instagram** (`instagram.js`) | `instagram.com` | `@handle` 公开主页与账号白名单 | `/`, `/explore`, `/reels` |
| **Twitch** (`twitch.js`) | `twitch.tv` | 主播频道名称与直播间白名单 | `/`, `/directory`, `/directory/following` |
| **Facebook** (`facebook.js`) | `facebook.com`, `fb.com` | 学习交流 `/groups/{id}` 小组与公共主页 | `/`, `/watch`, `/reel`, `/gaming`, `/marketplace` |
| **Hacker News** (`hackernews.js`) | `news.ycombinator.com` | `/user?id={user}` 作者账号 + Algolia 站内直搜 | `/`, `/news`, `/newest`, `/front`, `/best`, `/ask`, `/show` |

想为更多网站贡献深度适配？欢迎查看 **[5 分钟编写新站点适配器指南](CONTRIBUTING.md)**。

---

## 一键场景预设与配置备份

在「设置 → **场景预设与配置备份**」中可直接一键切换或分享配置：
- **专注学习模式**：覆盖 B站/YouTube/抖音 + 小红书/知乎/微博/Reddit，开启学习抵扣（30m 换 +5m）并预设常用学习关键词。
- **程序员深度工作**：缩短单次窗口（8–10m）与 45m 长冷却，覆盖 YouTube/B站/Twitch 与 X/Reddit/知乎/V2EX。
- **全球极简模式**：针对海外高频站点（YouTube/Twitch/TikTok/X/Reddit/Instagram）的均衡防护配置。
- **带校验的 JSON 导入/导出**：可将个人预设导出 `.json` 分享给同学/同事；若导入规则更宽松仍须通过冷静门槛。

---

## 多语言支持与社区共享语言包

- **内置 4 种语言**：`English`、`简体中文`、`日本語`、`한국어`（默认自动跟随浏览器语言，也可通过顶部下拉框手动固定）。
- **零代码自改文案 / 共享新语言包**：打开 **设置 → 语言与可分享社区语言包**，点击 **导出语言模板 JSON**，即可修改词条或翻译成任意新语言（如 `fr` / `es` / `de`）；他人只需点击 **导入语言包 JSON** 即可立即生效，未翻译词条会自动回退到英文，且切换/导入语言不触发冷静门槛。
- **提交内置语言 PR**：欢迎按 [CONTRIBUTING.md](CONTRIBUTING.md) 新增 `locales/<code>.js`，或通过 [语言翻译 Issue 模板](.github/ISSUE_TEMPLATE/translation.yml) 分享你制作的语言包！

---

## 实机界面截图

### 1. Popup 多分组状态面板、一键加白名单与 7 天/24h 图表
<p align="center">
  <img src="docs/images/zh/01-popup-dashboard.png" width="380" alt="FocusBrake Popup 面板" />
</p>

### 2. 页面右上角可拖拽悬浮倒计时卡片（全屏自动半透明、胶囊折叠、提前结束本轮）
![悬浮倒计时卡片](docs/images/zh/02-floating-hud.png)

### 3. 极简专注首页（隐藏首页推荐瀑布流，保留站内搜索与白名单直达）
![极简专注首页](docs/images/zh/03-minimal-homepage.png)

### 4. 多分组规则配置、场景预设、统一白名单与 24h 时段分布复盘
![设置与复盘面板](docs/images/zh/04-options-analytics.png)

### 5. 冷却拦截与白名单学习直达入口页
![拦截等待页](docs/images/zh/05-blocked-page.png)

### 6. 防冲动冷静确认门槛（30 秒倒计时 + 禁止粘贴逐字输入）
![冷静确认门槛](docs/images/zh/06-calm-challenge.png)

---

## 安装与使用

1. 前往 **[GitHub Releases](https://github.com/linr11515/FocusBrake/releases)** 下载最新版 **`FocusBrake-vX.Y.Z.zip`**（可用 `SHA256SUMS.txt` 校验文件完整性）。
2. 将 `.zip` 解压到本地固定文件夹（加载后请勿删除该文件夹）。
3. 打开 Chrome（`chrome://extensions/`）或 Edge（`edge://extensions/`），开启右上角 **开发者模式**。
4. 点击 **加载已解压的扩展程序**，选择解压后的文件夹（包含 `manifest.json`）。
5. 将 **FocusBrake** 固定到工具栏，按需选择预设、分组网站，或随时在顶部切换 `English / 中文 / 日本語 / 한국어` 与社区语言包。

---

## 常见问题（FAQ）

### 有没有免费开源、纯本地的 Chrome / Edge 防沉迷插件，可以替代 Cold Turkey、Freedom、StayFocusd、LeechBlock NG 或 Unhook？

有，FocusBrake 就是一款完全免费、基于 MIT 协议开源的 Manifest V3 浏览器扩展，支持 Google Chrome 和 Microsoft Edge。它无需注册账号、无付费订阅、零第三方依赖、不上传用户数据，所有配额规则、白名单和时段复盘统计均在本地存储。

### 如何限制刷 B站、YouTube、抖音、小红书、知乎的时间，同时不拦学习教程和常用 UP 主/频道？

可以在弹窗或设置页将指定 UP 主/频道、创作者主页、B站分区、Reddit 子版块、URL 前缀或标题关键词加入白名单。命中白名单的学习页面不仅全站免计时，在冷却锁定期间也能照常访问；开启**学习抵扣**后，看白名单内容还能按比例赚取有限的娱乐奖励时长。

### 怎么防止换平台继续刷，并且屏蔽首页算法推荐流但保留搜索框？

FocusBrake 通过**按分组共享配额**把同类型网站放进同一个时间池（如把 B站、YouTube、抖音放到「视频组」），跨站切换同样扣减同一份单次与每日额度。进入受控网站首页时，**极简专注首页**会遮挡推荐瀑布流，只保留搜索框和白名单学习快捷入口，且停留在首页挑内容时**首页自动暂停计时**。

### 如果自己忍不住想改大时长、删掉限制或临时续命怎么办？

进入非白名单页面前，会先经过 **5 秒意图拦截**提醒并支持直达站内学习搜索。若想调高配额、删除受控网站、临时续命或导入更宽松的配置，必须完成 **30 秒禁粘贴冷静门槛**——倒计时期间切离当前标签页会暂停，结束后还需手动输入确认句（禁止粘贴）才能生效；而收紧限制则立即生效。

### 支持哪些浏览器、自定义网站和语言？

原生支持 **Chrome** 与 **Edge**（Manifest V3）。内置 **14 个深度站点适配器**（B站、YouTube、X/Twitter、Reddit、抖音、小红书、知乎、微博、快手、TikTok、Instagram、Twitch、Facebook、Hacker News），并支持添加任意自定义域名。界面内置 **简体中文**、**English**、**日本語**、**한국어**，还可在设置页导出/导入可分享的 `.json` 语言包。

---

## 隐私审计、开发验证与贡献

- **100% 本地优先与可审计**：零构建黑盒、零外部依赖、零遥测上报。所有权限用途与唯一匿名只读请求均在 [PRIVACY.md](PRIVACY.md) 公开说明。
- **本地验证与打包命令**：
  ```bash
  node scripts/verify.mjs
  node tests/logic.test.mjs
  python3 scripts/package_release.py --out dist
  ```
- **参与贡献**：欢迎提交新站点适配器、社区语言包或新功能 PR！详见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [CHANGELOG.md](CHANGELOG.md)。

## 开源协议

[MIT License](LICENSE)
