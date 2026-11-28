import { CHALLENGE_SENTENCES } from "./i18n.js";

export const PALETTE = {
  primary: "#0C5DA5",
  safe: "#00B945",
  warning: "#FF9500",
  urgent: "#FF2C00",
  accent: "#845B97",
  dark: "#474747",
  ink: "#1F2937",
  muted: "#9E9E9E",
  surface: "#FFFFFF",
  bg: "#F8FAFC",
  border: "#E2E8F0",
};

export const SITE_PRESETS = {
  video: [
    { domain: "bilibili.com", label: { en: "Bilibili", zh: "B站", ja: "Bilibili", ko: "Bilibili" } },
    { domain: "youtube.com", label: { en: "YouTube", zh: "YouTube", ja: "YouTube", ko: "YouTube" } },
    { domain: "douyin.com", label: { en: "Douyin", zh: "抖音", ja: "Douyin", ko: "Douyin" } },
    { domain: "kuaishou.com", label: { en: "Kuaishou", zh: "快手", ja: "Kuaishou", ko: "Kuaishou" } },
    { domain: "tiktok.com", label: { en: "TikTok", zh: "TikTok", ja: "TikTok", ko: "TikTok" } },
    { domain: "twitch.tv", label: { en: "Twitch", zh: "Twitch", ja: "Twitch", ko: "Twitch" } },
    { domain: "v.qq.com", label: { en: "Tencent Video", zh: "腾讯视频", ja: "Tencent Video", ko: "Tencent Video" } },
    { domain: "iqiyi.com", label: { en: "iQIYI", zh: "爱奇艺", ja: "iQIYI", ko: "iQIYI" } },
    { domain: "youku.com", label: { en: "Youku", zh: "优酷", ja: "Youku", ko: "Youku" } },
  ],
  social: [
    { domain: "xiaohongshu.com", label: { en: "Xiaohongshu", zh: "小红书", ja: "Xiaohongshu", ko: "Xiaohongshu" } },
    { domain: "zhihu.com", label: { en: "Zhihu", zh: "知乎", ja: "Zhihu", ko: "Zhihu" } },
    { domain: "weibo.com", label: { en: "Weibo", zh: "微博", ja: "Weibo", ko: "Weibo" } },
    { domain: "x.com", label: { en: "X / Twitter", zh: "X / Twitter", ja: "X / Twitter", ko: "X / Twitter" } },
    { domain: "reddit.com", label: { en: "Reddit", zh: "Reddit", ja: "Reddit", ko: "Reddit" } },
    { domain: "instagram.com", label: { en: "Instagram", zh: "Instagram", ja: "Instagram", ko: "Instagram" } },
    { domain: "facebook.com", label: { en: "Facebook", zh: "Facebook", ja: "Facebook", ko: "Facebook" } },
    { domain: "news.ycombinator.com", label: { en: "Hacker News", zh: "Hacker News", ja: "Hacker News", ko: "Hacker News" } },
    { domain: "v2ex.com", label: { en: "V2EX", zh: "V2EX", ja: "V2EX", ko: "V2EX" } },
    { domain: "tieba.baidu.com", label: { en: "Tieba", zh: "贴吧", ja: "Tieba", ko: "Tieba" } },
    { domain: "douban.com", label: { en: "Douban", zh: "豆瓣", ja: "Douban", ko: "Douban" } },
  ],
};

export const SITE_SEARCH_TEMPLATES = {
  "bilibili.com": "https://search.bilibili.com/all?keyword={q}",
  "youtube.com": "https://www.youtube.com/results?search_query={q}",
  "douyin.com": "https://www.douyin.com/search/{q}",
  "kuaishou.com": "https://www.kuaishou.com/search/video?searchKey={q}",
  "tiktok.com": "https://www.tiktok.com/search?q={q}",
  "twitch.tv": "https://www.twitch.tv/search?term={q}",
  "xiaohongshu.com": "https://www.xiaohongshu.com/search_result?keyword={q}",
  "zhihu.com": "https://www.zhihu.com/search?type=content&q={q}",
  "weibo.com": "https://s.weibo.com/weibo?q={q}",
  "x.com": "https://x.com/search?q={q}",
  "reddit.com": "https://www.reddit.com/search/?q={q}",
  "instagram.com": "https://www.instagram.com/explore/tags/{q}/",
  "facebook.com": "https://www.facebook.com/search/top?q={q}",
  "news.ycombinator.com": "https://hn.algolia.com/?q={q}",
};

export const DEFAULT_GROUP_NAMES = {
  video: {
    en: "🎬 Video & Streams",
    zh: "🎬 视频娱乐组",
    ja: "🎬 動画・配信",
    ko: "🎬 동영상·스트리밍",
  },
  social: {
    en: "💬 Social & Feeds",
    zh: "💬 社区摸鱼组",
    ja: "💬 SNS・コミュニティ",
    ko: "💬 SNS·커뮤니티",
  },
};

