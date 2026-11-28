# FocusBrake - 多站点防沉迷专注刹车

![Manifest V3](https://img.shields.io/badge/Manifest-V3-0C5DA5)
![Browser](https://img.shields.io/badge/Chrome%20%2F%20Edge-Supported-00B945)
![License](https://img.shields.io/badge/License-MIT-845B97)
![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-474747)

> **English Summary**: **FocusBrake** is a lightweight, zero-dependency Chrome / Edge (Manifest V3) extension for multi-site mindful browsing and anti-addiction. It manages customizable website groups (preconfigured with **Video Entertainment**: Bilibili / YouTube / Douyin and **Social & Feeds**: Xiaohongshu / Zhihu / Weibo, plus any custom domains), featuring a draggable floating countdown HUD, per-group session/daily quotas with automatic tab closing, homepage pause / minimal focus homepage, a 5-second mindful intent gate, a 30s no-paste calm challenge, deep Bilibili + YouTube + global keyword whitelists with study credit rewards, and 7-day + 24-hour analytics — all stored strictly locally.

---

## 核心特性

- **按分组配额防切换漏洞**：开箱预置两大分组，并支持自由增删分组与添加任意自定义域名：
  - **🎬 视频娱乐组**（`bilibili.com`、`youtube.com`、`douyin.com`）：默认单次 `15 分钟` / 每日 `45 分钟` / 冷却 `30 分钟`。
  - **💬 社区摸鱼组**（`xiaohongshu.com`、`zhihu.com`、`weibo.com`）：默认单次 `10 分钟` / 每日 `25 分钟` / 冷却 `30 分钟`。
  - 支持一键勾选腾讯视频、爱奇艺、优酷、Twitch、X/Twitter、Reddit、贴吧、豆瓣或手动输入任意域名；采用动态脚本注入，对工作学习网站零侵入。
- **双深度适配 + 全站通用白名单**：
  - **B 站深度适配**：识别 UP 主（UID/主页链接）、合作者、主/子分区与单视频 BV 号。
  - **YouTube 深度适配**：识别 `@handle` 频道、频道名与单视频链接。
  - **全站通用引擎**：支持 **URL 前缀** 与 **网页标题关键词** 白名单（如 `量子`、`Python`、`论文`、`公开课`），适用所有受控站点。
- **首页不计时 & 极简专注首页**：停留在受控网站首页挑选内容时自动暂停扣减时长；开启「极简首页模式」可屏蔽推荐信息流，只保留对应站点的站内搜索框与白名单直达入口。
- **右上角悬浮倒计时卡片 & 提前结束本轮**：可拖拽定位、一键折叠、全屏看视频自动淡化，并提供 **「结束本轮 · 进冷却」** 按钮（不浪费未用完的今日额度，立刻进入冷却以重置下一轮完整计时）。
- **临期强提醒 + 10 秒保存缓冲**：剩余 `5 分钟` / `1 分钟` 弹出居中倒计时提醒；归零后弹出不遮挡页面的 `10 秒` 缓冲条，结束时仅关闭当前分组的非白名单标签页。
- **意图拦截 + 30 秒冷静门槛**：新会话打开受控页前弹出 `5 秒` 意图确认卡；放宽规则、删改受控域名/分组、锁定期间加白名单或申请临时续命（`+10 分钟`），均需完成 `30 秒` 冷静倒计时并手动输入确认句（禁止粘贴）。
- **自律打卡、学习抵扣与 24h 复盘**：所有启用分组均守住每日限额且未续命即可累计连续自律天数（Streak）；浏览白名单学习内容每 `30 分钟` 默认奖励本组 `+5 分钟` 额度；弹窗与设置页内置 7 天时长柱状图与 24 小时活跃/拦截时段分布图。

---

## 安装指南

### 方法一：直接下载 Release（推荐）

1. 前往本仓库 [Releases 页面](https://github.com/linr11515/FocusBrake/releases) 下载最新的 `FocusBrake-v2.0.0.zip` 并解压到本地目录（例如 `D:\Tools\FocusBrake`）。
2. 在 Chrome 打开 `chrome://extensions/`（或在 Edge 打开 `edge://extensions/`）。
3. 打开右上角 **“开发者模式”**。
4. 点击 **“加载已解压的扩展程序”**，选择解压后的 `FocusBrake` 目录并固定图标到工具栏。

### 方法二：从源码加载

```bash
git clone https://github.com/linr11515/FocusBrake.git
```

纯原生 HTML/CSS/JS（Manifest V3），无需 `npm install` 或构建步骤，直接加载仓库目录即可使用。

---

## 隐私与免责声明

- **纯本地运行**：所有计时状态、配置、白名单与统计数据均保存在浏览器本地 `chrome.storage.local`，不上传任何用户数据。仅在访问具体 B 站视频页时请求公开接口 `api.bilibili.com/x/web-interface/view` 获取 UP 主与分区元数据用于白名单匹配。
- **免责声明**：本项目为第三方开源效率工具，与 Bilibili、YouTube 等第三方网站官方无任何关联。

## License

[MIT License](LICENSE)
