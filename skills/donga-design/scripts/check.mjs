#!/usr/bin/env node
// © 2026 양정고등학교 지리교사 김용현 (bgnlkim@gmail.com)
// 동아 디자인 화면 점검 (.dc-content 래퍼 다크 모드 포함)
// 쓰는 법: node check.mjs <화면.html> [--widths 390,820,1180 | --widths 1280x596,640x596] [--json]
//          수업 콘텐츠(.dc-lesson)는 두클래스 수업 뷰어의 콘텐츠 칸 크기에서, 밝은 화면만 본다.
// 하는 일: 헤드리스 Chrome으로 화면을 열어 라이트와 다크, 휴대폰 폭과 데스크톱 폭에서
//          글자 대비, 12px 미만 글자, 순수 검정, 이모지, 가운데 점과 긴 대시,
//          터치 영역, 채운 강조색 버튼 수, 가로 넘침(넘친 요소), viewport, 100vh,
//          휴대폰 입력 칸 글자, 아이콘만 있는 메뉴, 태블릿 글줄 폭을 찾는다.
// 필요한 것: Node 18 이상, Chrome 또는 Chromium (CHROME_PATH 환경 변수로 지정 가능)
// 끝 코드: 오류가 하나라도 있으면 1, 없으면 0

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const target = args.find(a => !a.startsWith('--'));
if (!target || !existsSync(target)) {
  console.error('쓰는 법: node check.mjs <화면.html> [--widths 390,820,1180 | --widths 1280x596,640x596] [--json]');
  process.exit(2);
}
const wi = args.indexOf('--widths');
// 수업 콘텐츠 판별: <style>, <script>, 주석 속 예시는 빼고 실제 태그에서만 찾는다
const isLesson = /<[a-z][^>]*\bclass\s*=\s*["'][^"']*\bdc-lesson(?![\w-])/i.test(readFileSync(target, 'utf8').replace(/<!--[\s\S]*?-->|<style\b[\s\S]*?<\/style>|<script\b[\s\S]*?<\/script>/gi, ''));
// 수업 뷰어 콘텐츠 칸: 머리 띠 60 + 도구 막대 64를 뺀 크기. 전자칠판, 기준 1280 x 720, 최소 1024 x 576, 분할뷰 절반 둘
const viewerSizes = '1920x956,1280x596,1024x452,960x956,640x596';
const sizes = (wi >= 0 ? args[wi + 1] : isLesson ? viewerSizes : '390,820,1180').split(',').map(t => {
  const [w, h] = t.split('x').map(Number);
  // 높이를 안 주면 폭에 맞는 기기 높이: 휴대폰 844, 태블릿 세로 1180, 태블릿 가로 820
  return { w, h: h || (w < 744 ? 844 : w < 1024 ? 1180 : w <= 1200 ? 820 : 900) };
}).filter(x => x.w);
const widths = sizes.map(x => x.w);
const asJson = args.includes('--json');

function findChrome() {
  const cands = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return cands.find(p => existsSync(p));
}
const chrome = findChrome();
if (!chrome) {
  console.error('Chrome을 찾지 못했어요. CHROME_PATH 환경 변수에 Chrome 실행 파일 경로를 넣어 주세요.');
  process.exit(2);
}

// 윈도우에서 한글이 든 경로는 Chrome 옵션에서 문제가 될 수 있어 공용 폴더를 쓴다
const base = process.platform === 'win32' && process.env.PUBLIC ? process.env.PUBLIC : tmpdir();
const work = mkdtempSync(join(base, 'donga-check-'));
const targetUrl = pathToFileURL(resolve(target)).href;
const inpage = readFileSync(join(here, 'inpage-check.js'), 'utf8');

function runner(mode) {
  return `<!doctype html><html><head><meta charset="utf-8"></head><body>
<pre id="out">대기</pre>
<script>${inpage}</script>
<script>
const sizes = ${JSON.stringify(sizes)};
const widths = sizes.map(x => x.w);
const isLesson = ${JSON.stringify(isLesson)};
const mode = ${JSON.stringify(mode)};
const results = [];
function one(i) {
  if (i >= sizes.length) { document.getElementById('out').textContent = 'RESULT:' + JSON.stringify(results); return; }
  const f = document.createElement('iframe');
  const w = sizes[i].w, h = sizes[i].h;
  f.style.cssText = 'border:0;height:' + h + 'px;width:' + w + 'px';
  f.onload = () => {
    // 점검 준비: 전환 효과를 멈춘다(화면 밖 iframe은 전환이 멈춰 옛 색이 남는다)
    try {
      const d = f.contentDocument, st = d.createElement('style');
      st.textContent = '.dc-content *, .dc-content *::before, .dc-content *::after { transition: none !important; }';
      d.head.appendChild(st);
    } catch (e) {}
    try { if (mode === 'dark') { const d = f.contentDocument; d.documentElement.setAttribute('data-theme', 'dark'); d.querySelectorAll('.dc-content').forEach(n => n.setAttribute('data-theme', 'dark')); } } catch (e) {}
    setTimeout(() => {
      const tag = isLesson ? w + 'x' + h : w;
      try { results.push(...window.__dongaCheck(f.contentDocument, mode, w).map(r => ({ ...r, width: tag }))); }
      catch (e) { results.push({ level: '확인', rule: '점검 실패', mode, width: tag, where: '', msg: String(e) }); }
      // 수업 뷰어 칸: 뷰어가 맡는 것을 다시 만들지 않았는지, 주요 버튼이 칸 안에 보이는지
      if (isLesson) try {
        const d = f.contentDocument;
        const dup = d.querySelector('.dc-topbar, .dc-intro, .dc-gear, .dc-credit, .dc-content header, .dc-content footer');
        if (dup) results.push({ level: '오류', rule: '수업 뷰어와 겹침', mode, width: tag, where: (dup.className && String(dup.className)) || dup.tagName.toLowerCase(), msg: '상단바, 바닥글, 설정 버튼, 로고 열림은 수업 뷰어가 맡아요. 콘텐츠에서 빼 주세요 (references/lesson.md 1번)' });
        d.querySelectorAll('.dc-content *').forEach(el => {
          const cs = d.defaultView.getComputedStyle(el);
          if ((cs.position === 'sticky' || cs.position === 'fixed') && cs.bottom !== 'auto' && el.getBoundingClientRect().height > 0)
            results.push({ level: '오류', rule: '아래에 붙는 막대', mode, width: tag, where: el.className ? '.' + String(el.className).split(' ')[0] : el.tagName.toLowerCase(), msg: '칸 아래에 붙인 막대와 버튼은 뷰어 도구 막대와 겹쳐 보여요. 문제 패널 안으로 옮겨 주세요' });
        });
        const pb = d.querySelector('.dc-btn--primary');
        if (pb && w >= 1024) { const r = pb.getBoundingClientRect(); if (r.bottom > h + 1 || r.right > w + 1) results.push({ level: '확인', rule: '주요 버튼이 칸 밖', mode, width: tag, where: '.dc-btn--primary', msg: '첫 화면에서 주요 버튼이 칸 아래로 밀려 있어요. 문제 패널을 짧게 하거나 낮은 칸 규칙을 확인해 주세요' }); }
        // 전자칠판 칸: 가장 작은 글자가 칠판 기준(칸 높이의 2.6%, 1080 높이에서 28px)보다 작으면 알린다. zoom 배율까지 셈한다 (references/board.md)
        if (w >= 900 && h >= 850 && w >= h) {
          let small = 0, min = 99, at = ''; const floor = Math.max(20, h * 0.026) - 1;
          d.querySelectorAll('.dc-content *').forEach(el => {
            if (el.closest('svg') || el.closest('.dc-cover') || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;   // svg 글자는 viewBox 배율이라 따로 본다. 홈 화면(.dc-cover)은 1280 x 720 캔버스째 커진다
            const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
            const cs = d.defaultView.getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) return;
            const px = parseFloat(cs.fontSize) * (el.currentCSSZoom || 1);
            if (px < floor) { small++; if (px < min) { min = px; at = el.getAttribute('class') ? '.' + el.getAttribute('class').split(' ')[0] : el.tagName.toLowerCase(); } }
          });
          if (small) results.push({ level: '확인', rule: '칠판 글자가 작음', mode, width: tag, where: at, msg: '전자칠판 칸에서 칠판 기준(' + Math.round(floor + 1) + 'px)보다 작은 글자가 ' + small + '곳 있어요(가장 작은 것 ' + Math.round(min) + 'px). 칠판 글자 토큰을 쓰거나, 기존 콘텐츠면 data-dc-fit 배율을 확인해 주세요' });
        }
      } catch (e) {}
      f.remove(); one(i + 1);
    }, 1500);
  };
  f.src = ${JSON.stringify(targetUrl)};
  document.body.appendChild(f);
}
one(0);
</script></body></html>`;
}

const all = [];
try {
  for (const mode of isLesson ? ['light'] : ['light', 'dark']) {
    const page = join(work, `run-${mode}.html`);
    writeFileSync(page, runner(mode));
    const dom = execFileSync(chrome, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
      `--user-data-dir=${join(work, 'profile-' + mode)}`,
      `--blink-settings=preferredColorScheme=${mode === 'dark' ? 0 : 1}`,
      `--window-size=${Math.max(1400, ...sizes.map(x => x.w + 40))},${Math.max(1000, ...sizes.map(x => x.h + 80))}`, '--virtual-time-budget=15000', '--dump-dom',
      pathToFileURL(page).href,
    ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
    const m = dom.match(/RESULT:(\[[\s\S]*?\])<\/pre>/);
    if (!m) throw new Error('점검 결과를 받지 못했어요 (' + mode + ')');
    const txt = m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    all.push(...JSON.parse(txt));
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

// 같은 문제가 여러 폭과 모드에서 반복되면 하나로 묶는다
const seen = new Map();
for (const r of all) {
  const key = r.level + r.rule + r.where + r.msg;
  const tag = `${r.mode === 'dark' ? '다크' : '라이트'} ${r.width}`;
  if (seen.has(key)) { const it = seen.get(key); it.count++; if (!it.at.includes(tag)) it.at.push(tag); }
  else seen.set(key, { ...r, at: [tag], count: 1 });
}
const list = [...seen.values()];
const errors = list.filter(r => r.level === '오류');
const checks = list.filter(r => r.level !== '오류');

if (asJson) {
  console.log(JSON.stringify({ errors: errors.length, checks: checks.length, items: list }, null, 2));
} else {
  console.log(`동아 디자인 점검: ${target}`);
  console.log(`오류 ${errors.length}개, 직접 확인할 것 ${checks.length}개\n`);
  for (const [title, group] of [['오류', errors], ['직접 확인할 것', checks]]) {
    if (!group.length) continue;
    console.log(`[${title}]`);
    for (const r of group.slice(0, 60)) console.log(`- ${r.rule}: ${r.where ? r.where + ' ' : ''}${r.msg} (${r.at.join(', ')}${r.count > r.at.length ? `, ${Math.round(r.count / r.at.length)}곳` : ''})`);
    if (group.length > 60) console.log(`  …외 ${group.length - 60}개`);
    console.log('');
  }
  if (!list.length) console.log('걸린 곳이 없어요.');
}
process.exit(errors.length ? 1 : 0);
