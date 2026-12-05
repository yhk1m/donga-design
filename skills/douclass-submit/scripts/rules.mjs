// 생성된 파일입니다. 직접 수정하지 마세요.
// 원본: demo 저장소 src/checker/ (npm run build:rules 로 다시 생성)
const RULES_VERSION = "2026-12-01";
const PERSONAL_PROP = "(?:e?mail|name|userName|nickname|phone|tel|password|passwd|token|user_?[iI]d|studentId|birth|address)";
function findWholeObjectSaves(html) {
  const matches = [];
  const saveRe = /\b(?:local|session)Storage\s*\.\s*setItem\s*\([^,()]+,\s*JSON\s*\.\s*stringify\s*\(\s*([A-Za-z_]\w*|\{[^)]*)/g;
  let m;
  while ((m = saveRe.exec(html)) !== null) {
    const arg = m[1];
    if (arg.startsWith("{")) {
      if (new RegExp(`[{,\\s]${PERSONAL_PROP}\\s*:`).test(arg)) matches.push(`${m[0]} → 객체 안에 개인정보 항목 포함`);
      continue;
    }
    const hit = new RegExp(`\\b${arg}\\s*\\.\\s*(${PERSONAL_PROP})\\b`).exec(html) || new RegExp(`\\b${arg}\\s*=\\s*\\{[^}]*?[{,\\s](${PERSONAL_PROP})\\s*:`).exec(html);
    if (hit) matches.push(`${m[0]}) → ${arg}.${hit[1]} 포함`);
  }
  return matches;
}
const MEDIA_EXT = ["jpg", "jpeg", "png", "gif", "webp", "avif", "bmp", "ico", "mp4", "webm", "ogg", "ogv", "oga", "mp3", "m4a", "wav", "aac", "vtt", "woff", "woff2", "ttf", "otf"];
const MEDIA_EXT_RE = MEDIA_EXT.join("|");
function classifyMediaPath(path) {
  if (/^(?:https?:)?\/\//i.test(path)) return null;
  const file = path.split(/[?#]/)[0].split("/").pop() || "";
  const exts = file.toLowerCase().split(".").slice(1);
  const ext = exts[exts.length - 1];
  if (ext === "svg") return `[SVG 파일] ${path}`;
  if (exts.length > 1 && MEDIA_EXT.includes(exts[exts.length - 2])) return `[확장자 위장] ${path}`;
  if (!ext || !MEDIA_EXT.includes(ext)) return `[이미지·영상이 아닌 파일] ${path}`;
  return null;
}
function collectMediaPaths(html) {
  const paths = [];
  const tagRe = /<(?:img|video|audio|source|track|image)\b[^>]*>/gi;
  const attrRe = /\s(src|srcset|poster|href|xlink:href)\s*=\s*["']([^"']*)["']/gi;
  for (const tag of html.match(tagRe) || []) {
    for (const m of tag.matchAll(attrRe)) {
      if (m[1].toLowerCase() === "srcset") paths.push(...m[2].split(",").map((s) => s.trim().split(/\s+/)[0]));
      else paths.push(m[2]);
    }
  }
  for (const m of html.matchAll(new RegExp(`(?<![\\w.$]|@import\\s*)url\\(\\s*["']?([^"')]+)["']?\\s*\\)`, "g"))) paths.push(m[1]);
  const literalRe = new RegExp(`["'\`]([^"'\`\\s<>]*[^"'\`\\s<>/.]\\.(?:${MEDIA_EXT_RE}|svg)(?:\\.[a-z0-9]{1,5})?(?:[?#][^"'\`\\s]*)?)["'\`]`, "gi");
  for (const m of html.matchAll(literalRe)) paths.push(m[1]);
  const files = paths.map((p) => p.trim()).filter((p) => p && !/\$\{|\{\{/.test(p) && !/^(?:#|javascript:|data:|blob:)/i.test(p));
  return [...new Set(files)];
}
function findRiskyMediaLinks(html) {
  return [...new Set(collectMediaPaths(html).map(classifyMediaPath).filter((r) => r !== null))];
}
const IMAGE_VIDEO_EXT = ["jpg", "jpeg", "png", "gif", "webp", "avif", "bmp", "ico", "mp4", "webm", "ogv"];
function mediaFilesNotice(html) {
  const files = collectMediaPaths(html).filter((p) => {
    var _a;
    const ext = ((_a = p.split(/[?#]/)[0].split(".").pop()) == null ? void 0 : _a.toLowerCase()) ?? "";
    return IMAGE_VIDEO_EXT.includes(ext);
  });
  if (!files.length) return null;
  return {
    desc: `이 HTML에는 이미지·영상 파일 ${files.length}개가 연결되어 있습니다. 의도한 파일인지 확인하세요.<br><strong>연결된 파일로 인해 발생하는 모든 문제의 책임은 제작자에게 있습니다.</strong>`,
    items: files
  };
}
function withoutComments(html) {
  return html.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/<!--[\s\S]*?-->/g, " ");
}
function findEscapesAndEmbeds(html) {
  const page = html.replace(/<!--[\s\S]*?-->/g, " ");
  const css = [...page.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => withoutComments(m[1])).join("\n");
  const found = [];
  const collect = (text, re, label) => {
    for (const m of text.matchAll(re)) found.push(`[${label}] ${m[0].replace(/\s+/g, " ").slice(0, 80)}`);
  };
  collect(page, /<(?:a|area)\b[^>]*\shref\s*=\s*["']?\s*(?:https?:)?\/\/[^"'\s>]+/gi, "외부 링크");
  collect(page, new RegExp("(?<!location)\\.href\\s*=\\s*[\"'`]\\s*(?:https?:)?\\/\\/[^\"'`\\s]+", "gi"), "외부 링크");
  collect(page, /<(?:a|area)\b[^>]*\starget\s*=\s*["']?_blank/gi, "새 창");
  collect(page, /<(?:iframe|object|embed)\b[^>]*/gi, "끼워 넣기");
  collect(css, /@import\b[^;]*/gi, "@import");
  return [...new Set(found)];
}
function cssSelectors(html) {
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  const css = withoutComments(styles.length ? styles.join("\n") : html);
  const selectors = [];
  for (const m of css.matchAll(new RegExp("(?<=^|[{};])([^{};]+)\\{", "g"))) {
    for (const part of m[1].split(",").map((s) => s.trim())) {
      if (part && !/[=|`<?'"]/.test(part.replace(/\[[^\]]*\]/g, ""))) selectors.push(part);
    }
  }
  return selectors;
}
const rules = [
  {
    label: "태그 셀렉터 (body, button 등)",
    safeDesc: "태그 셀렉터가 발견되지 않았습니다.",
    dangerDesc: "태그 셀렉터가 발견되었습니다. body{}, button{} 같은 전역 셀렉터는 서비스 전체 스타일을 덮어써서 다른 영역이 깨질 수 있습니다.",
    aiRequest: "body, button 등 태그 셀렉터를 전부 제거하고, .my-wrapper, .my-btn 같은 고유 클래스 셀렉터로 다시 작성해줘.",
    check(html) {
      const tags = ["body", "button", "input", "select", "textarea", "a", "h1", "h2", "h3", "h4", "h5", "h6", "p", "div", "span", "ul", "ol", "li", "table", "nav", "header", "footer", "main", "section"];
      const startsWithTag = new RegExp(`^(?:${tags.join("|")})(?=$|[\\s.#:\\[>~+])`);
      return [...new Set(cssSelectors(html).filter((s) => startsWithTag.test(s)).map((s) => `${s} {`))];
    }
  },
  {
    label: "!important 사용",
    safeDesc: "!important가 발견되지 않았습니다.",
    dangerDesc: "!important가 발견되었습니다. 서비스 CSS를 강제로 덮어써서 다른 화면 요소까지 깨뜨릴 수 있습니다.",
    aiRequest: "CSS에서 !important를 전부 제거하고, 클래스 셀렉터 조합으로 우선순위를 조정해줘.",
    check(html) {
      const text = withoutComments(html);
      const re = /[^/]!important/g;
      const matches = [];
      let m;
      while ((m = re.exec(text)) !== null) {
        const start = Math.max(0, m.index - 20);
        const end = Math.min(text.length, m.index + 30);
        matches.push(text.slice(start, end).replace(/\n/g, " ").trim());
      }
      return matches.slice(0, 10);
    }
  },
  {
    label: "속성 셀렉터 [class*=...]",
    safeDesc: "위험한 속성 셀렉터가 발견되지 않았습니다.",
    dangerDesc: '속성 셀렉터가 발견되었습니다. [class*="btn"] 같은 패턴은 서비스의 다른 버튼까지 광범위하게 매칭되어 레이아웃을 깨뜨릴 수 있습니다.',
    aiRequest: "[class*=...], [class^=...] 같은 속성 셀렉터를 전부 제거하고 .my-btn 같은 고유 클래스명으로 바꿔줘.",
    check(html) {
      const re = /\[class[*^~|]?=["'][^"']*["']\]/g;
      return html.match(re) || [];
    }
  },
  {
    label: "위험 코드 검사 (스크립트, 외부 통신, 페이지 접근/가로채기)",
    safeDesc: "위험한 코드 패턴이 발견되지 않았습니다.",
    dangerDesc: "서비스 페이지를 제어하거나 외부 서버와 통신하는 위험한 코드가 발견되었습니다. 학습자 정보가 외부로 빠져나가거나 서비스 화면이 조작될 수 있습니다.",
    aiRequest: 'eval, new Function, 문자열을 넘기는 setTimeout/setInterval, fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon, Worker, SharedWorker, importScripts, ServiceWorker, import(), <frame>, <portal>, postMessage, parent.document, parent.location, window.top, window.opener, document.cookie, window.open, location.href/replace/assign, location 직접 대입, <meta http-equiv="refresh">, <form action>, download 속성, toDataURL, createObjectURL, history.pushState/replaceState, location.reload를 모두 제거해줘.',
    check(html) {
      const matches = [];
      if (/<script[\s>]/gi.test(html)) {
        matches.push("<script> 태그 발견");
      }
      const dangers = [
        [/parent\.document|window\.parent|top\.location|top\.document|window\.top/g, "부모 페이지 접근 (parent.document, window.top 등)"],
        [/\beval\s*\(/g, "eval() - 임의 코드 실행 위험"],
        [/new\s+Function\s*\(/g, "new Function() - 임의 코드 실행 위험"],
        [/\bfetch\s*\(/g, "fetch() 외부 통신 - 정보 유출 위험"],
        [/XMLHttpRequest/g, "XMLHttpRequest 외부 통신"],
        [/\.ajax\s*\(/g, ".ajax() 외부 통신"],
        [/navigator\.sendBeacon/g, "sendBeacon 외부 통신"],
        [/\bnew\s+WebSocket\s*\(/g, "WebSocket 외부 실시간 통신"],
        [/\bnew\s+EventSource\s*\(/g, "EventSource 외부 스트리밍"],
        [/\bnew\s+Worker\s*\(/g, "Worker 백그라운드 스크립트 실행"],
        [/\bnew\s+SharedWorker\s*\(|\bimportScripts\s*\(/g, "SharedWorker·importScripts - 백그라운드 스크립트 실행/외부 스크립트 로딩"],
        // 문자열을 넘기면 eval처럼 그 문자열을 코드로 실행. 함수를 넘기는 setTimeout(() => ...)은 안전
        [/\bset(?:Timeout|Interval)\s*\(\s*["'`]/g, "문자열 setTimeout/setInterval - eval처럼 문자열을 코드로 실행"],
        [/<(?:frame|portal)\b/gi, "<frame>·<portal> - 다른 페이지를 끼워 넣음"],
        [/navigator\.serviceWorker\.register\s*\(/g, "ServiceWorker 등록 - 요청 가로채기/캐시 조작 위험"],
        [/(?:^|[^.\w])import\s*\(/g, "동적 import() - 외부 JS 모듈 로딩"],
        [/document\.cookie/g, "쿠키 접근"],
        [/window\.open\s*\(/g, "window.open() 외부 이동"],
        [/location\.href\s*=/g, "location.href 외부 이동"],
        [/location\.replace\s*\(/g, "location.replace() 외부 이동"],
        // 뷰어는 window.open 팝업이라, 콘텐츠가 opener로 두클래스 원래 창을 가짜 페이지로 바꿀 수 있음. rel="noopener"는 앞 글자 때문에 제외됨
        [new RegExp("(?<![\\w$-])opener\\s*\\.", "g"), "opener - 이 창을 연 원래 창 조작 (화면 바꿔치기)"],
        [/\bparent\.location\b/g, "parent.location - 부모 창 이동"],
        [/location\.assign\s*\(/g, "location.assign() 외부 이동"],
        // href 없이 바로 대입 (location = ..., window.location = ...). 변수 선언(const location =)과 비교(==)는 제외
        [new RegExp("(?:\\b(?:window|document|self)\\.|(?<![\\w$.]|(?:const|let|var)\\s+))location\\s*=(?!=)", "g"), "location 직접 대입 - 페이지 이동"],
        [/<meta\s+[^>]*http-equiv\s*=\s*["']refresh["']/gi, '<meta http-equiv="refresh"> 자동 이동/새로고침'],
        [/\.\s*postMessage\s*\(/g, "postMessage - 부모창/다른 창 통신"],
        // 따옴표 안은 건너뛰어 class="download", data-action 같은 값과 실제 속성을 구분
        [/<form\b(?:[^>"']|"[^"]*"|'[^']*')*?\saction\s*=\s*["']?[^"'>]*/gi, "<form action> - 폼 데이터 전송/페이지 이동"],
        [/<a\b(?:[^>"']|"[^"]*"|'[^']*')*?\sdownload(?=[\s=>/])|\.download\s*=(?!=)|setAttribute\s*\(\s*["']download["']/gi, "download - 파일 바로 저장"],
        [/\.toDataURL\s*\(|\bcreateObjectURL\s*\(/g, "toDataURL·createObjectURL - 파일 바로 저장/동적 주소 생성"],
        [/\bhistory\s*\.\s*(?:push|replace)State\s*\(|\blocation\s*\.\s*reload\s*\(/g, "주소·방문 기록 변경, 새로고침"]
      ];
      for (const [re, label] of dangers) {
        const found = html.match(re);
        if (found) matches.push("[위험] " + label + ": " + found.join(", "));
      }
      if (matches.length === 0) return [];
      if (matches.length === 1 && matches[0] === "<script> 태그 발견") {
        return [];
      }
      return matches;
    }
  },
  {
    label: "래퍼 없는 querySelector (서비스 요소 간섭)",
    safeDesc: "전역 querySelector가 없거나 래퍼 내부만 대상입니다.",
    dangerDesc: 'querySelector("button") 같은 태그명 직접 사용이 발견되었습니다. 내 콘텐츠가 아닌 서비스의 다른 버튼/요소까지 건드려 예기치 않게 동작할 수 있습니다.',
    aiRequest: '모든 querySelector와 querySelectorAll이 ".my-content .card"처럼 래퍼 클래스 안에서만 동작하도록 다시 작성해줘.',
    check(html) {
      const re = /\b(?:window\.)?document(?:\.body|\.documentElement)?\s*\.\s*querySelector(?:All)?\s*\(\s*["']([a-z][a-z0-9]*(?:\s*,\s*[a-z][a-z0-9]*)*)["']\s*\)/gi;
      const matches = [];
      let m;
      while ((m = re.exec(html)) !== null) {
        matches.push(m[0]);
      }
      return matches;
    }
  },
  {
    label: "외부 리소스 참조 (CDN, 외부 링크, 새 창, iframe, object, embed, 외부 이미지·영상)",
    safeDesc: "외부 리소스 참조가 없습니다.",
    dangerDesc: "외부 CDN 또는 외부 페이지/콘텐츠 임베드가 발견되었습니다. 외부 서비스 장애/차단 시 콘텐츠가 깨지고, <strong>외부 페이지 임베드와 외부 이미지·영상은 학습자 추적이나 피싱 경로가 될 수 있습니다</strong>.<br>외부 주소는 사용할 수 없으며, JS는 HTML 파일 안에 직접 포함해야 합니다.",
    aiRequest: '외부 CDN, iframe/object/embed, @import, 외부 주소의 이미지·영상, 외부 링크, 새 창(target="_blank")을 모두 제거해줘. 코드는 HTML에 직접 포함하고, 출처는 링크 없이 글자로 적어줘.',
    check(html) {
      const matches = [];
      let m;
      const linkRe = /<link[^>]+href\s*=\s*["']((?:https?:)?\/\/[^"']+)["'][^>]*>/gi;
      while ((m = linkRe.exec(html)) !== null) matches.push(m[1]);
      const scriptRe = /<script[^>]+src\s*=\s*["']((?:https?:)?\/\/[^"']+)["'][^>]*>/gi;
      while ((m = scriptRe.exec(html)) !== null) matches.push(m[1]);
      const importRe = /@import\s+(?:url\s*\(\s*)?["'](https?:\/\/[^"']+)["']/gi;
      while ((m = importRe.exec(html)) !== null) matches.push(m[1]);
      const iframeRe = /<iframe[^>]+src\s*=\s*["'](https?:\/\/[^"']+)["'][^>]*>/gi;
      while ((m = iframeRe.exec(html)) !== null) matches.push("[iframe] " + m[1]);
      const objectRe = /<object[^>]+data\s*=\s*["'](https?:\/\/[^"']+)["'][^>]*>/gi;
      while ((m = objectRe.exec(html)) !== null) matches.push("[object] " + m[1]);
      const embedRe = /<embed[^>]+src\s*=\s*["'](https?:\/\/[^"']+)["'][^>]*>/gi;
      while ((m = embedRe.exec(html)) !== null) matches.push("[embed] " + m[1]);
      for (const p of collectMediaPaths(html)) {
        if (/^(?:https?:)?\/\//i.test(p) && !matches.includes(p)) matches.push("[이미지·영상] " + p);
      }
      matches.push(...findEscapesAndEmbeds(html));
      return matches;
    }
  },
  {
    label: "이미지·영상 파일 형식 (SVG 파일, 확장자 위장, 이미지·영상이 아닌 파일)",
    safeDesc: "위험한 이미지·영상 파일이 없습니다.",
    dangerDesc: "<strong>경고: 위험한 이미지·영상 파일이 발견되어 탑재 불가입니다.</strong><br>SVG 파일은 그림처럼 보여도 <strong>안에 스크립트를 숨겨 학습자 브라우저에서 실행</strong>할 수 있습니다. photo.jpg.exe처럼 확장자를 두 번 붙이거나 이미지·영상 자리에 .html/.js 같은 파일을 넣으면 <strong>학습자가 모르는 사이 위장 파일이 열립니다</strong>.<br><strong>이로 인해 발생하는 모든 문제의 책임은 제작자에게 있습니다.</strong>",
    // 미디어 업로드 자체를 권장하지 않으므로 해결책(AI 수정 요청 문구)을 두지 않음. 빈 값이면 복사 박스 미표시
    aiRequest: "",
    check: findRiskyMediaLinks,
    safeNotice: mediaFilesNotice
  },
  {
    label: "글로벌 리셋 CSS (* 셀렉터, :root)",
    safeDesc: "글로벌 리셋 패턴이 없습니다.",
    dangerDesc: "글로벌 리셋 CSS가 발견되었습니다. * {} 이나 :root {} 는 서비스 전체에 적용되어 다른 영역의 스타일/폰트/색상을 무너뜨릴 수 있습니다.",
    aiRequest: "* {} 와 :root {} 글로벌 리셋을 제거하고, .my-content * {} 처럼 내 래퍼 클래스 안에서만 초기화되도록 바꿔줘.",
    check(html) {
      const globalStart = /^(?:\*(?=$|[\s.#:\[>~+])|:root\b)/;
      return cssSelectors(html).filter((s) => globalStart.test(s)).map((s) => `${s} {`);
    }
  },
  {
    label: "XSS 위험 패턴 (innerHTML, document.write, javascript:/data: URL 등)",
    safeDesc: "XSS(스크립트 삽입) 위험 패턴이 발견되지 않았습니다.",
    dangerDesc: "가공 없이 HTML을 그대로 그리는 위험한 코드가 발견되었습니다.<br>이런 코드가 있으면 <strong>공격자가 몰래 심어 둔 가짜 스크립트가 학습자 브라우저에서 실행</strong>되어, 로그인 정보가 빠져나가거나 화면이 변조될 수 있습니다(XSS 공격).",
    aiRequest: "innerHTML, outerHTML, document.write, insertAdjacentHTML, createContextualFragment, javascript:/data:/blob:/vbscript: 주소(CSS url()과 src 포함), iframe.srcdoc, onclick 같은 이벤트 속성, setAttribute('on클릭 등',...), DOMParser.parseFromString을 모두 제거하고 textContent, createElement, addEventListener로 다시 만들어줘.",
    check(html) {
      const matches = [];
      const patterns = [
        [/\.innerHTML\s*[+]?=/g, "innerHTML 할당 - 문자열을 HTML로 해석해 스크립트 실행 위험"],
        [/\.outerHTML\s*=/g, "outerHTML 할당 - 요소 전체를 치환해 스크립트 실행 위험"],
        [/document\.write(?:ln)?\s*\(/g, "document.write() - 페이지에 직접 HTML 삽입"],
        [/\.insertAdjacentHTML\s*\(/g, "insertAdjacentHTML() - 임의 HTML 삽입"],
        [/(?:href|src|xlink:href)\s*=\s*["']\s*javascript:/gi, "javascript: URL - 링크 클릭/로드 시 스크립트 실행"],
        [/(?:href|src|srcset|poster|xlink:href)\s*=\s*["'`]?\s*data:[a-z/+.-]*/gi, "data: URL (내장 이미지 포함) - 인라인 HTML/JS 실행 위험"],
        [/url\(\s*["']?\s*data:image[a-z/+.-]*/gi, "CSS 내장 이미지 (data:image)"],
        [/(?:href|src|xlink:href)\s*=\s*["']\s*blob:/gi, "blob: URL - 동적 생성 리소스"],
        [/setAttribute\s*\(\s*["']on\w+["']/gi, "setAttribute로 이벤트 핸들러 동적 설정"],
        // 태그 안의 on…="…" 속성만 (JS의 const online = "…", el.onclick = fn, data-onclick은 제외)
        [/<[a-z][\w-]*\b[^<>]*?\son[a-z]+\s*=\s*["']/gi, "onclick 같은 이벤트 속성 - 속성 문자열이 코드로 실행 (addEventListener로)"],
        [/\bcreateContextualFragment\s*\(/g, "createContextualFragment - 문자열을 HTML로 해석"],
        [/(?:href|src|xlink:href|action)\s*=\s*["']\s*vbscript:/gi, "vbscript: URL - 옛 브라우저에서 스크립트 실행"],
        [/\.srcdoc\s*=/g, "iframe.srcdoc 할당 - 인라인 HTML 삽입"],
        [/\bDOMParser\s*\(\s*\)[\s\S]{0,40}parseFromString/g, "DOMParser.parseFromString - 외부 HTML 파싱"]
      ];
      for (const [re, label] of patterns) {
        const found = html.match(re);
        if (found) matches.push("[XSS] " + label + ": " + [...new Set(found)].slice(0, 3).join(", "));
      }
      return matches;
    }
  },
  {
    label: "position: fixed / 높은 z-index",
    safeDesc: "position:fixed나 높은 z-index가 없습니다.",
    dangerDesc: "position:fixed 또는 높은 z-index가 발견되었습니다. 서비스 상단 메뉴(GNB)나 팝업을 가려서 학습자가 버튼을 누를 수 없게 됩니다.",
    aiRequest: "position: fixed를 position: absolute로 바꾸고 내 래퍼 안에서만 동작하게 해줘. z-index는 전부 100 이하로 낮춰줘.",
    check(html) {
      const text = withoutComments(html);
      const matches = [];
      const fixedRe = /position\s*:\s*fixed/gi;
      const fixedFound = text.match(fixedRe);
      if (fixedFound) matches.push(...fixedFound);
      const zRe = /z-index\s*:\s*(\d+)/g;
      let m;
      while ((m = zRe.exec(text)) !== null) {
        if (parseInt(m[1]) > 100) matches.push(`z-index: ${m[1]}`);
      }
      return matches;
    }
  },
  {
    label: "개인정보 저장 (localStorage / sessionStorage)",
    safeDesc: "개인정보 저장 패턴이 발견되지 않았습니다.",
    dangerDesc: "localStorage 또는 sessionStorage에 개인정보를 저장하는 코드가 발견되었습니다. 이메일·이름·전화번호·비밀번호·학번 같은 값이 브라우저에 남으면 다른 스크립트가 읽어 유출될 위험이 있습니다.<br>게임 최고점수·UI 상태 등 비개인 데이터 저장은 허용되며 감지되지 않습니다.",
    aiRequest: "localStorage/sessionStorage에 이메일, 이름, 전화번호, 비밀번호, 토큰, 학번, 성적, 학습이력 같은 개인정보를 저장하는 코드를 전부 제거해줘. 게임 최고점수·UI 상태·점수 같은 비개인 데이터 저장은 그대로 둬도 돼.",
    check(html) {
      const matches = [];
      const keyPattern = /\b(?:local|session)Storage\s*\.\s*(?:setItem|getItem|removeItem)\s*\(\s*["']([^"']+)["']/g;
      const blacklistKey = /(?:^|[_\-.\s])(?:e?mail|name|phone|tel|password|passwd|pw|token|auth|session|login|user_?id|cookie|학번|성적|학습이력|이름|비밀번호|전화|주소|생년월일)(?:$|[_\-.\s])/i;
      let m;
      while ((m = keyPattern.exec(html)) !== null) {
        const key = m[1];
        if (blacklistKey.test(key) || blacklistKey.test("_" + key + "_")) {
          matches.push(`key="${key}" → ${m[0]}`);
        }
      }
      const valuePattern = /\b(?:local|session)Storage\s*\.\s*setItem\s*\(\s*["'][^"']+["']\s*,\s*["']([^"']+)["']/g;
      const emailRe = /[\w.+-]+@[\w-]+\.[\w.-]+/;
      const phoneRe = /\b01[016789][-\s]?\d{3,4}[-\s]?\d{4}\b/;
      const ssnRe = /\b\d{6}[-\s]?\d{7}\b/;
      while ((m = valuePattern.exec(html)) !== null) {
        const val = m[1];
        if (emailRe.test(val)) matches.push(`value(이메일)="${val}"`);
        else if (phoneRe.test(val)) matches.push(`value(전화번호)="${val}"`);
        else if (ssnRe.test(val)) matches.push(`value(주민번호)="${val}"`);
      }
      matches.push(...findWholeObjectSaves(html));
      return Array.from(new Set(matches));
    }
  }
];
async function sha256Hex(data) {
  var _a;
  if (!((_a = globalThis.crypto) == null ? void 0 : _a.subtle)) return null;
  const hash = await crypto.subtle.digest("SHA-256", data);
  return toHex(new Uint8Array(hash));
}
const toHex = (bytes2) => [...bytes2].map((b) => b.toString(16).padStart(2, "0")).join("");
const SHIFTS = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
function md5Block(state, words) {
  let [a, b, c, d] = state;
  for (let i = 0; i < 64; i++) {
    const round = i >> 4;
    let f;
    let g;
    if (round === 0) {
      f = b & c | ~b & d;
      g = i;
    } else if (round === 1) {
      f = d & b | ~d & c;
      g = (5 * i + 1) % 16;
    } else if (round === 2) {
      f = b ^ c ^ d;
      g = (3 * i + 5) % 16;
    } else {
      f = c ^ (b | ~d);
      g = 7 * i % 16;
    }
    const s = SHIFTS[round * 4 + i % 4];
    const sum = a + f + K[i] + words[g] >>> 0;
    [a, d, c] = [d, c, b];
    b = b + (sum << s | sum >>> 32 - s) >>> 0;
  }
  state[0] = state[0] + a >>> 0;
  state[1] = state[1] + b >>> 0;
  state[2] = state[2] + c >>> 0;
  state[3] = state[3] + d >>> 0;
}
function md5Hex(data) {
  const padded = new Uint8Array(((data.length + 8 >> 6) + 1) * 64);
  padded.set(data);
  padded[data.length] = 128;
  const view = new DataView(padded.buffer);
  const bits = data.length * 8;
  view.setUint32(padded.length - 8, bits >>> 0, true);
  view.setUint32(padded.length - 4, Math.floor(bits / 2 ** 32), true);
  const state = new Uint32Array([1732584193, 4023233417, 2562383102, 271733878]);
  const words = new Uint32Array(16);
  for (let off = 0; off < padded.length; off += 64) {
    for (let w = 0; w < 16; w++) words[w] = view.getUint32(off + w * 4, true);
    md5Block(state, words);
  }
  const out = new DataView(new ArrayBuffer(16));
  state.forEach((v, i) => out.setUint32(i * 4, v, true));
  return toHex(new Uint8Array(out.buffer));
}
const SPLIT_CODE_EXT = ["js", "mjs", "cjs", "ts", "jsx", "tsx", "vue", "css", "scss", "sass", "less", "html", "htm"];
const LICENSE_TXT_RE = /(?:^|\/)(?:OFL|LICENSE)[^/]*\.txt$/i;
const ascii = (head, at, text) => [...text].every((c, i) => head[at + i] === c.charCodeAt(0));
const bytes = (head, at, list) => list.every((b, i) => head[at + i] === b);
const MAGIC = {
  png: (h) => bytes(h, 0, [137, 80, 78, 71]),
  jpg: (h) => bytes(h, 0, [255, 216, 255]),
  gif: (h) => ascii(h, 0, "GIF8"),
  webp: (h) => ascii(h, 0, "RIFF") && ascii(h, 8, "WEBP"),
  avif: (h) => ascii(h, 4, "ftyp"),
  bmp: (h) => ascii(h, 0, "BM"),
  ico: (h) => bytes(h, 0, [0, 0, 1, 0]),
  mp4: (h) => ascii(h, 4, "ftyp"),
  webm: (h) => bytes(h, 0, [26, 69, 223, 163]),
  ogg: (h) => ascii(h, 0, "OggS"),
  mp3: (h) => ascii(h, 0, "ID3") || h[0] === 255 && (h[1] & 224) === 224,
  wav: (h) => ascii(h, 0, "RIFF") && ascii(h, 8, "WAVE"),
  aac: (h) => h[0] === 255 && (h[1] & 246) === 240,
  vtt: (h) => ascii(h, 0, "WEBVTT") || bytes(h, 0, [239, 187, 191]) && ascii(h, 3, "WEBVTT"),
  woff: (h) => ascii(h, 0, "wOFF"),
  woff2: (h) => ascii(h, 0, "wOF2"),
  ttf: (h) => bytes(h, 0, [0, 1, 0, 0]) || ascii(h, 0, "true"),
  otf: (h) => ascii(h, 0, "OTTO")
};
MAGIC.jpeg = MAGIC.jpg;
MAGIC.m4a = MAGIC.mp4;
MAGIC.ogv = MAGIC.ogg;
MAGIC.oga = MAGIC.ogg;
function classifyPackageFile(file, indexPath) {
  const segments = file.path.split("/");
  const name = segments[segments.length - 1];
  if (segments.some((s) => s === "__MACOSX" || s.startsWith("."))) return "[제출 금지] 숨김·시스템 파일 (.git, __MACOSX, .DS_Store 등)";
  if (segments.includes("node_modules")) return "[제출 금지] 개발 폴더 (node_modules)";
  if (file.path === indexPath) return null;
  if (/^thumbs\.db$/i.test(name)) return "[제출 금지] 숨김·시스템 파일 (Thumbs.db)";
  if (LICENSE_TXT_RE.test(file.path)) return null;
  const exts = name.toLowerCase().split(".").slice(1);
  const ext = exts[exts.length - 1] ?? "";
  if (SPLIT_CODE_EXT.includes(ext)) return "[분리 파일] CSS·JS·HTML은 index.html 한 파일 안에 넣어야 합니다";
  if (ext === "svg") return "[SVG 파일] 탑재 불가 (안에 스크립트를 숨길 수 있음)";
  if (exts.length > 1 && MEDIA_EXT.includes(exts[exts.length - 2])) return "[확장자 위장] 탑재 불가";
  if (!MEDIA_EXT.includes(ext)) return "[허용 외 파일] 이미지·영상·음성·자막·폰트만 넣을 수 있습니다";
  if (file.head && !MAGIC[ext](file.head)) return `[형식 불일치] 확장자는 .${ext}지만 실제 내용은 다른 형식입니다`;
  return null;
}
function checkPackage(files) {
  const issues = [];
  let indexPath = "index.html";
  if (!files.some((f) => f.path === "index.html")) {
    const nested = files.find((f) => /^[^/]+\/index\.html$/.test(f.path) && !f.path.startsWith("__MACOSX/"));
    if (nested) indexPath = nested.path;
    issues.push({
      path: (nested == null ? void 0 : nested.path) ?? "index.html",
      reason: nested ? "[구조] 바깥 폴더가 한 겹 더 있습니다. 압축을 풀면 바로 index.html이 보여야 합니다" : "[구조] 맨 위에 index.html이 없습니다"
    });
  }
  const reportedDirs = /* @__PURE__ */ new Set();
  for (const file of files) {
    const reason = classifyPackageFile(file, indexPath);
    if (!reason) continue;
    const dir = blockedDir(file.path);
    if (dir && reportedDirs.has(dir)) continue;
    if (dir) reportedDirs.add(dir);
    issues.push({ path: dir ?? file.path, reason });
  }
  return issues;
}
function blockedDir(path) {
  const segments = path.split("/");
  const at = segments.slice(0, -1).findIndex((s) => s === "__MACOSX" || s === "node_modules" || s.startsWith("."));
  return at < 0 ? null : segments.slice(0, at + 1).join("/") + "/";
}
function checkLinkedFiles(html, paths) {
  const existing = new Set(paths.map((p) => p.normalize("NFC")));
  const issues = [];
  for (const raw of collectMediaPaths(html)) {
    if (/^(?:https?:)?\/\//i.test(raw)) continue;
    if (raw.startsWith("/")) {
      issues.push({ path: raw, reason: "[루트 경로] /로 시작하면 콘텐츠 폴더가 아닌 도메인 맨 위에서 찾아 깨집니다. ./ 상대경로로 바꿔야 합니다" });
      continue;
    }
    const bare = raw.split(/[?#]/)[0];
    let clean = bare;
    try {
      clean = decodeURI(bare);
    } catch {
    }
    clean = clean.replace(/^\.\//, "").normalize("NFC");
    if (!existing.has(clean)) issues.push({ path: raw, reason: "[연결 누락] index.html이 연결한 파일이 제출 폴더에 없습니다" });
  }
  return issues;
}
export {
  MEDIA_EXT,
  RULES_VERSION,
  checkLinkedFiles,
  checkPackage,
  collectMediaPaths,
  md5Hex,
  rules,
  sha256Hex
};
