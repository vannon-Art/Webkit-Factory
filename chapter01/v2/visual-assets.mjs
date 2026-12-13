// Visual asset contract v2 — the mechanical, growing catalog *next to* the
// frozen production cast.
//
// The production matrix (cast.mjs / cast-matrix.mjs, 4 characters x 3 slots)
// stays untouched: acceptance, golden hashes and proof read it. This module
// does not loosen that gate. It adds a second, extensible description layer
// that answers the review's questions mechanically:
//
//   * What visual properties does an asset have?  (view, framing, emotion,
//     intensity, pose, facing, gaze *target*, condition, outfit, landmarks)
//   * How does a desired panel meaning map to a query?  (resolveVisualState)
//   * Which candidate fits best, and why?  (scoreAsset / resolveAsset)
//
// The composer (composer.mjs / composer-layers.mjs) stays a pure renderer:
// it consumes the chosen asset id and transforms. Nothing here generates
// pixels; `derived` provenance is carried through from the template builder.
//
// gaze is a *target*, not a degree: { kind: 'camera'|'character'|'object'|
// 'off_frame', id?, angle? }. String gazes from older story data are
// normalised by normalizeGaze() against the known character ids.

export const ASSET_FORMAT = 'agent-factory.visual-assets/2';

export const VIEW_VALUES = Object.freeze(['front', 'three-quarter-left', 'three-quarter-right', 'profile', 'back']);
// 'mirror' is not a view: it marks a horizontal-flip derivation. It is
// allowed in records so derivations stay honest instead of claiming a
// three-quarter view the source never had.
export const DERIVED_VIEW_MARKERS = Object.freeze(['mirror']);
export const FRAMING_VALUES = Object.freeze(['extreme-close', 'close', 'medium', 'full']);
export const GAZE_KINDS = Object.freeze(['camera', 'character', 'object', 'off_frame']);
export const INTENSITY_RANGE = Object.freeze({ min: 1, max: 5 });
export const LANDMARK_NAMES = Object.freeze([
  'face', 'eyeLine', 'mouth', 'neck', 'leftShoulder', 'rightShoulder',
  'leftHand', 'rightHand', 'hip', 'leftFoot', 'rightFoot', 'headBounds',
]);

// The nine independent meaning dimensions of the Visual State Resolver.
// A panel intent supplies any subset; missing dimensions stay null and are
// never invented.
export const MEANING_DIMENSIONS = Object.freeze([
  'emotion', 'intent', 'subtext', 'powerBalance', 'relationshipDistance',
  'tension', 'dramaticFunction', 'attention', 'actionPhase',
]);

const clamp01 = (n) => Math.max(0, Math.min(1, Number(n)));
const isPoint = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v) && v >= 0 && v <= 1);

/**
 * Normalise a gaze value (legacy string, degrees, or object) to a target.
 * `Monitor` / `Terminal` / `zur Treppe` are objects; a known character id is
 * a character; `direkt`/`camera` is the camera; `nicht im Bild` is off_frame.
 */
export function normalizeGaze(gaze, { characterIds = [] } = {}) {
  if (gaze == null || gaze === '') return { kind: 'off_frame' };
  if (typeof gaze === 'number') return { kind: 'camera', angle: gaze };
  if (typeof gaze === 'object') {
    const kind = GAZE_KINDS.includes(gaze.kind) ? gaze.kind : 'off_frame';
    const out = { kind };
    if (gaze.id) out.id = String(gaze.id);
    if (Number.isFinite(gaze.angle)) out.angle = gaze.angle;
    if (kind === 'character' && !out.id) return { kind: 'off_frame' };
    return out;
  }
  const text = String(gaze).trim();
  const lower = text.toLowerCase();
  if (['direkt', 'camera', 'kamera', 'direkt in die kamera'].includes(lower)) return { kind: 'camera' };
  if (['nicht im bild', 'off_frame', 'off frame', 'off-frame'].includes(lower)) return { kind: 'off_frame' };
  const asCharacter = characterIds.find((id) => id.toLowerCase() === lower) ||
    characterIds.find((id) => lower === `zu ${id}`.toLowerCase() || lower === `zur ${id}`.toLowerCase() ||
      lower === `back at ${id}`.toLowerCase() || lower === `at ${id}`.toLowerCase());
  if (asCharacter) return { kind: 'character', id: asCharacter };
  return { kind: 'object', id: text };
}

