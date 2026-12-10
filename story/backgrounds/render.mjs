// Deterministic renderer for the background kit. Data in, SVG out. No model,
// no clock, no random number, no locale. Every number is rounded, every id is
// fixed by data order, so the same scene and view give byte-identical bytes.
//
// The four views come from one set of layers. A layer is in shot when the view
// yaw falls in its visibleYaw range. Its horizontal placement follows the yaw
// and its depth (parallax); its height scale and vertical drop follow the
// shared camera in rig.json. See README.md for the exact formulas.

import { loadRig, coversYaw, normalizeYaw } from './scene.schema.mjs';

// Cutouts and lights have a fixed paint slot: a near rain layer (z > 45) must
// cover a window, a wall (z < 45) must stay behind it.
const CUTOUT_Z = 45;
const LIGHT_Z = 50;
const FRAME_WIDTH = { window: 14, door: 16, vent: 8, hatch: 10, puddle: 0 };
const VOID = '#04070c';
// A neutral frame, not the scene accent: a window is not a neon sign.
const FRAME = '#39434f';

const RIG = loadRig();

const f = (value, digits = 2) => {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return String(Object.is(rounded, -0) ? 0 : rounded);
};

function resolveColor(value, palette) {
  if (typeof value === 'string' && value.startsWith('@')) return palette[value.slice(1)];
  return value;
}

function motion(depth, view, scene, rig) {
  const { width, height } = scene.size;
  const radians = (view.yaw * Math.PI) / 180;
  const sweep = width * (rig.fovDeg / 360) * depth * Math.sin(radians);
  const scaleY = 1 + 0.04 * depth * Math.cos(radians);
  const drop = (0.064 * height * depth * Math.cos(radians)) / rig.eyeHeight;
  const horizon = rig.horizon * height;
  return {
    transform: `translate(${f(sweep)} ${f(drop)}) translate(0 ${f(horizon)}) scale(1 ${f(scaleY, 3)}) translate(0 ${f(-horizon)})`,
  };
}

function gradientMarkup(gradient, palette, defs) {
  const id = `g${defs.length}`;
  if (gradient.type === 'linear') {
    const angle = ((gradient.angle ?? 90) * Math.PI) / 180;
    const dx = Math.cos(angle) / 2;
    const dy = Math.sin(angle) / 2;
    defs.push(`<linearGradient id="${id}" x1="${f(0.5 - dx, 3)}" y1="${f(0.5 - dy, 3)}" x2="${f(0.5 + dx, 3)}" y2="${f(0.5 + dy, 3)}"><stop offset="0" stop-color="${resolveColor(gradient.from, palette)}"/><stop offset="1" stop-color="${resolveColor(gradient.to, palette)}"/></linearGradient>`);
  } else {
    defs.push(`<radialGradient id="${id}" cx="${f(gradient.cx, 3)}" cy="${f(gradient.cy, 3)}" r="${f(gradient.r, 3)}"><stop offset="0" stop-color="${resolveColor(gradient.from, palette)}"/><stop offset="1" stop-color="${resolveColor(gradient.to, palette)}"/></radialGradient>`);
  }
  return `url(#${id})`;
}

// mode "art" keeps the authored paint. mode "mask" forces a solid white shape:
// a silhouette has no gradients and no partial opacity.
function paint(shape, palette, defs, mode) {
  const attrs = [];
  const fill = mode === 'mask'
    ? (shape.type === 'line' ? undefined : (shape.fill === 'none' ? 'none' : '#fff'))
    : shape.fill;
  if (fill !== undefined) {
    if (typeof fill === 'string') attrs.push(`fill="${fill === 'none' ? 'none' : resolveColor(fill, palette)}"`);
    else attrs.push(`fill="${gradientMarkup(fill, palette, defs)}"`);
  }
  if (shape.stroke !== undefined) attrs.push(`stroke="${mode === 'mask' ? '#fff' : resolveColor(shape.stroke, palette)}"`);
  if (shape.strokeWidth !== undefined) attrs.push(`stroke-width="${f(shape.strokeWidth)}"`);
  if (shape.dash !== undefined) attrs.push(`stroke-dasharray="${shape.dash}"`);
  if (mode === 'art' && shape.opacity !== undefined) attrs.push(`opacity="${f(shape.opacity, 3)}"`);
  return attrs.join(' ');
}

