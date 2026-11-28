# BiliBrake - B站防沉迷刹车

![Manifest V3](https://img.shields.io/badge/Manifest-V3-0C5DA5)
![Browser](https://img.shields.io/badge/Chrome%20%2F%20Edge-Supported-00B945)
![License](https://img.shields.io/badge/License-MIT-845B97)
![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-474747)

> **English Summary**: **BiliBrake** is a lightweight, zero-dependency Chrome / Edge (Manifest V3) extension designed to curb mindless scrolling on Bilibili (`bilibili.com`). It provides a draggable floating countdown HUD, dual session/daily quotas with automatic tab closing, homepage pause / minimal focus homepage, a 5-second mindful intent gate, an anti-impulse calm challenge (30s wait + no-paste confirmation), UP/partition/video whitelists with study-to-entertainment credit rewards, and 7-day + 24-hour self-discipline analytics — all stored strictly locally.

---

## 核心特性

- **双上限自动刹车**：默认单次 `15 分钟` + 每日 `45 分钟` + 冷却 `30 分钟` + 每天 `08:00` 自动重置；主动离开超过冷却时长后自动清零本轮计时。
- **精准前台计时**：仅在浏览器激活、前台浏览非白名单 B 站页面且系统活跃时计时；切去工作或锁屏自动暂停。
- **首页不计时 & 极简首页模式**：停留在 B 站首页挑视频时自动暂停计时；开启「极简首页模式」后可隐藏信息流推荐，只保留搜索与白名单学习入口（支持临时切换原首页）。
- **页面右上角悬浮倒计时卡片**：可拖拽定位、一键折叠为极简胶囊、全屏看视频自动淡化，并提供 **「结束本轮 · 进冷却」** 快捷按钮。
- **临期强提醒 + 10 秒收藏缓冲**：剩余 `5 分钟` / `1 分钟` 弹出居中倒计时提醒；归零后弹出不遮挡操作的 `10 秒` 最后通牒条（方便先点收藏），倒计时结束自动关闭所有非白名单 B 站标签页。
- **白名单放行与学习抵扣**：支持 UP 主（UID/主页链接）、B 站主/子分区、单视频 BV 号一键加白名单；冷却或每日封顶期间白名单学习视频仍可访问，且每专注学习 `30 分钟` 默认奖励 `+5 分钟` 今日额度（每日上限 `15 分钟`）。
- **意图拦截（Mindful Entry）**：新会话打开非白名单页面前先暂停视频并弹出 `5 秒` 冷静确认卡，提供“去搜索学习 / 算了关掉回去干活 / 确定放松一下”，并统计成功劝退次数。
- **防冲动冷静门槛**：收紧限制立即生效；放宽限制、锁定期间加白名单或申请每日最多 1 次的临时续命（`+10 分钟`），需等待 `30 秒`（切离页面会暂停）并手动输入确认句（禁止粘贴）。
- **自律打卡与数据复盘**：记录连续自律天数（Streak）、每日被拦截“手贱”次数，以及最近 7 天时长柱状图与 **24 小时活跃/拦截时段分布图**。

---

## 安装指南

### 方法一：直接下载 Release（推荐）

1. 前往本仓库 [Releases 页面](https://github.com/linr11515/BiliBrake/releases) 下载最新的 `BiliBrake-v1.2.0.zip` 并解压到本地文件夹（例如 `D:\Tools\BiliBrake`）。
2. 在 Chrome 打开 `chrome://extensions/`（或在 Edge 打开 `edge://extensions/`）。
3. 打开右上角 **“开发者模式”**。
4. 点击 **“加载已解压的扩展程序”**，选择解压后的 `BiliBrake` 文件夹，建议将图标固定到工具栏使用。

### 方法二：从源码加载

```bash
git clone https://github.com/linr11515/BiliBrake.git
```

然后在扩展管理页加载克隆下来的 `BiliBrake` 目录即可（纯原生 HTML/CSS/JS，无需 `npm install` 或构建步骤）。

---

## 隐私与免责声明

- **纯本地运行**：所有计时状态、配置、白名单与统计数据均保存在浏览器本地 `chrome.storage.local`，不上传任何用户数据或浏览记录。仅在访问具体视频页时请求 B 站公开接口 `api.bilibili.com/x/web-interface/view` 获取 UP 主与分区信息用于白名单匹配。
- **免责声明**：本项目为第三方开源效率工具，与哔哩哔哩（Bilibili）官方无任何关联。

## License

[MIT License](LICENSE)