export function gazeLabel(gaze) {
  if (!gaze) return 'off_frame';
  if (gaze.kind === 'camera') return Number.isFinite(gaze.angle) ? `camera(${gaze.angle}°)` : 'camera';
  if (gaze.kind === 'character') return `character:${gaze.id}`;
  if (gaze.kind === 'object') return `object:${gaze.id ?? '?'}`;
  return 'off_frame';
}

/**
 * Validate one visual-asset record. Returns { ok, errors } — never throws,
 * so the builder can report every problem at once.
 */
export function validateVisualAsset(asset) {
  const errors = [];
  if (!asset || typeof asset !== 'object') return { ok: false, errors: ['asset fehlt'] };
  for (const key of ['id', 'character', 'file', 'kind']) {
    if (!asset[key]) errors.push(`${key} fehlt`);
  }
  if (asset.view != null && !VIEW_VALUES.includes(asset.view) && !DERIVED_VIEW_MARKERS.includes(asset.view)) errors.push(`view=${asset.view} ungültig`);
  if (asset.framing != null && !FRAMING_VALUES.includes(asset.framing)) errors.push(`framing=${asset.framing} ungültig`);
  if (asset.intensity != null &&
      (!Number.isInteger(asset.intensity) || asset.intensity < INTENSITY_RANGE.min || asset.intensity > INTENSITY_RANGE.max)) {
    errors.push(`intensity=${asset.intensity} außerhalb ${INTENSITY_RANGE.min}..${INTENSITY_RANGE.max}`);
  }
  if (asset.gaze != null) {
    const g = typeof asset.gaze === 'object' ? asset.gaze : normalizeGaze(asset.gaze);
    if (!GAZE_KINDS.includes(g.kind)) errors.push(`gaze.kind=${g.kind} ungültig`);
    if (g.kind === 'character' && !g.id) errors.push('gaze character ohne id');
  }
  const lm = asset.landmarks || {};
  for (const [name, value] of Object.entries(lm)) {
    if (name === 'headBounds') {
      const ok = Array.isArray(value) && value.length === 4 && value.every((v) => Number.isFinite(v) && v >= 0 && v <= 1);
      if (!ok) errors.push('landmarks.headBounds muss [x0,y0,x1,y1] in 0..1 sein');
    } else if (!isPoint(value)) {
      errors.push(`landmarks.${name} muss Punkt in 0..1 sein`);
    }
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Map the production cast variants (agent-factory.cast/1) onto the visual
 * asset contract without modifying the cast files. Unknown facts stay null —
 * the catalog must never claim a perspective/emotion the source lacks.
 * A variant with framing 'close' is a close-up; 'full' is full body. The
 * landmark set is exactly what the cast guarantees: face + shoulders.
 */
export function castVariantToAsset(variant, character) {
  return {
    id: variant.id,
    kind: 'cutout',
    character: character.id,
    characterName: character.name || character.id,
    file: variant.store || variant.file,
    source: 'cast',
    sourceVariant: variant.id,
    official: true,
    derived: 'official cast variant (cast.json, unverändert)',
    slot: variant.slot ?? null,
    pose: variant.pose ?? null,
    emotion: variant.emotion ?? null,
    emotionLabel: variant.emotion,
    intensity: null,
    framing: variant.framing === 'close' ? 'close' : variant.framing === 'full' ? 'full' : null,
    view: null,
    facing: null,
    gaze: null,
    condition: null,
    outfit: null,
    anchors: variant.anchors || {},
    landmarks: variant.anchors
      ? { face: variant.anchors.face, leftShoulder: variant.anchors.leftShoulder, rightShoulder: variant.anchors.rightShoulder }
      : {},
    tags: variant.tags || [],
  };
}

/**
 * Map one template-library entry (agent-factory.templates/1) onto the same
 * contract. States map to intensity (subtle=2, standard=3, strong=5);
 * angle 'b' is a mirror derivation and is recorded as such, never as a
 * true three-quarter view.
 */
export function templateEntryToAsset(entry) {
  const intensity = { subtle: 2, standard: 3, strong: 5 }[entry.state] ?? null;
  return {
    id: entry.id,
    kind: 'cutout',
    character: entry.character,
    // Since the template migration the canon names a store id; the old local
    // path is only accepted from fixtures that still carry one.
    file: entry.store ?? entry.pack ?? entry.file,
    source: 'templates',
    sourceVariant: entry.sourceVariant ?? null,
    official: Boolean(entry.official),
    derived: entry.derived ?? null,
    slot: null,
    pose: null,
    emotion: entry.emotion ?? null,
    emotionLabel: entry.emotionLabel ?? entry.emotion,
    intensity,
    framing: entry.framing === 'close' ? 'close' : entry.framing === 'full' ? 'full' : null,
    view: entry.angle === 'b' ? 'mirror' : null,
    facing: entry.angle === 'b' ? 'left' : 'right',
    gaze: null,
    condition: entry.state === 'strong' ? 'emphasized' : null,
    outfit: null,
    anchors: entry.anchors || {},
    landmarks: entry.anchors
      ? { face: entry.anchors.face, leftShoulder: entry.anchors.leftShoulder, rightShoulder: entry.anchors.rightShoulder }
      : {},
    tags: [],
    width: entry.width ?? null,
    height: entry.height ?? null,
  };
}

/** Deterministic weight of an asset for query matching. */
export function assetWeight(asset) {
  let w = 0;
  if (asset.official) w += 3;
  if (asset.emotion) w += 1;
  if (asset.intensity != null) w += 1;
  if (asset.view && asset.view !== 'mirror') w += 1;
  if (asset.landmarks && Object.keys(asset.landmarks).length >= 3) w += 1;
  return w;
}

const EMOTION_ALIASES = {
  wütend: 'angry', wut: 'angry', angry: 'angry', zornig: 'angry',
  erschöpft: 'tired-guarded', tired: 'tired-guarded',
  wachsam: 'wary', alarmiert: 'wary',
  defensiv: 'defensive', abgewehrt: 'defensive',
  ruhig: 'calm', calm: 'calm', entspannt: 'calm',
  besorgt: 'concerned', concerned: 'concerned',
  kritisch: 'critical', skeptical: 'skeptical', skeptisch: 'skeptical',
  selbstbewusst: 'smug', überlegen: 'smug', spöttisch: 'mocking-derived',
  schockiert: 'shocked', shock: 'shocked',
  fokussiert: 'focused', focused: 'focused',
  befehlend: 'commanding', commanding: 'commanding',
  belustigt: 'amused', amused: 'amused',
  neutral: 'neutral',
};

/**
 * Resolve a panel intent (the nine meaning dimensions, any subset) into a
 * mechanical asset query. This is the semantic bridge the review asks for:
 * meaning -> query, never meaning -> pixels. The composer still renders.
 *
 * Intent shape (all optional):
 *   { emotion, intent, subtext, powerBalance, relationshipDistance,
 *     tension (0..1), dramaticFunction, attention, actionPhase,
 *     framing, view, pose, intensity, gaze: {kind,id} | string,
 *     condition, outfit, character (required) }
 *
 * Returns { query, applied, notes } where query carries only scored fields
 * and applied lists the dimension->field translations that fired.
 */
export function resolveVisualState(intent = {}, { characterIds = [] } = {}) {
  const applied = [];
  const query = {};
  if (intent.character) query.character = intent.character;

  // emotion (German story labels fold onto the recorded cast emotions)
  const rawEmotion = intent.emotion?.to ?? intent.emotion?.from ?? intent.emotion;
  if (typeof rawEmotion === 'string' && rawEmotion) {
    const key = rawEmotion.trim().toLowerCase();
    query.emotion = EMOTION_ALIASES[key] || rawEmotion;
    applied.push(`emotion "${rawEmotion}" -> "${query.emotion}"`);
  }

  // power/relationship/tension steer framing + intensity, mechanically.
  if (intent.powerBalance === 'dominant' || intent.powerBalance === 'Oberhand') {
    query.framing = query.framing || 'close';
    query.intensityMin = Math.max(query.intensityMin ?? 0, 4);
    applied.push('powerBalance dominant -> close framing, intensity>=4');
  } else if (intent.powerBalance === 'inferior' || intent.powerBalance === 'Unterlegenheit') {
    query.framing = query.framing || 'full';
    applied.push('powerBalance inferior -> full framing');
  }
  const tension = Number(intent.tension);
  if (Number.isFinite(tension)) {
    if (tension >= 0.7) { query.intensityMin = Math.max(query.intensityMin ?? 0, 4); applied.push(`tension ${tension} -> intensity>=4`); }
    else if (tension <= 0.3) { query.intensityMax = Math.min(query.intensityMax ?? 5, 2); query.framing = query.framing || 'full'; applied.push(`tension ${tension} -> intensity<=2, full framing`); }
  }
  if (intent.relationshipDistance === 'close' || intent.relationshipDistance === 'Nähe') {
    query.framing = query.framing || 'close';
    applied.push('relationshipDistance close -> close framing');
  }
  if (intent.attention === 'eyes' || intent.attention === 'Augen') {
    query.framing = 'extreme-close';
    applied.push('attention eyes -> extreme-close (no candidate may exist; resolver reports the gap)');
  }
  if (intent.dramaticFunction === 'peak' || intent.dramaticFunction === 'reveal') {
    query.intensityMin = Math.max(query.intensityMin ?? 0, 4);
    query.framing = query.framing || 'close';
    applied.push(`dramaticFunction ${intent.dramaticFunction} -> intensity>=4, close framing`);
  }
  if (intent.actionPhase === 'reaction' || intent.actionPhase === 'Reaktion') {
    query.framing = query.framing || 'close';
    applied.push('actionPhase reaction -> close framing');
  }

  // direct fields pass through
  for (const key of ['framing', 'view', 'pose', 'condition', 'outfit']) {
    if (intent[key]) { query[key] = intent[key]; applied.push(`${key} "${intent[key]}"`); }
  }
  if (Number.isInteger(intent.intensity)) { query.intensity = intent.intensity; applied.push(`intensity ${intent.intensity}`); }
  if (intent.gaze != null) {
    query.gaze = normalizeGaze(intent.gaze, { characterIds });
    applied.push(`gaze -> ${gazeLabel(query.gaze)}`);
  }
  return { query, applied, notes: applied.length ? [] : ['no meaning dimension present; query is character-only'] };
}

/**
 * Score one asset against a query. Higher is better; `reasons` and `gaps`
 * explain every point and every missing match so a human (or QA) can audit
 * the choice. Hard mismatches (character, forbidden framing) return score
 * -Infinity via `excluded`.
 */
export function scoreAsset(asset, query = {}) {
  const reasons = [];
  const gaps = [];
  let score = 0;
  const exclude = (why) => ({ asset, score: -Infinity, excluded: why, reasons, gaps });

  if (query.character && asset.character !== query.character) return exclude(`character ${asset.character} != ${query.character}`);

  if (query.emotion) {
    if (asset.emotion === query.emotion) { score += 40; reasons.push(`emotion match "${query.emotion}"`); }
    else if (asset.emotion) { score -= 18; gaps.push(`emotion "${asset.emotion}" != "${query.emotion}"`); }
    else gaps.push('emotion unknown');
  }
  if (query.framing) {
    if (asset.framing === query.framing) { score += 18; reasons.push(`framing match ${query.framing}`); }
    else if (asset.framing) { score -= 8; gaps.push(`framing ${asset.framing} != ${query.framing}`); }
    else gaps.push('framing unknown');
  }
  if (query.view) {
    if (asset.view === query.view) { score += 16; reasons.push(`view match ${query.view}`); }
    else if (asset.view === 'mirror') { score -= 6; gaps.push(`view is mirror derivation, not ${query.view}`); }
    else if (asset.view) { score -= 10; gaps.push(`view ${asset.view} != ${query.view}`); }
    else gaps.push('view unknown (no source recording)');
  }
  if (query.pose) {
    if (asset.pose === query.pose) { score += 14; reasons.push(`pose match ${query.pose}`); }
    else if (asset.pose) { score -= 6; gaps.push(`pose ${asset.pose} != ${query.pose}`); }
    else gaps.push('pose unknown');
  }
  if (query.intensity != null) {
    if (asset.intensity === query.intensity) { score += 12; reasons.push(`intensity match ${query.intensity}`); }
    else if (asset.intensity != null) { score -= Math.abs(asset.intensity - query.intensity) * 2; gaps.push(`intensity ${asset.intensity} != ${query.intensity}`); }
    else gaps.push('intensity unknown');
  }
  if (query.intensityMin != null || query.intensityMax != null) {
    const lo = query.intensityMin ?? 1, hi = query.intensityMax ?? 5;
    if (asset.intensity == null) gaps.push(`intensity unknown, range ${lo}..${hi} unverifiable`);
    else if (asset.intensity >= lo && asset.intensity <= hi) { score += 8; reasons.push(`intensity ${asset.intensity} in ${lo}..${hi}`); }
    else { score -= 10; gaps.push(`intensity ${asset.intensity} outside ${lo}..${hi}`); }
  }
  if (query.condition) {
    if (asset.condition === query.condition) { score += 8; reasons.push(`condition match ${query.condition}`); }
    else gaps.push(`condition ${asset.condition ?? 'unknown'} != ${query.condition}`);
  }
  if (query.outfit) {
    if (asset.outfit === query.outfit) { score += 8; reasons.push(`outfit match ${query.outfit}`); }
    else gaps.push(`outfit ${asset.outfit ?? 'unknown'} != ${query.outfit}`);
  }
  if (query.gaze) {
    const want = query.gaze;
    const got = asset.gaze ? normalizeGaze(asset.gaze, { characterIds: [asset.character] }) : null;
    if (got && got.kind === want.kind && (want.kind !== 'character' || got.id === want.id)) {
      score += 12; reasons.push(`gaze match ${gazeLabel(want)}`);
    } else if (got) { score -= 6; gaps.push(`gaze ${gazeLabel(got)} != ${gazeLabel(want)}`); }
    else gaps.push(`gaze unknown, want ${gazeLabel(want)}`);
  }

  if (asset.official) { score += 5; reasons.push('official source'); }
  // Deterministic tie-break material: stable, seed-independent.
  score += assetWeight(asset) * 0.1;
  return { asset, score, excluded: null, reasons, gaps };
}

/**
 * Rank a catalog for an intent. Deterministic: equal scores fall back to
 * asset id order (then source order), optionally seeded shuffling inside
 * equal-score groups only — never across different scores, so a seed can
 * vary legal alternatives but never override meaning.
 */
export function resolveAsset(catalog, intent = {}, { limit = 5, seed = null, characterIds = [] } = {}) {
  const { query, applied } = resolveVisualState(intent, { characterIds });
  const ranked = (catalog || []).map((asset) => scoreAsset(asset, query))
    .filter((r) => r.excluded == null)
    .sort((a, b) => (b.score - a.score) || a.asset.id.localeCompare(b.asset.id));
  if (seed != null && ranked.length > 1) {
    // group by score, shuffle inside groups deterministically
    const groups = new Map();
    for (const r of ranked) { const k = r.score; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
    let s = seed >>> 0 || 1;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const out = [];
    for (const group of groups.values()) {
      for (let i = group.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [group[i], group[j]] = [group[j], group[i]]; }
      out.push(...group);
    }
    ranked.length = 0; ranked.push(...out);
  }
  const gaps = [...new Set(ranked.flatMap((r) => r.gaps))];
  return {
    query,
    applied,
    candidates: ranked.slice(0, limit).map((r) => ({
      id: r.asset.id, score: Math.round(r.score * 1000) / 1000,
      reasons: r.reasons, gaps: r.gaps, asset: r.asset,
    })),
    gaps,
    best: ranked[0]?.asset ?? null,
  };
}
