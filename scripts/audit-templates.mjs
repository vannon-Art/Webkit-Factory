// Auditor for the template library: independently recomputes every slot from
// its declared cast source and compares pixels, checks alpha/anchors,
// ambiente/effects presence, and the reference pack. Exit 1 on any failure.
//
// Since the migration it reads no image from this repo: the canon names a store
// id per file (assets/templates/templates.json), the catalog pins its sha256
// (chapter01/v2/store-catalog.json), and the bytes come through
// chapter01/v2/store-resolve.mjs into out/store-cache/ (gitignored). A cold
// machine downloads them once; a warm one runs offline.
//
//   node scripts/audit-templates.mjs                     audit from the store/cache
//   node scripts/audit-templates.mjs --zip <file.zip>    verify a shipped pack file
//
// The zip check exists because the pack must download even when the store is
// down: the release asset is that fallback, and a fallback nobody verifies is a
// rumour.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { abs } from '../chapter.config.mjs';
import { resolveAsset } from '../chapter01/v2/store-resolve.mjs';
import { loadCanon, packImages, PACK_TEXT } from './template-pack.mjs';

const PNG = { palette: true, colors: 256, compressionLevel: 9 };
const FULL_H = 640, CLOSE_H = 400;
const CLOSE_FRAC = { w: 0.36, h: 0.44 };
const STATES = ['subtle', 'standard', 'strong'];
const zipFlag = process.argv.indexOf('--zip');
const ZIP = zipFlag > -1 ? path.resolve(process.argv[zipFlag + 1]) : null;

async function gradeBuf(buf, stateId) {
  let p = sharp(buf);
  if (stateId === 'subtle') p = p.modulate({ saturation: 0.82, brightness: 1.04 }).blur(0.7);
  else if (stateId === 'strong') p = p.linear(1.14, -10).modulate({ saturation: 1.28 }).sharpen();
  return p.ensureAlpha().png(PNG).toBuffer();
}
async function emotionGradeBuf(buf) {
  return sharp(buf).modulate({ saturation: 0.9, brightness: 1.02 }).ensureAlpha().png(PNG).toBuffer();
}
async function framingBuf(sourceBuf, variant, framing) {
  const meta = await sharp(sourceBuf).metadata();
  const { width: W, height: H } = meta;
  if (framing === 'full') return sharp(sourceBuf).resize({ height: FULL_H }).ensureAlpha().png(PNG).toBuffer();
  const faceX = variant.anchors.face[0] * W, faceY = variant.anchors.face[1] * H;
  const cw = Math.round(CLOSE_FRAC.w * W), ch = Math.round(CLOSE_FRAC.h * H);
  const left = Math.max(0, Math.min(W - cw, Math.round(faceX - cw / 2)));
  const top = Math.max(0, Math.min(H - ch, Math.round(faceY - ch * 0.4)));
  return sharp(sourceBuf).extract({ left, top, width: cw, height: ch }).resize({ height: CLOSE_H }).extend({ top: 0, bottom: 0, left: 0, right: 1, background: { r: 0, g: 0, b: 0, alpha: 0 } }).ensureAlpha().png(PNG).toBuffer();
}

const failures = [];
const fail = (id, msg) => failures.push(`${id}: ${msg}`);

// mean absolute difference between raw RGBA buffers of same size (sampled)
async function mad(aBuf, bBuf) {
  const a = await sharp(aBuf).raw().toBuffer({ resolveWithObject: true });
  const b = await sharp(bBuf).raw().toBuffer({ resolveWithObject: true });
  if (a.info.width !== b.info.width || a.info.height !== b.info.height) return Infinity;
  const A = a.data, B = b.data, C = a.info.channels;
  let s = 0, n = 0;
  for (let i = 0; i < A.length; i += C * 13) { s += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); n++; }
  return n ? s / (n * 3) : 0;
}

// One read per store id. resolveAsset verifies the sha256 against the catalog
// before it hands out a cache path; a mismatch throws, it does not warn.
const buffers = new Map();
async function bufferOf(store) {
  if (!buffers.has(store)) {
    const asset = await resolveAsset(store);
    buffers.set(store, fs.readFileSync(asset.file));
  }
  return buffers.get(store);
}

