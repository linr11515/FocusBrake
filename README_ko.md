<div align="center">

<img src="icons/icon128.png" width="84" alt="FocusBrake Logo" />

# FocusBrake

**Chrome / Edge용 다국어·그룹 공유 할당량 기반 집중 브레이크 확장 프로그램 (Manifest V3)**

[English](README.md) | [简体中文](README_zh.md) | [日本語](README_ja.md) | **한국어**

[![CI](https://img.shields.io/github/actions/workflow/status/linr11515/FocusBrake/ci.yml?branch=main&label=CI&logo=github)](https://github.com/linr11515/FocusBrake/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/linr11515/FocusBrake?label=Release&color=0C5DA5)](https://github.com/linr11515/FocusBrake/releases)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0C5DA5.svg)](manifest.json)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-00B945.svg)](PRIVACY.md)
[![Local First](https://img.shields.io/badge/Privacy-100%25%20Local--First-00B945.svg)](PRIVACY.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-474747.svg)](LICENSE)

*그룹 공유 시간 · 홈 자동 일시정지 · 미니멀 검색 홈 · 5초 의도 확인 · 학습 보너스 · 30초 붙여넣기 금지 챌린지 · 한/영/중/일＋공유형 언어 팩*

</div>

---

## 왜 FocusBrake인가요?

대부분의 사이트 차단기는 두 가지 중 하나의 이유로 실패합니다:
1. **너무 극단적임**: 무의미한 피드뿐만 아니라 강의, 튜토리얼, 기술 자료까지 함께 막아 결국 확장 프로그램을 끄게 만듭니다.
2. **너무 허술함**: YouTube 시간이 끝나면 바로 X / Reddit / TikTok으로 넘어가거나 설정에서 쉽게 "+15분"을 늘릴 수 있습니다.

**FocusBrake**는 **의식적 마찰(Mindful Friction) + 그룹 공유 할당량**으로 이 문제를 해결합니다:

- **그룹 공유 할당량**: `youtube.com`, `bilibili.com`, `twitch.tv`를 같은 *영상 그룹*으로, `x.com`, `reddit.com`, `instagram.com`을 같은 *소셜 그룹*으로 묶어 단일 세션·일일 한도·쿨다운을 공유합니다. 원하는 사용자 지정 도메인도 자유롭게 추가할 수 있습니다.
- **홈 화면 자동 일시정지**: 메인 페이지에서 볼 콘텐츠를 고르는 동안에는 타이머가 일시정지됩니다.
- **미니멀 집중 홈**: 알고리즘 추천 피드를 가리고 직접 검색창과 화이트리스트 학습 링크만 남겨둡니다.
- **5초 의도 확인 게이트**: 비화이트리스트 콘텐츠에 들어가기 전 잠시 멈춰 학습 검색 또는 탭 닫기를 선택하도록 유도합니다.
- **화이트리스트 무제한 + 학습 보너스**: 등록된 크리에이터, 채널, Subreddit, URL, 제목 키워드는 **쿨다운 중에도 시간 무제한**으로 허용되며, 학습 시간에 따라 보너스 시간(예: 30분 학습 → +5분)을 적립할 수 있습니다.
- **30초 붙여넣기 금지 침착 챌린지**: 제한 강화는 즉시 적용됩니다. 반면 한도 완화, 긴급 연장, 느슨한 설정 가져오기는 30초 대기(탭 이탈 시 일시정지) + 확인 문장 직접 입력이 필요합니다.
- **조기 라운드 종료**: 몇 초 남지 않았을 때 바로 다음 작업으로 넘어가고 싶다면 플로팅 카드나 팝업에서 **이번 라운드 종료 · 쿨다운**을 눌러 즉시 잠글 수 있습니다.
- **4개 언어 기본 내장 + 공유 가능한 커뮤니티 언어 팩**: 팝업·설정·차단 페이지 상단 드롭다운에서 `자동 / English / 简体中文 / 日本語 / 한국어`를 즉시 전환하며, 설정 화면에서 JSON 언어 템플릿을 내보내 문구를 직접 수정하거나 새 언어를 만들어 다른 사람과 공유할 수 있습니다.

---

## 주요 기능 비교

| 기능 | **FocusBrake** | LeechBlock NG | StayFocusd | Unhook |
| :--- | :---: | :---: | :---: | :---: |
| 다중 사이트 그룹 공유 할당량 | ✅ | ✅ | ⚠️ (Nuclear만) | ❌ (YouTube만) |
| 홈 자동 일시정지 + 미니멀 검색 홈 | ✅ | ❌ | ❌ | ✅ (피드 숨김만) |
| 크리에이터 / 채널 / Subreddit 단위 화이트리스트 | ✅ | ❌ | ❌ | ❌ |
| **학습 보너스** (화이트리스트 시청으로 추가 시간 적립) | ✅ | ❌ | ❌ | ❌ |
| **30초 붙여넣기 금지 침착 챌린지** (비대칭 보호) | ✅ | ⚠️ (단순 지연) | ⚠️ (Nuclear 잠금) | ❌ |
| **5초 의도 확인 게이트** (검색 우선 유도) | ✅ | ❌ | ❌ | ❌ |
| 24시간 취약 시간대 & 차단 횟수 분석 차트 | ✅ | ❌ | ❌ | ❌ |
| 외부 빌드 없음 / 의존성 제로 / 100% 로컬 동작 | ✅ | ✅ | ❌ | ✅ |

---

## 플러그인형 사이트 어댑터 & 사용자 지정 사이트

동적 `chrome.scripting.registerContentScripts`를 통해 어떤 도메인(예: `v2ex.com`, `news.ycombinator.com`, 각종 커뮤니티 등)이든 원하는 그룹에 바로 추가하고 URL 접두사 및 제목 키워드 화이트리스트를 사용할 수 있습니다. 또한 [`adapters/`](adapters/registry.js)에 **14개 전용 어댑터**가 기본 내장되어 있습니다:

| 어댑터 | 대상 도메인 | 세부 화이트리스트 지원 | 홈/피드 일시정지 경로 |
| :--- | :--- | :--- | :--- |
| **YouTube** (`youtube.js`) | `youtube.com`, `youtu.be` | `@handle` 채널, 채널명, 동영상 ID | `/` |
| **Bilibili** (`bilibili.js`) | `bilibili.com` | 업로더 UID, 공동 제작 `staff`, 카테고리, `BV`/`av` | `/` |
| **X / Twitter** (`x.js`) | `x.com`, `twitter.com` | `@handle` 계정 (시스템 경로 자동 제외) | `/`, `/home`, `/explore` |
| **Reddit** (`reddit.js`) | `reddit.com`, `old.reddit.com` | `r/<subreddit>` 기술/학습 커뮤니티 | `/`, `/r/popular`, `/r/all` |
| **Douyin** (`douyin.js`) | `douyin.com` | 크리에이터 ID 및 닉네임 | `/`, `/discover`, `/recommend` |
| **Xiaohongshu** (`xiaohongshu.js`) | `xiaohongshu.com` | 프로필 ID 및 닉네임 | `/`, `/explore` |
| **Zhihu** (`zhihu.js`) | `zhihu.com`, `zhuanlan.zhihu.com` | `/people/*`, `/topic/*`, 칼럼 | `/`, `/follow`, `/hot`, `/zvideo` |
| **Weibo** (`weibo.js`) | `weibo.com`, `s.weibo.com` | `/u/{uid}`, `/n/{name}`, 닉네임 | `/`, `/hot`, `/mygroups`, `/newlogin` |
| **Kuaishou** (`kuaishou.js`) | `kuaishou.com` | `/profile/{id}` 및 크리에이터명 | `/`, `/brilliant`, `/new-reco` |
| **TikTok** (`tiktok.js`) | `tiktok.com` | `@handle` 프로필 및 닉네임 | `/`, `/foryou`, `/following`, `/explore` |
| **Instagram** (`instagram.js`) | `instagram.com` | `@handle` 공개 프로필 및 계정 | `/`, `/explore`, `/reels` |
| **Twitch** (`twitch.js`) | `twitch.tv` | 채널명 및 스트리머 | `/`, `/directory`, `/directory/following` |
| **Facebook** (`facebook.js`) | `facebook.com`, `fb.com` | 학습 `/groups/{id}` 및 공개 페이지 | `/`, `/watch`, `/reel`, `/gaming`, `/marketplace` |
| **Hacker News** (`hackernews.js`) | `news.ycombinator.com` | `/user?id={user}` 작성자 및 Algolia 검색 | `/`, `/news`, `/newest`, `/front`, `/best`, `/ask`, `/show` |

새 사이트 어댑터 추가 방법은 **[5분 사이트 어댑터 & 언어 팩 가이드](CONTRIBUTING.md)**를 참고하세요.

---

## 시나리오 프리셋 & 공유형 커뮤니티 언어 팩

**설정 → 시나리오 프리셋 & 설정 백업**에서 원클릭으로 구성을 전환할 수 있습니다:
- **집중 학습 모드**: Bilibili / YouTube / Douyin + Xiaohongshu / Zhihu / Weibo / Reddit, 학습 보너스 활성화 및 학습 키워드 기본 포함.
- **개발·딥 워크**: 8~10분 짧은 세션 + 45분 쿨다운 (YouTube / Bilibili / Twitch & X / Reddit / Zhihu / V2EX).
- **글로벌 미니멀**: YouTube / Twitch / TikTok & X / Reddit / Instagram 중심 구성.

### 언어 커스터마이징 및 커뮤니티 번역 팩 공유
- **기본 내장 4개 언어**: `English`, `简体中文`, `日本語`, `한국어`.
- **코드 없이 문구 수정 / 새 언어 공유**: **설정 → 언어 및 공유 가능한 커뮤니티 언어 팩**에서 **언어 템플릿 JSON 내보내기**를 누르고 문구를 수정하거나 새 언어(예: `fr`, `es`, `de`)로 번역해 `.json` 파일을 공유하세요. 다른 사용자는 **언어 팩 JSON 가져오기**만으로 즉시 적용할 수 있으며, 번역되지 않은 키는 자동으로 영어 fallback이 적용되고 침착 챌린지도 요구하지 않습니다.
- **기여하기**: PR 또는 [번역 Issue 템플릿](.github/ISSUE_TEMPLATE/translation.yml)으로 언어 팩을 공유해 주세요!

---

## 스크린샷

### 1. 팝업 대시보드 (그룹 전환 · 빠른 화이트리스트 · 7일/24시간 통계)
<p align="center">
  <img src="docs/images/en/01-popup-dashboard.png" width="380" alt="FocusBrake Popup Dashboard" />
</p>

### 2. 드래그 가능한 플로팅 HUD (전체 화면 자동 반투명 · 미니 알약 접기 · 조기 종료)
![Floating HUD](docs/images/en/02-floating-hud.png)

### 3. 미니멀 집중 홈 (추천 피드 차단 + 학습 검색창)
![Minimal Homepage](docs/images/en/03-minimal-homepage.png)

### 4. 다중 그룹 규칙 · 프리셋 · 통합 화이트리스트 · 24시간 분석
![Options and Analytics](docs/images/en/04-options-analytics.png)

### 5. 쿨다운 차단 화면 & 화이트리스트 학습 포털
![Blocked Page](docs/images/en/05-blocked-page.png)

### 6. 충동 방지 침착 챌린지 (30초 대기 + 붙여넣기 금지 직접 입력)
![Calm Challenge](docs/images/en/06-calm-challenge.png)

---

## 설치 방법

1. [GitHub Releases](https://github.com/linr11515/FocusBrake/releases)에서 최신 **`FocusBrake-vX.Y.Z.zip`**을 다운로드합니다 (필요시 `SHA256SUMS.txt`로 무결성 검증).
2. `.zip` 압축을 영구적인 로컬 폴더에 풉니다 (확장 프로그램 로드 후 삭제하지 마세요).
3. Chrome(`chrome://extensions/`) 또는 Edge(`edge://extensions/`)를 엽니다.
4. 우측 상단의 **개발자 모드**를 켭니다.
5. **압축해제된 확장 프로그램을 로드합니다**를 클릭하고 압축을 푼 폴더(`manifest.json` 포함)를 선택합니다.
6. 툴바에 **FocusBrake**를 고정한 뒤 그룹, 프리셋, 언어(`English / 中文 / 日本語 / 한국어` 또는 사용자 지정 언어 팩)를 설정하세요.

---

## 자주 묻는 질문 (FAQ)

### Cold Turkey, Freedom, StayFocusd, LeechBlock NG, Unhook의 무료 오픈소스 대안으로 사용할 수 있나요?

네. FocusBrake는 Chrome과 Microsoft Edge를 지원하는 완전 무료 MIT 라이선스 Manifest V3 확장 프로그램입니다. 계정 가입, 유료 구독, 외부 패키지 의존성이 전혀 없으며 모든 규칙과 통계 데이터를 사용자 기기 내부에만 안전하게 저장합니다.

### YouTube, Bilibili, X, Reddit, TikTok을 제한하면서 학습 채널이나 튜토리얼만 허용할 수 있나요?

크리에이터, `@handle` 채널, 업로더, Subreddit, URL 접두사, 제목 키워드 단위로 세부 화이트리스트를 등록할 수 있습니다. 화이트리스트 페이지는 쿨다운 잠금 중에도 시간 제한 없이 열람 가능하며, **학습 보너스** 기능을 켜면 학습 시간에 따라 일일 상한 내에서 추가 그룹 시간을 적립할 수 있습니다.

### 다른 플랫폼으로 옮겨 다니며 계속 보는 습관을 막고, 추천 피드만 가린 채 검색창은 남길 수 있나요?

여러 사이트를 하나의 그룹으로 묶어 단일 세션·일일 한도·쿨다운 할당량을 공유하므로 사이트를 바꿔도 같은 시간 풀에서 차감됩니다. **미니멀 집중 홈**이 알고리즘 추천 피드를 가리고 직접 검색창과 학습 포털만 보여주며, **홈 화면 자동 일시정지**로 콘텐츠를 고르는 동안 타이머가 소모되지 않도록 막아줍니다.

### 스스로 참지 못하고 제한 시간을 늘리거나 규칙을 지워버리는 것을 어떻게 막나요?

비화이트리스트 콘텐츠에 들어가기 전 **5초 의도 확인 게이트**로 한 번 멈춰 생각할 시간을 줍니다. 또한 할당량을 완화하거나, 사이트를 삭제하거나, 시간을 연장하거나, 더 느슨한 설정을 가져오려면 탭 이탈 시 일시정지되는 **30초 대기 + 붙여넣기 금지 문장 직접 입력(침착 챌린지)**을 통과해야 합니다(제한 강화는 즉시 적용).

### 어떤 브라우저, 웹사이트, 언어를 지원하나요?

**Google Chrome**과 **Microsoft Edge**(Manifest V3)에서 동작합니다. YouTube, Bilibili, X/Twitter, Reddit, Douyin, Xiaohongshu, Zhihu, Weibo, Kuaishou, TikTok, Instagram, Twitch, Facebook, Hacker News 등 **14개 전용 사이트 어댑터**를 기본 제공하며 원하는 **사용자 지정 도메인**도 추가할 수 있습니다. 언어는 **English / 简体中文 / 日本語 / 한국어**를 기본 내장했고, 코드 수정 없이 공유 가능한 `.json` 커뮤니티 언어 팩도 지원합니다.

---

## 개인정보 보호 · 검증 명령 · 라이선스

- **100% 로컬 우선 & 감사 가능**: 빌드 단계, 외부 npm 패키지, 텔레메트리 수집이 전혀 없습니다. 자세한 내용은 [PRIVACY.md](PRIVACY.md)를 확인하세요.
- **로컬 검증 및 패키징**:
  ```bash
  node scripts/verify.mjs
  node tests/logic.test.mjs
  python3 scripts/package_release.py --out dist
  ```
- **라이선스**: [MIT License](LICENSE)
