import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const KNOWN_LAYER_TYPES = new Set(['plate', 'image', 'cutout', 'silhouette', 'camera', 'terminal', 'diagram', 'prop', 'glow', 'linear', 'rain', 'scanlines', 'vignette', 'grain', 'effect', 'text', 'overlay']);
export const KNOWN_EFFECTS = new Set(['speedlines', 'wind', 'bulb', 'rim', 'mechanical']);
const REQUIRED_FIELDS = ['purpose', 'emotion', 'acting', 'camera', 'composition', 'continuity', 'assets', 'layers', 'transition'];

function nonEmpty(v) {
  if (typeof v === 'string') return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return v !== null && typeof v === 'object';
}

function checkLayer(layer, errors, warnings) {
  if (!layer.id) errors.push(`Layer ohne id: ${JSON.stringify(layer).slice(0, 80)}`);
  if (!KNOWN_LAYER_TYPES.has(layer.type)) errors.push(`Layer ${layer.id}: unbekannter Typ ${layer.type}`);
  if (!layer.intent || String(layer.intent).trim().length < 8) errors.push(`Layer ${layer.id}: intent fehlt oder ist zu dünn`);
  if ((layer.type === 'image' || layer.type === 'cutout' || layer.type === 'silhouette') && layer.src && !fs.existsSync(path.join(ROOT, layer.src))) errors.push(`Layer ${layer.id}: Asset fehlt: ${layer.src}`);
  if (layer.type === 'effect') {
    if (!KNOWN_EFFECTS.has(layer.effect)) errors.push(`Layer ${layer.id}: unbekannter Effekt ${layer.effect}`);
    if (layer.effect === 'rim' && !layer.src && (!layer.character || !layer.variant)) {
      errors.push(`Layer ${layer.id}: Rim braucht src oder character/variant`);
    }
    if (layer.effect === 'mechanical' && (!Array.isArray(layer.points) || layer.points.length === 0)) {
      errors.push(`Layer ${layer.id}: Mechanical braucht points`);
    }
    if (layer.src && !fs.existsSync(path.join(ROOT, layer.src))) errors.push(`Layer ${layer.id}: Effekt-Asset fehlt: ${layer.src}`);
  }
  if (layer.type === 'cutout' && !layer.intent?.toLowerCase().includes('figur') && !layer.intent?.toLowerCase().includes('vannon') && !layer.intent?.toLowerCase().includes('silhouette') && !layer.intent?.toLowerCase().includes('gesicht')) {
    warnings.push(`Layer ${layer.id}: Cutout ohne erkennbare Figurenabsicht`);
  }
}