function shapeMarkup(shape, palette, defs, mode = 'art') {
  const attrs = paint(shape, palette, defs, mode);
  if (shape.type === 'rect') {
    return `<rect x="${f(shape.x)}" y="${f(shape.y)}" width="${f(shape.w)}" height="${f(shape.h)}" ${attrs}/>`;
  }
  if (shape.type === 'circle') {
    return `<circle cx="${f(shape.cx)}" cy="${f(shape.cy)}" r="${f(shape.r)}" ${attrs}/>`;
  }
  if (shape.type === 'line') {
    return `<line x1="${f(shape.x1)}" y1="${f(shape.y1)}" x2="${f(shape.x2)}" y2="${f(shape.y2)}" ${attrs}/>`;
  }
  if (shape.type === 'polygon') {
    const points = shape.points.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
    return `<polygon points="${points}" ${attrs}/>`;
  }
  if (shape.type === 'path') return `<path d="${shape.d}" ${attrs}/>`;
  throw new Error(`unknown shape type “${shape.type}”`);
}

function viewOf(yaw) {
  return RIG.views.find((view) => view.yaw === normalizeYaw(yaw)) ?? RIG.views[0];
}

function visibleLayers(scene, view, predicate = () => true) {
  return scene.layers
    .map((layer, index) => ({ layer, index }))
    .filter(({ layer }) => coversYaw(layer.visibleYaw, view.yaw) && predicate(layer))
    .sort((a, b) => a.layer.z - b.layer.z || a.index - b.index);
}

const pointsOf = (polygon) => polygon.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');

function bbox(polygon) {
  const xs = polygon.map(([x]) => x);
  const ys = polygon.map(([, y]) => y);
  return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) };
}

// Mullions are frame, not glass. Window: a cross. Hatch: one vertical bar.
// Vent: four slats. Door and puddle: none.
function mullionRects(opening) {
  if (opening.kind === 'door' || opening.kind === 'puddle') return [];
  const { x1, x2, y1, y2 } = bbox(opening.polygon);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const bars = [];
  if (opening.kind === 'window' || opening.kind === 'hatch') bars.push({ x: cx - 4, y: y1, w: 8, h: y2 - y1 });
  if (opening.kind === 'window') bars.push({ x: x1, y: cy - 4, w: x2 - x1, h: 8 });
  if (opening.kind === 'vent') {
    for (let i = 1; i <= 4; i += 1) {
      const y = y1 + ((y2 - y1) * i) / 5;
      bars.push({ x: x1, y: y - 2, w: x2 - x1, h: 4 });
    }
  }
  return bars;
}

const rectsMarkup = (bars, fill) => bars
  .map((bar) => `<rect x="${f(bar.x)}" y="${f(bar.y)}" width="${f(bar.w)}" height="${f(bar.h)}" fill="${fill}"/>`)
  .join('');

// An opening is drawn only where its plate belongs: one of its two named
// layers must be in shot. The id stays in every view as a marker and every
// mask keeps the full plate set, so a compositor never loses a cutout.
function openingShown(opening, scene, view) {
  return [opening.interiorLayer, opening.exteriorLayer].some((id) => {
    const layer = scene.layers.find((entry) => entry.id === id);
    return Boolean(layer && coversYaw(layer.visibleYaw, view.yaw));
  });
}

function openingView(opening, scene, view, palette, defs) {
  const frame = FRAME_WIDTH[opening.kind];
  if (!openingShown(opening, scene, view)) {
    return `<g id="cutout-${opening.id}" data-cutout="${opening.id}" data-kind="${opening.kind}"/>`;
  }
  const transform = motion(opening.depth, view, scene, RIG).transform;
  const points = pointsOf(opening.polygon);
  const parts = [`<g id="cutout-${opening.id}" data-cutout="${opening.id}" data-kind="${opening.kind}" transform="${transform}">`];
  // Glass stays see-through: the plate behind the pane still reads. An
  // unglazed opening is a solid void.
  if (opening.kind !== 'puddle') {
    parts.push(opening.glass
      ? `<polygon points="${points}" fill="${VOID}" opacity="0.72"/>`
      : `<polygon points="${points}" fill="${VOID}"/>`);
  }
  if (opening.glass) parts.push(`<polygon points="${points}" fill="${palette.accent}" opacity="${opening.kind === 'puddle' ? '0.06' : '0.1'}"/>`);
  const bars = mullionRects(opening);
  if (frame > 0) {
    const clip = `c${defs.length}`;
    defs.push(`<clipPath id="${clip}"><polygon points="${points}"/></clipPath>`);
    parts.push(`<polygon points="${points}" fill="none" stroke="${FRAME}" stroke-width="${f(frame)}"/>`);
    if (bars.length) {
      parts.push(`<g clip-path="url(#${clip})" fill="${FRAME}">${rectsMarkup(bars, FRAME)}</g>`);
    }
  }
  parts.push('</g>');
  return parts.join('');
}

