# 서체

> **동아 디자인에서는:** 외부 CDN을 쓰지 않으므로 아래 1번(인터넷 주소)은 쓰지 않는다. 늘 2번처럼 `assets/fonts/`의 파일을 제출 폴더 `assets/fonts/`에 넣고, `tokens.css` 맨 위의 `@font-face`로 불러온다. 브랜드 제목 서체도 파일을 동봉할 수 있고 이용 허락이 분명한 것만 쓴다.

## 1. 본문과 기본 제목: Pretendard

모든 화면의 기본 서체다. 여러 서비스가 쓰는 한국어 UI 서체다. SIL Open Font License 1.1이라 상업적 사용과 파일 동봉 배포가 모두 된다.

**불러오는 방법 (둘 중 하나)**

1. 인터넷 주소(CDN). 대부분의 웹 프로젝트.
   ```html
   <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
   ```
2. 스킬에 들어 있는 파일. 인터넷이 막힌 곳(학교 전산실, 오프라인 수업, 사내망), 외부 요청을 줄이고 싶을 때.
   - `assets/fonts/`의 `Pretendard-Regular/Medium/SemiBold/Bold.woff2`(400, 500, 600, 700)와 `OFL-Pretendard.txt`를 프로젝트의 `fonts/` 폴더로 복사한다. 라이선스 파일도 꼭 함께 복사한다.
   - `assets/fonts.css`를 복사해서 `tokens.css`보다 먼저 불러온다. 경로가 다르면 `url()`만 고친다.

서체가 안 불러와져도 `tokens.css`의 글꼴 목록이 Apple SD Gothic Neo, 맑은 고딕 순서로 대신한다.

## 2. 브랜드 개성의 제목 서체 (하나만 고른다)

개성 다이얼이 `브랜드`일 때만 쓴다. **큰 제목, 숫자, 홍보 띠에만** 쓰고 본문, 버튼, 표, 입력 칸은 Pretendard를 그대로 둔다. 모두 무료이고 Google Fonts에서 바로 불러올 수 있다(SIL OFL).

| 성격 | 서체 | 어울리는 곳 | 불러오기 (`family=` 값) |
|---|---|---|---|
| 단정한 명조 | 고운바탕 Gowun Batang | 잡지, 독서, 전시, 차분한 기록 | `Gowun+Batang:wght@700` |
| 고전적 명조 | 나눔명조 Nanum Myeongjo | 공식 안내, 상장, 역사 | `Nanum+Myeongjo:wght@800` |
| 굵은 고딕 | 검은고딕 Black Han Sans | 행사, 대회, 강한 제목 | `Black+Han+Sans` |
| 각진 고딕 | 도현 Do Hyeon | 게임, 순위, 숫자 강조 | `Do+Hyeon` |
| 둥근 고딕 | 고운돋움 Gowun Dodum | 어린이, 가족, 다정한 서비스 | `Gowun+Dodum` |
| 손글씨 | 개구 Gaegu | 동아리, 메모, 가벼운 홍보 | `Gaegu:wght@700` |

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@700&display=swap">
```
```css
[data-personality="brand"] { --font-display: "Gowun Batang", serif; }
```

고르는 기준: 서비스 성격 하나에 맞춰 하나만. 두 개 이상 섞지 않는다. 손글씨는 제목 한 줄까지만 쓴다(길면 읽기 어렵다).

## 3. 공통 규칙

- 한 화면에 서체는 최대 2개(Pretendard + 제목 서체 하나). 칠판 모드에서는 KoddiUD 온고딕 하나로 바뀐다.
- 제목 서체에도 글자 크기 규칙(12px 이상)과 대비 4.5:1을 똑같이 적용한다.
- `font-display: swap`을 써서 서체를 받는 동안에도 글자가 보이게 한다.

## 4. 칠판 모드 서체: KoddiUD 온고딕 (2026년 11월 추가)

칠판 모드(`board.md`)에서만 쓰는 서체다. 휴대폰과 태블릿 화면은 늘 Pretendard다. 동아출판 자료는 상업 프로그램이므로 상업적 이용이 허락된 서체만 비교했다.

| 서체 | 만든 곳 | 멀리서 읽기 | 라이선스 |
|---|---|---|---|
| Pretendard (기본) | 길형진 외, 오픈 소스 | 화면용으로 고르고 깔끔함. 글자 폭이 좁은 편 | SIL OFL 1.1. 상업 사용, 파일 동봉 모두 됨(서체 파일 단독 판매만 금지) |
| **KoddiUD 온고딕 (칠판 모드 추천)** | 한국장애인개발원 | 읽기 약자를 위한 유니버설 디자인 서체. 글자 속 공간이 넓고 숫자 1, l, 7이 또렷이 구별됨 | 무료, 상업적 디자인과 웹 사용 가능. 서체 판매와 파일 수정(개작) 금지. 자료에 넣어 배포하는 조건은 원문 확인 필요 |
| 나눔스퀘어 네오 (대안) | 네이버 | 글자가 넓적해 같은 크기에서 커 보임. 긴 글은 다소 빽빽함 | SIL OFL 1.1 |

**지금 상태.** `tokens.css`의 칠판 모드 글꼴 목록은 `"KoddiUD OnGothic", "KoddiUD 온고딕", "Pretendard", ...` 순서다. 서체 파일은 아직 스킬에 넣지 않았다. 그래서 칠판 PC에 KoddiUD 온고딕이 깔려 있으면 그것을, 없으면 Pretendard를 쓴다.

**라이선스를 확인한 뒤 파일을 넣는 법.**
1. 한국장애인개발원 원문(아래 출처)에서 "프로그램에 서체 파일을 넣어 배포"가 허락되는지 확인한다. 동아출판 담당자 확인을 거친다.
2. 허락되면 공식 배포 파일을 woff2로 바꾸지 말고(파일 수정 금지) 받은 형식 그대로 `assets/fonts/`에 넣는다. woff2 공식 파일이 없으면 woff나 otf를 쓰고 `tokens.css`의 `src` 확장자와 `format()`을 맞춘다. 라이선스 원문도 함께 넣는다.
3. `tokens.css` 맨 위 KoddiUD `@font-face` 두 줄의 주석을 푼다.
4. 배포가 허락되지 않으면 칠판 모드 글꼴 목록 맨 앞을 `"NanumSquare Neo"`로 바꾸고, OFL인 나눔스퀘어 네오 파일과 라이선스를 넣는다.

**출처**
- KoddiUD 온고딕 이용 안내: 한국장애인개발원 유니버설 디자인 서체 (koddi.or.kr/ud/sub1_2), 문의 ud@koddi.or.kr
- 산돌구름 무료 서체 안내: KoddiUD 온고딕(sandollcloud.com/free-font/16927), 나눔스퀘어 네오(sandollcloud.com/free-font/17678)
