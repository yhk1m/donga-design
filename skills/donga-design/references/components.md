# 부품 짜기

> **동아 디자인에서는:** 두클래스에 올리는 자료는 CSS와 JS가 모두 `index.html` 한 파일 안에 있어야 하고 외부 패키지를 불러오지 않는다. 그래서 부품은 늘 직접 짠다. 값은 `assets/tokens.css`의 변수로 채우고, 선택자는 `.dc-content .클래스` 형태로 쓴다.

**참조 순서:** 1순위는 에듀테크 Design Library에서 옮겨 `tokens.css`에 넣어 둔 부품이다. 거기 없는 부품은 아래 순서로 이 스킬의 패턴과 토큰대로 짠다. 어느 쪽이든 두클래스 기준(터치 44px, 대비, 입력 글자 16px)이 우선이다.

| 에듀테크 Design Library에서 옮긴 부품 | 클래스 | 쓰는 법 |
|---|---|---|
| Button | `dc-btn` | `patterns.md` "버튼" |
| Textfield | `dc-field`, `dc-input`, `dc-input-wrap` | `patterns.md` "입력 양식" |
| Dropdown | `dc-select` (브라우저 기본 select) | `patterns.md` "드롭다운" |
| Selection controls | `dc-choice` + `dc-check-box`, `dc-radio-box`, `dc-switch-track` | `patterns.md` "입력 양식" |
| Dialog | `dc-dialog`, `dc-dialog--alert` | `patterns.md` "대화상자" |
| Tooltip | `dc-tip`, `dc-tooltip` | `patterns.md` "툴팁" |
| Table | `dc-table`, `dc-table--exam` | `patterns.md` "관리 화면" |
| Page controls | `dc-pagination`, `dc-page`, `dc-dots` | `patterns.md` "관리 화면" |

아이콘 버튼, 탭, 목록 줄, 태그, 내비게이션, 바텀시트, 토스트처럼 위 표에 없는 부품은 기억으로 대충 그리지 말고, 이 스킬의 패턴(`references/patterns.md`)과 토큰(`references/tokens.md`)을 따라 짠다. `assets/tokens.css` 끝에 브라우저 기본 부품(버튼, 입력 칸, 스위치 등)이 이미 들어 있으니 먼저 그것을 쓴다.

## 1. 순서

1. 만들 부품이 `patterns.md`에 있는지 본다. 있으면 그 설명(구성, 크기, 상태, 쓰는 때와 쓰지 않는 때)을 따른다.
2. `tokens.css`에 같은 부품이 있으면 클래스만 붙여 쓴다.
3. 없으면 새로 짠다. 구성(어떤 영역이 어디에 오는지), 크기 단계, 종류(채움과 연한 채움 등), 상태(누름, 비활성, 로딩), 키보드 조작을 모두 정한 뒤 짠다.
4. 값(색, 글자, 간격, 모서리, 그림자, 움직임)은 숫자를 직접 쓰지 않고 `tokens.css`의 변수로 채운다.

## 2. 이 스킬 패턴과 부품 짝

| 패턴 | 부품 |
|---|---|
| 버튼 위계 | 채움, 연한 채움, 테두리, 글자 버튼 4단계 |
| 하단 고정 버튼 | 화면 아래 `position: sticky` 버튼 |
| 대화상자 | 확인 대화상자 (Esc로 닫기, 닫으면 연 버튼으로 초점) |
| 바텀시트 | `.dc-content` 안 `position: absolute` 시트 |
| 토스트, 스낵바 | 한 번에 하나, 토스트는 버튼 없음 |
| 켜고 끄기 | 스위치 |
| 선택 칩, 필터 | 칩 |
| 탭 | 탭, 세그먼트 |
| 목록 한 줄 | 목록 줄 |
| 빈 화면, 오류 | 결과 화면 |
| 누르면 줄어드는 반응 | `.pressable` |
| 로딩 | 스켈레톤 |
| 상태 표시 | 배지, 안내 상자 |
| 입력 칸 | 한 줄 입력, 여러 줄 입력 |

## 3. 하지 않는 것

- 다른 회사 전용 서체, 브랜드색, 이미지, 아이콘을 그대로 쓰지 않는다. 서체는 `references/fonts.md`, 색은 이 스킬의 주색을 쓴다.
- 클래스 이름, 화면 글, 파일 이름에 다른 회사 이름을 넣지 않는다.
- 아이콘은 선 아이콘만 쓴다. 여러 색 아이콘과 이모지는 쓰지 않는다.

## 4. 두클래스에 올리지 않는 독립 웹앱

React 같은 독립 웹앱에서 프로젝트가 이미 쓰는 부품 라이브러리(shadcn/ui, MUI 등)가 있으면 그것을 유지하고, 겉모양만 이 스킬의 토큰으로 맞춘다. 라이브러리 기본값과 이 스킬 규칙이 부딪히면 이 스킬 규칙이 이긴다.
- 브랜드색: 라이브러리의 브랜드색 변수를 `--accent` 계열로 덮어쓰고, 버튼 하나를 그려 색이 실제로 바뀌었는지 확인한다.
- 문구: 라이브러리 예시 문구("확인", "취소")를 그대로 쓰지 않는다. `references/writing.md`를 따른다.
- 강조 버튼 수: 채운 버튼은 화면마다 하나만.
- 이모지, 가운데 점, 긴 대시 금지는 그대로.
