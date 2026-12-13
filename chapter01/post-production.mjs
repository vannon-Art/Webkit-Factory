// Post-production polish. Reads an existing render manifest and writes a
// separate, deterministic finish pass; source pages are never modified.
//
// Usage:
//   node chapter01/post-production.mjs --out out/chapter01 --pdf --contact
//   node chapter01/post-production.mjs --all --pdf --contact
//   node chapter01/post-production.mjs --out out/chapter01 --check
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { hashString, mulberry32 } from './v2/random.mjs';
import { CHAPTER } from '../chapter.config.mjs';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const POST_VERSION = '1.0.0';
export const POST_FORMAT = 'agent-factory.post-production/1';

export const DEFAULT_SETTINGS = Object.freeze({
  grade: {
    contrast: 1.035,
    saturation: 1.06,
    brightness: 1.01,
    blackLift: -2,
  },
  sharpen: {
    sigma: 0.65,
    m1: 0.5,
    m2: 1.6,
  },
  vignette: 0.12,
  grain: 0.035,
  jpeg: {
    quality: 94,
    chromaSubsampling: '4:4:4',
  },
});

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function assertNumber(settings, key, min, max) {
  const value = settings[key];
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`post-production: ${key} muss zwischen ${min} und ${max} liegen`);
  }
}

export function normalizeSettings(overrides = {}) {
  const settings = {
    ...DEFAULT_SETTINGS,
    ...overrides,
    grade: { ...DEFAULT_SETTINGS.grade, ...(overrides.grade || {}) },
    sharpen: { ...DEFAULT_SETTINGS.sharpen, ...(overrides.sharpen || {}) },
    jpeg: { ...DEFAULT_SETTINGS.jpeg, ...(overrides.jpeg || {}) },
  };
  assertNumber(settings.grade, 'contrast', 1, 1.15);
  assertNumber(settings.grade, 'saturation', 0.9, 1.2);
  assertNumber(settings.grade, 'brightness', 0.95, 1.05);
  assertNumber(settings.grade, 'blackLift', -8, 8);
  assertNumber(settings.sharpen, 'sigma', 0, 2);
  assertNumber(settings.sharpen, 'm1', 0, 2);
  assertNumber(settings.sharpen, 'm2', 0, 3);
  assertNumber(settings, 'vignette', 0, 0.35);
  assertNumber(settings, 'grain', 0, 0.12);
  assertNumber(settings.jpeg, 'quality', 80, 100);
  if (!['4:4:4', '4:2:2', '4:2:0'].includes(settings.jpeg.chromaSubsampling)) {
    throw new Error('post-production: jpeg.chromaSubsampling muss 4:4:4, 4:2:2 oder 4:2:0 sein');
  }
  return settings;
}

export const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
export const sha256File = (file) => sha256(fs.readFileSync(file));

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function rel(from, to) {
  return path.relative(from, to).split(path.sep).join('/');
}

