# 라이브러리 (외부 JS)

동아출판 사내 안전성 검사는 콘텐츠에 들어 있는 라이브러리를 따로 확인해야 해서(사용 조건, 저작권, 소스 공개 의무, 취약점), 확인할 수 없는 라이브러리가 들어 있으면 실패로 처리된다. 외부 코드를 사람이 한 줄씩 다 읽을 수는 없으므로, 이 스킬은 **네 겹**으로 막는다.

| 겹 | 하는 일 | 막는 것 | 누가 |
|---|---|---|---|
| ① 공식 원본 | npm 공식 저장소의 무결성 값(sha512)과 서명을 확인하고, 그 원본으로 묶은 파일의 지문(SHA-256)을 승인 목록에 적는다. 콘텐츠에 넣은 글자의 지문을 다시 재서 맞춰 본다 | 누가 몰래 고친 파일, 출처를 모르는 파일, AI가 기억으로 쓴 코드 | `lib-check.mjs`, `rules-check.mjs` |
| ② 알려진 취약점 | OSV와 npm audit(GitHub 보안 권고)에 그 버전을 조회한다 | 보안 구멍이 알려진 버전 | `lib-check.mjs` |
| ③ 위험 기능 | 두클래스 검사기와 같은 규칙으로 파일을 훑고, 걸린 곳이 무엇인지 기록한다 | 숨은 통신, 코드 실행 | `lib-check.mjs` |
| ④ 통신 차단 울타리 | 콘텐츠 첫머리의 CSP 한 줄이 외부 통신, 외부 스크립트, `eval`을 브라우저 차원에서 막는다 | 만에 하나 ①~③을 뚫은 코드도 밖으로 정보를 보내거나 명령을 받지 못한다 | 수업 화면 틀, `rules-check.mjs` |

## 1. 기본은 라이브러리 없이

사회과 콘텐츠 대부분(그래프, 표, 연표, 단계 버튼, 간단한 지도, 끌어 놓기)은 HTML, CSS, SVG, canvas만으로 만든다. 예시의 기후 그래프도 라이브러리 없이 그렸다.

라이브러리가 꼭 필요해 보이면(3D 지구본, 3D 교실 장면 등) **만들기 전에 사용자에게 묻는다.**

> 이 부분은 3D 라이브러리가 있어야 해요. 승인 목록의 three.js를 쓸까요, 아니면 3D 없이 그림으로 바꿀까요?

## 2. 승인 목록

원본은 `assets/vendor/approved.json`이다. 이 표는 읽기 쉽게 옮긴 것이다.

| 라이브러리 | 버전 | 라이선스 | 승인 파일 | 콘텐츠에서 부르는 이름 | 검토일 |
|---|---|---|---|---|---|
| three.js (3D 장면) + OrbitControls, GLTFLoader, BufferGeometryUtils | 0.187.0 | MIT | `assets/vendor/three-0.187.0/three.dc.min.js` (810 KB) | `THREE.Scene`, `THREE.OrbitControls`, `THREE.GLTFLoader`, `THREE.BufferGeometryUtils` | 2026-12-05 |

폴더마다 승인 파일, 라이선스 문서, 점검 기록(`review.md`)이 있다. 요리법은 `assets/vendor/recipes/`.

## 3. 콘텐츠에 넣는 법

1. 수업 화면 틀(`assets/lesson-shell.html`)로 시작한다. 틀에 ④ 울타리 줄이 들어 있다.
2. `</head>` 앞에 자리 표시를 둔다: `<!-- dc-lib: three -->`
3. 넣는다:
   ```
   node scripts/lib-embed.mjs three 제출폴더/index.html
   ```
   승인 파일이 글자 하나 바꾸지 않은 채, 앞뒤 지문 표시와 함께 `<script>`로 들어간다.
4. 콘텐츠 스크립트에서 `THREE.이름`으로 쓴다(`new THREE.Scene()`, `new THREE.OrbitControls(camera, canvas)`).
5. 라이선스 문서 `license-three.txt`를 제출 폴더 `assets/`에 함께 넣고, 개발 내역서에 라이브러리 이름, 버전, 라이선스를 적는다.
6. `rules-check.mjs`가 지문과 울타리를 확인한다. 하나라도 다르면 오류다.

**하지 않는 것**
- CDN 주소(`https://unpkg.com/...`, `cdn.jsdelivr.net`)에서 불러오기
- 승인 파일을 고치기, 일부만 잘라 넣기, 다시 압축하기 (지문이 달라져 오류)
- AI가 기억으로 라이브러리 코드를 쓰거나 다른 버전을 내려받기
- 울타리 줄을 지우거나 넓히기(`connect-src`에 주소나 `'self'` 추가, `'unsafe-eval'`)