export const DEFAULT_GROUPS = [
  {
    id: "video",
    name: "🎬 视频娱乐组",
    enabled: true,
    domains: ["bilibili.com", "youtube.com", "douyin.com"],
    sessionLimitMin: 15,
    dailyLimitMin: 45,
    cooldownMin: 30,
  },
  {
    id: "social",
    name: "💬 社区摸鱼组",
    enabled: true,
    domains: ["xiaohongshu.com", "zhihu.com", "weibo.com"],
    sessionLimitMin: 10,
    dailyLimitMin: 25,
    cooldownMin: 30,
  },
];

export const DEFAULT_SETTINGS = {
  language: "auto", // "auto" | "en" | "zh" | "ja" | "ko" | <custom>
  customLocales: {}, // Record<code, LocalePack>
  resetHour: 8,
  graceSeconds: 10,
  extendMinutes: 10,
  dailyMaxExtensions: 1,
  challengeSeconds: 30,
  pauseOnHomeEnabled: true,
  minimalHomeEnabled: true,
  intentGateEnabled: true,
  intentGateSeconds: 5,
  popupWarnEnabled: true,
  studyRewardEnabled: true,
  studyMinutesPerReward: 30,
  rewardMinutesPerUnit: 5,
  maxDailyStudyRewardMin: 15,
  groups: DEFAULT_GROUPS,
  whitelist: {
    creators: [], // Array<{ site: string, id: string, name: string }>
    partitions: [], // Array<string>
    urls: [], // Array<{ pattern: string, label: string }>
    keywords: [], // Array<string>
  },
};

