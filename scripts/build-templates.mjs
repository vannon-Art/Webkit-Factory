// Builds the extended template library into out/templates/ — a build product,
// gitignored, never the repo. The pixels of the shipped pack live in the asset
// store (vannon-Art/factory-assets); the committed canon
// assets/templates/templates.json names the store id and the pack path per
// file. This script produces candidates: upload a slot to the store, then bind
// it with `node scripts/templates-store.mjs --canon out/templates/templates.json`.
//
// Consistency rule (after the rejected free-sheet generations): NO new
// artwork is generated here. Every character slot is a pixel derivation of
// one of the 12 official cast cutouts in
// assets/chapter01/v2/cast/cast.json (untouched), so identity, outfit and
// face come from the approved references by construction. The provenance of
// every slot is recorded in templates.json (`sourceVariant`, `official`,
// `derived`):
//
//   - 3 official emotions per character = the cast variants' emotions.
//   - A 4th emotion per character is an honestly labelled grade derivation
//     of the action variant (no official recording exists for it).
//   - 3 states (subtle/standard/strong) = pixel grades of the base.
//   - 2 framings: full = whole cutout resized; close = crop on the face
//     anchor (for the close-source emotion the full slot is the bust source
//     whole, the close slot a tighter crop — both labelled `derived`).
//   - 2 angles: a = original, b = mirror derivation.
//
// Slot matrix per character: 4 emotions x 3 states x (close + full) x 2
// angles = 48 files, 192 total. Ambiente = working cuts of the existing
// plates. Effects = procedural, seeded (no artwork).
// scripts/audit-templates.mjs independently recomputes every slot from its
// declared source and compares pixels.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT, abs } from '../chapter.config.mjs';
import { isStoreId, resolveAsset } from '../chapter01/v2/store-resolve.mjs';
import { CANON, loadCanon } from './template-pack.mjs';

const OUT_DIR = 'out/templates';
const CHAR_DIR = path.join(OUT_DIR, 'characters');
const AMB_DIR = path.join(OUT_DIR, 'ambiente');
const FX_DIR = path.join(OUT_DIR, 'effects');
const CAST_PATH = 'assets/chapter01/v2/cast/cast.json';
const FULL_H = 640;
const CLOSE_H = 400;
const CLOSE_FRAC = { w: 0.36, h: 0.44 };

const STATES = [
  { id: 'subtle', label: 'Dezent', derived: 'grade: saturation 0.82, brightness 1.04, blur 0.7' },
  { id: 'standard', label: 'Standard', derived: 'unmodified except framing resize/crop' },
  { id: 'strong', label: 'Stark', derived: 'grade: linear 1.14/-10, saturation 1.28, sharpen' },
];
// 4th emotion per character: clearly marked derivation, no official variant.
const FOURTH_EMOTION = {
  vannon: { id: 'calm-derived', label: 'Ruhig (abgeleitet, keine offizielle Variante)' },
  shinon: { id: 'alert-derived', label: 'Alarmiert (abgeleitet, keine offizielle Variante)' },
  lhytaria: { id: 'neutral-derived', label: 'Neutral (abgeleitet, keine offizielle Variante)' },
  lillith: { id: 'mocking-derived', label: 'Spöttisch (abgeleitet, keine offizielle Variante)' },
};
const EMOTION_DERIVED = '4th emotion: grade derivation of the action variant (saturation 0.9, brightness 1.02) — NO official cast recording';
const PNG = { palette: true, colors: 256, compressionLevel: 9 };
// Palette PNG with alpha: libvips drops the tRNS chunk when the image happens
// to be fully opaque after quantisation — force it by ensuring alpha exists.
async function pngBuf(img) { return img.ensureAlpha().png(PNG).toBuffer(); }

async function gradeBuf(buf, stateId) {
  let p = sharp(buf);
  if (stateId === 'subtle') p = p.modulate({ saturation: 0.82, brightness: 1.04 }).blur(0.7);
  else if (stateId === 'strong') p = p.linear(1.14, -10).modulate({ saturation: 1.28 }).sharpen();
  return p.ensureAlpha().png(PNG).toBuffer();
}

async function emotionGradeBuf(buf) {
  return sharp(buf).modulate({ saturation: 0.9, brightness: 1.02 }).ensureAlpha().png(PNG).toBuffer();
}

const mirrorAnchors = (a) => ({
  face: [1 - a.face[0], a.face[1]],
  leftShoulder: [1 - a.rightShoulder[0], a.rightShoulder[1]],
  rightShoulder: [1 - a.leftShoulder[0], a.leftShoulder[1]],
});
const round3 = (v) => Math.round(v * 1000) / 1000;
const roundAnchors = (a) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v.map(round3)]));
const clamp01 = (p) => [Math.max(0, Math.min(1, p[0])), Math.max(0, Math.min(1, p[1]))];

