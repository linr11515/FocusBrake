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

export const DEFAULT_SETTINGS = {
  sessionLimitMin: 15,
  dailyLimitMin: 45,
  cooldownMin: 30,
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
  whitelist: {
    upIds: [], // Array<{ uid: string, name: string }>
    partitions: [], // Array<string>
    urls: [], // Array<{ pattern: string, label: string }>
  },
};

export const CHALLENGE_SENTENCE = "我确认此次调整经过冷静思考，不会因此继续沉迷刷视频";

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
// Covers common Bilibili main/sub partitions so selecting parent "知识" also matches "科学科普", etc.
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
