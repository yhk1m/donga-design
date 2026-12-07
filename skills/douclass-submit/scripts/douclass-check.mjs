#!/usr/bin/env node
// 두클래스 탑재 점검 (담당자 검사기와 같은 규칙). 코드를 읽기만 하고 실행하지 않는다.
// 쓰는 법: node douclass-check.mjs <제출 폴더> [--json]
// 하는 일: 1) 제출 폴더 구조와 파일 형식  2) index.html 규칙 검사  3) 연결한 파일이 폴더에 있는지
// 끝 코드: 고칠 것이 하나라도 있으면 1, 없으면 0
// 규칙 원본은 demo 저장소 src/checker/ 이며 rules.mjs는 그 생성물이다. 이 파일에 규칙을 직접 넣지 않는다.

import { existsSync, openSync, readSync, closeSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { rules, checkPackage, checkLinkedFiles } from "./rules.mjs";

/** 폴더 안 모든 파일을 { path(상대, /), head(앞 16바이트), abs } 로 모은다 */
export function collectFolder(root) {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const abs = join(dir, name);
      if (statSync(abs).isDirectory()) walk(abs);
      else files.push({ path: relative(root, abs).replace(/\\/g, "/"), head: readHead(abs), abs });
    }
  };
  walk(root);
  return files;
}

function readHead(abs) {
  const fd = openSync(abs, "r");
  const buf = Buffer.alloc(16);
  const n = readSync(fd, buf, 0, 16, 0);
  closeSync(fd);
  return new Uint8Array(buf.subarray(0, n));
}

/** 제출 폴더 전체 점검 결과: blocked(탑재 불가/위반), notices(직접 확인할 것) */
export function checkFolder(root) {
  const files = collectFolder(root);
  const blocked = checkPackage(files).map((i) => ({ group: "제출 구조", where: i.path, msg: i.reason }));
  const notices = [];
  const index = files.find((f) => f.path === "index.html");
  if (index) {
    const html = readFileSync(index.abs, "utf8");
    for (const rule of rules) {
      const matches = rule.check(html);
      if (matches.length) {
        blocked.push(...matches.map((m) => ({ group: rule.label, where: "index.html", msg: m, fix: rule.aiRequest })));
        continue;
      }
      const notice = rule.safeNotice?.(html);
      if (notice) notices.push({ group: rule.label, items: notice.items });
    }
    const paths = files.map((f) => f.path);
    blocked.push(...checkLinkedFiles(html, paths).map((i) => ({ group: "연결 파일", where: i.path, msg: i.reason })));
  }
  return { files, blocked, notices };
}

function print(target, { blocked, notices }) {
  console.log(`두클래스 탑재 점검: ${target}`);
  console.log(`고칠 것 ${blocked.length}개, 직접 확인할 것 ${notices.length}개\n`);
  for (const b of blocked.slice(0, 100)) {
    console.log(`- [${b.group}] ${b.where}: ${b.msg}`);
    if (b.fix) console.log(`  고치는 방법: ${b.fix}`);
  }
  if (blocked.length > 100) console.log(`  …외 ${blocked.length - 100}개`);
  for (const n of notices) console.log(`\n[직접 확인] ${n.group}: 연결된 파일이 의도한 것인지 확인\n  ${n.items.join("\n  ")}`);
  if (!blocked.length) console.log("고칠 것이 없습니다. 담당자 검사기에서도 같은 규칙으로 확인합니다.");
}

function main() {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("--"));
  if (!target || !existsSync(target) || !statSync(target).isDirectory()) {
    console.error("쓰는 법: node douclass-check.mjs <제출 폴더> [--json]");
    process.exit(2);
  }
  const result = checkFolder(target);
  if (args.includes("--json")) console.log(JSON.stringify({ blocked: result.blocked, notices: result.notices }, null, 2));
  else print(target, result);
  process.exit(result.blocked.length ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
