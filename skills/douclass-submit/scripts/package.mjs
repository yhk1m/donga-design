#!/usr/bin/env node
// 두클래스 제출용 zip 만들기. 점검(douclass-check.mjs)을 통과한 폴더만 묶는다.
// 쓰는 법: node package.mjs <제출 폴더> [--force]
// 하는 일: .git, __MACOSX, .DS_Store 같은 숨김·시스템 파일은 자동으로 빼고, 나머지 문제가 하나라도 있으면 zip을 만들지 않는다.
//          (필요한 파일을 몰래 빼면 콘텐츠가 깨지므로, 숨김·시스템 파일 말고는 자동으로 빼지 않는다)
// 결과: 제출 폴더 옆에 <폴더 이름>-douclass.zip. 같은 이름 파일이 있으면 --force 없이는 덮어쓰지 않는다.
// zip은 압축 없이(저장 방식) 만든다. 이미지·영상·폰트는 이미 압축된 형식이라 크기 차이가 거의 없다.

import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { checkFolder } from "./douclass-check.mjs";

const AUTO_EXCLUDE = "[제출 금지]";

function main() {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("--"));
  if (!target || !existsSync(target) || !statSync(target).isDirectory()) {
    console.error("쓰는 법: node package.mjs <제출 폴더> [--force]");
    process.exit(2);
  }
  const root = resolve(target);
  const { files, blocked } = checkFolder(root);
  const remaining = blocked.filter((b) => !b.msg.startsWith(AUTO_EXCLUDE));
  if (remaining.length) {
    console.error(`zip을 만들지 않았습니다. 고칠 것 ${remaining.length}개가 남아 있습니다. 먼저 douclass-check.mjs로 확인하고 고치세요.`);
    for (const b of remaining.slice(0, 20)) console.error(`- [${b.group}] ${b.where}: ${b.msg}`);
    process.exit(1);
  }
  const excluded = blocked.map((b) => b.where);
  const isExcluded = (p) => excluded.some((e) => p === e || (e.endsWith("/") && p.startsWith(e)));
  const entries = files.filter((f) => !isExcluded(f.path));

  const out = join(dirname(root), `${basename(root)}-douclass.zip`);
  if (existsSync(out) && !args.includes("--force")) {
    console.error(`이미 있는 파일입니다: ${out}\n덮어쓰려면 --force를 붙이세요.`);
    process.exit(1);
  }
  writeFileSync(out, buildZip(entries.map((f) => ({ name: f.path, data: readFileSync(f.abs) }))));
  console.log(`제출용 zip을 만들었습니다: ${out}`);
  console.log(`넣은 파일 ${entries.length}개, 자동으로 뺀 항목 ${excluded.length}개`);
  for (const e of excluded) console.log(`  뺌: ${e}`);
}

// ----- zip (저장 방식) -----
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** [{ name, data(Buffer) }] → zip Buffer. 파일 이름은 UTF-8로 표시(한글 이름이 깨지지 않게). demo의 스킬 zip 만들기에서도 쓴다 */
export function buildZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, "utf8");
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // 필요한 버전
    local.writeUInt16LE(0x0800, 6); // UTF-8 이름
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, data);
    centrals.push(central, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const centralSize = centrals.reduce((s, b) => s + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

// 직접 실행할 때만 zip을 만든다 (다른 스크립트가 buildZip만 가져다 쓸 때는 실행 안 함)
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