**3D 모델(.glb)을 쓸 때:** 파일을 불러오지 않는다. 기술 요건상 콘텐츠는 더블클릭(file://)으로 열어도 돌아야 하고 통신 코드(`fetch`)를 쓸 수 없기 때문이다. 모델을 base64 글자로 바꿔 콘텐츠 JS 안에 넣고, `atob`로 되살려 `new THREE.GLTFLoader().parse(buffer, '', onLoad, onError)`로 읽는다. 울타리의 `connect-src 'none'`은 그대로 둔다. 모델이 크면(수 MB) 패키지 20MB 한도를 확인한다.

## 4. 목록에 없는 라이브러리가 필요할 때

선생님이 저장소의 "라이브러리 요청"(GitHub 이슈)으로 요청한다. 적을 것: 이름, 쓰려는 활동, 라이브러리 없이는 왜 어려운지, 예시 콘텐츠.

관리자가 요리법(`assets/vendor/recipes/<id>.json`: 패키지, 버전, 묶는 도구 버전, 진입 코드)을 쓰고 점검한다.

```
node scripts/lib-check.mjs assets/vendor/recipes/<id>.json            # 점검 보고서만
node scripts/lib-check.mjs assets/vendor/recipes/<id>.json --approve  # 통과하면 승인 목록에 올림
node scripts/lib-check.mjs assets/vendor/recipes/<id>.json --verify   # 누구나 다시 만들어 같은 지문인지 확인
```

| 확인할 것 | 통과 기준 |
|---|---|
| 공식 원본 | npm 무결성 값 일치, npm 서명 확인 통과 |
| 라이선스 | MIT, BSD, Apache-2.0, ISC만. GPL, LGPL, AGPL처럼 소스 공개 의무가 있는 것은 쓰지 않는다 |
| 알려진 취약점 | OSV, npm audit 모두 0건 |
| 위험 기능 | 걸린 곳마다 무엇인지 기록. ④ 울타리로 막히지 않는 기능(화면 밖 창 조작 등)이 있으면 승인하지 않는다 |
| 필요성 | 라이브러리 없이 만들기 어려운가 |

승인되면 저장소에 추가되고, 선생님들은 스킬 업데이트로 받는다. 취약점은 나중에도 새로 나오므로 학기마다 목록 전체를 `lib-check.mjs`로 다시 점검한다.

**이미 만든 콘텐츠의 라이브러리 파일이 공식 원본인지 볼 때:**
```
node scripts/lib-check.mjs --compare vendor/three.module.min.js three@0.170.0 build/three.module.min.js
```

## 5. 동아출판 검사기와의 관계 (협의 중)

three.js에는 두클래스 검사기가 찾는 글자가 들어 있다. 2026년 12월 점검 결과:

| 걸린 글자 | 실제로 무엇인가 | 위험 |
|---|---|---|
| `fetch(` 3곳 | 파일 불러오기 부품(FileLoader, ImageBitmapLoader). 콘텐츠가 3D 모델을 불러올 때만 쓰인다 | ④ 울타리가 외부 주소를 막는다 |
| `location =` | 3D 그림 프로그램(GLSL) 글자 `layout(location = 0)`. 페이지 이동이 아니다 | 없음 (잘못 잡힘) |
| `.toDataURL(` | 텍스처를 저장용 글자로 바꾸는 기능(ImageUtils). 파일로 내려받지 않는다 | 없음 |
| `createObjectURL(` | 3D 모델 안의 그림을 화면 안에서 쓰는 임시 주소로 바꾼다(GLTFLoader) | 없음 |
| `DOMParser` | 불러온 파일을 문서로 읽는 기능(FileLoader) | ④ 울타리 |
| 태그 셀렉터, `*` 셀렉터 21건 | 검사기의 CSS 규칙이 압축된 JS 글자(`a {`)를 CSS로 잘못 읽은 것 | 없음 (잘못 잡힘) |

그래서 지금은 라이브러리가 든 콘텐츠가 검사기를 통과하지 못한다. **승인 파일의 지문(SHA-256)이 맞고 울타리 줄이 있으면 그 구간을 검사에서 빼 달라는 요청**을 동아출판에 보낸다. 받아들여지기 전까지는 라이브러리가 든 콘텐츠를 담당자에게 따로 알리고, 이 문서 5번과 `review.md`를 함께 보낸다.

## 6. 실제 사례 (2026년 12월)

- **국무회의 체험:** three.js r170 공식 파일(`three.module.min.js`)을 그대로 쓰고 있다(`--compare`로 지문 일치 확인, 알려진 취약점 0건). 다만 파일이 여러 개(`vendor/`, `.mjs`)이고 울타리가 없다. 승인 파일(0.187.0) 하나로 바꾸고 울타리를 넣으면 된다.
- **세계의 사막:** three.js 0.160.1을 외부 CDN에서 불러오고 지구 그림도 외부 주소에서 불러온다. CDN을 승인 파일로, 지구 그림을 `assets/` 안 파일로 바꿔야 한다.
