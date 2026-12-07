---
name: douclass-submit
description: 두클래스(douclass)에 올릴 HTML 콘텐츠를 담당자 검사기와 같은 규칙으로 점검하고, 고치고, 제출용 zip을 만드는 개발 스킬. 두클래스 제출, 두클래스 탑재, 두클래스 검사, 검사기 통과, 제출용 zip을 말하거나, 두클래스에 올릴 수업 자료, 퀴즈, 시뮬레이션, 게임을 완성했을 때 반드시 쓴다. donga-design을 쓸 때는 두클래스라는 말이 없어도 항상 함께 쓴다(사용자가 두클래스에 올리지 않는 독립 웹앱이라고 분명히 말한 경우 제외). 화면 디자인은 다루지 않는다(디자인은 donga-design 등 디자인 스킬이 맡는다).
---

# 두클래스 제출 (douclass-submit)

두클래스에 올릴 콘텐츠를 **담당자 검사기(https://htmlcheck.dongapublishing.com/)와 같은 규칙**으로 점검하고 제출용 zip을 만든다. 여기 점검을 통과하면 검사기 규칙도 통과한다.

콘텐츠는 서버 없이 브라우저에서만 실행되는 정적 파일(HTML/CSS/JS + 이미지, 영상, 폰트)이다. 서버, DB, 로그인에 기대는 콘텐츠는 이 스킬의 범위 밖이다.

## 1. 순서

1. 콘텐츠를 만든다. 디자인 스킬을 함께 쓰면 그 스킬의 점검도 먼저 돌린다.
2. **두클래스 점검:** `node "<이 스킬 폴더>/scripts/douclass-check.mjs" <제출 폴더>`
   - 끝 코드가 0이 될 때까지 고친다. 결과에 "고치는 방법"이 붙어 있으면 그대로 따른다.
   - "직접 확인"으로 나온 이미지, 영상 목록은 사용자에게 보여 주고 의도한 파일인지 확인받는다.
3. **제출용 zip:** `node "<이 스킬 폴더>/scripts/package.mjs" <제출 폴더>`
   - 작업 폴더를 직접 압축하지 않는다. Mac, Windows 압축 기능은 `.git`, `__MACOSX`, `.DS_Store`를 함께 넣는다.
   - 이 스크립트는 숨김, 시스템 파일만 자동으로 빼고, 다른 문제가 남아 있으면 zip을 만들지 않는다.
4. zip 이름과 위치를 사용자에게 알리고 "담당자에게 제출하면 검사기로 한 번 더 확인합니다"라고 안내한다.

Node가 없으면 담당자 검사기 페이지에 zip을 올려 같은 점검을 받는다.

## 2. 제출 폴더 규격

- 압축을 풀면 바로 `index.html`이 보여야 한다. 바깥 폴더를 한 겹 더 만들지 않는다.
- CSS와 JS는 `index.html` 한 파일 안에 넣는다. 따로 둔 `.js`, `.css`, `.html` 파일은 넣지 않는다. 검사기가 `index.html`의 코드만 검사하기 때문이다. 나눠 만든 코드는 제출 전에 합친다.
- `index.html` 밖에 둘 수 있는 파일은 아래 확장자뿐이다.
  - 이미지: jpg, jpeg, png, gif, webp, avif, bmp, ico
  - 영상, 음성: mp4, webm, ogg, ogv, oga, mp3, m4a, wav, aac
  - 자막: vtt
  - 폰트: woff, woff2, ttf, otf
  - 글꼴 라이선스 문서: `OFL*.txt`, `LICENSE*.txt`
- 그 밖의 파일은 넣지 않는다: `.md` 문서, 테스트 파일, 개발 스크립트(`.py`, `build.mjs` 등), 3D, 디자인 원본(`.glb`, `.blend`), 참고 자료(`.hwp`, `.pdf`), `.json`.
- 파일 확장자와 실제 내용이 같아야 한다. 점검이 파일 앞부분을 읽어 확인한다.
- 파일은 `./assets/...`처럼 `./` 상대경로로 연결한다. `/`로 시작하는 경로는 콘텐츠 폴더가 아닌 도메인 맨 위에서 찾아 깨진다.

## 3. 탑재 불가 (검사기가 해결 방법 없이 막는 항목)

처음부터 만들지 않는다.

- **SVG 파일 연결:** `.svg` 파일을 `<img>`, CSS `url()`, JS 경로로 연결하지 않는다. SVG 파일은 안에 스크립트를 숨길 수 있다. 로고나 그림이 필요하면 `<svg>` 코드를 HTML에 직접 넣는다(`createElementNS`).
- **확장자 위장:** `photo.jpg.exe`처럼 확장자를 두 번 붙이지 않는다.
- **이미지, 영상 자리에 다른 파일:** `<img src="a.html">` 같은 연결을 하지 않는다.

## 4. 금지 (검사기가 위반으로 잡는 항목)

- **실행 방식:** 서버, DB, 로그인, 외부 API 없이 브라우저만으로 동작해야 한다. 공공기관 API도 쓰지 않는다. 문항, 설정 같은 데이터는 `index.html` 안에 JS 값으로 넣는다. 서버가 꼭 필요한 콘텐츠면 만들기 전에 사용자에게 "두클래스 제출 범위 밖"이라고 알린다.
- **화면 침범:** 태그 셀렉터(`body{}`, `button{}`), `!important`, `[class*=...]`, `*{}`, `:root{}`, `position: fixed`, `z-index` 100 초과. 스타일은 고유 래퍼 클래스 안에서만 쓴다.
- **위험 코드:** `eval`, `new Function`, 문자열을 넘기는 `setTimeout`, `setInterval`, `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `Worker`, `SharedWorker`, `importScripts`, ServiceWorker, 동적 `import()`, `postMessage`, `document.cookie`, `window.open`, `<frame>`, `<portal>`, `<meta http-equiv="refresh">`, `<form action>`.
- **바로 저장:** `<a download>`, `.download =`, `toDataURL`, `createObjectURL`. 인쇄 창의 "PDF로 저장"을 안내한다.
- **주소, 새로고침:** `history.pushState`, `history.replaceState`, `location.reload()`.
- **화면 바꿔치기:** `parent.document`, `parent.location`, `window.top`, `opener`(`window.opener`, `top.opener`), `location.href`, `location.replace()`, `location.assign()`, `location = ...` 직접 대입. 두클래스 뷰어는 팝업 창이라, 이 코드는 두클래스 원래 창을 다른 페이지로 바꿀 수 있다.
- **HTML 문자열 넣기:** `innerHTML`, `outerHTML`, `document.write`, `insertAdjacentHTML`, `createContextualFragment`, `iframe.srcdoc`, `DOMParser`, `javascript:`, `data:`, `blob:`, `vbscript:` 링크. 내장 이미지 `data:image`도 속성과 CSS 모두에서 쓰지 않는다. 글자는 `textContent`, 요소는 `createElement`.
- **이벤트 속성:** `onclick="…"` 같은 `on` 속성, `setAttribute('on…')`. 이벤트는 `addEventListener`로 연결한다.
- **querySelector:** `querySelector("button")`처럼 태그명만 쓰지 않는다. 래퍼 안에서 찾는다.
- **외부 자원:** 외부 CDN, 외부 주소의 이미지, 영상, 폰트는 쓰지 않는다. JS는 `index.html`의 `<script>` 안에, 이미지, 영상, 폰트는 `assets/`에 넣는다. `iframe`, `object`, `embed`와 `@import`는 상대경로도 쓰지 않는다.
- **외부 이동:** 외부 링크(`<a href="https://...">`), 새 창(`target="_blank"`). 출처는 링크 없이 글자로 적는다.
- **개인정보 저장:** `localStorage`, `sessionStorage`에 이름, 이메일, 전화번호, 비밀번호, 학번, 성적, 학습이력을 저장하지 않는다. `JSON.stringify(객체)`로 통째 저장하는 객체 안에도 넣지 않는다. 게임 점수, 화면 상태는 저장해도 된다.

## 5. 파일

| 파일 | 하는 일 |
|---|---|
| `scripts/douclass-check.mjs` | 제출 폴더 구조, 파일 형식 + index.html 규칙 + 연결 파일 존재 점검 |
| `scripts/package.mjs` | 제출용 zip 만들기 |
| `scripts/rules.mjs` | 검사 규칙. demo 저장소 `src/checker/`에서 생성한 파일이라 직접 고치지 않는다 (`npm run build:rules`) |
