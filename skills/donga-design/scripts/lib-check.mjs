#!/usr/bin/env node
// 라이브러리 점검과 승인 (references/libraries.md)
//
// 쓰는 법
//   node lib-check.mjs <요리법.json>             점검만 하고 보고서를 보여 준다
//   node lib-check.mjs <요리법.json> --approve   점검을 통과하면 assets/vendor/에 넣고 승인 목록에 올린다
//   node lib-check.mjs <요리법.json> --verify    승인된 파일을 다시 만들어 지문(SHA-256)이 같은지 확인한다
//   node lib-check.mjs --compare <내 파일> <패키지>@<버전> <패키지 안 경로>
//                                                 이미 만든 콘텐츠의 라이브러리 파일이 공식 원본과 같은지 본다
//
// 하는 일 (네 겹 중 ①~③. ④ 통신 차단 울타리는 rules-check.mjs가 콘텐츠에서 확인한다)
//   ① 공식 원본: npm 공식 저장소에서 받아 무결성 값(sha512)과 서명(npm audit signatures)을 확인한다.
//      묶은 파일은 요리법(패키지, 버전, 묶는 도구 버전, 진입 코드)으로 누구나 똑같이 다시 만들 수 있다(--verify).
//   ② 알려진 취약점: OSV(api.osv.dev)와 npm audit(GitHub 보안 권고)에 그 버전을 조회한다.
//   ③ 위험 기능: 두클래스 검사기와 같은 규칙(douclass-submit/scripts/rules.mjs)과 추가 규칙으로 파일을 훑는다.
//   + 라이선스: MIT, BSD, Apache-2.0, ISC만 통과.
//
// 네트워크가 필요하다(npm 저장소, api.osv.dev). 보내는 것은 패키지 이름과 버전뿐이다.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(HERE, '..');
const VENDOR = join(SKILL, 'assets', 'vendor');
const APPROVED = join(VENDOR, 'approved.json');
const LICENSES_OK = ['MIT', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'ISC', '0BSD'];

const sha256 = buf => createHash('sha256').update(buf).digest('hex');
const today = () => new Date().toISOString().slice(0, 10);
const log = (...a) => console.log(...a);

// ---------- 공통: 임시 폴더에 공식 패키지 받기 ----------
function installOfficial(pkgs) {
  const work = mkdtempSync(join(tmpdir(), 'dc-lib-'));
  writeFileSync(join(work, 'package.json'), JSON.stringify({ name: 'dc-lib-work', private: true }));
  // --ignore-scripts: 설치 중 패키지 안의 스크립트를 실행하지 않는다
  execFileSync('npm', ['install', '--ignore-scripts', '--no-fund', '--no-audit', '--save-exact', ...pkgs], { cwd: work, stdio: 'pipe' });
  return work;
}

async function registryIntegrity(name, version) {
  const r = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2f')}/${version}`);
  if (!r.ok) throw new Error(`npm 저장소에서 ${name}@${version}을 찾지 못했어요 (${r.status})`);
  const j = await r.json();
  return { integrity: j.dist?.integrity, tarball: j.dist?.tarball, license: j.license };
}

function lockIntegrity(work, name) {
  const lock = JSON.parse(readFileSync(join(work, 'package-lock.json'), 'utf8'));
  const e = lock.packages?.[`node_modules/${name}`];
  return { integrity: e?.integrity, resolved: e?.resolved };
}

function auditSignatures(work) {
  try {
    const out = execFileSync('npm', ['audit', 'signatures'], { cwd: work, stdio: 'pipe' }).toString();
    return { ok: true, text: out.trim() };
  } catch (e) {
    return { ok: false, text: (e.stdout?.toString() || '') + (e.stderr?.toString() || '') };
  }
}

async function osv(name, version) {
  const r = await fetch('https://api.osv.dev/v1/query', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ version, package: { name, ecosystem: 'npm' } }),
  });
  if (!r.ok) throw new Error(`OSV 조회 실패 (${r.status})`);
  const j = await r.json();
  return (j.vulns || []).map(v => ({ id: v.id, summary: v.summary || '', aliases: v.aliases || [] }));
}

function npmAudit(work) {
  let out;
  try { out = execFileSync('npm', ['audit', '--json', '--omit=dev'], { cwd: work, stdio: 'pipe' }).toString(); }
  catch (e) { out = e.stdout?.toString() || '{}'; }
  try {
    const j = JSON.parse(out);
    return Object.entries(j.vulnerabilities || {}).map(([k, v]) => ({ id: k, severity: v.severity }));
  } catch { return [{ id: 'npm audit 결과를 읽지 못함', severity: 'unknown' }]; }
}

