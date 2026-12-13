// A place is a stack, not one picture.
//
// The store is moving from one flat plate per panel to four ordered families:
//
//   ext      ext-<place>-<weather>.jpg        the outside, full bleed, bottom
//   room     room-<place>-<detail>.jpg        the room, punches its own windows
//   opening  opening-<place>-<type>.png       the frame, glass keyed out (green)
//   prop     prop-<place>-<object>.png        an object on green, no floor
//   figure   cutouts/<character>-<pose>.png   the actor, real alpha
//
// `compileStack` turns that declared order into composer layers with a fixed z
// band per role. It does not know what a page is, and it does not merge the
// layers into one image: the stack stays four draw calls at render time.
//
// The z bands are the contract, the array is the intent. If the declared array
// is not in role order, this module refuses it instead of silently sorting it.
import {
  resolveAsset, resolveLayer, catalogEntry, loadCatalog, FAMILIES,
} from './store-resolve.mjs';

export const STACK_ROLES = Object.freeze(['ext', 'room', 'opening', 'prop', 'figure']);
// 100 points between bands, so a stack can place up to 99 layers per role.
export const ROLE_Z = Object.freeze({ ext: 0, room: 100, opening: 200, prop: 300, figure: 400 });
export const ROLE_FAMILY = Object.freeze({ ext: 'ext', room: 'room', opening: 'opening', prop: 'prop', figure: 'cutout' });
// Files that carry their matte as green instead of alpha.
export const KEYED_ROLES = Object.freeze(['opening', 'prop']);

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const checkRect = (rect, label) => {
  if (!rect) return;
  for (const key of ['x', 'y', 'w', 'h']) {
    if (!isNumber(rect[key])) throw new Error(`${label}: rect.${key} fehlt oder ist keine Zahl`);
  }
  if (rect.w <= 0 || rect.h <= 0) throw new Error(`${label}: rect.w/h müssen > 0 sein`);
};

export function validateStack(stack) {
  if (!Array.isArray(stack) || !stack.length) throw new Error('layer-stack: leer');
  let lastRole = -1;
  for (const [index, item] of stack.entries()) {
    const label = `layer-stack[${index}]`;
    if (!item || typeof item !== 'object') throw new Error(`${label}: kein Objekt`);
    const roleIndex = STACK_ROLES.indexOf(item.role);
    if (roleIndex < 0) throw new Error(`${label}: unbekannte Rolle "${item.role}" (erlaubt: ${STACK_ROLES.join(', ')})`);
    if (roleIndex < lastRole) {
      throw new Error(
        `${label}: Rolle "${item.role}" steht nach "${STACK_ROLES[lastRole]}". ` +
        `Die Schichtfolge ist ${STACK_ROLES.join(' -> ')}; sie wird nicht automatisch umsortiert.`,
      );
    }
    lastRole = roleIndex;
    if (!item.store && !item.placeholder) throw new Error(`${label}: kein Store-ID`);
    if (item.store && (typeof item.store !== 'string' || !/^[a-z0-9/._-]+$/.test(item.store))) {
      throw new Error(`${label}: Store-ID "${item.store}" ist kein Pfad im Store (klein, ASCII, Schrägstrich)`);
    }
    checkRect(item.rect, label);
    checkRect(item.crop, `${label}.crop`);
    if (item.crop && (item.crop.x < 0 || item.crop.y < 0 || item.crop.x + item.crop.w > 1.0001 || item.crop.y + item.crop.h > 1.0001)) {
      throw new Error(`${label}: crop liegt außerhalb 0..1`);
    }
    if (item.fit && !['stretch', 'cover'].includes(item.fit)) throw new Error(`${label}: fit=${item.fit}`);
  }
  return true;
}

export function validateFamilies(stack, catalog = loadCatalog()) {
  const problems = [];
  for (const [index, item] of stack.entries()) {
    if (!item.store || !catalog.assets[item.store]) continue;
    const expected = ROLE_FAMILY[item.role];
    const actual = catalog.assets[item.store].family;
    if (expected !== actual) {
      problems.push(`layer-stack[${index}]: Rolle ${item.role} braucht Familie ${expected}, ${item.store} ist ${actual}`);
    }
  }
  if (problems.length) throw new Error(problems.join('\n'));
  return true;
}