export const SCENARIO_PRESETS = [
  {
    id: "focus_study",
    badge: { en: "Study", zh: "学习专注", ja: "学習集中", ko: "학습 집중" },
    name: { en: "Focus & Study", zh: "专注学习模式", ja: "学習集中モード", ko: "집중 학습 모드" },
    desc: {
      en: "Balanced quotas for video & feeds + Study-to-Earn enabled (30m -> +5m) & learning keywords.",
      zh: "适度放宽视频查资料、收紧社区摸鱼，开启学习抵扣（30m 换 +5m）并预设常见学习关键词。",
      ja: "学習向け動画に配慮しつつSNSを制限。学習ボーナス（30分→+5分）と学習キーワードを有効化。",
      ko: "학습 영상은 배려하고 SNS를 엄격 제한. 학습 보상(30분→+5분) 및 학습 키워드 자동 활성화.",
    },
    groups: [
      {
        id: "video",
        name: { en: "🎬 Video & Streams", zh: "🎬 视频娱乐组", ja: "🎬 動画・配信", ko: "🎬 동영상·스트리밍" },
        enabled: true,
        domains: ["bilibili.com", "youtube.com", "douyin.com"],
        sessionLimitMin: 15,
        dailyLimitMin: 40,
        cooldownMin: 30,
      },
      {
        id: "social",
        name: { en: "💬 Social & Feeds", zh: "💬 社区摸鱼组", ja: "💬 SNS・掲示板", ko: "💬 SNS·커뮤니티" },
        enabled: true,
        domains: ["xiaohongshu.com", "zhihu.com", "weibo.com", "reddit.com"],
        sessionLimitMin: 10,
        dailyLimitMin: 20,
        cooldownMin: 40,
      },
    ],
    overrides: {
      pauseOnHomeEnabled: true,
      minimalHomeEnabled: true,
      intentGateEnabled: true,
      intentGateSeconds: 5,
      studyRewardEnabled: true,
      studyMinutesPerReward: 30,
      rewardMinutesPerUnit: 5,
      maxDailyStudyRewardMin: 15,
    },
    suggestedKeywords: ["Tutorial", "Course", "Lecture", "Documentation", "教程", "公开课"],
  },
  {
    id: "deep_work",
    badge: { en: "Engineering", zh: "深度编码", ja: "開発集中", ko: "개발 집중" },
    name: { en: "Deep Work / Dev", zh: "程序员深度工作", ja: "ディープワーク", ko: "개발자 딥워크" },
    desc: {
      en: "Short 8–10 min breaks, 45 min cooldowns covering X, Reddit, YouTube, Bilibili & V2EX.",
      zh: "严格缩短单次窗口（8–10m）与 45m 长冷却，覆盖 YouTube/B站/X/Reddit/知乎/V2EX。",
      ja: "1回8〜10分の短い枠と45分の長い休憩を設定。YouTube・X・Reddit・技術SNS向け。",
      ko: "8–10분 짧은 세션과 45분 긴 쿨다운으로 YouTube·X·Reddit·커뮤니티를 엄격히 관리합니다.",
    },
    groups: [
      {
        id: "video",
        name: { en: "🎬 Video & Streams", zh: "🎬 视频与直播组", ja: "🎬 動画・配信", ko: "🎬 동영상·스트리밍" },
        enabled: true,
        domains: ["youtube.com", "bilibili.com", "twitch.tv"],
        sessionLimitMin: 10,
        dailyLimitMin: 30,
        cooldownMin: 45,
      },
      {
        id: "social",
        name: { en: "💬 Dev & Social Feeds", zh: "💬 技术摸鱼社区", ja: "💬 技術SNS", ko: "💬 개발·소셜 피드" },
        enabled: true,
        domains: ["x.com", "reddit.com", "zhihu.com", "weibo.com", "v2ex.com"],
        sessionLimitMin: 8,
        dailyLimitMin: 20,
        cooldownMin: 45,
      },
    ],
    overrides: {
      pauseOnHomeEnabled: true,
      minimalHomeEnabled: true,
      intentGateEnabled: true,
      intentGateSeconds: 7,
      studyRewardEnabled: true,
      studyMinutesPerReward: 30,
      rewardMinutesPerUnit: 5,
      maxDailyStudyRewardMin: 10,
    },
    suggestedKeywords: ["Documentation", "Rust", "TypeScript", "Architecture", "源码", "架构"],
  },
  {
    id: "global_minimal",
    badge: { en: "Global", zh: "全球站点", ja: "グローバル", ko: "글로벌" },
    name: { en: "Global Minimal", zh: "全球极简模式", ja: "グローバル最小", ko: "글로벌 미니멀" },
    desc: {
      en: "Curated for international sites (YouTube, Twitch, TikTok, X, Reddit, Instagram) with balanced quotas.",
      zh: "针对海外主流视频与社交站（YouTube/Twitch/TikTok/X/Reddit/Instagram）的均衡防护预设。",
      ja: "YouTube・Twitch・TikTok・X・Reddit・Instagram 向けのバランス型プリセット。",
      ko: "YouTube·Twitch·TikTok·X·Reddit·Instagram 등 글로벌 주요 사이트용 균형 프리셋입니다.",
    },
    groups: [
      {
        id: "video",
        name: { en: "🎬 Video Platforms", zh: "🎬 海外视频平台", ja: "🎬 動画プラットフォーム", ko: "🎬 동영상 플랫폼" },
        enabled: true,
        domains: ["youtube.com", "twitch.tv", "tiktok.com"],
        sessionLimitMin: 15,
        dailyLimitMin: 45,
        cooldownMin: 30,
      },
      {
        id: "social",
        name: { en: "💬 Global Social", zh: "💬 海外社交信息流", ja: "💬 SNSフィード", ko: "💬 글로벌 소셜" },
        enabled: true,
        domains: ["x.com", "reddit.com", "instagram.com"],
        sessionLimitMin: 10,
        dailyLimitMin: 25,
        cooldownMin: 30,
      },
    ],
    overrides: {
      pauseOnHomeEnabled: true,
      minimalHomeEnabled: true,
      intentGateEnabled: true,
      intentGateSeconds: 5,
      studyRewardEnabled: true,
      studyMinutesPerReward: 30,
      rewardMinutesPerUnit: 5,
      maxDailyStudyRewardMin: 15,
    },
    suggestedKeywords: ["Course", "Lecture", "Documentary", "How to"],
  },
];

export const CHALLENGE_SENTENCE = CHALLENGE_SENTENCES.zh;

export const STUDY_PARTITION_PRESETS = [
  "知识",
  "科学科普",
  "校园学习",
  "野生技术协会",
  "计算机技术",
  "社科·法律·心理",
  "人文历史",
  "科技",
  "纪录片",
];