// ---------- ③ 위험 기능 ----------
async function riskyScan(code) {
  const found = [];
  // 두클래스 검사기와 같은 규칙
  const rulesPath = resolve(SKILL, '..', 'douclass-submit', 'scripts', 'rules.mjs');
  if (existsSync(rulesPath)) {
    const { rules } = await import(pathToFileURL(rulesPath).href);
    for (const rule of rules) {
      const hits = rule.check(`<script>${code}</script>`).filter(h => h !== '<script> 태그 발견');
      const css = /셀렉터|CSS/.test(rule.label);
      for (const h of hits) found.push({ by: '두클래스 검사기 규칙', rule: rule.label, hit: String(h).slice(0, 160), falseHit: css });
    }
  } else found.push({ by: '안내', rule: 'douclass-submit 규칙 파일 없음', hit: rulesPath });
  // 추가 규칙: 밖으로 내보내거나 화면을 바꿔치기할 수 있는 기능
  const extra = [
    [/\bnew\s+RTCPeerConnection\b/g, 'RTCPeerConnection 직접 통신'],
    [/\bnavigator\.(?:clipboard|credentials|geolocation|mediaDevices)\b/g, '클립보드, 계정, 위치, 카메라 접근'],
    [/\bdocument\.write\s*\(/g, 'document.write'],
    [/\.(?:inner|outer)HTML\s*=(?!=)|insertAdjacentHTML\s*\(/g, 'HTML 문자열 넣기'],
    [/\bWebAssembly\.(?:instantiate|compile)\b/g, 'WebAssembly 실행'],
    [/<\/script/gi, '</script 글자 (한 파일에 넣으면 스크립트가 끊김)'],
  ];
  for (const [re, label] of extra) {
    const m = code.match(re);
    if (m) found.push({ by: '추가 규칙', rule: label, hit: `${m.length}곳` });
  }
  return found;
}

function licenseOk(id) {
  if (!id) return false;
  return id.replace(/[()]/g, '').split(/\s+OR\s+/i).some(x => LICENSES_OK.includes(x.trim()));
}

// ---------- 요리법으로 만들기 ----------
async function build(recipe, work) {
  const req = createRequire(join(work, 'package.json'));
  const esbuild = req('esbuild');
  const r = await esbuild.build({
    stdin: { contents: recipe.entry, resolveDir: work, sourcefile: 'dc-entry.js', loader: 'js' },
    bundle: true, format: 'iife', globalName: recipe.global, minify: true,
    target: recipe.target || 'es2020', legalComments: 'inline', charset: 'utf8',
    write: false, logLevel: 'silent', platform: 'browser',
  });
  return Buffer.from(r.outputFiles[0].contents);
}

function readApproved() {
  return existsSync(APPROVED) ? JSON.parse(readFileSync(APPROVED, 'utf8')) : { note: '', libraries: [] };
}

// ---------- 보고서 ----------
function report(r) {
  const L = [];
  const mark = b => (b ? '통과' : '**걸림**');
  L.push(`# ${r.title} 점검 기록`, '');
  L.push(`- 라이브러리: \`${r.package}@${r.version}\` (묶는 도구 \`${r.builder}\`)`);
  L.push(`- 점검일: ${r.date}`);
  L.push(`- 파일: \`${r.file}\` (${(r.size / 1024).toFixed(0)} KB)`);
  L.push(`- SHA-256: \`${r.sha256}\``, '');
  L.push('| 겹 | 확인한 것 | 결과 |', '|---|---|---|');
  L.push(`| ① 공식 원본 | npm 저장소 무결성 값과 설치한 파일이 같은가 | ${mark(r.integrityOk)} |`);
  L.push(`| ① 공식 원본 | npm 서명 확인 (npm audit signatures) | ${mark(r.signatures.ok)} |`);
  L.push(`| ② 취약점 | OSV 조회 | ${r.osv.length ? `**${r.osv.length}건**` : '0건'} |`);
  L.push(`| ② 취약점 | npm audit (GitHub 보안 권고) | ${r.audit.length ? `**${r.audit.length}건**` : '0건'} |`);
  L.push(`| 라이선스 | ${r.license} | ${mark(r.licenseOk)} |`);
  L.push(`| ③ 위험 기능 | 두클래스 검사기 규칙 + 추가 규칙 | ${r.risky.filter(x => !x.falseHit).length}건, 잘못 잡힌 것 ${r.risky.filter(x => x.falseHit).length}건 (아래) |`, '');
  if (r.osv.length) { L.push('## 취약점 (OSV)', ''); for (const v of r.osv) L.push(`- ${v.id} ${v.aliases.join(', ')}: ${v.summary}`); L.push(''); }
  if (r.audit.length) { L.push('## 취약점 (npm audit)', ''); for (const v of r.audit) L.push(`- ${v.id}: ${v.severity}`); L.push(''); }
  if (r.risky.length) {
    L.push('## 위험 기능으로 잡힌 것', '');
    L.push('라이브러리 안에 들어 있는 기능이라 콘텐츠가 쓰지 않으면 실행되지 않는다. 쓰더라도 ④ 통신 차단 울타리(CSP)가 있으면 외부로 나가지 못한다. 두클래스 검사기는 이 글자를 찾아 실패로 처리하므로, 승인 파일의 지문을 검사기에서 통과로 처리해 달라는 요청이 필요하다(`references/libraries.md` 5번).', '');
    const real = r.risky.filter(x => !x.falseHit), fake = r.risky.filter(x => x.falseHit);
    for (const x of real) L.push(`- [${x.by}] ${x.rule}: \`${x.hit.replace(/`/g, "'")}\``);
    if (fake.length) {
      L.push('', `**잘못 잡힌 것 ${fake.length}건:** 검사기의 CSS 규칙(태그 셀렉터, * 셀렉터)이 압축된 JS 글자(\`a {\`, \`*[Symbol.iterator]() {\`)를 CSS로 읽은 것이다. 위험 기능이 아니다. 예: \`${fake[0].hit.replace(/`/g, "'")}\``);
    }
    L.push('');
  }
  L.push('## 다시 만들기 (누구나 같은 지문이 나오는지 확인)', '', '```', `node scripts/lib-check.mjs assets/vendor/recipes/${r.id}.json --verify`, '```', '');
  L.push('진입 코드:', '', '```js', r.entry.trim(), '```', '');
  return L.join('\n');
}