function stackLayer(item, index, depth) {
  const z = ROLE_Z[item.role] + depth;
  const base = {
    id: item.id || `${item.role}-${depth}`,
    store: item.store,
    storeRole: item.role,
    z,
    opacity: item.opacity,
    blend: item.blend,
  };
  if (item.role === 'ext') {
    // A full-bleed exterior is the bottom plate; h × w are the page. `fit`
    // decides whether the 3:2 plate is stretched (old) or cover-cropped; the
    // rect only matters when the plate is missing and a placeholder is drawn.
    return { ...base, type: 'plate', fit: item.fit || null, focus: item.focus, rect: item.rect };
  }
  if (item.role === 'room') {
    return { ...base, type: 'room', holes: [] };
  }
  if (item.role === 'opening') {
    return { ...base, type: 'opening', key: item.key || true, rect: item.rect || { x: 0, y: 0, w: 1, h: 1 }, fit: item.fit || 'stretch', crop: item.crop || null };
  }
  if (item.role === 'prop') {
    return { ...base, type: 'prop', key: item.key || true, rect: item.rect || { x: 0, y: 0, w: 1, h: 1 }, fit: item.fit || 'stretch', crop: item.crop || null };
  }
  return {
    ...base,
    type: 'cutout',
    rect: item.rect || { x: 0.1, y: 0.1, w: 0.4, h: 0.8 },
    anchor: item.anchor || 'bottom',
    mirror: Boolean(item.mirror),
    rotate: item.rotate,
    tint: item.tint,
    tintAlpha: item.tintAlpha,
    edgeBlend: item.edgeBlend,
    shadow: item.shadow,
    floorShadow: item.floorShadow,
  };
}

/**
 * Compile a declared stack into drawable composer layers.
 *
 * @param {Array} stack  ordered [{ role, store, rect?, crop?, fit?, ... }]
 * @param {object} options
 * @param {Function} options.resolve  injectable resolveAsset (tests stay offline)
 * @returns {Promise<{layers:object[], used:object[], warnings:string[]}>}
 */
export async function compileStack(stack, { resolve = resolveAsset, catalog = loadCatalog() } = {}) {
  validateStack(stack);
  validateFamilies(stack, catalog);
  const warnings = [];
  const layers = [];
  const used = [];
  const depths = Object.fromEntries(STACK_ROLES.map((role) => [role, 0]));

  const resolved = [];
  for (const item of stack) {
    const layer = stackLayer(item, resolved.length, depths[item.role]++);
    const withSource = await resolveLayer({ ...layer, onMissing: item.onMissing }, { catalog, resolve });
    if (withSource.placeholder) {
      withSource.type = 'placeholder';
      warnings.push(`${item.store}: Platzhalter gerendert (${withSource.placeholder.reason})`);
    } else {
      used.push({
        id: item.store,
        role: item.role,
        z: layer.z,
        src: withSource.src,
        sha256: withSource.storeSha256,
        ref: withSource.storeRef,
      });
    }
    resolved.push(withSource);
  }

  const openings = resolved.filter((layer) => layer.type === 'opening');
  const rooms = resolved.filter((layer) => layer.type === 'room');
  if (openings.length && !rooms.length) warnings.push('Öffnung ohne Raum: die Öffnung schwebt über der Außenplatte.');
  for (const room of rooms) {
    room.holes = openings.map((opening) => ({
      src: opening.src,
      key: opening.key,
      rect: opening.rect,
      fit: opening.fit,
      crop: opening.crop,
    }));
  }
  // Layer order is by z band, ascending: ext -> room -> opening -> prop -> figure.
  for (const layer of resolved) layers.push(layer);
  layers.sort((a, b) => a.z - b.z);
  return { layers, used, warnings };
}

export function stackRolesOf(layers) {
  return [...new Set(layers.map((layer) => layer.storeRole).filter(Boolean))];
}

export { FAMILIES, catalogEntry };
