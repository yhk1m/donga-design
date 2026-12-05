#!/usr/bin/env node
// 승인된 라이브러리를 index.html에 넣는다 (references/libraries.md)
// 쓰는 법: node lib-embed.mjs <라이브러리 id> <index.html>
//   index.html 안의 <!-- dc-lib: three --> 자리를 승인 파일 그대로 담은 <script>로 바꾼다.
//   자리 표시가 없으면 </head> 바로 앞에 넣는다.
//   파일 앞뒤에 지문 표시를 붙인다. rules-check.mjs가 이 표시 사이의 글자로 지문을 다시 재서 승인 목록과 맞춰 본다.
//   이미 넣은 같은 라이브러리가 있으면 새 승인 파일로 바꾼다.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VENDOR = join(SKILL, 'assets', 'vendor');
const [id, html] = process.argv.slice(2);
if (!id || !html || !existsSync(html)) {
  console.error('쓰는 법: node lib-embed.mjs <라이브러리 id> <index.html>');
  process.exit(2);
}
const list = JSON.parse(readFileSync(join(VENDOR, 'approved.json'), 'utf8')).libraries;
const lib = list.filter(l => l.id === id).sort((a, b) => a.version.localeCompare(b.version, 'en', { numeric: true })).pop();
if (!lib) {
  console.error(`승인 목록에 "${id}"가 없어요. 목록: ${list.map(l => l.id).join(', ') || '(비어 있음)'}`);
  process.exit(1);
}
const code = readFileSync(join(VENDOR, lib.file), 'utf8');
const hash = createHash('sha256').update(code, 'utf8').digest('hex');
if (hash !== lib.sha256) {
  console.error('승인 파일의 지문이 승인 목록과 달라요. 파일이 바뀌었어요. lib-check.mjs --verify로 확인하세요.');
  process.exit(1);
}
const block = `<script>/*! dc-lib ${lib.id}@${lib.version} sha256:${hash} */\n${code}/*! /dc-lib */</script>`;
let src = readFileSync(html, 'utf8');
const old = new RegExp(`<script>\\/\\*! dc-lib ${id}@[^\\n]*\\n[\\s\\S]*?\\/\\*! \\/dc-lib \\*\\/<\\/script>`);
const slot = new RegExp(`<!--\\s*dc-lib:\\s*${id}\\s*-->`);
if (old.test(src)) src = src.replace(old, () => block);
else if (slot.test(src)) src = src.replace(slot, () => block);
else if (/<\/head>/i.test(src)) src = src.replace(/<\/head>/i, m => block + '\n' + m);
else { console.error('넣을 자리(<!-- dc-lib: ' + id + ' --> 또는 </head>)를 찾지 못했어요.'); process.exit(1); }
writeFileSync(html, src);
console.log(`${lib.title} ${lib.version}을 넣었어요. 콘텐츠 스크립트에서 ${lib.global}.이름으로 써요.`);
console.log(`필요한 울타리(CSP): ${lib.needsCsp}`);
console.log(`라이선스 문서 assets/vendor/${dirname(lib.file)}/${lib.license}를 제출 폴더 assets/에 함께 넣어요.`);