// ---------- 실행 ----------
async function runRecipe(recipePath, mode) {
  const recipe = JSON.parse(readFileSync(recipePath, 'utf8'));
  const builder = recipe.builder || { package: 'esbuild', version: '0.28.2' };
  log(`점검: ${recipe.package}@${recipe.version} (${recipe.id})`);
  const work = installOfficial([`${recipe.package}@${recipe.version}`, `${builder.package}@${builder.version}`]);
  try {
    const reg = await registryIntegrity(recipe.package, recipe.version);
    const lock = lockIntegrity(work, recipe.package);
    const integrityOk = !!reg.integrity && reg.integrity === lock.integrity;
    const signatures = auditSignatures(work);
    const pkgJson = JSON.parse(readFileSync(join(work, 'node_modules', recipe.package, 'package.json'), 'utf8'));
    const license = pkgJson.license || reg.license || '(없음)';
    const [osvList, audit] = [await osv(recipe.package, recipe.version), npmAudit(work)];
    const out = await build(recipe, work);
    const code = out.toString('utf8');
    const risky = await riskyScan(code);
    const dir = `${recipe.id}-${recipe.version}`;
    const fileName = `${recipe.id}.dc.min.js`;
    const r = {
      id: recipe.id, title: recipe.title, package: recipe.package, version: recipe.version,
      builder: `${builder.package}@${builder.version}`, date: today(), file: `${dir}/${fileName}`,
      size: out.length, sha256: sha256(out), integrityOk, signatures, license, licenseOk: licenseOk(license),
      osv: osvList, audit, risky, entry: recipe.entry,
    };
    const blockers = [];
    if (!integrityOk) blockers.push('공식 무결성 값과 다름');
    if (!signatures.ok) blockers.push('npm 서명 확인 실패');
    if (osvList.length || audit.length) blockers.push('알려진 취약점 있음');
    if (!r.licenseOk) blockers.push(`허용하지 않는 라이선스(${license})`);
    if (risky.some(x => /<\/script/.test(x.rule))) blockers.push('</script 글자');

    if (mode === 'verify') {
      const a = readApproved().libraries.find(l => l.id === recipe.id && l.version === recipe.version);
      if (!a) { log('승인 목록에 없어요.'); process.exit(1); }
      const disk = sha256(readFileSync(join(VENDOR, a.file)));
      log(`승인 목록 지문  ${a.sha256}\n저장된 파일     ${disk}\n다시 만든 파일  ${r.sha256}`);
      const same = a.sha256 === disk && disk === r.sha256;
      log(same ? '세 지문이 모두 같아요. 저장소의 파일은 공식 원본으로 만든 그대로예요.' : '지문이 달라요. 파일이 바뀌었거나 요리법이 달라졌어요.');
      process.exit(same ? 0 : 1);
    }

    const md = report(r);
    log('\n' + md);
    if (blockers.length) { log(`승인할 수 없어요: ${blockers.join(', ')}`); process.exit(1); }
    if (mode === 'approve') {
      const to = join(VENDOR, dir);
      mkdirSync(to, { recursive: true });
      writeFileSync(join(to, fileName), out);
      const licSrc = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'].map(f => join(work, 'node_modules', recipe.package, f)).find(existsSync);
      if (licSrc) copyFileSync(licSrc, join(to, `license-${recipe.id}.txt`));
      writeFileSync(join(to, 'review.md'), md);
      const list = readApproved();
      list.note = '승인된 라이브러리. 파일을 고치지 말 것. 바꿀 때는 요리법을 고치고 lib-check.mjs --approve로 다시 만든다.';
      list.libraries = list.libraries.filter(l => !(l.id === r.id && l.version === r.version));
      list.libraries.push({
        id: r.id, title: r.title, version: r.version, package: r.package, builder: r.builder,
        file: r.file, license: `license-${recipe.id}.txt`, licenseId: license, global: recipe.global,
        sha256: r.sha256, size: r.size, reviewed: r.date,
        checks: { integrity: integrityOk, signatures: signatures.ok, osv: osvList.length, audit: audit.length, risky: risky.filter(x => !x.falseHit).map(x => x.hit.slice(0, 80)), falseHits: risky.filter(x => x.falseHit).length },
        needsCsp: recipe.needsCsp || "connect-src 'none'", use: recipe.use || '',
      });
      writeFileSync(APPROVED, JSON.stringify(list, null, 2) + '\n');
      log(`승인했어요: assets/vendor/${r.file}`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

async function runCompare(local, spec, inner) {
  const at = spec.lastIndexOf('@');
  const name = spec.slice(0, at), version = spec.slice(at + 1);
  const work = installOfficial([`${name}@${version}`]);
  try {
    const reg = await registryIntegrity(name, version);
    const integrityOk = reg.integrity === lockIntegrity(work, name).integrity;
    const officialPath = join(work, 'node_modules', name, inner);
    if (!existsSync(officialPath)) { log(`공식 패키지 안에 ${inner}가 없어요.`); process.exit(1); }
    const a = sha256(readFileSync(local)), b = sha256(readFileSync(officialPath));
    const vulns = await osv(name, version);
    log(`비교: ${basename(local)}  ↔  ${name}@${version}/${inner}`);
    log(`공식 무결성 값 확인: ${integrityOk ? '통과' : '걸림'}`);
    log(`내 파일   ${a}\n공식 원본 ${b}`);
    log(a === b ? '같아요. 공식 원본을 고치지 않고 그대로 쓰고 있어요.' : '달라요. 공식 원본이 아니거나 고친 파일이에요.');
    log(`알려진 취약점(OSV): ${vulns.length ? vulns.map(v => `${v.id} ${v.summary}`).join(' / ') : '0건'}`);
    const risky = await riskyScan(readFileSync(local, 'utf8'));
    log(`두클래스 검사기에 걸리는 글자: ${risky.length ? risky.map(x => x.hit).join(' / ') : '없음'}`);
    process.exit(a === b && !vulns.length ? 0 : 1);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
try {
  if (args[0] === '--compare' && args.length >= 4) await runCompare(args[1], args[2], args[3]);
  else if (args[0] && existsSync(args[0])) await runRecipe(args[0], args.includes('--approve') ? 'approve' : args.includes('--verify') ? 'verify' : 'check');
  else {
    console.error('쓰는 법: node lib-check.mjs <요리법.json> [--approve|--verify]\n        node lib-check.mjs --compare <내 파일> <패키지>@<버전> <패키지 안 경로>');
    process.exit(2);
  }
} catch (e) {
  console.error('점검하지 못했어요:', e.message);
  process.exit(2);
}