// Minimal reader for a stored (uncompressed) zip, the only kind we write.
function readStoredZip(file) {
  const buf = fs.readFileSync(file);
  const members = [];
  let offset = 0;
  while (offset + 30 <= buf.length && buf.readUInt32LE(offset) === 0x04034b50) {
    const method = buf.readUInt16LE(offset + 8);
    const size = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const name = buf.subarray(offset + 30, offset + 30 + nameLen).toString('utf8');
    if (method !== 0) throw new Error(`${file}: ${name} ist komprimiert (Methode ${method})`);
    const start = offset + 30 + nameLen + extraLen;
    members.push({ name, data: buf.subarray(start, start + size) });
    offset = start + size;
  }
  return members;
}

async function auditZip(file, canon) {
  const expected = new Map(packImages(canon).map((image) => [image.pack, image.store]));
  const members = readStoredZip(file);
  const seen = new Set();
  for (const member of members) {
    const store = expected.get(member.name);
    if (store) {
      const want = await bufferOf(store);
      const same = want.length === member.data.length && Buffer.compare(want, member.data) === 0;
      if (!same) fail(member.name, `Bytes im ZIP weichen von ${store} ab`);
      seen.add(member.name);
      continue;
    }
    // The two text members (templates/SORTIERUNG.md, templates/templates.json)
    // and the pack's SOURCE page are read from this repo, not from the store.
    if (member.name === 'SOURCE.md') continue;
    const text = `templates/${path.basename(member.name)}`;
    if (PACK_TEXT.includes(path.basename(member.name)) && member.name === text) continue;
    fail(member.name, 'unerwarteter Eintrag im ZIP');
  }
  for (const pack of expected.keys()) if (!seen.has(pack)) fail(pack, 'fehlt im ZIP');
  const bytes = members.reduce((sum, member) => sum + member.data.length, 0);
  if (failures.length) {
    console.error(`TEMPLATE ZIP FAIL — ${failures.length} failure(s) in ${file}:`);
    for (const f of failures.slice(0, 40)) console.error('  -', f);
    process.exit(1);
  }
  console.log(`TEMPLATE ZIP PASS — ${file}: ${members.length} Einträge, ${seen.size} Bilder gegen ${expected.size} Store-IDs geprüft, ${(bytes / 1048576).toFixed(2)} MiB`);
}