function vignetteSvg(width, height, strength) {
  const opacity = clamp(strength, 0, 0.35);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <radialGradient id="v" cx="50%" cy="45%" r="78%">
        <stop offset="52%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="${opacity}"/>
      </radialGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#v)"/>
  </svg>`);
}

async function grainLayer(width, height, seed, strength) {
  if (strength <= 0) return null;
  const gw = Math.max(1, Math.round(width / 2));
  const gh = Math.max(1, Math.round(height / 2));
  const data = Buffer.alloc(gw * gh * 4);
  const rng = mulberry32(hashString(seed));
  const maxAlpha = Math.round(255 * strength);
  for (let i = 0; i < gw * gh; i += 1) {
    const value = 112 + Math.floor(rng() * 32);
    data[i * 4] = value;
    data[i * 4 + 1] = value;
    data[i * 4 + 2] = value;
    data[i * 4 + 3] = Math.floor(rng() * (maxAlpha + 1));
  }
  return sharp(data, { raw: { width: gw, height: gh, channels: 4 } })
    .resize(width, height, { kernel: 'nearest' })
    .png()
    .toBuffer();
}

// Applies the finish pass to an encoded image buffer. The seed is stable for a
// source hash, so re-running the same input produces the same polish.
export async function applyPolish(input, { pageId = 'page', sourceHash = null, settings: overrides = {} } = {}) {
  const settings = normalizeSettings(overrides);
  const source = Buffer.isBuffer(input) ? input : Buffer.from(input);
  const meta = await sharp(source).metadata();
  if (!meta.width || !meta.height) throw new Error('post-production: Bild ohne Dimensionen');
  const seed = `post-production:${pageId}:${sourceHash || sha256(source)}`;

  let image = sharp(source)
    .modulate({
      saturation: settings.grade.saturation,
      brightness: settings.grade.brightness,
    })
    .linear(
      settings.grade.contrast,
      128 * (1 - settings.grade.contrast) + settings.grade.blackLift,
    );

  if (settings.sharpen.sigma > 0) {
    image = image.sharpen({
      sigma: settings.sharpen.sigma,
      m1: settings.sharpen.m1,
      m2: settings.sharpen.m2,
    });
  }

  const layers = [];
  if (settings.vignette > 0) {
    layers.push({ input: vignetteSvg(meta.width, meta.height, settings.vignette), blend: 'over' });
  }
  const grain = await grainLayer(meta.width, meta.height, seed, settings.grain);
  if (grain) layers.push({ input: grain, blend: 'overlay' });
  if (layers.length) image = image.composite(layers);

  const buffer = await image
    .toColourspace('srgb')
    .jpeg({
      quality: settings.jpeg.quality,
      chromaSubsampling: settings.jpeg.chromaSubsampling,
      mozjpeg: true,
    })
    .toBuffer();
  return { buffer, width: meta.width, height: meta.height, seed, settings };
}

export async function compareImages(before, after) {
  const a = await sharp(before).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const b = await sharp(after).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (a.info.width !== b.info.width || a.info.height !== b.info.height || a.info.channels !== b.info.channels) {
    throw new Error('post-production: Vergleichsbilder haben unterschiedliche Dimensionen');
  }
  const pixels = a.info.width * a.info.height;
  let sum = 0;
  let maxDelta = 0;
  let changed = 0;
  for (let i = 0; i < pixels; i += 1) {
    let pixelMax = 0;
    for (let c = 0; c < a.info.channels; c += 1) {
      const delta = Math.abs(a.data[i * a.info.channels + c] - b.data[i * b.info.channels + c]);
      sum += delta;
      if (delta > pixelMax) pixelMax = delta;
    }
    if (pixelMax > 2) changed += 1;
    if (pixelMax > maxDelta) maxDelta = pixelMax;
  }
  return {
    width: a.info.width,
    height: a.info.height,
    meanAbsDiff: Math.round((sum / (pixels * a.info.channels)) * 1000) / 1000,
    maxDelta,
    changedPixels: changed,
    changedRatio: Math.round((changed / pixels) * 10000) / 10000,
  };
}

function validatePagePath(outDir, file, pageId) {
  const abs = path.resolve(outDir, file);
  const relative = path.relative(outDir, abs);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`post-production: ${pageId} zeigt aus dem Quellverzeichnis: ${file}`);
  }
  return abs;
}

function loadTarget(outDir) {
  const manifestPath = path.join(outDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) throw new Error(`post-production: Manifest fehlt: ${manifestPath}`);
  const manifest = readJson(manifestPath);
  if (!Array.isArray(manifest.pages) || !manifest.pages.length) {
    throw new Error(`post-production: Manifest ohne Seiten: ${manifestPath}`);
  }
  const pages = manifest.pages.map((page, index) => {
    if (!page.file) throw new Error(`post-production: Seite ${index + 1} ohne file`);
    const source = validatePagePath(outDir, page.file, page.id || page.file);
    return { ...page, source, sourceRel: rel(outDir, source) };
  });
  return { manifest, manifestPath, pages };
}

// A PDF carries two dates (created, modified). pdf-lib fills them from the wall
// clock, so two builds of the same bytes produced two different PDF files and
// any hash in a doc was a lie. The release timestamp comes from the config;
// SOURCE_DATE_EPOCH overrides it, the same rule the reports follow.
async function buildPdf(postDir, outDir, manifest, pageResults) {
  const epoch = process.env.SOURCE_DATE_EPOCH;
  const releaseDate = new Date(/^\d+$/.test(epoch || '') ? Number(epoch) * 1000 : CHAPTER.generatedAt);
  const pdf = await PDFDocument.create();
  const title = manifest.title ? `Agent Factory — ${manifest.title} (Post-Production)` : 'Agent Factory — Post-Production';
  pdf.setTitle(title);
  pdf.setSubject('Deterministischer Post-Production-Finish');
  pdf.setAuthor('Vannon / vannon-Art');
  pdf.setCreator('chapter01/post-production.mjs');
  pdf.setProducer('Agent Factory Post-Production');
  pdf.setCreationDate(releaseDate);
  pdf.setModificationDate(releaseDate);
  for (const page of pageResults) {
    const abs = path.join(postDir, page.output);
    const jpg = await pdf.embedJpg(fs.readFileSync(abs));
    const width = 540;
    const height = Math.round((page.height / page.width) * width * 100) / 100;
    const pdfPage = pdf.addPage([width, height]);
    pdfPage.drawImage(jpg, { x: 0, y: 0, width, height });
  }
  const pdfPath = path.join(postDir, `${path.basename(outDir)}-post.pdf`);
  fs.writeFileSync(pdfPath, await pdf.save());
  return pdfPath;
}

async function buildContactSheet(postDir, outDir, pageResults) {
  const cols = 3;
  const cellW = 360;
  const cellH = 300;
  const gap = 18;
  const pad = 24;
  const header = 42;
  const rows = Math.ceil(pageResults.length / cols);
  const width = pad * 2 + cols * cellW + (cols - 1) * gap;
  const height = pad * 2 + header + rows * cellH + (rows - 1) * gap;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#080d15';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#f4efe3';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('POST-PRODUCTION / BEFORE → AFTER', pad, pad + 20);
  for (const [index, page] of pageResults.entries()) {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = pad + col * (cellW + gap);
    const y = pad + header + row * (cellH + gap);
    const thumbW = 162;
    const thumbH = 226;
    const before = await sharp(path.join(outDir, page.source)).resize({ width: thumbW, height: thumbH, fit: 'contain', background: '#05080f' }).jpeg({ quality: 86 }).toBuffer();
    const after = await sharp(path.join(postDir, page.output)).resize({ width: thumbW, height: thumbH, fit: 'contain', background: '#05080f' }).jpeg({ quality: 86 }).toBuffer();
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, y, cellW, cellH);
    ctx.drawImage(await loadImage(before), x + 8, y + 28, thumbW, thumbH);
    ctx.drawImage(await loadImage(after), x + 178, y + 28, thumbW, thumbH);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '13px monospace';
    ctx.fillText(`${page.id} · BEFORE`, x + 8, y + 19);
    ctx.fillStyle = '#ff9d2e';
    ctx.fillText('AFTER', x + 178, y + 19);
    ctx.fillStyle = 'rgba(244,239,227,0.68)';
    ctx.font = '11px monospace';
    ctx.fillText(`${page.width}×${page.height} · Δ ${page.meanAbsDiff}`, x + 8, y + 274);
  }
  const out = path.join(postDir, 'contact-sheet.jpg');
  fs.writeFileSync(out, canvas.toBuffer('image/jpeg', 90));
  return out;
}

export async function processTarget(outDir, { only = null, pdf = false, contact = false, log = console.log } = {}) {
  const target = loadTarget(outDir);
  const selected = only ? target.pages.filter((page) => only.includes(page.id)) : target.pages;
  if (!selected.length) throw new Error(`post-production: keine Seiten für ${only.join(', ')} gefunden`);
  const postDir = path.join(outDir, 'post');
  const outPagesDir = path.join(postDir, 'pages');
  fs.mkdirSync(outPagesDir, { recursive: true });

  const sourceBefore = new Map(selected.map((page) => [page.id, sha256File(page.source)]));
  const pageResults = [];
  const started = Date.now();

  for (const [index, page] of selected.entries()) {
    const sourceBuffer = fs.readFileSync(page.source);
    const result = await applyPolish(sourceBuffer, {
      pageId: page.id || page.file,
      sourceHash: sourceBefore.get(page.id),
    });
    const outputRel = `pages/${path.basename(page.file)}`;
    const output = path.join(postDir, outputRel);
    fs.writeFileSync(output, result.buffer);
    const afterSourceHash = sha256File(page.source);
    if (afterSourceHash !== sourceBefore.get(page.id)) {
      throw new Error(`post-production: Quelle wurde während des Laufs verändert: ${page.sourceRel}`);
    }
    const outputHash = sha256(result.buffer);
    const metrics = await compareImages(sourceBuffer, result.buffer);
    const outputMeta = await sharp(output).metadata();
    pageResults.push({
      id: page.id,
      index: page.index || index + 1,
      source: page.sourceRel,
      output: outputRel,
      sourceHash: sourceBefore.get(page.id),
      outputHash,
      width: outputMeta.width,
      height: outputMeta.height,
      sourceWidth: result.width,
      sourceHeight: result.height,
      bytes: result.buffer.length,
      meanAbsDiff: metrics.meanAbsDiff,
      maxDelta: metrics.maxDelta,
      changedPixels: metrics.changedPixels,
      changedRatio: metrics.changedRatio,
    });
    log(`polished ${page.id} ${outputMeta.width}x${outputMeta.height} Δ${metrics.meanAbsDiff}`);
  }

  const sourceAfter = new Map(selected.map((page) => [page.id, sha256File(page.source)]));
  const sourceUnchanged = selected.every((page) => sourceAfter.get(page.id) === sourceBefore.get(page.id));
  const dimensionsPreserved = pageResults.every((page) => page.width === page.sourceWidth && page.height === page.sourceHeight);
  const allChanged = pageResults.every((page) => page.changedPixels > 0 && page.meanAbsDiff > 0);
  const summary = {
    total: pageResults.length,
    changed: pageResults.filter((page) => page.changedPixels > 0).length,
    unchanged: pageResults.filter((page) => page.changedPixels === 0).length,
    sourceUnchanged,
    dimensionsPreserved,
    allChanged,
    meanAbsDiff: Math.round((pageResults.reduce((sum, page) => sum + page.meanAbsDiff, 0) / pageResults.length) * 1000) / 1000,
    maxDelta: Math.max(...pageResults.map((page) => page.maxDelta)),
  };
  const settings = normalizeSettings();
  const sourceManifestHash = sha256File(target.manifestPath);
  const generatedAt = new Date().toISOString();
  const source = {
    out: rel(ROOT, outDir),
    manifest: rel(ROOT, target.manifestPath),
    manifestHash: sourceManifestHash,
    pageCount: target.pages.length,
  };
  const manifestOut = {
    format: POST_FORMAT,
    stage: 'post-production',
    version: POST_VERSION,
    generatedAt,
    source,
    settings,
    summary,
    pages: pageResults,
  };
  writeJson(path.join(postDir, 'manifest.json'), manifestOut);

  const pdfPath = pdf ? await buildPdf(postDir, outDir, target.manifest, pageResults) : null;
  const contactPath = contact ? await buildContactSheet(postDir, outDir, pageResults) : null;
  const report = {
    ...manifestOut,
    settingsHash: sha256(JSON.stringify(settings)),
    pdf: pdfPath ? rel(ROOT, pdfPath) : null,
    contactSheet: contactPath ? rel(ROOT, contactPath) : null,
    checks: {
      sourceManifestHash: true,
      pageCount: pageResults.length === selected.length,
      sourceUnchanged,
      dimensionsPreserved,
      allChanged,
    },
    ms: Date.now() - started,
  };
  writeJson(path.join(postDir, 'report.json'), report);
  return { outDir, postDir, report };
}

export async function checkTarget(outDir) {
  const postDir = path.join(outDir, 'post');
  const reportPath = path.join(postDir, 'report.json');
  if (!fs.existsSync(reportPath)) throw new Error(`post-production check: Report fehlt: ${reportPath}`);
  const report = readJson(reportPath);
  const target = loadTarget(outDir);
  const errors = [];
  if (report.format !== POST_FORMAT) errors.push(`format=${report.format}`);
  if (report.version !== POST_VERSION) errors.push(`version=${report.version}`);
  if (report.source?.manifestHash !== sha256File(target.manifestPath)) errors.push('source manifest hash veraltet');
  if (report.source?.pageCount !== target.pages.length) errors.push(`source pageCount=${report.source?.pageCount}/${target.pages.length}`);
  if (report.settingsHash !== sha256(JSON.stringify(normalizeSettings(report.settings)))) errors.push('settings hash inkonsistent');
  if (!report.checks?.sourceUnchanged) errors.push('sourceUnchanged=false');
  if (!report.checks?.dimensionsPreserved) errors.push('dimensionsPreserved=false');
  if (!report.checks?.allChanged) errors.push('allChanged=false');
  if (report.pages?.length !== target.pages.length) errors.push(`report pages=${report.pages?.length}/${target.pages.length}`);
  const byId = new Map(target.pages.map((page) => [page.id, page]));
  for (const page of report.pages || []) {
    const source = byId.get(page.id);
    if (!source) {
      errors.push(`${page.id}: Quelle fehlt`);
      continue;
    }
    if (source.sourceRel !== page.source) errors.push(`${page.id}: source path changed`);
    if (sha256File(source.source) !== page.sourceHash) errors.push(`${page.id}: source hash changed`);
    const output = path.join(postDir, page.output);
    if (!fs.existsSync(output)) {
      errors.push(`${page.id}: output fehlt`);
      continue;
    }
    if (sha256File(output) !== page.outputHash) errors.push(`${page.id}: output hash changed`);
    const meta = await sharp(output).metadata();
    if (meta.width !== page.width || meta.height !== page.height) errors.push(`${page.id}: output dimensions changed`);
  }
  if (report.pdf && !fs.existsSync(path.join(ROOT, report.pdf))) errors.push('PDF fehlt');
  if (report.contactSheet && !fs.existsSync(path.join(ROOT, report.contactSheet))) errors.push('Kontaktbogen fehlt');
  return { ok: errors.length === 0, errors, report };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const has = (name) => args.includes(name);
  const argValue = (name, fallback) => {
    const direct = args.indexOf(`--${name}`);
    if (direct >= 0 && args[direct + 1] && !args[direct + 1].startsWith('--')) return args[direct + 1];
    const inline = args.find((arg) => arg.startsWith(`--${name}=`));
    return inline ? inline.slice(name.length + 3) : fallback;
  };
  const all = has('--all');
  const check = has('--check');
  const pdf = has('--pdf');
  const contact = has('--contact');
  const onlyRaw = argValue('only', null);
  const only = onlyRaw && onlyRaw !== true ? String(onlyRaw).split(',').map((value) => value.trim()).filter(Boolean) : null;
  const requested = path.resolve(ROOT, String(argValue('out', 'out/chapter01')));
  const candidates = all
    ? ['out/chapter01', 'out/chapter01-v2/p05', 'out/chapter01-v2/intro'].map((dir) => path.resolve(ROOT, dir))
    : [requested];
  const targets = candidates.filter((outDir) => fs.existsSync(path.join(outDir, 'manifest.json')));
  if (!targets.length) {
    console.error('post-production: kein Ziel mit manifest.json gefunden');
    process.exit(1);
  }
  let failed = false;
  for (const outDir of targets) {
    try {
      if (check) {
        const result = await checkTarget(outDir);
        console.log(`post-check ${rel(ROOT, outDir)} ${result.ok ? 'PASS' : 'FAIL'} ${result.errors.length ? `— ${result.errors.join(' | ')}` : ''}`);
        if (!result.ok) failed = true;
      } else {
        const result = await processTarget(outDir, { only, pdf, contact });
        const { report } = result;
        console.log(`post ${rel(ROOT, outDir)}: ${report.summary.total} pages, mean Δ${report.summary.meanAbsDiff}, max Δ${report.summary.maxDelta}`);
        if (!report.checks.sourceUnchanged || !report.checks.dimensionsPreserved || !report.checks.allChanged) failed = true;
      }
    } catch (error) {
      console.error(`post-production FAIL ${rel(ROOT, outDir)}: ${error.message}`);
      failed = true;
    }
  }
  process.exit(failed ? 1 : 0);
}
