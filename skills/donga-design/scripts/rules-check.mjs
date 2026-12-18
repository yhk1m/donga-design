#!/usr/bin/env node
// 동아 디자인 규칙 점검 (코드만 읽고 실행하지 않는다)
// 쓰는 법: node rules-check.mjs <index.html 또는 제출 폴더> [--json]
// 하는 일: .dc-content 래퍼와 선택자, 접근성, 이 스킬만의 금지 항목(이벤트 속성, 문자열 타이머, 바로 저장 등)을 어긴 곳을 찾는다.
//          두클래스 탑재 규칙(제출 구조, 보안, 개인정보)은 개발 스킬 douclass-submit의 douclass-check.mjs가 맡는다.
//          화면 디자인 점검은 check.mjs가 맡는다.
// 끝 코드: 오류가 하나라도 있으면 1, 없으면 0
// 한계: 글자 맞추기 점검이라 담당자 보안 검사기(htmlcheck.dongapublishing.com)를 대신하지 못한다.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const target = args.find(a => !a.startsWith('--'));
const asJson = args.includes('--json');
if (!target || !existsSync(target)) {
  console.error('쓰는 법: node rules-check.mjs <index.html 또는 제출 폴더> [--json]');
  process.exit(2);
}

const items = [];
const add = (level, rule, file, line, msg) => items.push({ level, rule, file, line, msg });

// ----- 대상 파일 -----
// 제출 폴더 구조(바깥 폴더, 금지 파일, 따로 둔 CSS·JS)는 douclass-submit 점검이 맡는다
let html = target;
if (statSync(target).isDirectory()) html = join(target, 'index.html');
else if (basename(html).toLowerCase() !== 'index.html') add('확인', '구조', basename(html), 0, '제출 파일 이름은 index.html이어야 해요.');
if (!existsSync(html)) { add('오류', '구조', basename(target), 0, 'index.html이 없어요. 제출 구조는 douclass-submit 점검을 따라요.'); finish(); }

const raw = readFileSync(html, 'utf8');
const file = basename(html);
const blank = s => s.replace(/[^\n]/g, ' ');