// Framing derivation on the ORIGINAL-resolution cutout, then resize.
async function framingBuf(sourceBuf, variant, framing) {
  const meta = await sharp(sourceBuf).metadata();
  const { width: W, height: H } = meta;
  if (framing === 'full') {
    return { buf: await sharp(sourceBuf).resize({ height: FULL_H }).ensureAlpha().png(PNG).toBuffer(), anchors: variant.anchors };
  }
  const faceX = variant.anchors.face[0] * W;
  const faceY = variant.anchors.face[1] * H;
  const cw = Math.round(CLOSE_FRAC.w * W);
  const ch = Math.round(CLOSE_FRAC.h * H);
  const left = Math.max(0, Math.min(W - cw, Math.round(faceX - cw / 2)));
  const top = Math.max(0, Math.min(H - ch, Math.round(faceY - ch * 0.4)));
  const buf = await sharp(sourceBuf).extract({ left, top, width: cw, height: ch }).resize({ height: CLOSE_H }).extend({ top: 0, bottom: 0, left: 0, right: 1, background: { r: 0, g: 0, b: 0, alpha: 0 } }).ensureAlpha().png(PNG).toBuffer();
  const rel = (p) => clamp01([(p[0] * W - left) / cw, (p[1] * H - top) / ch]);
  return {
    buf,
    anchors: { face: rel(variant.anchors.face), leftShoulder: rel(variant.anchors.leftShoulder), rightShoulder: rel(variant.anchors.rightShoulder) },
  };
}

async function buildCharacters(cast) {
  fs.mkdirSync(abs(CHAR_DIR), { recursive: true });
  const entries = [];
  for (const character of cast.characters) {
    const bySlot = Object.fromEntries(character.variants.map((v) => [v.slot, v]));
    const bases = [
      { variant: bySlot.establishing, emotionId: bySlot.establishing.emotion, emotionLabel: bySlot.establishing.emotion, officialEmotion: true },
      { variant: bySlot.action, emotionId: bySlot.action.emotion, emotionLabel: bySlot.action.emotion, officialEmotion: true },
      { variant: bySlot.dialogue, emotionId: bySlot.dialogue.emotion, emotionLabel: bySlot.dialogue.emotion, officialEmotion: true },
      { variant: bySlot.action, emotionId: FOURTH_EMOTION[character.id].id, emotionLabel: FOURTH_EMOTION[character.id].label, officialEmotion: false },
    ];
    for (const base of bases) {
      // The cast cutouts are store files; the variant names the id.
      const sourcePath = base.variant.store ? (await resolveAsset(base.variant.store)).file : abs(base.variant.file);
      const sourceBuf = fs.readFileSync(sourcePath);
      const emotionBuf = base.officialEmotion ? sourceBuf : await emotionGradeBuf(sourceBuf);
      for (const framing of ['full', 'close']) {
        // Anchors/derivation refer to the emotion base; geometry of the
        // 4th emotion is the action variant's, so anchors carry over.
        const framed = await framingBuf(emotionBuf, base.variant, framing);
        for (const state of STATES) {
          for (const angle of ['a', 'b']) {
            let buf = await gradeBuf(framed.buf, state.id);
            let anchors = framed.anchors;
            if (angle === 'b') {
              buf = await sharp(buf).flop().ensureAlpha().png(PNG).toBuffer();
              anchors = mirrorAnchors(anchors);
            }
            const id = `${character.id}-${base.emotionId}-${state.id}-${framing}-${angle}`;
            const file = `${CHAR_DIR}/${id}.png`;
            fs.writeFileSync(abs(file), buf);
            const meta = await sharp(buf).metadata();
            const official = base.officialEmotion && framing === base.variant.framing && state.id === 'standard' && angle === 'a';
            const derivedParts = [
              base.officialEmotion ? `source: official cast variant ${base.variant.id}` : EMOTION_DERIVED,
              framing === base.variant.framing ? `framing ${framing} = source framing` : `framing ${framing} derived from ${base.variant.framing} source`,
              state.derived,
              angle === 'b' ? 'angle b = mirror of angle a' : 'angle a (original)',
            ];
            entries.push({
              id, character: character.id, emotion: base.emotionId, emotionLabel: base.emotionLabel,
              officialEmotion: base.officialEmotion, state: state.id, stateLabel: state.label,
              framing, angle, angleLabel: angle === 'a' ? 'Winkel A (Original)' : 'Winkel B (Spiegel-Ableitung)',
              file, pack: `templates/characters/${id}.png`, width: meta.width, height: meta.height, hasAlpha: meta.hasAlpha,
              anchors: roundAnchors(anchors), sourceVariant: base.variant.id, sourceStore: base.variant.store,
              official, derived: derivedParts.join('; '),
            });
          }
        }
      }
    }
    console.log(`${character.id}: 48 slots`);
  }
  return entries;
}