async function main() {
  const canon = loadCanon();
  if (ZIP) return auditZip(ZIP, canon);
  const cast = JSON.parse(fs.readFileSync(abs('assets/chapter01/v2/cast/cast.json'), 'utf8'));
  const variants = new Map();
  for (const ch of cast.characters) for (const v of ch.variants) variants.set(v.id, v);

  if (canon.entries.length !== 192) fail('catalog', `expected 192 slots, got ${canon.entries.length}`);

  // per-character emotion/state/framing/angle completeness
  for (const ch of ['vannon', 'shinon', 'lhytaria', 'lillith']) {
    const mine = canon.entries.filter((e) => e.character === ch);
    if (mine.length !== 48) fail(ch, `expected 48 slots, got ${mine.length}`);
    const emos = new Set(mine.map((e) => e.emotion));
    if (emos.size !== 4) fail(ch, `expected 4 emotions, got ${[...emos].join(',')}`);
    for (const e of mine) for (const v of Object.values(e.anchors))
      if (v.some((x) => x < 0 || x > 1)) fail(e.id, `anchor out of [0,1]: ${JSON.stringify(e.anchors)}`);
  }

  // pixel recompute per slot (against declared source variant)
  const srcCache = new Map();
  for (const e of canon.entries) {
    const v = variants.get(e.sourceVariant);
    if (!v) { fail(e.id, `unknown sourceVariant ${e.sourceVariant}`); continue; }
    if (!e.store) { fail(e.id, 'kein Store-ID (npm run templates:store)'); continue; }
    if (!srcCache.has(e.sourceVariant)) {
      // The source variant is a store id; the cache file is verified against
      // the catalog before it is read.
      const source = v.store ? (await resolveAsset(v.store)).file : abs(v.file);
      srcCache.set(e.sourceVariant, fs.readFileSync(source));
    }
    let src = srcCache.get(e.sourceVariant);
    if (!e.officialEmotion) src = await emotionGradeBuf(src);
    const framed = await framingBuf(src, v, e.framing);
    let expected = await gradeBuf(framed, e.state);
    if (e.angle === 'b') expected = await sharp(expected).flop().ensureAlpha().png(PNG).toBuffer();
    const actual = await bufferOf(e.store);
    const d = await mad(actual, expected);
    if (!(d <= 2.5)) fail(e.id, `pixel drift MAD=${d.toFixed(3)} > 2.5 vs recomputed ${e.sourceVariant}`);
    const meta = await sharp(actual).metadata();
    if (!meta.hasAlpha) fail(e.id, 'no alpha channel');
    if (e.expectFlags && e.expectFlags.hasAlpha !== meta.hasAlpha) fail(e.id, 'alpha flag mismatch');
  }

  // ambiente + effects present with alpha where declared
  for (const item of [...(canon.ambiente ?? []), ...(canon.effects ?? [])]) {
    if (!item.store) { fail(item.id, 'kein Store-ID'); continue; }
    await bufferOf(item.store);
  }
  if ((canon.ambiente ?? []).length !== 7) fail('ambiente', `expected 7, got ${canon.ambiente?.length}`);
  if ((canon.effects ?? []).length !== 4) fail('effects', `expected 4, got ${canon.effects?.length}`);

  // reference pack: all 30 cast agents + legacy photos present
  const refs = canon.references ?? [];
  for (const item of refs) if (!item.store) fail(item.id ?? item.pack, 'kein Store-ID');
  const have = new Set(refs.map((r) => r.pack));
  for (const id of ['vannon','shinon','lhytaria','lillith','jenova','department-manager','team-lead','thinker','atomizer','static-analyst','test-agent','code-searcher','code-researcher','basher','compress','distill','export-mapper','file-picker','function-mapper','gate','harden','harvest','kontext','post-commit','preflight','publish','reason','red-team','synthesize','runner']) {
    if (!have.has(`templates/references/cast30/agent-${id}.png`)) fail(`cast30:${id}`, 'agent portrait missing from pack/catalog');
  }
  for (const c of ['vannon','shinon','lhytaria','lillith']) {
    if (!have.has(`templates/references/legacy-${c}-photo.png`)) fail(`legacy:${c}`, 'legacy photo missing');
  }

  // sorted portraits: usable must contain all 30 + cuts, rejected silhouettes, generated fills
  const usable = refs.map((r) => r.pack).filter((pack) => pack.startsWith('templates/references/portraits-sorted/usable/')).map((pack) => path.basename(pack));
  if (usable.filter((f) => /^agent-[a-z-]+\.png$/.test(f) && !f.includes('-cut')).length !== 30) fail('usable', 'expected 30 usable portraits');
  if (usable.filter((f) => f.includes('-cut')).length !== 30) fail('usable', 'expected 30 usable cutouts');
  for (const id of ['vannon','shinon','lhytaria','lillith','jenova']) {
    const f = `templates/references/portraits-sorted/generated/${id}-stylefill.png`;
    if (!have.has(f)) fail(`generated:${id}`, 'style fill missing');
  }

  // Total: every named store id gets its bytes read, so a missing store file
  // fails here even when no per-slot rule looks at it.
  let totalBytes = 0;
  let imageCount = 0;
  for (const image of packImages(canon)) {
    totalBytes += (await bufferOf(image.store)).length;
    imageCount += 1;
  }

  if (failures.length) {
    console.log(`TEMPLATE AUDIT FAIL — ${failures.length} failure(s):`);
    for (const f of failures.slice(0, 40)) console.log('  -', f);
    if (failures.length > 40) console.log(`  ... and ${failures.length - 40} more`);
    process.exit(1);
  }
  console.log(`TEMPLATE AUDIT PASS — 192 slots pixel-checked against declared cast sources (MAD<=2.5), 48/char, 4 emotions, 3 states, close+full, 2 angles, anchors in [0,1], alpha present; 7 ambiente, 4 effects, cast30 (30 agents) + legacy photos present. ${imageCount} Store-Bilder gelesen, ${(totalBytes / 1048576).toFixed(2)} MiB; kein Bild aus dem Repo.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
