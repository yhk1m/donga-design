<p align="center"><img src="skills/donga-design/assets/logo/donga-ci.svg" alt="동아출판" width="360"></p>

# 동아 디자인 (donga-design)

Claude Code나 Codex가 동아출판 자료의 화면을 만들 때 쓰는 프론트엔드 디자인 스킬입니다. 로고는 동아출판 CI 그대로, 콘텐츠 색은 두클래스 브랜드 색을 역할별로 씁니다. 두클래스 제출 점검과 제출용 zip을 만드는 개발 스킬 `douclass-submit`이 함께 들어 있습니다.

꾸밈을 더하기보다 덜어내는 쪽입니다. 화면마다 할 일 하나를 분명히 하고, 정보의 순서와 크기로 완성도를 냅니다. 여기에 동아출판 CI 색과 로고, 그리고 동아출판 제작 가이드의 구조와 보안 규칙을 더했습니다.

![기후 그래프 읽기 퀴즈 예시: 시작 화면(라이트, 다크), 문제 화면(라이트), 정답 확인(다크)](examples/climate-quiz.png)

위 그림은 학생용 기후 그래프 퀴즈에 이 스킬을 적용한 예시입니다. 왼쪽부터 시작 화면(라이트, 다크), 문제 고르기, 정답 확인(다크) 화면입니다. 로고는 CI 그대로이고, 버튼과 선택 표시는 v1 당시의 청록(A안)입니다. v2 수업 화면은 아래 그림을 보세요.

## 2026년 12월 v2: 같은 수업 화면 틀

![v2 수업 화면 예시: 전자칠판(라이트)에서 정답 확인 뒤, 태블릿(다크)에서 설정판을 연 모습](examples/climate-lesson.png)

v2부터 모든 수업 콘텐츠가 같은 틀에서 시작합니다. 선생님마다, 콘텐츠마다 버튼과 머리 막대가 달라지지 않게 하기 위해서입니다.

- **수업 화면 틀** (`assets/lesson-shell.html`): 흰 상단바(큰 제목, 학교급, 과목, 단원 묶음), 상단바 끝 설정 버튼, 작은 로고가 열린 뒤 큰 제목이 뜨는 열림 화면.
- **설정판**: 전자칠판/태블릿, 밝게/어둡게, 패널 왼쪽/오른쪽, 상단바 보이기/숨기기.
- **역할별 세 색**: 초록(기본, 주요 버튼과 선택), 파랑(힌트 같은 보조 행동), 와인(핵심 개념 강조). 두클래스 공식 단계색입니다.
- **누르는 것과 읽는 것을 다르게**: 선지는 흰 면 + 테두리 + 번호, 주요 버튼은 늘 초록, 정보는 선만, 정답이 되는 수치는 자물쇠로 잠갔다가 정답 확인 뒤에 엽니다.
- **자료 비율 지키기, 바꿔 보는 자료의 눈금 고정, 2단계까지의 단계 버튼, 같은 모양의 선택 위치 표시.**
- 새 문서: `references/lesson.md`(수업 화면 규칙), `retrofit.md`(이미 만든 콘텐츠에 적용), `content-rules.md`(사회과 내용 규칙 초안), `libraries.md`(외부 JS 승인 목록).
- 예시에 맞는 화면 유형이 없으면 부품만 조합해 만들고 "새 유형"이라고 알립니다. 선생님이 자주 쓰는 활동은 작업 폴더의 `donga-my-patterns/`에 적어 두면 먼저 읽습니다. 스킬을 업데이트해도 지워지지 않습니다.

## 2026년 11월 수정: 콘텐츠 색과 전자칠판 글자

동아출판에서 선생님들 의견을 모아 두 가지를 요청했습니다.