// Bilibili tid -> { parent, sub }
export const BILIBILI_TID_MAP = {
  // 知识 (36)
  36: { parent: "知识", sub: "知识" },
  201: { parent: "知识", sub: "科学科普" },
  124: { parent: "知识", sub: "社科·法律·心理" },
  228: { parent: "知识", sub: "人文历史" },
  207: { parent: "知识", sub: "财经商业" },
  208: { parent: "知识", sub: "校园学习" },
  209: { parent: "知识", sub: "职业职场" },
  229: { parent: "知识", sub: "设计·创意" },
  122: { parent: "知识", sub: "野生技术协会" },
  // 科技 (188)
  188: { parent: "科技", sub: "科技" },
  95: { parent: "科技", sub: "数码" },
  230: { parent: "科技", sub: "软件应用" },
  231: { parent: "科技", sub: "计算机技术" },
  232: { parent: "科技", sub: "科工机械" },
  233: { parent: "科技", sub: "极客DIY" },
  // 纪录片 (177)
  177: { parent: "纪录片", sub: "纪录片" },
  37: { parent: "纪录片", sub: "人文·历史" },
  178: { parent: "纪录片", sub: "科学·探索·自然" },
  179: { parent: "纪录片", sub: "军事" },
  180: { parent: "纪录片", sub: "社会·美食·旅行" },
  // 动画 (1)
  1: { parent: "动画", sub: "动画" },
  24: { parent: "动画", sub: "MAD·AMV" },
  25: { parent: "动画", sub: "MMD·3D" },
  47: { parent: "动画", sub: "短片·手书" },
  210: { parent: "动画", sub: "手办·模玩" },
  253: { parent: "动画", sub: "动漫杂谈" },
  27: { parent: "动画", sub: "综合" },
  // 番剧 / 国创
  13: { parent: "番剧", sub: "番剧" },
  32: { parent: "番剧", sub: "完结动画" },
  33: { parent: "番剧", sub: "连载动画" },
  152: { parent: "番剧", sub: "官方延伸" },
  167: { parent: "国创", sub: "国创" },
  153: { parent: "国创", sub: "国产动画" },
  168: { parent: "国创", sub: "国产原创相关" },
  // 音乐 (3)
  3: { parent: "音乐", sub: "音乐" },
  28: { parent: "音乐", sub: "原创音乐" },
  31: { parent: "音乐", sub: "翻唱" },
  30: { parent: "音乐", sub: "VOCALOID·UTAU" },
  59: { parent: "音乐", sub: "演奏" },
  193: { parent: "音乐", sub: "MV" },
  29: { parent: "音乐", sub: "音乐现场" },
  130: { parent: "音乐", sub: "音乐综合" },
  // 舞蹈 (129)
  129: { parent: "舞蹈", sub: "舞蹈" },
  20: { parent: "舞蹈", sub: "宅舞" },
  154: { parent: "舞蹈", sub: "舞蹈综合" },
  156: { parent: "舞蹈", sub: "舞蹈教程" },
  198: { parent: "舞蹈", sub: "街舞" },
  199: { parent: "舞蹈", sub: "明星舞蹈" },
  200: { parent: "舞蹈", sub: "国风舞蹈" },
  // 游戏 (4)
  4: { parent: "游戏", sub: "游戏" },
  17: { parent: "游戏", sub: "单机游戏" },
  171: { parent: "游戏", sub: "电子竞技" },
  172: { parent: "游戏", sub: "手机游戏" },
  65: { parent: "游戏", sub: "网络游戏" },
  173: { parent: "游戏", sub: "桌游棋牌" },
  121: { parent: "游戏", sub: "GMV" },
  136: { parent: "游戏", sub: "音游" },
  // 运动 (234)
  234: { parent: "运动", sub: "运动" },
  235: { parent: "运动", sub: "篮球" },
  249: { parent: "运动", sub: "足球" },
  164: { parent: "运动", sub: "健身" },
  236: { parent: "运动", sub: "竞技体育" },
  // 汽车 (223)
  223: { parent: "汽车", sub: "汽车" },
  // 生活 (160)
  160: { parent: "生活", sub: "生活" },
  138: { parent: "生活", sub: "搞笑" },
  250: { parent: "生活", sub: "出行" },
  251: { parent: "生活", sub: "三农" },
  239: { parent: "生活", sub: "家居房产" },
  161: { parent: "生活", sub: "手工" },
  162: { parent: "生活", sub: "绘画" },
  21: { parent: "生活", sub: "日常" },
  // 美食 (211)
  211: { parent: "美食", sub: "美食" },
  76: { parent: "美食", sub: "美食制作" },
  212: { parent: "美食", sub: "美食侦探" },
  213: { parent: "美食", sub: "美食测评" },
  214: { parent: "美食", sub: "田园美食" },
  215: { parent: "美食", sub: "美食记录" },
  // 动物圈 (217)
  217: { parent: "动物圈", sub: "动物圈" },
  218: { parent: "动物圈", sub: "喵星人" },
  219: { parent: "动物圈", sub: "汪星人" },
  // 鬼畜 (119)
  119: { parent: "鬼畜", sub: "鬼畜" },
  // 时尚 (155)
  155: { parent: "时尚", sub: "时尚" },
  // 资讯 (202)
  202: { parent: "资讯", sub: "资讯" },
  // 娱乐 (5)
  5: { parent: "娱乐", sub: "娱乐" },
  // 影视 (181)
  181: { parent: "影视", sub: "影视" },
  182: { parent: "影视", sub: "影视杂谈" },
  183: { parent: "影视", sub: "影视剪辑" },
  85: { parent: "影视", sub: "小剧场" },
  184: { parent: "影视", sub: "预告·资讯" },
  // 电影 (23) / 电视剧 (11)
  23: { parent: "电影", sub: "电影" },
  11: { parent: "电视剧", sub: "电视剧" },
};
