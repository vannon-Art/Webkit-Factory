// Scene-Contract: variable Panels statt starres 3-Panel-Muster.
// Jedes Panel deklariert Kamera, Licht, Boden, Verdeckung, Layer,
// Text. Validator fail-closed, Asset max 1x pro Szene, Bonus max 1.
import { STACK_ROLES } from './layer-stack.mjs';
import { VISUAL_CHECKS } from './visual-gate.mjs';
export function validateScene(scene) {
  const f = [];
  if (!scene?.id) f.push('scene.id fehlt');
  if (!Array.isArray(scene?.panels) || !scene.panels.length) f.push('panels leer');
  const used = new Map(); let bonus = 0;
  for (const [i, p] of (scene?.panels || []).entries()) {
    const L = `panel[${i}] ${p?.id || ''}`;
    if (!p.id) f.push(`${L}: id fehlt`);
    if (!(p.height > 0)) f.push(`${L}: height muss > 0 (variabel, kein Raster)`);
    for (const k of ['camera','light','floorLine','occlusion']) if (!p[k]) f.push(`${L}: ${k} fehlt`);
    if (!Array.isArray(p.layers) || !p.layers.length) f.push(`${L}: layers leer`);
    for (const l of p.layers || []) {
      if (!STACK_ROLES.includes(l.role)) f.push(`${L}: Rolle ${l.role} unbekannt`);
      if (!l.asset) f.push(`${L}: Layer ohne asset`);
      if (l.asset) used.set(l.asset, (used.get(l.asset) || 0) + 1);
      if (l.assetType === 'bonus') bonus++;
      if ((l.role === 'figure' || l.role === 'prop') && l.floor == null) f.push(`${L}: ${l.role} ohne floor/Boden`);
    }
    for (const t of p.texts || []) if (!['caption','dialog','gedanke'].includes(t.kind) || !t.text) f.push(`${L}: Text kind/text ungueltig`);
  }
  for (const [a, n] of used) if (n > 1) f.push(`Asset ${a} ${n}x benutzt, max 1x`);
  if (bonus > 1) f.push(`Bonus ${bonus}x, max 1`);
  return { ok: f.length === 0, fehler: f, panels: scene?.panels?.length || 0, visualChecks: VISUAL_CHECKS };
}
export function assertScene(scene) { const r = validateScene(scene); if (!r.ok) throw new Error(r.fehler.join('\n')); return r; }
