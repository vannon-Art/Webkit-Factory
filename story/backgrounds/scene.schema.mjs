// Schema and loader for the background kit: ten places, each drawn once as a
// small set of vector layers and rendered from four camera angles.
//
// A scene is data. The renderer is the only code: no model, no clock, no random
// number. Validation is a list of concrete errors, so a broken scene names the
// exact field instead of failing later in the renderer.
//
// Files:
//   rig.json        the four views and the shared camera numbers
//   locations.json  old story spelling -> place id (an alias table, not a key)
//   scenes/*.json   one place per file

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIR = path.dirname(fileURLToPath(import.meta.url));
export const RIG_FILE = path.join(DIR, 'rig.json');
export const LOCATIONS_FILE = path.join(DIR, 'locations.json');
export const SCENES_DIR = path.join(DIR, 'scenes');

export const VIEW_IDS = ['front', 'left', 'back', 'right'];
export const YAW_BY_VIEW = { front: 0, left: 90, back: 180, right: 270 };
// A puddle is an opening too: the ground cut-out that mirrors a sign.
export const OPENING_KINDS = ['window', 'door', 'puddle', 'vent', 'hatch'];
// The values the story layer may name. The map is the contract for ten scenes.
export const LOCATION_KEYS = [
  'backstreet', 'city-normal', 'workshop', 'server-room', 'stairwell',
  'door', 'robot-rain', 'rooftop', 'lobby', 'apartment',
];

export const SCENE_KEYS = new Set(['id', 'label', 'location', 'size', 'palette', 'layers', 'cutouts', 'lights']);
export const LAYER_KEYS = new Set(['id', 'depth', 'z', 'visibleYaw', 'art']);
export const OPENING_KEYS = new Set(['id', 'kind', 'depth', 'polygon', 'interiorLayer', 'exteriorLayer', 'glass']);
export const REFLECTIVE_KEYS = new Set(['id', 'source', 'opacity']);
export const LIGHT_KEYS = new Set(['id', 'x', 'y', 'color', 'radius', 'intensity']);
export const RIG_KEYS = new Set(['views', 'eyeHeight', 'fovDeg', 'horizon']);

const SHAPE_KEYS = {
  rect: new Set(['type', 'x', 'y', 'w', 'h', 'fill', 'opacity', 'stroke', 'strokeWidth', 'dash']),
  circle: new Set(['type', 'cx', 'cy', 'r', 'fill', 'opacity', 'stroke', 'strokeWidth', 'dash']),
  polygon: new Set(['type', 'points', 'fill', 'opacity', 'stroke', 'strokeWidth', 'dash']),
  path: new Set(['type', 'd', 'fill', 'opacity', 'stroke', 'strokeWidth', 'dash']),
  line: new Set(['type', 'x1', 'y1', 'x2', 'y2', 'stroke', 'strokeWidth', 'opacity', 'dash']),
};
const GRADIENT_KEYS = {
  linear: new Set(['type', 'from', 'to', 'angle']),
  radial: new Set(['type', 'from', 'to', 'cx', 'cy', 'r']),
};

const KEBAB = /^[a-z0-9][a-z0-9-]*$/;
const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const PATH_DATA = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]+$/;
const DASH = /^[0-9. ]+$/;

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const isNum = (value) => typeof value === 'number' && Number.isFinite(value);
const isInt = (value) => Number.isInteger(value);

function missing(object, keys, where, errors) {
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(object, key)) errors.push(`${where}.${key}: required field is missing.`);
  }
}

function unknown(object, allowed, where, errors) {
  for (const key of Object.keys(object)) {
    if (!allowed.has(key)) errors.push(`${where}.${key}: unknown field.`);
  }
}