// Inset a convex polygon by a fixed distance. The lines are offset toward the
// inside and adjacent lines are intersected, so a window's glass follows the
// frame instead of shrinking toward a guessed centre.
function insetPolygon(points, distance) {
  if (distance <= 0) return points;
  const n = points.length;
  const area = points.reduce((sum, [x, y], index) => {
    const [nx, ny] = points[(index + 1) % n];
    return sum + x * ny - nx * y;
  }, 0);
  const orientation = area >= 0 ? 1 : -1;
  const lines = points.map(([x1, y1], index) => {
    const [x2, y2] = points[(index + 1) % n];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy) || 1;
    // For a positive shoelace (clockwise on screen, y down), (-dy, dx) points in.
    const nx = (-dy / length) * orientation;
    const ny = (dx / length) * orientation;
    return { x: x1 + nx * distance, y: y1 + ny * distance, dx, dy };
  });
  const result = [];
  for (let index = 0; index < n; index += 1) {
    const a = lines[(index - 1 + n) % n];
    const b = lines[index];
    const denominator = a.dx * b.dy - a.dy * b.dx;
    if (Math.abs(denominator) < 1e-9) {
      result.push([b.x, b.y]);
      continue;
    }
    const t = ((b.x - a.x) * b.dy - (b.y - a.y) * b.dx) / denominator;
    result.push([a.x + a.dx * t, a.y + a.dy * t]);
  }
  return result;
}

function maskShell(scene, inner, extraDefs = '') {
  const { width, height } = scene.size;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" data-mask-root="true">${extraDefs}<rect width="${width}" height="${height}" fill="#000"/>${inner}</svg>`;
}

function buildMasks(scene, view, palette) {
  const { width, height } = scene.size;
  const defs = [];
  const glass = [];
  const frame = [];
  const openingParts = [];
  const silhouette = [];

  for (const opening of scene.cutouts.openings) {
    const stroke = FRAME_WIDTH[opening.kind];
    const transform = motion(opening.depth, view, scene, RIG).transform;
    const points = pointsOf(opening.polygon);
    const shown = openingShown(opening, scene, view);
    let clip = null;
    openingParts.push(`<polygon id="cutout-${opening.id}" points="${points}" transform="${transform}" fill="#fff"/>`);
    if (stroke > 0) {
      clip = `c${defs.length}`;
      defs.push(`<clipPath id="${clip}"><polygon points="${points}"/></clipPath>`);
      const bars = rectsMarkup(mullionRects(opening), '#fff');
      frame.push(`<g id="frame-${opening.id}" transform="${transform}"><polygon points="${points}" fill="none" stroke="#fff" stroke-width="${f(stroke)}"/>${bars ? `<g clip-path="url(#${clip})">${bars}</g>` : ''}</g>`);
      if (shown) {
        // A shown wall hole is void in the silhouette; its frame is seen. A
        // puddle is a surface, not a hole, and never subtracts the floor.
        silhouette.push(`<polygon points="${points}" transform="${transform}" fill="#000"/>`);
        silhouette.push(`<polygon points="${points}" transform="${transform}" fill="none" stroke="#fff" stroke-width="${f(stroke)}"/>`);
        if (bars) silhouette.push(`<g transform="${transform}" clip-path="url(#${clip})">${bars}</g>`);
      }
    } else if (shown && opening.kind !== 'puddle') {
      silhouette.push(`<polygon points="${points}" transform="${transform}" fill="#000"/>`);
    }
    if (opening.glass) {
      // The frame stroke is centred, so half of it covers the pane edge. Inset
      // by half the width: the glass meets the inner edge with no black ring.
      const inner = insetPolygon(opening.polygon, stroke / 2);
      glass.push(`<polygon id="glass-${opening.id}" points="${pointsOf(inner)}" transform="${transform}" fill="#fff"/>`);
      if (clip) {
        // Mullions are frame, so they are not part of the reflective pane.
        const bars = rectsMarkup(mullionRects(opening), '#000');
        glass.push(`<g transform="${transform}" clip-path="url(#${clip})" data-mullions="${opening.id}">${bars}</g>`);
      }
    }
  }

  const silhouetteLayers = visibleLayers(scene, view, (layer) => layer.depth > 0);
  const artOf = (layer) => {
    const transform = motion(layer.depth, view, scene, RIG).transform;
    const shapes = layer.art.map((shape) => shapeMarkup(shape, palette, [], 'mask')).join('');
    return `<g id="silhouette-${layer.id}" transform="${transform}">${shapes}</g>`;
  };
  const before = silhouetteLayers.filter(({ layer }) => layer.z <= CUTOUT_Z).map(({ layer }) => artOf(layer));
  const after = silhouetteLayers.filter(({ layer }) => layer.z > CUTOUT_Z).map(({ layer }) => artOf(layer));

  return {
    glass: maskShell(scene, glass.join(''), defs.join('')),
    frame: maskShell(scene, frame.join(''), defs.join('')),
    opening: maskShell(scene, openingParts.join('')),
    silhouette: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" data-mask-root="true">${defs.length ? `<defs>${defs.join('')}</defs>` : ''}<rect width="${width}" height="${height}" fill="#000"/>${before.join('')}${silhouette.join('')}${after.join('')}</svg>`,
  };
}

