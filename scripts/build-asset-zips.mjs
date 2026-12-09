// Build the two open asset packs shipped with every release:
//
//   assets-templates.zip        assets/templates/** (192-slot matrix,
//                               ambiente, effects, reference pack) +
//                               SOURCE page (license + provenance)
//
//   assets-cast-production.zip  cast/cutouts + cast.json + contact sheet,
//                               assets/portraits, assets/visual-assets,
//                               assets/fonts (with OFL texts) + SOURCE.
//
// One ZIP per collection, deterministic: store method (no compression
// variance), entries sorted by path, fixed timestamps, fixed external
// attributes — same input tree, byte-identical zip. No external zip
// dependency: a minimal writer (CRC32 + local/central headers).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, abs } from '../chapter.config.mjs';

// ---- CRC32 (IEEE table, lazily built) ------------------------------------
let crcTable = null;
function crc32(buf) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// Fixed stamp: 2026-12-09 00:00:00 (DOS date/time) — no clock dependence.
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (12 << 5) | 9;
const VERSION = 20;
const EXTERNAL_ATTRS = (0o100644 << 16) >>> 0;

function zipStore(entries) {
  const parts = [];
  const central = [];
  let offset = 0;
  const push = (buf) => { parts.push(buf); offset += buf.length; };
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(VERSION, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 flag
    local.writeUInt16LE(0, 8); // store
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    const headerOffset = offset;
    push(local); push(nameBuf); push(data);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(VERSION, 4);
    cen.writeUInt16LE(VERSION, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(0, 10);
    cen.writeUInt16LE(DOS_TIME, 12);
    cen.writeUInt16LE(DOS_DATE, 14);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(data.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt32LE(EXTERNAL_ATTRS, 38);
    cen.writeUInt32LE(headerOffset, 42);
    central.push(cen); central.push(nameBuf);
  }
  const centralStart = offset;
  for (const c of central) push(c);
  const centralSize = offset - centralStart;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(centralStart, 16);
  end.writeUInt16LE(0, 20);
  push(end);
  return Buffer.concat(parts);
}

function walk(dirAbs, arcPrefix, out) {
  if (!fs.existsSync(dirAbs)) return;
  const entries = fs.readdirSync(dirAbs, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const absPath = path.join(dirAbs, entry.name);
    const arc = `${arcPrefix}/${entry.name}`;
    if (entry.isDirectory()) walk(absPath, arc, out);
    else if (entry.isFile()) out.push({ name: arc, data: fs.readFileSync(absPath) });
  }
}

const SOURCE_TEMPLATES = `# Templates — open asset pack

192-slot template matrix (characters), 7 ambiente plates, 4 effect
plates and the shared 30-cast reference pack. Source of truth:
assets/templates/ in the Webkit Factory repo; provenance and the two
Vannon variants are documented in SORTIERUNG.md.

License: assets are free to use and redistribute with attribution to
the Webkit Factory / Agent Factory project. Fonts under their OFL
texts (see the cast pack, assets/fonts). Generated images carry no
guarantee beyond the generating service's terms; see LICENSE.md.
`;

const SOURCE_CAST = `# Cast & production assets — open asset pack

The frozen 4x3 cast matrix (12 cutouts + cast.json), portraits,
visual-asset catalog and fonts with their OFL license texts.
Source: assets/chapter01/v2/cast/, assets/portraits/,
assets/visual-assets/, assets/fonts/ in the Webkit Factory repo.

License: assets are free to use and redistribute with attribution to
the Webkit Factory / Agent Factory project. Fonts: SIL Open Font
License 1.1 (texts included). Generated images carry no guarantee
beyond the generating service's terms; see LICENSE.md.
`;

export function assetPacks() {
  const templates = [];
  walk(abs('assets/templates'), 'templates', templates);
  const cast = [];
  walk(abs('assets/chapter01/v2/cast'), 'cast', cast);
  walk(abs('assets/portraits'), 'portraits', cast);
  walk(abs('assets/visual-assets'), 'visual-assets', cast);
  walk(abs('assets/fonts'), 'fonts', cast);
  const byName = (a, b) => a.name.localeCompare(b.name);
  templates.push({ name: 'SOURCE.md', data: Buffer.from(SOURCE_TEMPLATES, 'utf8') });
  cast.push({ name: 'SOURCE.md', data: Buffer.from(SOURCE_CAST, 'utf8') });
  templates.sort(byName);
  cast.sort(byName);
  return [
    { file: 'assets-templates.zip', entries: templates, rawBytes: templates.reduce((n, e) => n + e.data.length, 0) },
    { file: 'assets-cast-production.zip', entries: cast, rawBytes: cast.reduce((n, e) => n + e.data.length, 0) },
  ];
}

export function writeAssetPacks(dirAbs) {
  fs.mkdirSync(dirAbs, { recursive: true });
  const written = [];
  for (const pack of assetPacks()) {
    const target = path.join(dirAbs, pack.file);
    fs.writeFileSync(target, zipStore(pack.entries));
    written.push({ file: pack.file, path: target, entries: pack.entries.length, rawBytes: pack.rawBytes, bytes: fs.statSync(target).size });
  }
  return written;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] || path.join(ROOT, 'dist', 'assets');
  for (const w of writeAssetPacks(dir)) {
    console.log(`${w.file}: ${w.entries} entries, ${(w.rawBytes / 1024).toFixed(0)} KiB raw → ${(w.bytes / 1024).toFixed(0)} KiB zip`);
  }
}
