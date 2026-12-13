// Build the visual-asset catalog (agent-factory.visual-assets/2) from the
// frozen production cast + the template library. Additive only: cast.json
// and templates.json are read, never written. Output is deterministic
// (sorted by id) and small (JSON) — the PNGs it references are store ids
// since the template migration, so the catalog stays a list, not a copy.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../chapter.config.mjs';
import { loadCast } from '../chapter01/v2/cast.mjs';
import { ASSET_FORMAT, castVariantToAsset, templateEntryToAsset, validateVisualAsset } from '../chapter01/v2/visual-assets.mjs';
import { isStoreId } from '../chapter01/v2/store-resolve.mjs';

const cast = loadCast();
const templates = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/templates/templates.json'), 'utf8'));

const castAssets = (cast.characters || []).flatMap((c) => c.variants.map((v) => castVariantToAsset(v, c)));
const templateAssets = (templates.entries || []).map(templateEntryToAsset);
const all = [...castAssets, ...templateAssets].sort((a, b) => a.id.localeCompare(b.id) || a.source.localeCompare(b.source));

const errors = [];
const seen = new Set();
for (const asset of all) {
  const v = validateVisualAsset(asset);
  errors.push(...v.errors.map((e) => `${asset.id}: ${e}`));
  const key = `${asset.id}\0${asset.source}`;
  if (seen.has(key)) errors.push(`doppelt: ${asset.id} (${asset.source})`);
  seen.add(key);
  // A migrated asset names a store id; the committed catalog proves the bytes.
  // A repo asset must still be on disk.
  if (!isStoreId(asset.file) && !fs.existsSync(path.join(ROOT, asset.file))) errors.push(`${asset.id}: Datei fehlt ${asset.file}`);
}
if (errors.length) { for (const e of errors.slice(0, 40)) console.error(`FAIL ${e}`); process.exit(1); }

const payload = {
  format: ASSET_FORMAT,
  generatedAt: '2026-12-09T00:00:00.000Z',
  note: 'Erweiterbare Visual-Asset-Bibliothek neben der eingefrorenen 4x3-Produktionsmatrix (cast.json unverändert). gaze ist ein Ziel (camera/character/object/off_frame), kein Grad. Unbekannte Felder sind null — der Katalog behauptet keine Perspektive/Emotion, die die Quelle nicht hergibt. Winkel-B-Eintraege sind Spiegelungs-Ableitungen (view=mirror), keine 3/4-Ansichten. Der Composer bleibt Renderer; Auswahl geschieht ueber resolveVisualState/scoreAsset in chapter01/v2/visual-assets.mjs.',
  sources: [
    { format: 'agent-factory.cast/1', path: castPathOf(), count: castAssets.length, role: 'offizielle 12 Varianten; unveraendert' },
    { format: 'agent-factory.templates/1', path: 'assets/templates/templates.json', count: templateAssets.length, role: '192 Ableitungen + Ambiente/Effekte (Referenz)' },
  ],
  dimensions: {
    view: ['front', 'three-quarter-left', 'three-quarter-right', 'profile', 'back', 'mirror (Ableitung)'],
    framing: ['extreme-close', 'close', 'medium', 'full'],
    gaze: ['{kind:camera,angle?}', '{kind:character,id}', '{kind:object,id}', '{kind:off_frame}'],
    intensity: '1..5',
    landmarks: ['face', 'eyeLine', 'mouth', 'neck', 'leftShoulder', 'rightShoulder', 'leftHand', 'rightHand', 'hip', 'leftFoot', 'rightFoot', 'headBounds'],
    meaningDimensions: ['emotion', 'intent', 'subtext', 'powerBalance', 'relationshipDistance', 'tension', 'dramaticFunction', 'attention', 'actionPhase'],
  },
  counts: {
    total: all.length,
    cast: castAssets.length,
    templates: templateAssets.length,
    official: all.filter((a) => a.official).length,
    withEmotion: all.filter((a) => a.emotion).length,
    withLandmarks: all.filter((a) => a.landmarks && Object.keys(a.landmarks).length).length,
    withGaze: all.filter((a) => a.gaze).length,
  },
  assets: all,
};

function castPathOf() { return 'assets/chapter01/v2/cast/cast.json'; }

const out = path.join(ROOT, 'assets/visual-assets/catalog.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(payload, null, 1) + '\n');
console.log(`visual-assets: ${all.length} assets (cast ${castAssets.length}, templates ${templateAssets.length}) -> assets/visual-assets/catalog.json`);