function readJson(file) {
  if (!fs.existsSync(file)) throw new Error(`missing file: ${path.relative(process.cwd(), file)}`);
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${path.basename(file)} is not valid JSON: ${error.message}`);
  }
}

export function loadRig(file = RIG_FILE) {
  return readJson(file);
}

// The alias table is a document with a `format` and an `until` date. Scene
// validation reads only the map: a story spelling in, a place id out.
export function loadLocations(file = LOCATIONS_FILE) {
  const doc = readJson(file);
  if (!doc.aliases || typeof doc.aliases !== 'object' || Array.isArray(doc.aliases)) {
    throw new Error(`${path.basename(file)}: „aliases“ fehlt (agent-factory.place-aliases/1)`);
  }
  return doc.aliases;
}

export function loadScene(file) {
  return readJson(file);
}

// Every scene file, sorted by name so the CLI and the check are deterministic.
export function sceneFiles(dir = SCENES_DIR) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => path.join(dir, name));
}

export function loadScenes(dir = SCENES_DIR) {
  return sceneFiles(dir).map((file) => {
    const scene = loadScene(file);
    const base = path.basename(file, '.json');
    return { file, base, scene };
  });
}

// y in [0, 360); 360 is the same yaw as 0.
export function normalizeYaw(value) {
  const wrapped = ((value % 360) + 360) % 360;
  return wrapped === 0 ? 0 : wrapped;
}

export function coversYaw(range, yaw) {
  const [from, to] = range;
  if (from === 0 && to === 360) return true;
  const target = normalizeYaw(yaw);
  return from <= to ? target >= from && target <= to : target >= from || target <= to;
}

function colorError(value, palette, where) {
  if (typeof value !== 'string' || !value) return `${where}: colour is missing.`;
  if (value === 'none') return null;
  if (value.startsWith('@')) {
    const key = value.slice(1);
    return palette && Object.prototype.hasOwnProperty.call(palette, key)
      ? null
      : `${where}: palette key “${key}” does not exist.`;
  }
  return HEX.test(value) ? null : `${where}: “${value}” is not a colour.`;
}

function validateGradient(value, palette, where, errors) {
  if (!isObject(value)) {
    errors.push(`${where}: gradient must be an object.`);
    return;
  }
  if (!Object.prototype.hasOwnProperty.call(GRADIENT_KEYS, value.type)) {
    errors.push(`${where}.type: expect linear or radial.`);
    return;
  }
  unknown(value, GRADIENT_KEYS[value.type], where, errors);
  missing(value, value.type === 'linear' ? ['type', 'from', 'to'] : ['type', 'from', 'to', 'cx', 'cy', 'r'], where, errors);
  for (const key of ['from', 'to']) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
    const problem = colorError(value[key], palette, `${where}.${key}`);
    if (problem) errors.push(problem);
  }
  if (value.type === 'linear') {
    if (value.angle !== undefined && !(isNum(value.angle) && value.angle >= 0 && value.angle <= 360)) {
      errors.push(`${where}.angle: number 0..360 expected.`);
    }
  } else {
    for (const key of ['cx', 'cy']) {
      if (value[key] !== undefined && !(isNum(value[key]) && value[key] >= 0 && value[key] <= 1)) {
        errors.push(`${where}.${key}: number 0..1 expected.`);
      }
    }
    if (value.r !== undefined && !(isNum(value.r) && value.r > 0 && value.r <= 1)) {
      errors.push(`${where}.r: number 0..1 expected.`);
    }
  }
}

function validateFill(value, palette, where, errors) {
  if (isObject(value)) validateGradient(value, palette, where, errors);
  else {
    const problem = colorError(value, palette, where);
    if (problem) errors.push(problem);
  }
}

function validateShape(shape, index, palette, where, errors) {
  const at = `${where}[${index}]`;
  if (!isObject(shape)) {
    errors.push(`${at}: shape must be an object.`);
    return;
  }
  if (!Object.prototype.hasOwnProperty.call(SHAPE_KEYS, shape.type)) {
    errors.push(`${at}.type: expect ${Object.keys(SHAPE_KEYS).join(', ')}.`);
    return;
  }
  unknown(shape, SHAPE_KEYS[shape.type], at, errors);
  const numbers = {
    rect: ['x', 'y', 'w', 'h'],
    circle: ['cx', 'cy', 'r'],
    line: ['x1', 'y1', 'x2', 'y2'],
  }[shape.type] || [];
  for (const key of numbers) {
    if (!isNum(shape[key])) errors.push(`${at}.${key}: number is missing.`);
  }
  if (shape.type === 'rect' && (shape.w <= 0 || shape.h <= 0)) errors.push(`${at}: w and h must be positive.`);
  if (shape.type === 'circle' && shape.r <= 0) errors.push(`${at}.r: must be positive.`);
  if (shape.type === 'polygon') {
    if (!Array.isArray(shape.points) || shape.points.length < 3) {
      errors.push(`${at}.points: at least 3 points expected.`);
    } else {
      shape.points.forEach((point, pointIndex) => {
        if (!Array.isArray(point) || point.length !== 2 || !isNum(point[0]) || !isNum(point[1])) {
          errors.push(`${at}.points[${pointIndex}]: [x, y] expected.`);
        }
      });
    }
  }
  if (shape.type === 'path') {
    if (typeof shape.d !== 'string' || !shape.d || shape.d.length > 20000 || !PATH_DATA.test(shape.d)) {
      errors.push(`${at}.d: path data is missing or contains an unsupported character.`);
    }
  }
  if (shape.fill !== undefined) validateFill(shape.fill, palette, `${at}.fill`, errors);
  if (shape.stroke !== undefined) {
    const problem = colorError(shape.stroke, palette, `${at}.stroke`);
    if (problem) errors.push(problem);
  }
  const hasFill = shape.type === 'line' ? false : shape.fill !== undefined && shape.fill !== 'none';
  const hasStroke = shape.stroke !== undefined;
  if (!hasFill && !hasStroke) errors.push(`${at}: a shape needs fill or stroke.`);
  if (shape.opacity !== undefined && !(isNum(shape.opacity) && shape.opacity >= 0 && shape.opacity <= 1)) {
    errors.push(`${at}.opacity: number 0..1 expected.`);
  }
  if (shape.strokeWidth !== undefined && !(isNum(shape.strokeWidth) && shape.strokeWidth > 0)) {
    errors.push(`${at}.strokeWidth: positive number expected.`);
  }
  if (shape.dash !== undefined && (typeof shape.dash !== 'string' || !DASH.test(shape.dash))) {
    errors.push(`${at}.dash: numbers separated by spaces expected.`);
  }
}

function validateLayer(layer, index, place, layerIds, palette, errors) {
  const at = `${place}[${index}]`;
  if (!isObject(layer)) {
    errors.push(`${at}: layer must be an object.`);
    return;
  }
  unknown(layer, LAYER_KEYS, at, errors);
  missing(layer, [...LAYER_KEYS], at, errors);
  if (typeof layer.id !== 'string' || !KEBAB.test(layer.id)) errors.push(`${at}.id: kebab-case id expected.`);
  else if (layerIds.has(layer.id)) errors.push(`${at}.id: “${layer.id}” is used twice.`);
  else layerIds.add(layer.id);
  if (!(isNum(layer.depth) && layer.depth >= 0 && layer.depth <= 1)) errors.push(`${at}.depth: number 0..1 expected.`);
  if (!(isInt(layer.z) && layer.z >= 0 && layer.z <= 100)) errors.push(`${at}.z: integer 0..100 expected.`);
  if (!Array.isArray(layer.visibleYaw) || layer.visibleYaw.length !== 2
    || !layer.visibleYaw.every((yaw) => isNum(yaw) && yaw >= 0 && yaw <= 360)
    || layer.visibleYaw[0] === layer.visibleYaw[1]) {
    errors.push(`${at}.visibleYaw: [from, to] in 0..360 expected, from and to different.`);
  } else if (!VIEW_IDS.some((id) => coversYaw(layer.visibleYaw, YAW_BY_VIEW[id]))) {
    errors.push(`${at}.visibleYaw: the range is not in shot from any of the four views.`);
  }
  if (!Array.isArray(layer.art) || layer.art.length === 0) {
    errors.push(`${at}.art: at least one shape expected.`);
  } else {
    layer.art.forEach((shape, shapeIndex) => validateShape(shape, shapeIndex, palette, `${at}.art`, errors));
  }
}

function validateCutouts(cutouts, scene, layerIds, errors) {
  if (!isObject(cutouts)) {
    errors.push('cutouts: object is missing.');
    return;
  }
  unknown(cutouts, new Set(['openings', 'reflective']), 'cutouts', errors);
  missing(cutouts, ['openings', 'reflective'], 'cutouts', errors);
  const ids = new Set();
  if (!Array.isArray(cutouts.openings) || cutouts.openings.length === 0) {
    errors.push('cutouts.openings: at least one opening expected.');
  } else {
    cutouts.openings.forEach((opening, index) => {
      const at = `cutouts.openings[${index}]`;
      if (!isObject(opening)) {
        errors.push(`${at}: opening must be an object.`);
        return;
      }
      unknown(opening, OPENING_KEYS, at, errors);
      missing(opening, [...OPENING_KEYS], at, errors);
      if (typeof opening.id !== 'string' || !KEBAB.test(opening.id)) errors.push(`${at}.id: kebab-case id expected.`);
      else if (ids.has(opening.id)) errors.push(`${at}.id: “${opening.id}” is used twice.`);
      else ids.add(opening.id);
      if (!OPENING_KINDS.includes(opening.kind)) errors.push(`${at}.kind: expect ${OPENING_KINDS.join(', ')}.`);
      if (!(isNum(opening.depth) && opening.depth >= 0 && opening.depth <= 1)) errors.push(`${at}.depth: number 0..1 expected.`);
      if (typeof opening.glass !== 'boolean') errors.push(`${at}.glass: true or false expected.`);
      for (const key of ['interiorLayer', 'exteriorLayer']) {
        if (!layerIds.has(opening[key])) errors.push(`${at}.${key}: “${opening[key]}” is not a layer id.`);
      }
      if (!Array.isArray(opening.polygon) || opening.polygon.length < 3 || opening.polygon.length > 16) {
        errors.push(`${at}.polygon: 3..16 points expected.`);
        return;
      }
      opening.polygon.forEach((point, pointIndex) => {
        if (!Array.isArray(point) || point.length !== 2 || !isNum(point[0]) || !isNum(point[1])) {
          errors.push(`${at}.polygon[${pointIndex}]: [x, y] expected.`);
          return;
        }
        if (point[0] < 0 || point[0] > scene.size.width || point[1] < 0 || point[1] > scene.size.height) {
          errors.push(`${at}.polygon[${pointIndex}]: point is outside the frame.`);
        }
      });
      if (opening.polygon.every((point) => Array.isArray(point) && point.length === 2 && isNum(point[0]) && isNum(point[1]))) {
        let sign = 0;
        for (let i = 0; i < opening.polygon.length; i += 1) {
          const [ax, ay] = opening.polygon[i];
          const [bx, by] = opening.polygon[(i + 1) % opening.polygon.length];
          const [cx, cy] = opening.polygon[(i + 2) % opening.polygon.length];
          const cross = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
          if (cross !== 0) {
            if (sign === 0) sign = Math.sign(cross);
            else if (Math.sign(cross) !== sign) {
              errors.push(`${at}.polygon: the polygon must be convex.`);
              break;
            }
          }
        }
      }
    });
  }
  if (!cutouts.openings?.some((opening) => opening?.glass === true)) {
    errors.push('cutouts.openings: at least one opening needs glass: true.');
  }
  if (!Array.isArray(cutouts.reflective) || cutouts.reflective.length === 0) {
    errors.push('cutouts.reflective: at least one reflective entry expected.');
  } else {
    cutouts.reflective.forEach((entry, index) => {
      const at = `cutouts.reflective[${index}]`;
      if (!isObject(entry)) {
        errors.push(`${at}: entry must be an object.`);
        return;
      }
      unknown(entry, REFLECTIVE_KEYS, at, errors);
      missing(entry, [...REFLECTIVE_KEYS], at, errors);
      if (typeof entry.id !== 'string' || !KEBAB.test(entry.id)) errors.push(`${at}.id: kebab-case id expected.`);
      else if (ids.has(entry.id)) errors.push(`${at}.id: “${entry.id}” is used twice.`);
      else ids.add(entry.id);
      const source = entry.source;
      if (source !== 'opposite' && !VIEW_IDS.includes(source)) {
        errors.push(`${at}.source: expect opposite, front, left, back or right.`);
      }
      if (!(isNum(entry.opacity) && entry.opacity >= 0 && entry.opacity <= 1)) errors.push(`${at}.opacity: number 0..1 expected.`);
    });
  }
}

function validateLights(lights, palette, errors) {
  if (!Array.isArray(lights)) {
    errors.push('lights: list is missing.');
    return;
  }
  const ids = new Set();
  lights.forEach((light, index) => {
    const at = `lights[${index}]`;
    if (!isObject(light)) {
      errors.push(`${at}: light must be an object.`);
      return;
    }
    unknown(light, LIGHT_KEYS, at, errors);
    missing(light, [...LIGHT_KEYS], at, errors);
    if (typeof light.id !== 'string' || !KEBAB.test(light.id)) errors.push(`${at}.id: kebab-case id expected.`);
    else if (ids.has(light.id)) errors.push(`${at}.id: “${light.id}” is used twice.`);
    else ids.add(light.id);
    for (const key of ['x', 'y']) {
      if (!(isNum(light[key]) && light[key] >= 0 && light[key] <= 1)) errors.push(`${at}.${key}: number 0..1 expected.`);
    }
    if (!(isNum(light.radius) && light.radius > 0 && light.radius <= 1)) errors.push(`${at}.radius: number 0..1 expected.`);
    if (!(isNum(light.intensity) && light.intensity >= 0 && light.intensity <= 10)) errors.push(`${at}.intensity: number 0..10 expected.`);
    const problem = colorError(light.color, palette, `${at}.color`);
    if (problem) errors.push(problem);
  });
}

export function validateRig(rig) {
  const errors = [];
  if (!isObject(rig)) return { ok: false, errors: ['rig: object is missing.'] };
  unknown(rig, RIG_KEYS, 'rig', errors);
  missing(rig, [...RIG_KEYS], 'rig', errors);
  if (!Array.isArray(rig.views) || rig.views.length !== 4) {
    errors.push('rig.views: exactly four views expected.');
  } else {
    rig.views.forEach((view, index) => {
      const at = `rig.views[${index}]`;
      if (!isObject(view)) {
        errors.push(`${at}: view must be an object.`);
        return;
      }
      unknown(view, new Set(['id', 'yaw']), at, errors);
      missing(view, ['id', 'yaw'], at, errors);
      if (view.id !== VIEW_IDS[index]) errors.push(`${at}.id: expect “${VIEW_IDS[index]}”.`);
      if (view.yaw !== YAW_BY_VIEW[VIEW_IDS[index]]) errors.push(`${at}.yaw: expect ${YAW_BY_VIEW[VIEW_IDS[index]]}.`);
    });
  }
  if (!(isNum(rig.eyeHeight) && rig.eyeHeight > 0.2 && rig.eyeHeight <= 3)) errors.push('rig.eyeHeight: number 0.2..3 expected.');
  if (!(isNum(rig.fovDeg) && rig.fovDeg >= 20 && rig.fovDeg <= 120)) errors.push('rig.fovDeg: number 20..120 expected.');
  if (!(isNum(rig.horizon) && rig.horizon >= 0 && rig.horizon <= 1)) errors.push('rig.horizon: number 0..1 expected.');
  return { ok: errors.length === 0, errors };
}

export function validateLocations(locations) {
  const errors = [];
  if (!isObject(locations)) return { ok: false, errors: ['locations: object is missing.'] };
  unknown(locations, new Set(LOCATION_KEYS), 'locations', errors);
  for (const key of LOCATION_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(locations, key)) {
      errors.push(`locations.${key}: mapping is missing.`);
      continue;
    }
    if (typeof locations[key] !== 'string' || !KEBAB.test(locations[key])) {
      errors.push(`locations.${key}: kebab-case scene id expected.`);
    }
  }
  return { ok: errors.length === 0, errors };
}

export function validateScene(scene, { rig, locations } = {}) {
  const errors = [];
  if (!isObject(scene)) return { ok: false, errors: ['scene: object is missing.'] };
  unknown(scene, SCENE_KEYS, 'scene', errors);
  missing(scene, [...SCENE_KEYS], 'scene', errors);
  if (typeof scene.id !== 'string' || !KEBAB.test(scene.id)) errors.push('scene.id: kebab-case id expected.');
  if (!isText(scene.label)) errors.push('scene.label: text is missing.');
  if (typeof scene.location !== 'string' || !KEBAB.test(scene.location)) errors.push('scene.location: kebab-case location expected.');

  if (!isObject(scene.size)) {
    errors.push('scene.size: object is missing.');
  } else {
    unknown(scene.size, new Set(['width', 'height']), 'scene.size', errors);
    for (const key of ['width', 'height']) {
      if (!(isInt(scene.size[key]) && scene.size[key] >= 64 && scene.size[key] <= 4096)) {
        errors.push(`scene.size.${key}: integer 64..4096 expected.`);
      }
    }
  }

  const palette = isObject(scene.palette) ? scene.palette : null;
  if (!palette) {
    errors.push('scene.palette: object is missing.');
  } else {
    for (const key of ['sky', 'wall', 'accent']) {
      if (typeof palette[key] !== 'string' || !HEX.test(palette[key])) errors.push(`scene.palette.${key}: hex colour expected.`);
    }
    for (const [key, value] of Object.entries(palette)) {
      if (!KEBAB.test(key)) errors.push(`scene.palette.${key}: key must be kebab-case.`);
      if (key !== 'sky' && key !== 'wall' && key !== 'accent' && (typeof value !== 'string' || !HEX.test(value))) {
        errors.push(`scene.palette.${key}: hex colour expected.`);
      }
    }
  }

  const sizeReady = isObject(scene.size)
    && isInt(scene.size.width) && isInt(scene.size.height) && scene.size.width > 0 && scene.size.height > 0;
  if (sizeReady && typeof scene.location === 'string' && locations) {
    if (!Object.prototype.hasOwnProperty.call(locations, scene.location)) {
      errors.push(`scene.location: “${scene.location}” is not a key in locations.json.`);
    } else if (locations[scene.location] !== scene.id) {
      errors.push(`scene.location: locations.json maps “${scene.location}” to “${locations[scene.location]}”, not “${scene.id}”.`);
    }
  }

  const layerIds = new Set();
  if (!Array.isArray(scene.layers) || scene.layers.length === 0) {
    errors.push('scene.layers: at least one layer expected.');
  } else {
    scene.layers.forEach((layer, index) => validateLayer(layer, index, 'scene.layers', layerIds, palette, errors));
    if (rig && Array.isArray(rig.views)) {
      const yawOf = Object.fromEntries(rig.views.map((view) => [view.id, view.yaw]));
      for (const view of VIEW_IDS) {
        if (!scene.layers.some((layer) => isObject(layer)
          && Array.isArray(layer.visibleYaw)
          && coversYaw(layer.visibleYaw, yawOf[view] ?? YAW_BY_VIEW[view]))) {
          errors.push(`scene.layers: no layer is visible from “${view}”, so the view would be empty.`);
        }
      }
      for (const view of VIEW_IDS) {
        if (!scene.layers.some((layer) => isObject(layer)
          && isNum(layer.depth) && layer.depth > 0
          && Array.isArray(layer.visibleYaw)
          && coversYaw(layer.visibleYaw, yawOf[view] ?? YAW_BY_VIEW[view]))) {
          errors.push(`scene.layers: no layer with depth > 0 is visible from “${view}”, so the silhouette would be empty.`);
        }
      }
    }
  }

  if (sizeReady && Array.isArray(scene.layers) && scene.layers.length > 0 && layerIds.size > 0) {
    validateCutouts(scene.cutouts, scene, layerIds, errors);
  } else if (!isObject(scene.cutouts)) {
    errors.push('scene.cutouts: object is missing.');
  }
  validateLights(scene.lights, palette, errors);
  return { ok: errors.length === 0, errors };
}

// Load and validate every present scene. A file must carry its own name as id:
// two files cannot claim the same place.
export function checkScenes({ rig = loadRig(), locations = loadLocations(), dir = SCENES_DIR } = {}) {
  const errors = [];
  const rigResult = validateRig(rig);
  errors.push(...rigResult.errors);
  const locationResult = validateLocations(locations);
  errors.push(...locationResult.errors);
  const entries = loadScenes(dir);
  if (entries.length === 0) errors.push('scenes/: no scene file found.');
  const ids = new Set();
  for (const { file, base, scene } of entries) {
    const result = validateScene(scene, { rig, locations });
    for (const error of result.errors) errors.push(`${base}.json: ${error}`);
    if (scene?.id !== base) errors.push(`${base}.json: scene.id is “${scene?.id}”, not “${base}”.`);
    if (ids.has(scene?.id)) errors.push(`${base}.json: scene.id “${scene?.id}” is used twice.`);
    ids.add(scene?.id);
  }
  return { ok: errors.length === 0, errors, entries };
}
