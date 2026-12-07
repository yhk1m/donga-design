# three.js (3D 장면) 점검 기록

- 라이브러리: `three@0.187.0` (묶는 도구 `esbuild@0.28.2`)
- 점검일: 2026-12-05
- 파일: `three-0.187.0/three.dc.min.js` (810 KB)
- SHA-256: `e6f864a00ecf606ede38def0ed940e399b0aef3ec2299918ec4f21e1fbd3b2ff`

| 겹 | 확인한 것 | 결과 |
|---|---|---|
| ① 공식 원본 | npm 저장소 무결성 값과 설치한 파일이 같은가 | 통과 |
| ① 공식 원본 | npm 서명 확인 (npm audit signatures) | 통과 |
| ② 취약점 | OSV 조회 | 0건 |
| ② 취약점 | npm audit (GitHub 보안 권고) | 0건 |
| 라이선스 | MIT | 통과 |
| ③ 위험 기능 | 두클래스 검사기 규칙 + 추가 규칙 | 4건, 잘못 잡힌 것 21건 (아래) |

## 위험 기능으로 잡힌 것

라이브러리 안에 들어 있는 기능이라 콘텐츠가 쓰지 않으면 실행되지 않는다. 쓰더라도 ④ 통신 차단 울타리(CSP)가 있으면 외부로 나가지 못한다. 두클래스 검사기는 이 글자를 찾아 실패로 처리하므로, 승인 파일의 지문을 검사기에서 통과로 처리해 달라는 요청이 필요하다(`docs/library-proposal.md`).

- [두클래스 검사기 규칙] 위험 코드 검사 (스크립트, 외부 통신, 페이지 접근/가로채기): `[위험] fetch() 외부 통신 - 정보 유출 위험: fetch(, fetch(, fetch(`
- [두클래스 검사기 규칙] 위험 코드 검사 (스크립트, 외부 통신, 페이지 접근/가로채기): `[위험] location 직접 대입 - 페이지 이동: location =`
- [두클래스 검사기 규칙] 위험 코드 검사 (스크립트, 외부 통신, 페이지 접근/가로채기): `[위험] toDataURL, createObjectURL - 파일 바로 저장/동적 주소 생성: .toDataURL(, createObjectURL(`
- [두클래스 검사기 규칙] XSS 위험 패턴 (innerHTML, document.write, javascript:/data: URL 등): `[XSS] DOMParser.parseFromString - 외부 HTML 파싱: DOMParser().parseFromString`

**잘못 잡힌 것 21건:** 검사기의 CSS 규칙(태그 셀렉터, * 셀렉터)이 압축된 JS 글자(`a {`, `*[Symbol.iterator]() {`)를 CSS로 읽은 것이다. 위험 기능이 아니다. 예: `a {`

## 다시 만들기 (누구나 같은 지문이 나오는지 확인)

```
node scripts/lib-check.mjs assets/vendor/recipes/three.json --verify
```

진입 코드:

```js
export * from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
```