// --- Ambiente (existing plates, alpha-ready working cuts) -------------------
const AMBIENTE = [
  // Migrated plates are named by store id; the rest stay repo files.
  { id: 'amb-city-street', source: 'backgrounds/city-street-night-legacy.jpg', label: 'Stadtstraße' },
  { id: 'amb-backstreet', source: 'backgrounds/backstreet-night.jpg', label: 'Hinterhof' },
  { id: 'amb-stairwell', source: 'backgrounds/stairwell-night-legacy.jpg', label: 'Treppenhaus' },
  { id: 'amb-server-room', source: 'backgrounds/server-room-rack.jpg', label: 'Serverraum' },
  { id: 'amb-workshop', source: 'assets/chapter01/workshop-vertical.jpg', label: 'Werkstatt' },
  { id: 'amb-door', source: 'assets/chapter01/door.jpg', label: 'Tür / Schwelle' },
  { id: 'amb-robot-rain', source: 'assets/chapter01/robot-rain.jpg', label: 'Roboter im Regen' },
];

async function buildAmbiente() {
  fs.mkdirSync(abs(AMB_DIR), { recursive: true });
  const out = [];
  for (const item of AMBIENTE) {
    const from = isStoreId(item.source) ? (await resolveAsset(item.source)).file : abs(item.source);
    const buf = await sharp(from).resize(550).ensureAlpha().png(PNG).toBuffer();
    const file = `${AMB_DIR}/${item.id}.png`;
    fs.writeFileSync(abs(file), buf);
    const meta = await sharp(buf).metadata();
    out.push({ id: item.id, kind: 'ambiente', label: item.label, source: item.source, file, pack: `templates/ambiente/${item.id}.png`, width: meta.width, height: meta.height, hasAlpha: meta.hasAlpha, derived: 'plate working cut 550px wide, palette PNG (source plate remains authoritative)' });
  }
  return out;
}

// --- Effects (procedural, seeded — no new artwork) --------------------------
const EFFECTS = [
  { id: 'fx-rain', kind: 'rain' },
  { id: 'fx-glow-door', kind: 'glowDoor' },
  { id: 'fx-sparks', kind: 'sparks' },
  { id: 'fx-fog', kind: 'fog' },
];

