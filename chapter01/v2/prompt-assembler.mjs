// Prompt-Assembler: Asset-Art zuerst, dann Locks. Kein pauschaler
// Cutout-Lock. Deterministisch, fail-closed bei unbekanntem Typ/Profil.
import { ASSET_TYPES, MATERIAL_PROFILES } from './asset-types.mjs';
export const STYLE_LOCK = 'AGENT_FACTORY_MANHWA: modern Korean manhwa, vertical webtoon, full color, cinematic light, dark muted palette, one warm light island, clean faces, no text, no logos, no stock anime';
export const TYPE_PROFILES = Object.freeze({
  'scene-reference': { lock: 'full scene reference, figures integrated, acceptance only, never final page', negative: 'no text, no speech bubbles' },
  'plate-empty': { lock: 'empty background plate, no main figures, space for figures and UI, correct perspective and floor line', negative: 'no people in foreground, no text' },
  'plate-inhabited': { lock: 'inhabited background plate, extras in depth, no main character, lived-in details', negative: 'no main character, no duplicate extras, no text' },
  'cutout-bust': { lock: 'isolated bust cutout, clean alpha edge, defined gaze and camera angle', negative: 'no white fringe, no background objects' },
  'cutout-full': { lock: 'isolated full-body cutout, clean alpha edge, feet and floor anchor visible, defined pose gaze camera', negative: 'no white fringe, no floating, no extra fingers' },
  extra: { lock: 'background extra, depth-appropriate size and blur, own small action', negative: 'no main-character face, no duplicates' },
  prop: { lock: 'single prop, correct perspective scale material, floor contact', negative: 'no floating object, no text' },
  'window-outside': { lock: 'outside view through window, time of day and weather matching scene, no frame', negative: 'no window frame, no interior' },
  'screen-content': { lock: 'pure display content, no frame, no readable random text, map/list/terminal shapes', negative: 'no monitor frame, no gibberish text' },
  fx: { lock: 'transparent effect layer, seeded density from contract', negative: 'no background, no figures' },
  bonus: { lock: 'explicit style deviation, marked bonus in contract, max once per chapter', negative: 'no unmarked deviation' },
});
export function assemblePrompt({ assetType, character = '', scene = '', light = '', camera = '', material = '' } = {}) {
  if (!ASSET_TYPES.includes(assetType)) throw new Error(`prompt-assembler: assetType zuerst, unbekannt "${assetType}"`);
  if (material && !MATERIAL_PROFILES[material]) throw new Error(`prompt-assembler: unbekanntes Materialprofil "${material}"`);
  const p = TYPE_PROFILES[assetType];
  const parts = [`ASSET_TYPE: ${assetType}`, p.lock, STYLE_LOCK];
  if (character) parts.push(`CHARACTER_LOCK: ${character}`);
  if (scene) parts.push(`SCENE_LOCK: ${scene}`);
  if (light) parts.push(`LIGHT: ${light}`);
  if (camera) parts.push(`CAMERA: ${camera}`);
  if (material) parts.push(`MATERIAL: ${material} ${JSON.stringify(MATERIAL_PROFILES[material])}`);
  parts.push(`NEGATIVE: ${p.negative}, no deformed hands, no wrong eye color, no changed hairstyle, no watermark`);
  return parts.join('\n');
}
