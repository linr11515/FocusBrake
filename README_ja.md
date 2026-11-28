<div align="center">

<img src="icons/icon128.png" width="84" alt="FocusBrake Logo" />

# FocusBrake

**Chrome / Edge 対応の多言語・グループ共有クォータ型 集中ブレーキ拡張機能 (Manifest V3)**

[English](README.md) | [简体中文](README_zh.md) | **日本語** | [한국어](README_ko.md)

[![CI](https://img.shields.io/github/actions/workflow/status/linr11515/FocusBrake/ci.yml?branch=main&label=CI&logo=github)](https://github.com/linr11515/FocusBrake/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/linr11515/FocusBrake?label=Release&color=0C5DA5)](https://github.com/linr11515/FocusBrake/releases)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0C5DA5.svg)](manifest.json)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-00B945.svg)](PRIVACY.md)
[![Local First](https://img.shields.io/badge/Privacy-100%25%20Local--First-00B945.svg)](PRIVACY.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-474747.svg)](LICENSE)

*グループ共有時間枠 · ホーム自動一時停止 · ミニマル検索ホーム · 5秒意図ゲート · 学習時間ボーナス · 30秒貼り付け禁止チャレンジ · 日/中/英/韓＋共有可能言語パック*

</div>

---

## FocusBrake を選んだ理由

従来のサイトブロッカーは多くの場合、次のどちらかの理由で続きません：
1. **厳しすぎる**：無意味なタイムラインだけでなく、学習動画・講義・技術リサーチまでまとめて遮断してしまい、結局拡張機能をオフにしてしまう。
2. **甘すぎる**：YouTube が終わったら X / Reddit / TikTok に切り替えるだけで回避できたり、設定で「+15分」をワンクリックで増やせてしまう。

**FocusBrake** は **意図的な摩擦（Mindful Friction）＋ グループ共有クォータ** でこれを解決します：

- **グループ共有クォータ**：`youtube.com`、`bilibili.com`、`twitch.tv` を同じ「動画グループ」に、`x.com`、`reddit.com`、`instagram.com` を同じ「SNSグループ」にまとめて時間枠を共有し、サイト渡り歩きを防ぎます。任意のカスタムドメインも追加可能です。
- **ホーム画面でタイマー自動一時停止**：トップページで視聴対象を探している間はカウントダウンが一時停止します。
- **ミニマル集中ホーム**：おすすめフィードをすっきり隠し、直接検索バーとホワイトリスト学習リンクだけを表示します。
- **5秒の意図確認ゲート**：ホワイトリスト外のページに入る前に数秒立ち止まり、学習検索ショートカットや「作業に戻る」選択肢を提示します。
- **ホワイトリスト無制限 ＋ 学習時間ボーナス**：登録したクリエイター、チャンネル、Subreddit、URL、タイトルキーワードは **クールダウン中でも時間無制限** で閲覧でき、学習時間に応じてグループ時間を獲得できます（例：30分学習 → +5分）。
- **30秒・貼り付け禁止の冷静チャレンジ**：制限を厳しくする変更は即時反映。制限を緩める変更や緊急延長・設定インポートには30秒待機（タブ離脱中は一時停止）＋確認文の手入力が必要です。
- **早めのラウンド終了**：残り数十秒でも切り上げたいときは、フローティングカードまたはポップアップから **終了してクールダウン** で即リセットできます。
- **4言語ネイティブ対応 ＋ コミュニティ言語パック共有**：ポップアップ・設定・ブロック画面のドロップダウンから `自動 / English / 简体中文 / 日本語 / 한국어` を即時切替。設定画面から JSON テンプレートをエクスポートして文言をカスタマイズ・他言語パックを共有することもできます。

---

## 機能比較

| 機能 | **FocusBrake** | LeechBlock NG | StayFocusd | Unhook |
| :--- | :---: | :---: | :---: | :---: |
| マルチサイト・グループ共有クォータ | ✅ | ✅ | ⚠️ (Nuclear のみ) | ❌ (YouTube のみ) |
| ホーム自動一時停止 ＋ ミニマル検索カバー | ✅ | ❌ | ❌ | ✅ (フィード非表示のみ) |
| クリエイター / チャンネル / Subreddit 単位の深いホワイトリスト | ✅ | ❌ | ❌ | ❌ |
| **学習ボーナス**（ホワイトリスト視聴で時間獲得） | ✅ | ❌ | ❌ | ❌ |
| **30秒貼り付け禁止冷静チャレンジ**（非対称ロック） | ✅ | ⚠️ (単純遅延) | ⚠️ (Nuclear ロック) | ❌ |
| **5秒意図確認ゲート**（目的別フィルタリング） | ✅ | ❌ | ❌ | ❌ |
| 24時間脆弱ピーク時間帯・ブロック回数グラフ | ✅ | ❌ | ❌ | ❌ |
| 外部ビルドなし / 依存関係ゼロ / 完全ローカル | ✅ | ✅ | ❌ | ✅ |

---

## プラグイン式サイトアダプターとカスタムサイト

任意のドメイン（例：`v2ex.com`、`news.ycombinator.com`、`nicovideo.jp`、各種フォーラムなど）を動的 `chrome.scripting.registerContentScripts` でどのグループにも追加でき、URLプレフィックスやタイトルキーワードでのホワイトリストが利用できます。さらに [`adapters/`](adapters/registry.js) に **14種類の専用アダプター** を標準搭載しています：

| アダプター | 対象ドメイン | 詳細ホワイトリスト対応 | ホーム自動停止パス |
| :--- | :--- | :--- | :--- |
| **YouTube** (`youtube.js`) | `youtube.com`, `youtu.be` | `@handle` チャンネル、チャンネル名、動画ID | `/` |
| **Bilibili** (`bilibili.js`) | `bilibili.com` | UP主 UID、コラボ `staff`、カテゴリ、`BV`/`av` | `/` |
| **X / Twitter** (`x.js`) | `x.com`, `twitter.com` | `@handle` アカウント（システムパス自動除外） | `/`, `/home`, `/explore` |
| **Reddit** (`reddit.js`) | `reddit.com`, `old.reddit.com` | `r/<subreddit>` 技術・学習コミュニティ | `/`, `/r/popular`, `/r/all` |
| **Douyin** (`douyin.js`) | `douyin.com` | クリエイターID・ニックネーム | `/`, `/discover`, `/recommend` |
| **Xiaohongshu** (`xiaohongshu.js`) | `xiaohongshu.com` | プロフィールID・ニックネーム | `/`, `/explore` |
| **Zhihu** (`zhihu.js`) | `zhihu.com`, `zhuanlan.zhihu.com` | `/people/*`、`/topic/*`、知乎コラム | `/`, `/follow`, `/hot`, `/zvideo` |
| **Weibo** (`weibo.js`) | `weibo.com`, `s.weibo.com` | `/u/{uid}`、`/n/{name}`、投稿者名 | `/`, `/hot`, `/mygroups`, `/newlogin` |
| **Kuaishou** (`kuaishou.js`) | `kuaishou.com` | `/profile/{id}`・投稿者名 | `/`, `/brilliant`, `/new-reco` |
| **TikTok** (`tiktok.js`) | `tiktok.com` | `@handle` クリエイター・表示名 | `/`, `/foryou`, `/following`, `/explore` |
| **Instagram** (`instagram.js`) | `instagram.com` | `@handle` 公開アカウント | `/`, `/explore`, `/reels` |
| **Twitch** (`twitch.js`) | `twitch.tv` | チャンネル名・配信者 | `/`, `/directory`, `/directory/following` |
| **Facebook** (`facebook.js`) | `facebook.com`, `fb.com` | 学習 `/groups/{id}`・公開ページ | `/`, `/watch`, `/reel`, `/gaming`, `/marketplace` |
| **Hacker News** (`hackernews.js`) | `news.ycombinator.com` | `/user?id={user}` 投稿者・Algolia検索 | `/`, `/news`, `/newest`, `/front`, `/best`, `/ask`, `/show` |

新しいサイトアダプターの追加方法は **[5分でわかるアダプター＆言語パックガイド](CONTRIBUTING.md)** をご覧ください。

---

## シナリオプリセットと多言語共有パック

**設定 → シナリオプリセット & 設定バックアップ** で構成をワンクリック切替できます：
- **学習集中モード**：動画（Bilibili/YouTube/Douyin）＋ SNS（Xiaohongshu/Zhihu/Weibo/Reddit）、学習ボーナス有効、学習キーワード初期設定。
- **開発・ディープワーク**：8〜10分の短い枠＋45分クールダウン（YouTube/Bilibili/Twitch & X/Reddit/Zhihu/V2EX）。
- **グローバルミニマル**：YouTube / Twitch / TikTok & X / Reddit / Instagram 向けバランス構成。

### 言語カスタマイズ＆コミュニティ言語パック共有
- **ビルド済み4言語**：`English`、`简体中文`、`日本語`、`한국어`。
- **ノーコードで翻訳・共有**：**設定 → 言語・コミュニティ言語パック** で **テンプレート JSON をエクスポート** をクリックし、文言を編集または他言語（例：`fr` / `es` / `de`）に翻訳して `.json` ファイルを共有できます。**言語パック JSON をインポート** するだけで即時反映（未翻訳キーは自動で英語にフォールバック、冷静チャレンジ不要）。
- **コントリビュート**：PR または [翻訳 Issue テンプレート](.github/ISSUE_TEMPLATE/translation.yml) で新しい言語パックを共有してください。

---

## スクリーンショット

### 1. ポップアップダッシュボード（グループ切替・クイックホワイトリスト・7日間/24hグラフ）
<p align="center">
  <img src="docs/images/en/01-popup-dashboard.png" width="380" alt="FocusBrake Popup Dashboard" />
</p>

### 2. ドラッグ可能なフローティング HUD（全画面自動半透明・ミニ折り畳み・早期終了）
![Floating HUD](docs/images/en/02-floating-hud.png)

### 3. ミニマル集中ホーム（おすすめフィード遮断＋学習検索バー）
![Minimal Homepage](docs/images/en/03-minimal-homepage.png)

### 4. マルチグループ設定・プリセット・ホワイトリスト・24h分析
![Options and Analytics](docs/images/en/04-options-analytics.png)

### 5. クールダウン待機画面とホワイトリスト学習ポータル
![Blocked Page](docs/images/en/05-blocked-page.png)

### 6. 衝動防止・冷静チャレンジ（30秒待機＋貼り付け禁止入力）
![Calm Challenge](docs/images/en/06-calm-challenge.png)

---

## インストール方法

1. [GitHub Releases](https://github.com/linr11515/FocusBrake/releases) から最新の **`FocusBrake-vX.Y.Z.zip`** をダウンロードします（必要に応じて `SHA256SUMS.txt` で検証可能）。
2. `.zip` を任意の固定フォルダに展開します（読み込み後は削除しないでください）。
3. `chrome://extensions/`（Chrome）または `edge://extensions/`（Edge）を開きます。
4. 右上の **デベロッパーモード** を有効にします。
5. **パッケージ化されていない拡張機能を読み込む** をクリックし、展開したフォルダ（`manifest.json` を含むフォルダ）を選択します。
6. ツールバーに **FocusBrake** を固定し、グループ設定・言語・コミュニティ言語パックを好みに合わせて設定してください。

---

## よくある質問（FAQ）

### Cold Turkey・Freedom・StayFocusd・LeechBlock NG・Unhook の無料・オープンソースな代替拡張機能として使えますか？

はい。FocusBrake は Chrome と Microsoft Edge 向けの完全無料・MIT ライセンスの Manifest V3 拡張機能です。アカウント登録やサブスクリプション、外部依存パッケージは一切不要で、ルール設定や利用統計はすべてローカルに保存されます。

### YouTube・Bilibili・X・Reddit・TikTok を制限しつつ、学習動画や特定チャンネルだけ除外できますか？

はい。クリエイターや `@handle` チャンネル、UP主、Subreddit、URL プレフィックス、タイトルキーワードを細かくホワイトリスト登録できます。登録済みページはクールダウン中でも時間無制限で閲覧でき、**学習時間ボーナス**を有効にすると学習時間に応じて上限付きのグループ時間枠を獲得できます。

### サイトを乗り換えて見続ける癖を防いだり、おすすめフィードを隠して検索だけ残したりできますか？

同じグループの複数サイト（例：動画グループや SNS グループ）で1回あたり・1日あたり・クールダウンのクォータを共有するため、別サイトへの逃避を防げます。**ミニマル集中ホーム**がアルゴリズム推薦フィードを覆って検索バーと学習リンクだけを残し、**ホーム自動一時停止**により視聴先を探している間の無駄なカウントダウンも防ぎます。

### 自分で制限時間を緩めたり、サイトを削除して回避してしまうのを防ぐ仕組みはありますか？

ホワイトリスト外のページを開く前には **5秒の意図確認ゲート** が表示されます。さらに制限の緩和・対象サイトの削除・時間延長・緩い設定のインポートを行う際は、タブを離れると一時停止する **30秒待機＋貼り付け禁止の確認文手入力（冷静チャレンジ）** が必要になります（制限を厳しくする変更は即時適用）。

### 対応ブラウザ・対応サイト・対応言語を教えてください

**Google Chrome** と **Microsoft Edge**（Manifest V3）に対応しています。YouTube・Bilibili・X/Twitter・Reddit・Douyin・Xiaohongshu・Zhihu・Weibo・Kuaishou・TikTok・Instagram・Twitch・Facebook・Hacker News の **14種類の専用アダプター**に加え、任意のカスタムドメインを追加可能です。言語は **English / 简体中文 / 日本語 / 한국어** を標準搭載し、ノーコードで共有できる `.json` コミュニティ言語パックにも対応しています。

---

## プライバシー・検証コマンド・ライセンス

- **100% ローカルファースト & 監査可能**：ビルド工程・外部 npm パッケージ・テレメトリ送信は一切ありません。詳細は [PRIVACY.md](PRIVACY.md) をご覧ください。
- **検証とパッケージ化コマンド**：
  ```bash
  node scripts/verify.mjs
  node tests/logic.test.mjs
  python3 scripts/package_release.py --out dist
  ```
- **ライセンス**：[MIT License](LICENSE)