async function buildEffects() {
  fs.mkdirSync(abs(FX_DIR), { recursive: true });
  const { createCanvas } = await import('@napi-rs/canvas');
  const W = 880, H = 1184;
  const mulberry = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const draw = (kind) => {
    const rnd = mulberry(1337);
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    if (kind === 'rain') {
      ctx.strokeStyle = 'rgba(180,220,255,0.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 900; i++) { const x = rnd() * W, y = rnd() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14, y + 42); ctx.stroke(); }
    } else if (kind === 'glowDoor') {
      const g = ctx.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H * 0.45, 430);
      g.addColorStop(0, 'rgba(255,180,90,0.85)'); g.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (kind === 'sparks') {
      for (let i = 0; i < 280; i++) {
        const x = rnd() * W, y = rnd() * H;
        ctx.fillStyle = `rgba(255,${180 + ((rnd() * 60) | 0)},90,${0.35 + rnd() * 0.65})`;
        ctx.fillRect(x, y, 2 + rnd() * 3, 1 + rnd() * 2);
      }
    } else {
      for (let i = 0; i < 64; i++) {
        const x = rnd() * W, y = H * 0.45 + rnd() * H * 0.55, r = 60 + rnd() * 180;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(200,220,240,0.15)'); g.addColorStop(1, 'rgba(200,220,240,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    return c.toBuffer('image/png');
  };
  const out = [];
  for (const item of EFFECTS) {
    const buf = await sharp(draw(item.kind)).resize(550).ensureAlpha().png(PNG).toBuffer();
    const file = `${FX_DIR}/${item.id}.png`;
    fs.writeFileSync(abs(file), buf);
    const meta = await sharp(buf).metadata();
    out.push({ id: item.id, kind: 'effect', programmatic: item.kind, file, pack: `templates/effects/${item.id}.png`, width: meta.width, height: meta.height, hasAlpha: meta.hasAlpha, derived: 'procedural canvas, seeded mulberry32(1337)' });
  }
  return out;
}

// --- Reference pack (static provenance files, held by the store) -----------
// This generator never produces them: the reference pack is catalog material,
// so the committed canon is the list. Copy it over unchanged.
function referencePack() {
  return loadCanon(abs(CANON)).references ?? [];
}

// --- main -------------------------------------------------------------------
async function main() {
  const cast = JSON.parse(fs.readFileSync(abs(CAST_PATH), 'utf8'));
  const entries = await buildCharacters(cast);
  const ambiente = await buildAmbiente();
  const effects = await buildEffects();
  const references = referencePack();
  const catalog = {
    format: 'agent-factory.templates/1',
    generatedAt: '2026-12-09T00:00:00.000Z',
    note: 'Template-Matrix: 4 Figuren x 4 Emotionen x 3 Zustände x (close+full) x 2 Winkel = 192 Slots. KEINE freie Neugenerierung: jeder Slot ist eine Pixel-Ableitung der 12 offiziellen Cast-Cutouts (cast.json, unverändert) — Herkunft je Slot in sourceVariant/official/derived. Die 4. Emotion je Figur ist eine markierte Ableitung (keine offizielle Aufnahme). Winkel B = Spiegelung, Zustände = Grade. Ambiente = Arbeitsausschnitte vorhandener Platten, Effekte prozedural. references/ = geteilter Cast aus github.com/vannon091118/agent-factory (main debf27a, 2026-12-09), Querverweis, NICHT Pixelquelle der 192 Slots: legacy-*-photo.png (freigestellte Legacy-Porträts, identisch zu den lokalen Porträts), cast30/ (30 Agenten agent-*.png + -cut + states/), portraits-sorted/{usable,rejected,generated} s. SORTIERUNG. WICHTIG — zwei Vannons: Lokal (cast.json) ist Vannon der Entwickler (27, dunkelbraun unordentlich, Amber-Augen, Stoppeln, Over-Ears am Hals, braune Techwear-Jacke). Im Factory-Cast ist Vannon der Schmiedemeister (Stirnband, Schutzbrille im Haar, Hammer mit Funken) — dieselbe Rolle, anderes Genre: hier als Factory-Alias "Schmied-Vannon" dokumentiert, NICHT als lokale Vorlage. Die 192 Slots stammen ausschließlich aus dem lokalen Entwickler-Vannon. Die 5 generated/*-stylefill.png sind im Factory-Stil nachgenerierte Lückenfüller (Kern-5 als Farbporträts im Werkstatt-Stil) und als solche markiert — sie sind keine Pixelquelle der Matrix.',
    sorting: {'usable':'portraits-sorted/usable/: 30 Factory-Porträts + 30 Freisteller + 4 Legacy-Fotos + 5 Banner (alle im selben Factory-Stil, erkennbar zusammengehörig)', 'rejected':'portraits-sorted/rejected/: legacy-*-a/b — 95–99% dunkle Silhouetten/Linien (Guild-Vorschau), als Vorlage unbrauchbar, nur Provenienz', 'generated':'portraits-sorted/generated/: 5 Stil-Fills (vannon/shinon/lhytaria/lillith/jenova) im Factory-Werkstatt-Stil generiert, weil nur Silhouetten/gestauchte Banner vorlagen; markiert, nicht über lokale Referenzen gelegt'},
    sourceCast: CAST_PATH,
    referenceLock: cast.referenceLock,
    emotions: [...new Set(entries.map((e) => `${e.character}:${e.emotion}`))].sort(),
    states: STATES.map((s) => s.id),
    framings: ['close', 'full'],
    angles: ['a', 'b'],
    characters: cast.characters.map((c) => c.id),
    entries,
    ambiente,
    effects,
    references,
    counts: { characters: cast.characters.length, slots: entries.length, ambiente: ambiente.length, effects: effects.length, references: references.length },
  };
  fs.mkdirSync(abs(OUT_DIR), { recursive: true });
  fs.writeFileSync(abs(path.join(OUT_DIR, 'templates.json')), JSON.stringify(catalog, null, 2) + '\n');
  const totalBytes = [...entries, ...ambiente, ...effects, ...references].reduce((a, e) => a + (e.bytes ?? fs.statSync(abs(e.file)).size), 0);
  console.log(`templates: ${entries.length} slots, ${ambiente.length} ambiente, ${effects.length} effects, ${references.length} references, ${totalBytes} bytes`);
}

main().catch((e) => { console.error(e); process.exit(1); });