function reflectionSources(scene, view) {
  return scene.cutouts.reflective.map((entry) => ({
    entry,
    view: viewOf(entry.source === 'opposite' ? view.yaw + 180 : RIG.views.find((candidate) => candidate.id === entry.source)?.yaw ?? view.yaw),
  }));
}

// The body of one view: background, layers, cutouts, lights, all in paint order.
function viewBody(scene, view, palette) {
  const defs = [];
  const painters = [];
  const { width, height } = scene.size;
  const background = `<rect width="${width}" height="${height}" fill="${palette.sky}"/>`;

  scene.layers.forEach((layer, index) => {
    if (!coversYaw(layer.visibleYaw, view.yaw)) return;
    painters.push({
      z: layer.z,
      tie: index,
      markup: () => {
        const transform = motion(layer.depth, view, scene, RIG).transform;
        const shapes = layer.art.map((shape) => shapeMarkup(shape, palette, defs, 'art')).join('');
        return `<g id="layer-${layer.id}" data-depth="${f(layer.depth, 3)}" transform="${transform}">${shapes}</g>`;
      },
    });
  });

  painters.push({
    z: CUTOUT_Z,
    tie: 1e6,
    markup: () => {
      const parts = scene.cutouts.openings.map((opening) => openingView(opening, scene, view, palette, defs));
      for (const entry of scene.cutouts.reflective) {
        parts.push(`<g id="reflective-${entry.id}" data-cutout="${entry.id}" data-reflective="${entry.source}"/>`);
      }
      return parts.join('');
    },
  });

  painters.push({
    z: LIGHT_Z,
    tie: 2e6,
    markup: () => scene.lights.map((light) => {
      if (light.intensity <= 0) return '';
      const alpha = Math.min(0.5, 0.07 * light.intensity);
      const id = `l${defs.length}`;
      defs.push(`<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${resolveColor(light.color, palette)}" stop-opacity="${f(alpha, 3)}"/><stop offset="0.55" stop-color="${resolveColor(light.color, palette)}" stop-opacity="${f(alpha * 0.35, 3)}"/><stop offset="1" stop-color="${resolveColor(light.color, palette)}" stop-opacity="0"/></radialGradient>`);
      return `<circle id="light-${light.id}" cx="${f(light.x * width)}" cy="${f(light.y * height)}" r="${f(light.radius * width)}" fill="url(#${id})"/>`;
    }).join(''),
  });

  painters.sort((a, b) => a.z - b.z || a.tie - b.tie);
  const body = painters.map((painter) => painter.markup()).join('');
  return { markup: `${background}${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${body}` };
}

// The plate seen from the named angle. It is the view body without its own
// reflection, so a mirror cannot recurse. The first reflective entry defines
// the plate; later entries only add cutout ids to the view, because the view
// contract has exactly one `reflection`.
function renderReflection(scene, view) {
  const sources = reflectionSources(scene, view);
  if (sources.length === 0) throw new Error(`${scene.id}: no reflective entry`);
  const { entry, view: source } = sources[0];
  const body = viewBody(scene, source, scene.palette);
  const { width, height } = scene.size;
  return {
    sourceView: source.id,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" data-reflection="true" data-source-view="${source.id}"><g data-cutout="${entry.id}" data-source-view="${source.id}" data-opacity="${f(entry.opacity, 3)}" opacity="${f(entry.opacity, 3)}">${body.markup}</g></svg>`,
  };
}

export function renderView(scene, viewId) {
  const view = RIG.views.find((candidate) => candidate.id === viewId);
  if (!view) throw new Error(`unknown view “${viewId}”, expect ${RIG.views.map((entry) => entry.id).join(', ')}`);
  const { width, height } = scene.size;
  const palette = scene.palette;
  const body = viewBody(scene, view, palette);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" data-scene="${scene.id}" data-view="${viewId}">${body.markup}</svg>`;
  return {
    svg,
    width,
    height,
    view: viewId,
    masks: buildMasks(scene, view, palette),
    reflection: renderReflection(scene, view),
  };
}