// ----- 승인 라이브러리 (references/libraries.md) -----
// 지문 표시 사이의 글자를 다시 재서 승인 목록과 맞춰 본 뒤, 다른 점검에서는 그 구간을 빈칸으로 둔다
const APPROVED_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'vendor', 'approved.json');
const approved = existsSync(APPROVED_PATH) ? JSON.parse(readFileSync(APPROVED_PATH, 'utf8')).libraries : [];
const libs = [];
const src = raw.replace(/\/\*! dc-lib ([\w.-]+)@([\w.-]+) sha256:([0-9a-f]{64}) \*\/\n([\s\S]*?)\/\*! \/dc-lib \*\//g, (m, id, ver, h, body, idx) => {
  libs.push({ id, ver, h, body, idx });
  return m.slice(0, m.indexOf('\n') + 1) + body.replace(/[^\n]/g, '') + '/*! /dc-lib */'; // 줄 수만 남긴다
});
const lines = src.split(/\r?\n/);
const lineOf = idx => src.slice(0, idx).split(/\r?\n/).length;
for (const l of libs) {
  const real = createHash('sha256').update(l.body, 'utf8').digest('hex');
  const a = approved.find(x => x.id === l.id && x.version === l.ver);
  if (real !== l.h) add('오류', '라이브러리', file, lineOf(l.idx), `${l.id}@${l.ver}: 지문 표시와 실제 글자가 달라요. 승인 파일을 고쳤거나 일부가 빠졌어요. lib-embed.mjs로 다시 넣어요`);
  else if (!a) add('오류', '라이브러리', file, lineOf(l.idx), `${l.id}@${l.ver}: 승인 목록에 없는 라이브러리예요 (references/libraries.md)`);
  else if (a.sha256 !== real) add('오류', '라이브러리', file, lineOf(l.idx), `${l.id}@${l.ver}: 승인 파일과 지문이 달라요`);
}
const noHtmlComments = s => s.replace(/<!--[\s\S]*?-->/g, blank);
// style, script 구간 나누기
const blocks = (tag) => [...noHtmlComments(src).matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi'))].map(m => ({ body: m[1], at: m.index + m[0].indexOf(m[1]) }));
const styles = blocks('style');
const scripts = blocks('script').filter(b => b.body.trim());

function scan(text, offset, re, level, rule, msg) {
  for (const m of text.matchAll(re)) add(level, rule, file, lineOf(offset + m.index), `${msg} (${m[0].trim().slice(0, 50)})`);
}
// 주석 지우기 (줄 수는 유지)
const noCssComments = s => s.replace(/\/\*[\s\S]*?\*\//g, blank);
const noJsComments = s => s.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(^|[^:\\'"])\/\/[^\n]*/g, (m, a) => a + blank(m.slice(a.length)));

const page = noHtmlComments(src);

// ----- 외부 자원 -----
scan(page, 0, /<script\b[^>]*\bsrc\s*=/gi, '오류', '외부 자원', 'script src로 파일을 불러오지 않아요. JS는 index.html 안에');
scan(page, 0, /<link\b[^>]*rel\s*=\s*["']?(stylesheet|preload|modulepreload|import)[^>]*>/gi, '오류', '외부 자원', 'link로 CSS나 글꼴을 불러오지 않아요');
scan(page, 0, /<(iframe|object|embed|frame|portal)\b/gi, '오류', '외부 자원', 'iframe, object, embed를 쓰지 않아요');
scan(page, 0, /\b(?:src|href|action|poster|data)\s*=\s*["']\s*(?:https?:)?\/\/[^"']+/gi, '오류', '외부 자원', '외부 주소를 쓰지 않아요. 자료는 ./ 상대 경로로');
scan(page, 0, /\b(?:src|href|action)\s*=\s*["']\s*(?:javascript|data|blob|vbscript):/gi, '오류', '링크', 'javascript:, data:, blob: 주소를 쓰지 않아요');
scan(page, 0, /<(?:a|area)\b[^>]*\starget\s*=\s*["']?_blank/gi, '오류', '이동', '새 창 열기 링크를 쓰지 않아요. 출처는 링크 없이 글자로');
scan(page, 0, /<a\b(?:[^>"']|"[^"]*"|'[^']*')*?\sdownload(?=[\s=>/])/gi, '오류', '이동', '바로 저장 링크를 두지 않아요. 인쇄 창의 PDF 저장을 안내');
scan(page, 0, /<form\b[^>]*action\s*=/gi, '오류', '이동', '폼을 다른 주소로 보내지 않아요');

// ----- 통신 차단 울타리 (CSP) -----
{
  const meta = page.match(/<meta\b[^>]*http-equiv\s*=\s*["']Content-Security-Policy["'][^>]*>/i);
  const content = meta ? ((meta[0].match(/\bcontent\s*=\s*"([^"]*)"/i) || meta[0].match(/\bcontent\s*=\s*'([^']*)'/i) || [])[1] || '') : '';
  const dir = name => (content.match(new RegExp(`(?:^|;)\\s*${name}\\s+([^;]*)`, 'i')) || [])[1]?.trim();
  const problems = [];
  if (!meta) problems.push('울타리 줄이 없어요');
  else {
    const connect = dir('connect-src') ?? dir('default-src');
    if (!connect || !/^('none'|'self')$/.test(connect)) problems.push(`connect-src가 'none'이나 'self'가 아니에요 (${connect || '없음'})`);
    if (/'unsafe-eval'/.test(content)) problems.push("'unsafe-eval'을 쓰지 않아요");
    if (/(?:https?:|wss?:|\*)/.test(content)) problems.push('외부 주소나 *를 허용하지 않아요');
    if (!dir('default-src')) problems.push('default-src가 없어요');
  }
  if (problems.length) add(libs.length ? '오류' : '확인', '울타리', file, meta ? lineOf(meta.index) : 0,
    `통신 차단 울타리(CSP): ${problems.join(', ')}. 수업 화면 틀의 <meta http-equiv="Content-Security-Policy"> 줄을 그대로 써요${libs.length ? ' (라이브러리가 있으면 꼭 필요)' : ''}`);
}

// ----- 동아출판 웹 콘텐츠 기술 요건 -----
// 수업 뷰어: 머리 띠, 도구 막대, 로고 열림은 뷰어가 맡는다 (references/lesson.md 1번)
// 실제 태그에서만 찾는다(<style>, <script> 속 주석 예시는 빼고). 줄 번호를 지키려고 빈칸으로 바꾼 사본을 쓴다
const markup = page.replace(/<style\b[\s\S]*?<\/style>|<script\b[\s\S]*?<\/script>/gi, blank);
const noComments = page.replace(/\/\*[\s\S]*?\*\//g, blank);
if (/<[a-z][^>]*\bclass\s*=\s*["'][^"']*\bdc-lesson(?![\w-])/i.test(markup)) {
  scan(markup, 0, /class\s*=\s*["'][^"']*\b(?:dc-topbar|dc-intro|dc-gear|dc-sheet|dc-levels|dc-credit)\b[^"']*["']/gi, '오류', '수업 뷰어',
    '상단바, 단원 표시, 설정 버튼, 로고 열림, 바닥글은 두클래스 수업 뷰어가 맡아요. 콘텐츠에서 빼요');
  scan(markup, 0, /<(?:header|footer)\b/gi, '오류', '수업 뷰어', '머리 띠와 바닥글은 수업 뷰어가 맡아요. <header>, <footer>를 빼요');
  scan(markup, 0, /class\s*=\s*["'][^"']*\bdc-logo\b/gi, '오류', '수업 뷰어', '수업 콘텐츠에는 로고를 넣지 않아요 (references/brand.md 5번)');
  // 수업 화면은 무대 안에서만 넘어간다. 창 전체를 움직이는 코드는 아무 일도 하지 않는다 (references/lesson.md 2번)
  scan(noComments, 0, /\bwindow\.scroll(?:To|By)?\s*\(|\b(?:document\.documentElement|document\.body|document\.scrollingElement)\.scrollTop\s*=/g, '확인', '화면 넘김',
    '수업 화면은 무대(.dc-stage) 안에서만 넘어가요. 창 전체를 움직이는 코드 대신 요소.scrollIntoView({ block: \'nearest\' })를 써요');
}

// 글꼴 파일 이름: 부르는 이름과 실제 파일 이름의 대소문자가 같아야 한다 (대소문자를 가리는 서버에서 글꼴이 안 불러와진다)
for (const m of noComments.matchAll(/url\(\s*["']?(\.?\/?[^"')]+?\.(?:woff2?|ttf|otf))["']?\s*\)/gi)) {
  const rel = m[1].replace(/^\.\//, ''), abs = join(dirname(html), rel), dir = dirname(abs);
  if (!existsSync(dir)) { add('확인', '글꼴 파일', file, page.slice(0, m.index).split('\n').length, `${rel} 폴더가 없어요. assets/fonts/의 글꼴을 이 위치로 복사했는지 봐요`); continue; }
  const names = readdirSync(dir), want = basename(abs);
  if (!names.includes(want)) {
    const near = names.find(n => n.toLowerCase() === want.toLowerCase());
    add(near ? '오류' : '확인', '글꼴 파일', file, noComments.slice(0, m.index).split('\n').length,
      near ? `${rel}를 부르는데 실제 파일은 ${near}예요. 대소문자가 다르면 서버에서 글꼴이 안 불러와져요. 파일 이름을 소문자로 맞춰요`
           : `${rel} 파일이 없어요. assets/fonts/의 글꼴을 복사했는지 봐요`);
  }
}

// R1-3 일반 script만 (type="module"은 파일을 더블클릭해 열면 막힌다)
scan(page, 0, /<script\b[^>]*\btype\s*=\s*["']?module/gi, '오류', '기술 요건', 'type="module"을 쓰지 않아요. 일반 <script>로 (파일을 더블클릭해 열면 막혀요)');
// R5-6 파일 이름: 영문 소문자, 숫자, -, _ (제출 폴더를 줬을 때)
if (statSync(target).isDirectory()) {
  const walk = (dir, rel = '') => {
    for (const name of readdirSync(dir)) {
      const abs = join(dir, name), r = rel ? rel + '/' + name : name;
      if (name.startsWith('.')) continue;
      const stem = statSync(abs).isDirectory() ? name : name.replace(/\.[a-z0-9]+$/i, '');
      if (!/^[a-z0-9_-]+(\.[a-z0-9_-]+)*$/.test(stem) || /[A-Z]/.test(name)) add('오류', '기술 요건', r, 0, '파일, 폴더 이름은 영문 소문자, 숫자, -, _만 써요 (한글, 띄어쓰기, 대문자 안 됨)');
      if (statSync(abs).isDirectory()) walk(abs, r);
    }
  };
  walk(target);
}

// ----- 문서 첫 줄 -----
if (!/^﻿?\s*<!doctype html>/i.test(src)) add('오류', '구조', file, 1, '<!doctype html>이 파일 맨 앞에 와야 해요. 앞에 있는 주석은 <head> 안으로 옮겨요');

// ----- 래퍼 -----
if (!/class\s*=\s*["'][^"']*\bdc-content\b/.test(page)) add('오류', '래퍼', file, 0, '화면 전체를 <div class="dc-content">로 감싸지 않았어요');

// ----- CSS -----
for (const { body, at } of styles) {
  const css = noCssComments(body);
  // !important, position:fixed, z-index 100 초과, 외부 url()은 douclass-submit 점검이 맡는다
  scan(css, at, /@import\b/gi, '오류', '외부 자원', '@import로 CSS를 불러오지 않아요');
  scan(css, at, /url\(\s*["']?\s*data:image/gi, '오류', '외부 자원', 'CSS에 내장 이미지(data:image)를 쓰지 않아요');
  scan(css, at, /url\(\s*["']?\s*(?:data:(?!image)|blob:)/gi, '확인','외부 자원', 'data: 주소예요. 검사기에서 걸릴 수 있어 파일로 두는 편이 안전해요');
  // 선택자 점검: 규칙 머리만 본다
  const flat = css.replace(/@(font-face|keyframes|-webkit-keyframes)[^{]*\{(?:[^{}]*|\{[^{}]*\})*\}/gi, blank).replace(/@(media|supports|container|layer)[^{]*\{/gi, blank);
  for (const m of flat.matchAll(/([^{}@;]+)\{/g)) {
    const sel = m[1].trim();
    if (!sel || /^(from|to|\d+%)/.test(sel)) continue;
    for (const part of sel.split(',').map(s => s.trim())) {
      if (!/^\.dc-content\b/.test(part)) add('오류', '선택자', file, lineOf(at + m.index), `.dc-content로 시작하지 않는 선택자 "${part.slice(0, 40)}"`);
    }
  }
}

// ----- JS -----
for (const { body, at } of scripts) {
  const js = noJsComments(body);
  // 승인 표시 없이 들어온 라이브러리
  if (/[^\n]{3000,}/.test(js)) add('오류', '라이브러리', file, lineOf(at), '아주 긴 한 줄(압축된 코드)이 있어요. 라이브러리는 승인 목록의 파일만 lib-embed.mjs로 넣어요');
  scan(body, at, /@license\b|\bCopyright\s+(?:\(c\)\s*)?\d{4}/gi, '확인', '라이브러리', '라이선스 표시가 있어요. 외부 라이브러리라면 승인 목록의 파일만 lib-embed.mjs로 넣어요');
  // innerHTML·createContextualFragment 등 HTML 문자열, eval·new Function·문자열 타이머, 외부 통신,
  // Worker·SharedWorker·importScripts·import(), window.open·location 이동, cookie, onclick 같은 이벤트 속성·setAttribute('on…')는
  // douclass-submit 점검이 맡는다. 여기에는 그 점검에 없는 것만 남긴다.
  const rules = [
    [/\blocation\.reload\s*\(|\bhistory\.(push|replace)State\b/g, '페이지 주소를 바꾸거나 새로 고치지 않아요'],
    [/\b(window\.)?(parent|top|opener)\s*\.|\bpostMessage\s*\(/g, '부모 페이지에 접근하지 않아요'],
    [/URL\.createObjectURL\s*\(|\.toDataURL\s*\(|\bdownload\s*=|\.download\s*=/g, '이미지, PDF 바로 저장 기능은 두지 않아요. 인쇄 창의 PDF 저장을 안내'],
    [/(?<![\w$.])(?:window\.)?(?:alert|confirm|prompt)\s*\(/g, 'alert, confirm, prompt는 두클래스 창에서 뜨지 않아요. 화면 안 문구(dc-feedback)로 안내'],
    [/\bdocument\.write(?:ln)?\s*\(/g, 'document.write를 쓰지 않아요'],
  ];
  for (const [re, msg] of rules) scan(js, at, re, '오류', 'JS', msg);
  scan(js, at, /\bdocument\.(querySelector(All)?|getElementsBy\w+)\s*\(/g, '확인', 'JS', 'DOM 찾기는 래퍼 요소 안에서 (root.querySelector). getElementById로 래퍼 하나를 잡는 건 괜찮아요');
  scan(js, at, /\b(local|session)Storage\b|\bindexedDB\b/g, '확인', '저장', '저장은 기본으로 하지 않아요. 쓴다면 개인정보 아님, 고유 키, try/catch, 초기화 방법을 적어요');
  scan(js, at, /\bdocument\.(body|documentElement)\b/g, '확인', 'JS', '래퍼 밖(body, html)을 건드리지 않아요');
  scan(js, at, /\bnavigator\.(mediaDevices|geolocation)\b/g, '확인', '권한', '카메라, 마이크, 위치는 https에서 권한을 받아야 하고 개인정보를 남기지 않아요');
}

// ----- 접근성, 모바일 -----
if (!/<meta\b[^>]*name\s*=\s*["']viewport/i.test(page)) add('오류', '접근성', file, 0, 'viewport meta가 없어요');
scan(page, 0, /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/gi, '오류', '접근성', '확대를 막지 않아요');
if (!/<html\b[^>]*\blang\s*=/i.test(page)) add('확인', '접근성', file, 0, '<html lang="ko">를 적어요');
for (const m of page.matchAll(/<img\b[^>]*>/gi)) if (!/\balt\s*=/.test(m[0])) add('오류', '접근성', file, lineOf(m.index), '이미지에 alt가 없어요');
scan(page, 0, /\bdraggable\s*=\s*["']?true|\bdragstart\b|\bpointermove\b/gi, '확인', '접근성', '끌기 동작에는 누르기, 키보드 대안을 함께 둬요');

finish();

function finish() {
  const errors = items.filter(i => i.level === '오류');
  const checks = items.filter(i => i.level !== '오류');
  if (asJson) console.log(JSON.stringify({ errors: errors.length, checks: checks.length, items }, null, 2));
  else {
    console.log(`동아 디자인 규칙 점검: ${target}`);
    console.log(`오류 ${errors.length}개, 직접 확인할 것 ${checks.length}개\n`);
    for (const [t, g] of [['오류', errors], ['직접 확인할 것', checks]]) {
      if (!g.length) continue;
      console.log(`[${t}]`);
      for (const i of g.slice(0, 80)) console.log(`- ${i.rule}: ${i.file}${i.line ? ':' + i.line : ''} ${i.msg}`);
      if (g.length > 80) console.log(`  …외 ${g.length - 80}개`);
      console.log('');
    }
    if (!items.length) console.log('걸린 곳이 없어요.');
    console.log('이 점검은 글자 맞추기라 두클래스 보안 검사기를 대신하지 못해요. 제출 전에 검사기도 돌려 주세요.');
  }
  process.exit(errors.length ? 1 : 0);
}