export function validateScene(scene) {
  const errors = [];
  const warnings = [];
  const panels = scene.panels || [];

  if (scene.format !== 'agent-factory.webtoon.scene/2') errors.push('Format ist nicht agent-factory.webtoon.scene/2');
  if (!scene.referenceLock?.vannon) errors.push('referenceLock.vannon fehlt');
  if (!Array.isArray(panels) || panels.length !== 10) errors.push(`Szene muss exakt 10 Panels haben, gefunden: ${panels.length}`);
  if (!scene.roles || Object.keys(scene.roles).length < 5) errors.push('Rollenübergaben fehlen');

  const ids = new Set();
  for (const panel of panels) {
    if (!panel.id) { errors.push('Panel ohne id'); continue; }
    if (ids.has(panel.id)) errors.push(`Doppelte Panel-ID: ${panel.id}`);
    ids.add(panel.id);
    for (const field of REQUIRED_FIELDS) if (!nonEmpty(panel[field])) errors.push(`${panel.id}: Pflichtfeld ${field} fehlt`);
    if (!Number.isFinite(panel.height) || panel.height < 600) errors.push(`${panel.id}: ungültige Höhe`);
    if (!panel.emotion?.from || !panel.emotion?.to) errors.push(`${panel.id}: emotion.from/to fehlt`);
    if (typeof panel.emotion?.intensity !== 'number' || panel.emotion.intensity < 0 || panel.emotion.intensity > 1) errors.push(`${panel.id}: emotion.intensity fehlt/außerhalb 0..1`);
    if (!panel.camera?.distance || !panel.camera?.angle) errors.push(`${panel.id}: camera.distance/angle fehlt`);
    if (!panel.composition?.anchor || !panel.composition?.negativeSpace) errors.push(`${panel.id}: composition.anchor/negativeSpace fehlt`);
    if (!panel.acting?.vannon || !panel.acting?.shinon) errors.push(`${panel.id}: acting.vannon/acting.shinon fehlt`);
    if (!panel.continuity?.time || !panel.continuity?.location) errors.push(`${panel.id}: continuity.time/location fehlt`);
    if (!panel.transition?.to) errors.push(`${panel.id}: transition.to fehlt`);
    if (!Array.isArray(panel.layers) || panel.layers.length < 2) errors.push(`${panel.id}: mindestens zwei Layer nötig`);
    for (const layer of panel.layers || []) checkLayer(layer, errors, warnings);
    if (!panel.layers?.some((l) => l.type === 'image')) errors.push(`${panel.id}: kein Hintergrund-Layer`);
    if (!panel.layers?.some((l) => ['cutout', 'silhouette', 'terminal'].includes(l.type))) errors.push(`${panel.id}: keine Figur/Präsenz im Layer-Stack`);
    if (panel.dialogue?.length && !panel.layers?.some((l) => ['cutout', 'silhouette'].includes(l.type))) warnings.push(`${panel.id}: Dialog ohne sichtbare Figur im Layer-Stack`);
    if (!panel.caption && !panel.dialogue?.length && !panel.layers?.some((l) => l.type === 'terminal')) warnings.push(`${panel.id}: weder Caption noch Dialog noch Terminal — Panel könnte leer wirken`);
  }

  for (const panel of panels) {
    if (panel.transition?.to && !ids.has(panel.transition.to) && !String(panel.transition.to).startsWith('P06-') && !String(panel.transition.to).startsWith('P01-')) {
      errors.push(`${panel.id}: transition.to zeigt auf unbekanntes Panel ${panel.transition.to}`);
    }
  }

  const rhythm = panels.reduce((m, p) => { m[p.rhythm] = (m[p.rhythm] || 0) + 1; return m; }, {});
  const distance = new Set(panels.map((p) => p.camera?.distance).filter(Boolean));
  const angle = new Set(panels.map((p) => p.camera?.angle).filter(Boolean));
  const reactionPanels = panels.filter((p) => p.rhythm === 'reaction' && p.emotion?.from !== p.emotion?.to);
  const restPanels = panels.filter((p) => p.rhythm === 'rest');
  const transitionPanels = panels.filter((p) => p.rhythm === 'transition');
  const visualActionPanels = panels.filter((p) => p.rhythm === 'action' || p.acting?.action);
  const backgrounds = panels.reduce((m, p) => { const bg = p.assets?.background; if (bg) m[bg] = (m[bg] || 0) + 1; return m; }, {});
  const compositionKeys = new Set(panels.map((p) => `${p.camera?.distance}|${p.camera?.angle}|${p.composition?.anchor}|${p.acting?.vannon?.pose}`));

  if (!rhythm.establishing) errors.push('Kein Establishing Shot');
  if (!rhythm.interaction || rhythm.interaction < 2) errors.push('Mindestens zwei Interaktionspanels nötig');
  if (reactionPanels.length < 2) errors.push('Mindestens zwei unterschiedliche Reaktionen nötig');
  if (!rhythm.peak) errors.push('Kein emotionaler Höhepunkt');
  if (!restPanels.length) errors.push('Kein bewusster Ruhepunkt');
  if (!transitionPanels.length) errors.push('Kein Übergang');
  if (!visualActionPanels.length) errors.push('Keine visuelle Handlung');
  if (!distance.has('close-up') && !distance.has('extreme close-up')) errors.push('Keine Nahaufnahme');
  if (!angle.has('Untersicht') && !angle.has('leicht tief')) errors.push('Kein Perspektivwechsel in die Untersicht');
  if (compositionKeys.size < 8) errors.push(`Zu wenig unterschiedliche Kompositionen: ${compositionKeys.size}/10`);
  if (Object.keys(backgrounds).length < 3) errors.push('Zu wenig Hintergrundvarianten für eine zehnpanelige Szene');
  for (const [bg, count] of Object.entries(backgrounds)) {
    if (count > 6) warnings.push(`Hintergrund ${bg} wird ${count}x verwendet; Acting/Layer müssen die Wiederholung tragen`);
  }
  if (!scene.referenceLock?.vannon?.hair || !scene.referenceLock?.vannon?.eyes || !scene.referenceLock?.vannon?.jacket) errors.push('Vannon-Marker im referenceLock unvollständig');
  if (!scene.referenceLock?.shinon?.rule) errors.push('Shinon-Regel (nur Terminal) fehlt');

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    metrics: {
      panels: panels.length,
      rhythm,
      distances: [...distance],
      angles: [...angle],
      reactions: reactionPanels.map((p) => p.id),
      rest: restPanels.map((p) => p.id),
      visualAction: visualActionPanels.map((p) => p.id),
      transition: transitionPanels.map((p) => p.id),
      compositionVariants: compositionKeys.size,
      backgrounds,
    },
    coverage: {
      establishing: Boolean(rhythm.establishing),
      interaction: (rhythm.interaction || 0) >= 2,
      reactions: reactionPanels.length >= 2,
      perspective: angle.has('Untersicht') || angle.has('leicht tief'),
      closeUp: distance.has('close-up') || distance.has('extreme close-up'),
      visualAction: visualActionPanels.length > 0,
      peak: Boolean(rhythm.peak),
      rest: restPanels.length > 0,
      transition: transitionPanels.length > 0,
    },
  };
}

export function loadScene(file = path.join(ROOT, 'chapter01/v2/scene-p05.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