1. **색:** 빨강과 검정이 그래프나 남녀 구분에 쓰이면 빨강이 강조로 읽히거나 성별 고정관념을 떠올리게 할 수 있다. 첫 화면(CI 로고)은 그대로 두고 콘텐츠 안 색을 바꿔 달라.
2. **서체와 글자 크기:** 학교 전자칠판에 띄웠을 때 교실 뒤쪽 학생도 읽을 수 있게 해 달라. 상업적으로 쓸 수 있는 서체로.

이 요청에 맞춰 만든 수정안 보고 자료(A4 4쪽)입니다.

- **PDF 내려받기:** [docs/color-font-proposal-2026-11.pdf](docs/color-font-proposal-2026-11.pdf)
- **웹에서 보기:** [html.bgnl.kr/57](https://html.bgnl.kr/57/) (위의 "PDF로 저장" 버튼으로 다시 뽑을 수 있습니다)

| 쪽 | 내용 |
|---|---|
| 1 | 요청 사항과 수정안 요약 |
| 2 | CI 빨강에서 뽑은 색 조합 3안, 안마다 좋은 점과 살필 점, 세 안 공통 원칙 |
| 3 | 칠판 모드: 75인치 칠판에서 지금 크기와 칠판 모드 비교, 글자 크기 표 |
| 4 | 상업적 이용이 가능한 서체 3종 비교와 라이선스, 추천 |

스킬에는 아래처럼 반영했습니다(v1.4.0). 색은 2026년 12월 v2에서 역할별 세 색으로 다시 바뀌었고, 3안은 v1 자료용 `data-palette`로만 남아 있습니다.

## 주요 내용

**(v1) CI에서 뽑은 콘텐츠 색 3안.** v2에서는 아래 3안 대신 초록(주요), 파랑(보조), 와인(강조)을 한 화면에서 역할별로 함께 씁니다(`references/brand.md` 2번). 아래는 v1 기록입니다. CI 빨강(`#ec1940`)은 로고와 첫 화면에만 남기고, 콘텐츠 안 버튼, 선택 표시, 그래프 색은 CI 빨강을 색상환(OKLCH, 색상 20.5도)의 출발점으로 삼아 세 방법으로 뽑았습니다. 래퍼에 `data-palette`를 주면 바뀝니다.

| 안 | `data-palette` | 뽑은 방법 | 주색 | 두 무리(남녀 등) |
|---|---|---|---|---|
| A. 보색 (기본) | 생략 또는 `teal` | 빨강의 반대색 | 청록 `#057176` | 청록 `#088187`, 호박 `#be7a05` |
| B. 삼각 | `navy` | 빨강과 정삼각형 | 남색 `#1b57bb` | 초록 `#388628`, 파랑 `#275ebd` |
| C. 와인 | `wine` | 빨강의 톤 다운 | 와인 `#93202d` | 먹빛 남색 `#3e6084`, 겨자 `#b58202` |

남녀처럼 두 무리를 견주는 색은 `--group-1`, `--group-2`만 쓰고, 빨강과 검정, 파랑과 분홍은 쓰지 않습니다. 세 안 모두 적록 색약 두 유형을 흉내 내 계산해도 두 무리 색이 구별되고, 버튼 위 흰 글자 대비는 5.7 : 1 이상입니다. 다크 모드 값도 안마다 따로 정했습니다.

**칠판 모드.** 교실 전자칠판(75인치, 1920 x 1080, 맨 뒷자리 약 8m)에서도 읽히도록, 교사가 버튼으로 켜는 칠판 모드(`data-board="on"`)를 넣었습니다. 질문 46px, 본문 34px, 그래프 숫자 30px(75인치에서 글자 높이 약 2.2~3.4cm)으로 커지고 본문 굵기가 한 단계 올라갑니다. 크기를 화면 높이에 맞춰 정하므로 칠판 크기가 달라도 비율이 같습니다. 그래프는 켜고 끌 때 다시 그려 축 숫자와 선까지 커집니다.

![같은 문제 화면을 1920 x 1080에서 본 모습. 왼쪽 지금 크기, 오른쪽 칠판 모드](examples/climate-quiz-board.png)

**칠판 모드 서체.** 상업적 이용이 가능한 서체 중 읽기 약자를 위해 만든 KoddiUD 온고딕(한국장애인개발원)을 칠판 모드에 추천합니다. 휴대폰과 태블릿은 지금처럼 Pretendard입니다. KoddiUD 온고딕은 파일 수정이 금지되어 있고 자료에 넣어 배포하는 조건을 확인해야 해서, 아직 서체 파일은 넣지 않았습니다. 칠판 PC에 깔려 있으면 그것을, 없으면 Pretendard를 씁니다. 배포가 허락되지 않으면 나눔스퀘어 네오(OFL)로 바꿉니다.

**라이트와 다크 모드.** 시스템 설정을 따르고, 화면 안에서 자동, 밝게, 어둡게를 고를 수 있습니다. 로고도 다크 모드에서 밝은 회색으로 바뀝니다.

**CI 열림 로고.** CI의 ㄷ과 ㅇ은 높이가 같아서, 맞닿으면 D 하나가 됩니다. 시작 화면에서 이 D가 양끝으로 벌어지며 그 사이에서 "동아출판"이 열립니다. 화면마다 한 번, 1.5초 안에 끝나고, 움직임 줄이기 설정이면 제자리에서 나타나기만 합니다.

![로고 열림 애니메이션을 시간별로 나눈 그림](examples/logo-open-frames.png)

**태블릿 레이아웃.** 동아출판 자료는 교실에서 학생 태블릿으로 가장 많이 엽니다. 그래서 휴대폰, 태블릿 세로, 태블릿 가로를 따로 설계합니다. 세로 태블릿은 넓은 한 칸에 선택지 2열, 가로 태블릿은 왼쪽에 그림이나 시뮬레이션을 고정하고 오른쪽에서 문제를 푸는 두 칸입니다. 터치 영역은 48px로 올리고, 방향을 바꿔도 푼 상태가 남고, 그래프는 화면 폭에 맞춰 다시 그려 글자가 커지지 않습니다.

**메뉴 양식.** 두클래스에 올리는 한 차시 자료에는 메뉴를 만들지 않습니다(뷰어가 이미 보여 줍니다). 독립 도구나 여러 활동 묶음은 주요 구역을 아래 탭 막대로, 메뉴가 6개 이상인 교사용 도구는 햄버거 버튼으로 둡니다. position: fixed를 쓰지 않는 규칙에 맞춰 탭 막대는 sticky, 햄버거는 머리 막대 아래로 펼치는 메뉴이고, 태블릿 가로에서는 왼쪽 세로 막대로 바뀝니다.

![같은 퀴즈의 태블릿 세로(라이트)와 태블릿 가로(다크) 화면](examples/climate-quiz-tablet.png)

**브라우저 기본 부품까지 테마 적용.** 스크롤바, 선택 상자의 펼친 목록, 체크와 라디오, 입력 칸처럼 브라우저가 그리는 부품도 다크 모드와 주색을 따릅니다. 두클래스 규칙에 맞게 태그 선택자 대신 `dc-select`, `dc-input`, `dc-scroll` 같은 클래스로 적용하고, 화살표도 그림 주소 없이 CSS로 그립니다. 점검 스크립트가 다크 모드에서 하얗게 남는 부품을 찾아 줍니다.

**구조와 보안 규칙.** 동아출판 프론트엔드 제작 가이드에서 디자인은 빼고 내용 규칙만 가져왔습니다.

- CSS와 JS를 모두 담은 `index.html` 한 파일, 이미지와 글꼴만 `assets/` 폴더
- 모든 화면과 스타일은 `.dc-content` 래퍼 안에서만, 태그 선택자와 `!important` 없음
- `innerHTML`, `eval`, `fetch`, 외부 CDN, 이벤트 속성, `position: fixed` 없음
- 키보드로 모든 조작, 44px 터치 영역, 그래프에는 표 대안, 200% 확대
- 학생 개인정보는 모으지도 저장하지도 않음

그 밖에 디자인 원칙 6개, 화면 패턴, 해요체 문구 규칙, AI 티 나는 습관 목록, 완성 전 점검표가 모두 들어 있습니다.

## 설치

### Claude Code

```
/plugin marketplace add yhk1m/donga-design
/plugin install donga-design@donga-design
```

새 버전은 `/plugin marketplace update donga-design`을 입력한 뒤 `/plugin update donga-design@donga-design`으로 받습니다.

### Codex

```
codex plugin marketplace add yhk1m/donga-design
codex plugin add donga-design@donga-design
```

### 폴더를 직접 복사하기

이 저장소의 `skills/donga-design` 폴더를 통째로 복사해도 됩니다.

| 도구 | 모든 프로젝트에서 쓰기 | 한 프로젝트에서만 쓰기 |
|---|---|---|
| Claude Code | `~/.claude/skills/donga-design` | `프로젝트/.claude/skills/donga-design` |
| Codex | `~/.agents/skills/donga-design` | `프로젝트/.agents/skills/donga-design` |

## 사용법

요청 앞에 스킬 이름을 붙이면 확실하게 씁니다. Claude Code는 `/donga-design`, Codex는 `$donga-design`입니다.

```
/donga-design 위도별 태양 고도 시뮬레이션 만들어 줘
/donga-design 단원 마무리 퀴즈 10문제, 교실 화면용
/donga-design 교사용 채점 관리 화면, 촘촘하게
/donga-design 이 프로그램에 동아 디자인 적용해 줘
/donga-design 인구 피라미드 활동, 중학교 사회 ② Ⅲ단원
/donga-design 기후대를 고르면 그 안의 기후를 고르는 단계 버튼 활동
```

두클래스에 올리지 않는 독립 웹앱(React, 서버가 있는 앱)을 만들 때는 요청에 그렇게 적어 주세요. 실행 방식만 그에 맞추고, 보안과 접근성 규칙은 그대로 지킵니다.

## 점검 스크립트

화면을 만든 뒤 두 가지를 돌립니다. Node 18 이상이 필요하고, 화면 점검에는 Chrome도 필요합니다.

```
node skills/donga-design/scripts/rules-check.mjs 제출폴더
node skills/donga-design/scripts/check.mjs 제출폴더/index.html
```

두클래스에 올릴 자료는 이어서 개발 스킬 `douclass-submit`으로 탑재 규칙(제출 구조, 보안, 개인정보)을 점검하고 제출용 zip을 만듭니다.

```
node skills/douclass-submit/scripts/douclass-check.mjs 제출폴더
node skills/douclass-submit/scripts/package.mjs 제출폴더
```

`rules-check.mjs`는 단일 파일 구조, 래퍼 밖 선택자, 금지된 코드, 외부 자원, 확대 막기, 대체 글 빠짐 같은 규칙 위반을 찾습니다. `check.mjs`는 라이트와 다크, 휴대폰(390), 태블릿 세로(820), 태블릿 가로(1180) 폭에서 글자 대비, 작은 글자, 이모지, 터치 영역, 가로 넘침과 넘친 요소, 아이콘만 있는 메뉴, `aria-expanded` 없는 햄버거 버튼을 찾습니다. 둘 다 문제가 있으면 끝 코드 1로 끝납니다.

이 점검은 동아출판의 HTML 콘텐츠 검사기를 대신하지 못합니다. 두클래스에 올리기 전에는 담당자 검사기도 꼭 거쳐 주세요.

## 파일 구성

```
skills/donga-design/
  SKILL.md                   시작 절차, 원칙, 핵심 규칙, 금지 목록, 점검표
  references/lesson.md       v2 수업 화면 (틀, 상단바, 설정, 카드, 자료, 버튼, 단계 버튼)
  references/retrofit.md     이미 만든 콘텐츠에 적용하는 절차
  references/content-rules.md  사회과 내용 규칙 (초안)
  references/libraries.md    외부 JS 라이브러리 승인 목록과 요청 절차
  references/brand.md        CI 색, 역할별 세 색, 로고, 열림 애니메이션
  references/board.md        칠판 모드 (전자칠판 글자 크기, 그래프)
  references/douclass.md     구조, 보안, 저장, 접근성, 제출 점검
  references/tablet.md       태블릿 세로, 가로 배치와 터치
  references/navigation.md   메뉴 양식 (탭 막대, 햄버거 펼침 메뉴)
  references/tokens.md       글자, 간격, 모서리, 그림자, 움직임 값
  references/patterns.md     화면 패턴
  references/writing.md      화면 문구 규칙
  references/components.md   부품 짜기
  references/fonts.md        서체, 칠판 모드 서체와 라이선스
  assets/tokens.css          .dc-content 래퍼용 CSS, 역할별 색, 칠판 모드, v2 수업 화면 부품
  assets/lesson-shell.html   v2 수업 화면 시작 틀
  assets/fonts/              Pretendard 4종과 라이선스
  assets/logo/               CI SVG(라이트, 다크), 열림 로고 조각, 시간별 그림
  assets/examples/           적용 예시 코드와 그림
  scripts/rules-check.mjs    래퍼, 접근성, 디자인 규칙, 라이브러리 지문 자동 점검
  scripts/check.mjs          화면 자동 점검
  scripts/lib-embed.mjs      승인 라이브러리 넣기
  scripts/lib-check.mjs      라이브러리 점검과 승인 (공식 원본, 취약점, 위험 기능)
  assets/vendor/             승인 라이브러리 (three.js 0.187.0)
skills/douclass-submit/
  SKILL.md                   두클래스 탑재 규칙, 제출 절차
  scripts/douclass-check.mjs 담당자 검사기와 같은 규칙으로 점검
  scripts/package.mjs        제출용 zip 만들기
.github/ISSUE_TEMPLATE/library-request.yml   라이브러리 요청 양식
docs/
  color-font-proposal-2026-11.pdf   2026년 11월 색과 글자 수정안 보고 자료 (A4 4쪽)
```

## 라이선스

스킬의 글과 코드는 [MIT 라이선스](LICENSE)입니다.

**동아출판 CI(로고, 이름, 색)는 MIT 라이선스에 들어가지 않습니다.** CI는 동아출판의 것이며, 로고 SVG는 제공받은 CI 그림을 따라 그린 것입니다. 동아출판 자료를 만들 때만 쓰고, 회사가 준 원본 로고 파일이 있으면 그것을 먼저 쓰세요. 공식 로고와 저작권 문구의 최종 사용은 동아출판 담당자가 정합니다.

이 스킬은 동아출판의 공식 디자인 시스템이 아닙니다.

- Pretendard: Copyright (c) 2021 Kil Hyung-jin, SIL Open Font License 1.1. 파일과 라이선스 전문을 `assets/fonts/`에 함께 넣었습니다.
- three.js 0.187.0: Copyright (c) 2010-2026 three.js authors, MIT 라이선스. 전문은 `assets/vendor/three-0.187.0/license-three.txt`.
- KoddiUD 온고딕: 한국장애인개발원. 이 저장소에는 서체 파일을 넣지 않았습니다. 이용 조건은 [한국장애인개발원 안내](https://www.koddi.or.kr/ud/sub1_2)를 따릅니다.

## 만든 사람

양정고등학교 지리교사 김용현  
문의: bgnlkim@gmail.com

함께 만든 사람: sungsil lee ([sungsillee](https://github.com/sungsillee)), v2 수업 화면 틀, 역할별 세 색, 라이브러리 승인 목록, douclass-submit
