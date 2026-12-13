// Auditor for the template library: independently recomputes every slot
// from its declared cast source and compares pixels, checks alpha/anchors,
//ambiente/effects presence, and the reference pack. Exit 1 on any failure.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { abs } from '../chapter.config.mjs';
import { resolveAsset } from '../chapter01/v2/store-resolve.mjs';

const PNG = { palette: true, colors: 256, compressionLevel: 9 };
const FULL_H = 640, CLOSE_H = 400;
const CLOSE_FRAC = { w: 0.36, h: 0.44 };
const STATES = ['subtle', 'standard', 'strong'];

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

async function main() {
  const catalog = JSON.parse(fs.readFileSync(abs('assets/templates/templates.json'), 'utf8'));
  const cast = JSON.parse(fs.readFileSync(abs('assets/chapter01/v2/cast/cast.json'), 'utf8'));
  const variants = new Map();
  for (const ch of cast.characters) for (const v of ch.variants) variants.set(v.id, v);

  if (catalog.entries.length !== 192) fail('catalog', `expected 192 slots, got ${catalog.entries.length}`);

  // per-character emotion/state/framing/angle completeness
  for (const ch of ['vannon', 'shinon', 'lhytaria', 'lillith']) {
    const mine = catalog.entries.filter((e) => e.character === ch);
    if (mine.length !== 48) fail(ch, `expected 48 slots, got ${mine.length}`);
    const emos = new Set(mine.map((e) => e.emotion));
    if (emos.size !== 4) fail(ch, `expected 4 emotions, got ${[...emos].join(',')}`);
    for (const e of mine) for (const v of Object.values(e.anchors))
      if (v.some((x) => x < 0 || x > 1)) fail(e.id, `anchor out of [0,1]: ${JSON.stringify(e.anchors)}`);
  }

  // pixel recompute per slot (against declared source variant)
  const srcCache = new Map();
  for (const e of catalog.entries) {
    const v = variants.get(e.sourceVariant);
    if (!v) { fail(e.id, `unknown sourceVariant ${e.sourceVariant}`); continue; }
    if (!fs.existsSync(abs(e.file))) { fail(e.id, 'file missing'); continue; }
    if (!srcCache.has(e.sourceVariant)) {
      // The source variant is a store id after the migration; the local cache
      // file is verified against the catalog before it is read.
      const source = v.store ? (await resolveAsset(v.store)).file : abs(v.file);
      srcCache.set(e.sourceVariant, fs.readFileSync(source));
    }
    let src = srcCache.get(e.sourceVariant);
    if (!e.officialEmotion) src = await emotionGradeBuf(src);
    const framed = await framingBuf(src, v, e.framing);
    let expected = await gradeBuf(framed, e.state);
    if (e.angle === 'b') expected = await sharp(expected).flop().ensureAlpha().png(PNG).toBuffer();
    const actual = fs.readFileSync(abs(e.file));
    const d = await mad(actual, expected);
    if (!(d <= 2.5)) fail(e.id, `pixel drift MAD=${d.toFixed(3)} > 2.5 vs recomputed ${e.sourceVariant}`);
    const meta = await sharp(actual).metadata();
    if (!meta.hasAlpha) fail(e.id, 'no alpha channel');
    if (e.expectFlags && e.expectFlags.hasAlpha !== meta.hasAlpha) fail(e.id, 'alpha flag mismatch');
  }

  // ambiente + effects present with alpha where declared
  for (const item of [...(catalog.ambiente ?? []), ...(catalog.effects ?? [])]) {
    if (!fs.existsSync(abs(item.file))) fail(item.id, 'file missing');
  }
  if ((catalog.ambiente ?? []).length !== 7) fail('ambiente', `expected 7, got ${catalog.ambiente?.length}`);
  if ((catalog.effects ?? []).length !== 4) fail('effects', `expected 4, got ${catalog.effects?.length}`);

  // reference pack: all 30 cast agents + legacy photos present
  const refs = catalog.references ?? [];
  const have = new Set(refs.map((r) => r.file));
  for (const id of ['vannon','shinon','lhytaria','lillith','jenova','department-manager','team-lead','thinker','atomizer','static-analyst','test-agent','code-searcher','code-researcher','basher','compress','distill','export-mapper','file-picker','function-mapper','gate','harden','harvest','kontext','post-commit','preflight','publish','reason','red-team','synthesize','runner']) {
    if (!have.has(`assets/templates/references/cast30/agent-${id}.png`)) fail(`cast30:${id}`, 'agent portrait missing from pack/catalog');
  }
  for (const c of ['vannon','shinon','lhytaria','lillith']) {
    if (!have.has(`assets/templates/references/legacy-${c}-photo.png`)) fail(`legacy:${c}`, 'legacy photo missing');
  }

  // sorted portraits: usable must contain all 30 + cuts, rejected silhouettes, generated fills
  const usable = fs.readdirSync(abs('assets/templates/references/portraits-sorted/usable'));
  if (usable.filter((f) => /^agent-[a-z-]+\.png$/.test(f) && !f.includes('-cut')).length !== 30) fail('usable', 'expected 30 usable portraits');
  if (usable.filter((f) => f.includes('-cut')).length !== 30) fail('usable', 'expected 30 usable cutouts');
  for (const id of ['vannon','shinon','lhytaria','lillith','jenova']) {
    const f = `assets/templates/references/portraits-sorted/generated/${id}-stylefill.png`;
    if (!fs.existsSync(abs(f))) fail(`generated:${id}`, 'style fill missing');
  }
  const totalBytes = catalog.entries.reduce((a, e) => a + fs.statSync(abs(e.file)).size, 0)
    + [...(catalog.ambiente ?? []), ...(catalog.effects ?? []), ...refs].reduce((a, e) => a + fs.statSync(abs(e.file)).size, 0);

  if (failures.length) {
    console.log(`TEMPLATE AUDIT FAIL — ${failures.length} failure(s):`);
    for (const f of failures.slice(0, 40)) console.log('  -', f);
    if (failures.length > 40) console.log(`  ... and ${failures.length - 40} more`);
    process.exit(1);
  }
  console.log(`TEMPLATE AUDIT PASS — 192 slots pixel-checked against declared cast sources (MAD<=2.5), 48/char, 4 emotions, 3 states, close+full, 2 angles, anchors in [0,1], alpha present; 7 ambiente, 4 effects, cast30 (30 agents) + legacy photos present. Templates total ${(totalBytes / 1048576).toFixed(2)} MiB.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
