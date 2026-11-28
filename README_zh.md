<div align="center">

# FocusBrake — 多站点防沉迷专注刹车

[English](README.md) | **简体中文**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0C5DA5)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Chrome & Edge](https://img.shields.io/badge/Chrome%20%2F%20Edge-支持-00B945)](https://github.com/linr11515/FocusBrake/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-845B97)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-零依赖-474747)](#安装指南)

*一款零构建依赖的 Chrome / Edge（Manifest V3）多站点防沉迷扩展：支持 **B站、YouTube、抖音、小红书、知乎、微博** 及任意自定义网站。提供按分组共享配额、可拖拽悬浮倒计时卡片、首页不计时、极简专注首页、意图拦截、30 秒冷静门槛、白名单学习抵扣与 24 小时时段复盘，全部数据纯本地存储。*

</div>

---

## 为什么做 FocusBrake？

绝大多数网站限时插件只能“按域名一刀切”——既分不清你在 B 站/YouTube 看的是量子物理公开课还是娱乐混剪，又很容易在 B 站到点被关后，顺手点开抖音或小红书继续刷。

**FocusBrake** 通过 **「按分组共享配额」** + **「内容级白名单」** + **「防冲动行为设计」** 解决这一痛点。

---

## 界面展示

<table>
  <tr>
    <td align="center" width="38%">
      <img src="docs/images/01-popup-dashboard.png" alt="FocusBrake 弹窗控制台" width="320" /><br />
      <sub><b>多分组弹窗控制台</b>：分组切换、实时倒计时、结束本轮按钮、连续自律/拦截/学习抵扣卡片、当前页一键加白与 7 天柱状图</sub>
    </td>
    <td align="center" width="62%">
      <img src="docs/images/02-floating-hud.png" alt="页面悬浮倒计时卡片" width="100%" /><br />
      <sub><b>页面右上角悬浮倒计时卡片</b>：可自由拖拽、一键折叠为胶囊、全屏自动淡化，内置「结束本轮 · 进冷却」快捷按钮</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/images/03-minimal-homepage.png" alt="极简专注首页" width="100%" /><br />
      <sub><b>极简专注首页模式</b>：屏蔽首页算法推荐流，只保留站内搜索框、自律打卡状态与白名单学习快捷入口</sub>
    </td>
    <td align="center">
      <img src="docs/images/05-blocked-page.png" alt="冷却休息拦截页" width="100%" /><br />
      <sub><b>冷却休息拦截页</b>：展示本组剩余冷却时间、今日拦截次数、连续自律天数，以及白名单学习频道直达入口</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/images/06-calm-challenge.png" alt="30秒冷静确认门槛" width="100%" /><br />
      <sub><b>30 秒无粘贴冷静门槛</b>：放宽规则、删减受控站点、锁定期间加白名单或申请临时续命时触发，切离页面自动暂停</sub>
    </td>
    <td align="center">
      <img src="docs/images/04-options-analytics.png" alt="分组设置与24小时时段复盘" width="100%" /><br />
      <sub><b>分组管理、四合一白名单与 24h 时段复盘</b>：支持任意自定义域名，直观定位刷超时与破戒拦截高峰时段</sub>
    </td>
  </tr>
</table>

---

## 核心特性

### 1. 按分组配额 & 动态按需注入
- **开箱预置两大分组**（支持自由改名、调整限额或新增自定义分组）：
  - **🎬 视频娱乐组**（`bilibili.com`、`youtube.com`、`douyin.com`）：默认单次 `15 分钟` / 每日 `45 分钟` / 冷却 `30 分钟`。
  - **💬 社区摸鱼组**（`xiaohongshu.com`、`zhihu.com`、`weibo.com`）：默认单次 `10 分钟` / 每日 `25 分钟` / 冷却 `30 分钟`。
- **防换平台续刷**：同一分组内所有网站共享单次、每日与冷却额度，到点一起关闭并冷却。
- **任意自定义网站**：内置腾讯视频、爱奇艺、优酷、Twitch、X/Twitter、Reddit、贴吧、豆瓣一键预设，也可输入任意域名。扩展仅对受控域名动态注入脚本，对工作科研页面零侵入。
- **精准前台计时**：仅在浏览器激活、当前标签页属于受控网站且系统活跃时计时；切去工作或锁屏自动暂停。

### 2. 双深度适配 + 全站通用白名单
- **B 站深度适配**：识别 UP 主（UID/主页链接）、合作者、主/子分区（如加入 `知识` 自动涵盖 `科学科普`、`校园学习` 等子分区）与单视频 BV 号。
- **YouTube 深度适配**：识别 `@handle` 频道、频道名与单视频/Shorts 链接。
- **全站通用引擎**：支持 **URL 前缀** 与 **网页标题关键词** 白名单（如 `量子`、`Python`、`论文`、`公开课`、`Tutorial`），适用所有受控站点；白名单内容免计时且锁定期间照常放行。

### 3. 防分心入口 & 优雅收尾机制
- **首页不计时**：停留在受控网站首页挑选视频时自动暂停倒计时，不因选片白白扣时间。
- **极简首页模式**（可开关）：屏蔽首页推荐信息流，只保留对应站点的站内搜索框与白名单直达入口。
- **意图拦截（5 秒缓冲）**：每轮新会话打开非白名单页面前先暂停视频与计时，弹出确认卡区分“查资料”和“无意识刷视频”。
- **结束本轮 · 进冷却**：不想卡在最后几十秒干等时，一键提前结束本轮并立刻进入冷却，不会浪费未用完的今日额度。
- **5 分钟 / 1 分钟弹窗强提醒 + 10 秒保存缓冲**：临期弹出居中倒计时提醒；归零后弹出不遮挡操作的 10 秒缓冲条（方便先点收藏），结束时自动关闭本组非白名单标签页。
- **30 秒防冲动冷静门槛**：收紧规则或新增受控网站立即生效；放宽限制、删除受控站点、锁定期间加白名单或申请每日最多 1 次的临时续命（`+10 分钟`），需等待 `30 秒` 并手动输入确认句（禁止粘贴）。

### 4. 自律打卡、学习抵扣与 24h 复盘
- **白名单学习抵扣**：观看白名单学习内容自动累计有效学习时长，默认每学 `30 分钟` 奖励本组 `+5 分钟` 今日额度（每日上限 `15 分钟`）。
- **连续自律打卡（Streak）**：每日 `08:00`（可调）结算前一日，所有启用分组均守住每日限额且未使用“续命”即可累计连续自律天数。
- **7 天 & 24 小时时段复盘**：记录每日时长、被拦截“手贱”次数、意图劝退次数，并可视化展示 24 小时活跃与拦截高峰时段。

---

## 安装指南

### 方法一：直接下载 Release（推荐）

1. 前往 [Releases 页面](https://github.com/linr11515/FocusBrake/releases) 下载 `FocusBrake-v2.0.0.zip` 并解压到本地常驻目录（例如 `D:\Tools\FocusBrake`）。
2. 在 Chrome 打开 `chrome://extensions/`（或在 Edge 打开 `edge://extensions/`）。
3. 打开右上角 **“开发者模式”**。
4. 点击 **“加载已解压的扩展程序”**，选择解压后的 `FocusBrake` 目录，建议将图标固定到工具栏使用。

### 方法二：从源码加载

```bash
git clone https://github.com/linr11515/FocusBrake.git
```

纯原生 HTML/CSS/JS（Manifest V3），无需 `npm install` 或构建步骤，直接加载仓库目录即可。

---

## 隐私与免责声明

- **纯本地运行**：所有计时状态、配置、白名单与统计数据均保存在浏览器本地 `chrome.storage.local`，不上传任何用户数据。仅在访问具体 B 站视频页时请求公开接口 `api.bilibili.com/x/web-interface/view` 获取 UP 主与分区元数据用于白名单匹配。
- **免责声明**：本项目为第三方开源效率工具，与 Bilibili、YouTube 等第三方网站官方无任何关联。

## License

[MIT License](LICENSE)
