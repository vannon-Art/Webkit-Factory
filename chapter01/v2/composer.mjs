// V2 layer composer. A panel is a scene graph, not a flattened image.
// Layer types: plate, image, cutout, silhouette, camera, terminal, diagram, prop, glow, linear, rain, scanlines, vignette, grain, text, overlay.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { drawEffect, effectSource, cutoutBox } from './effects.mjs';
import { fitBubble, BubbleOverflowError } from './bubble.mjs';
import { mulberry32, hashString } from './random.mjs';
import { contactShadowBox } from './contact-shadow.mjs';
import { loadCast } from './cast.mjs';
import { drawShade, drawTornDivider, pageDressing } from './page-dressing.mjs';
import {
  ROOT, CAMERA_MODES, PALETTE, rgba, rr, wrap, image, imageCache, matteKey, getMatteStats,
  drawPlateLayer, drawImageLayer, drawCutoutLayer, drawSilhouetteLayer,
  drawCameraLayer, drawTerminalLayer, drawDiagramLayer, drawPropLayer,
  drawSourceLayer, drawRoomLayer, drawPlaceholderLayer, getKeyStats,
  drawRadialGlow, drawLinearLayer, drawRain, drawScanlines, drawVignette, drawGrain,
} from './composer-layers.mjs';

export const LAYOUT_FORMAT = 'agent-factory.layout/1';
export { ROOT, CAMERA_MODES, rgba, getMatteStats, getKeyStats, image };

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

const FONT_DIR = path.join(ROOT, 'assets/fonts');
const FONTS = [
  ['Barlow-Regular.ttf', 'Barlow'],
  ['Barlow-Medium.ttf', 'BarlowMed'],
  ['Barlow-SemiBold.ttf', 'BarlowSemi'],
  ['Barlow-Italic.ttf', 'BarlowItalic'],
  ['BarlowCondensed-ExtraBold.ttf', 'BarlowCond'],
  ['Bangers-Regular.ttf', 'Bangers'],
  ['CourierPrime.ttf', 'Mono'],
];
for (const [file, alias] of FONTS) {
  const abs = path.join(FONT_DIR, file);
  // A missing TTF must fail the build, not fall back to a system font: glyph
  // shapes and text metrics differ per machine, so the page would no longer
  // be the page the layout guard measured. The fonts are tracked inputs.
  if (!fs.existsSync(abs)) throw new Error(`composer: Font fehlt: assets/fonts/${file} (npm ci / checkout unvollständig)`);
  if (!GlobalFonts.registerFromPath(abs, alias)) throw new Error(`composer: Font nicht lesbar: assets/fonts/${file}`);
}

const layerList = (panelOrLayers) => Array.isArray(panelOrLayers) ? panelOrLayers : (panelOrLayers?.layers || []);

export async function preloadLayers(panelOrLayers) {
  for (const layer of layerList(panelOrLayers)) {
    if (layer.placeholder) continue;
    if (layer.type === 'room' && layer.src) {
      await image(layer.src);
      for (const hole of layer.holes || []) await image(hole.src, { key: hole.key || true });
    } else if (layer.type === 'opening' && layer.src) {
      await image(layer.src, { key: layer.key || true });
    } else if (layer.type === 'prop' && layer.src) {
      await image(layer.src, { key: layer.key || true });
    } else if ((layer.type === 'cutout' || layer.type === 'silhouette') && layer.src) {
      await image(layer.src, { matte: layer.matteFinish !== false });
    } else if ((layer.type === 'plate' || layer.type === 'image') && layer.src) {
      await image(layer.src);
    }
    if (layer.type === 'effect') {
      const src = effectSource(layer);
      if (src) await image(src);
    }
  }
}

export const SCENE_LABEL_BOX = { x: 28, y: 28, w: 520, h: 42 };

/* Layout ist Geometrie, nicht Geschmack. Die Zeichenfunktionen und der
   Geometrie-Recorder (layoutPanel) benutzen dieselben Helfer, damit der Guard
   genau das prüft, was der Renderer wirklich malt. */

// The reserved area is page data, never a constant. The layout names where a
// speech bubble belongs; this composer only fits text into it.
function reservePx(reserve, W, H) {
  if (!reserve) return null;
  return { x: reserve.x * W, y: reserve.y * H, w: reserve.w * W, h: reserve.h * H };
}

// A reserved band is left-aligned: the bubbles form one straight edge, the
// reading path does not zigzag. The gutter keeps the accent border off the band.
const RESERVE_GUTTER = 14;

function dialoguePlacements(ctx, lines, W, H, reserve = null) {
  if (!lines?.length) return [];
  if (reserve) {
    const reserveBox = reservePx(reserve, W, H);
    if (reserveBox.x < -0.5 || reserveBox.y < -0.5 || reserveBox.x + reserveBox.w > W + 0.5 || reserveBox.y + reserveBox.h > H + 0.5) {
      throw new Error(`Sprechblase: reservierte Fläche ${Math.round(reserveBox.w)}x${Math.round(reserveBox.h)} bei ${Math.round(reserveBox.x)},${Math.round(reserveBox.y)} liegt außerhalb des Panels ${W}x${H}`);
    }
    const out = [];
    let y = reserveBox.y;
    // The bubble is fitted into the band minus the gutter, so a left-aligned
    // bubble can never leave the reserve on the right.
    const fitBox = { ...reserveBox, x: reserveBox.x + RESERVE_GUTTER, w: reserveBox.w - RESERVE_GUTTER };
    for (const line of lines) {
      const fitted = fitBubble(ctx, line, fitBox, speakerStyle(line.speaker));
      // The story may shorten or drop the tail: a place that speaks has no
      // mouth to point at, and a tail into nothing accuses the wrong figure.
      const m = { ...fitted, tail: Number.isFinite(line.tail) ? line.tail : fitted.tail };
      if (y + m.h + m.tail > reserveBox.y + reserveBox.h + 0.5) {
        throw new BubbleOverflowError({
          speaker: line.speaker,
          reserve: reserveBox,
          needed: y + m.h + m.tail - reserveBox.y,
          lines: out.length + 1,
          size: m.size,
          reason: `${out.length + 1} Blase(n) brauchen ${Math.round(y + m.h + m.tail - reserveBox.y)}px, reserviert sind ${Math.round(reserveBox.h)}px`,
        });
      }
      out.push({ line, x: reserveBox.x + RESERVE_GUTTER, y, m });
      // Two boxes with a paper edge need air between them; without the edge
      // they read as one bubble with a divider. Frozen pages keep 10 px.
      y += m.h + m.tail + (speakerStyle(line.speaker).edge ? 18 : 10);
    }
    return out;
  }
  if (lines.length === 1 && lines[0].text.length > 80) {
    const m = bubbleMetrics(ctx, lines[0], 850);
    return [{ line: lines[0], x: (W - m.w) / 2, y: H - m.h - 62, m }];
  }
  const left = lines.filter((l) => l.side === 'left');
  const right = lines.filter((l) => l.side !== 'left');
  const sides = Number(left.length > 0) + Number(right.length > 0);
  const halfCell = Math.floor((W - 84 - 24) / Math.max(sides, 1));
  const maxW = Math.min(lines.length > 2 ? 470 : 510, halfCell);
  const out = [];
  const place = (arr, side) => {
    let y = H - 54;
    for (let i = arr.length - 1; i >= 0; i--) {
      const m = bubbleMetrics(ctx, arr[i], maxW);
      y -= m.h;
      out.push({ line: arr[i], x: side === 'left' ? 42 : W - m.w - 42, y, m });
      y -= 10;
    }
  };
  place(left, 'left');
  place(right, 'right');
  return out;
}

function captionBox(ctx, data, W, H) {
  const size = 22;
  ctx.font = `${size}px BarlowItalic`;
  const lines = wrap(ctx, data.text, 700);
  const pad = 20;
  const lineH = size * 1.4;
  const h = pad * 2 + lines.length * lineH;
  const x = 42;
  const y = data.pos === 'bottom' ? H - h - 48 : 92;
  return { x, y, w: 760, h, lines, size, pad, lineH };
}

function coverLayout(ctx, layer, W, H) {
  const text = String(layer.data?.text || '').trim();
  if (!text) return [];
  const scale = W / 1080;
  const items = [];
  const push = (subtype, value, x, y, size, font) => {
    ctx.font = `${size}px ${font}`;
    items.push({ subtype, text: value, x, y, size, font, w: ctx.measureText(value).width });
  };
  if (layer.subtype === 'cover-kicker') {
    push(layer.subtype, text.toUpperCase(), W * 0.055, H * 0.058, Math.round(17 * scale), 'BarlowSemi');
  } else if (layer.subtype === 'cover-title') {
    const size = Math.round(78 * scale);
    ctx.font = `${size}px BarlowCond`;
    wrap(ctx, text, W * 0.88).slice(0, 3).forEach((line, i) => push(layer.subtype, line, W * 0.055, H * 0.12 + i * size * 1.03, size, 'BarlowCond'));
  } else if (layer.subtype === 'cover-subtitle') {
    const size = Math.round(25 * scale);
    ctx.font = `${size}px Barlow`;
    wrap(ctx, text, W * 0.62).slice(0, 2).forEach((line, i) => push(layer.subtype, line, W * 0.055, H * 0.905 + i * 34 * scale, size, 'Barlow'));
  } else if (layer.subtype === 'cover-tagline') {
    push(layer.subtype, text, W * 0.055, H * 0.315, Math.round(19 * scale), 'BarlowItalic');
  } else if (layer.subtype === 'cover-credits') {
    push(layer.subtype, text.toUpperCase(), W * 0.055, H * 0.955, Math.round(13 * scale), 'Mono');
  }
  return items;
}

export function applyLayers(ctx, panelOrLayers, W, H) {
  const order = [...layerList(panelOrLayers)].sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
  for (const layer of order) {
    // V1 overlays are explicitly baked into the plate. They remain in the plan
    // as metadata, but the renderer must not draw them twice.
    if (layer.render === false) continue;
    ctx.save();
    ctx.globalAlpha = layer.opacity ?? 1;
    ctx.globalCompositeOperation = layer.blend || 'source-over';
    switch (layer.type) {
      case 'placeholder': drawPlaceholderLayer(ctx, layer, W, H); break;
      case 'plate': drawPlateLayer(ctx, layer, W, H); break;
      case 'image': drawImageLayer(ctx, layer, W, H); break;
      case 'room': drawRoomLayer(ctx, layer, W, H); break;
      case 'opening': drawSourceLayer(ctx, layer, W, H); break;
      case 'cutout': drawCutoutLayer(ctx, layer, W, H); break;
      case 'silhouette': drawSilhouetteLayer(ctx, layer, W, H); break;
      case 'camera': drawCameraLayer(ctx, layer, W, H); break;
      case 'terminal': drawTerminalLayer(ctx, layer, W, H); break;
      case 'diagram': drawDiagramLayer(ctx, layer, W, H); break;
      case 'prop': layer.src ? drawSourceLayer(ctx, layer, W, H) : drawPropLayer(ctx, layer, W, H); break;
      case 'glow': drawRadialGlow(ctx, layer, W, H); break;
      case 'linear': drawLinearLayer(ctx, layer, W, H); break;
      case 'rain': drawRain(ctx, layer, W, H); break;
      case 'scanlines': drawScanlines(ctx, layer, W, H); break;
      case 'vignette': drawVignette(ctx, layer, W, H); break;
      case 'grain': drawGrain(ctx, layer, W, H); break;
      case 'effect': drawEffect(ctx, layer, W, H, imageCache.get(effectSource(layer))); break;
      case 'text': drawTextLayer(ctx, layer, W, H); break;
      case 'shade': drawShade(ctx, { x: 0, y: 0, w: W, h: H }, layer.alpha ?? 0.45, layer.color); break;
      case 'overlay': throw new Error('Overlay-Layer ist nur als baked Metadata erlaubt');
      default: throw new Error(`Unbekannter Layer-Typ: ${layer.type}`);
    }
    ctx.restore();
  }
}

/* --------------------------------------------------------------- text */

function drawSceneLabel(ctx, data) {
  const s = data;
  if (!s) return;
  const box = SCENE_LABEL_BOX;
  ctx.save();
  ctx.fillStyle = 'rgba(3,8,14,0.74)';
  rr(ctx, box.x, box.y, box.w, box.h, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.shinon;
  ctx.fillRect(box.x, box.y, 3, box.h);
  ctx.font = '13px BarlowSemi';
  ctx.fillStyle = PALETTE.shinon;
  ctx.fillText(`SCENE ${s.id} / ${s.time} / ${s.location}`, box.x + 16, box.y + 27);
  ctx.restore();
}

const SPEAKER_STYLE = {
  vannon: { label: 'VANNON', accent: PALETTE.vannon, fill: '#f7f3e9', ink: '#0b1018', border: PALETTE.ink, size: 23, font: 'Barlow' },
  shinon: { label: 'SHINON / TERMINAL', accent: PALETTE.shinon, fill: 'rgba(3,9,17,0.96)', ink: '#e5edf7', border: PALETTE.shinon, size: 20, font: 'Mono' },
  lhytaria: { label: 'LHYTARIA', accent: '#c7d2fe', fill: '#f2effd', ink: '#121020', border: '#2a2748', size: 21, font: 'Barlow' },
  lillith: { label: 'LILLITH', accent: '#e879f9', fill: '#f8eefb', ink: '#1d0b1a', border: '#4a1b3f', size: 21, font: 'Barlow' },
};
function speakerStyle(id) {
  return SPEAKER_STYLE[id] || SPEAKER_STYLE.vannon;
}

// A story that is not Abnahme 01 brings its own voices. The story data names
// label and colours; nothing here invents a speaker for an unknown id (that
// would put the wrong name on a page). Registration is inert for the seven
// frozen pages: they only ever ask for ids that already exist.
export function registerSpeakerStyle(id, style = {}) {
  if (!id || typeof id !== 'string') throw new Error('registerSpeakerStyle: id fehlt');
  const base = SPEAKER_STYLE.vannon;
  SPEAKER_STYLE[id] = {
    ...base,
    ...style,
    label: String(style.label || id).toUpperCase(),
    size: Number.isFinite(style.size) ? style.size : base.size,
    font: style.font || base.font,
  };
  return SPEAKER_STYLE[id];
}

export const speakerIds = () => Object.keys(SPEAKER_STYLE);

function bubbleMetrics(ctx, line, maxW) {
  const style = speakerStyle(line.speaker);
  const size = style.size;
  const font = style.font;
  const padX = 22;
  const padTop = 16;
  const labelH = 18;
  const padBottom = 16;
  const lineH = size * 1.34;
  ctx.font = `${size}px ${font}`;
  const lines = wrap(ctx, line.text, maxW - padX * 2);
  return { w: maxW, h: padTop + labelH + lines.length * lineH + padBottom, lines, size, font, lineH, padX, padTop, labelH, style };
}

function fillIsDark(fill) {
  const value = String(fill || '').trim();
  const hex = value.startsWith('#') ? value.slice(1) : null;
  if (hex) {
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return (r * 0.299 + g * 0.587 + b * 0.114) < 96;
  }
  const match = value.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!match) return false;
  const [, r, g, b] = match.map(Number);
  return (r * 0.299 + g * 0.587 + b * 0.114) < 96;
}

function bubblePath(ctx, x, y, w, h, tail = 20, side = 'left', wobble = 0) {
  // A hand-drawn edge: the outline is sampled and jittered with a seed taken
  // from the box, so fill, clip and stroke share one path. Even tailed bubbles
  // wobble on top/left/right; only the bottom edge stays straight where the
  // tail grows. Corner samples get a larger amplitude than the middle, so the
  // edge reads as hand-drawn, not as a uniform sine wave.
  if (wobble > 0) {
    const rnd = mulberry32(hashString(`bubble:${Math.round(x)}:${Math.round(y)}:${Math.round(w)}:${Math.round(h)}`));
    const steps = 12 + Math.round(wobble * 2) + (Math.round(x) % 3);
    const wobbleAt = (t) => {
      // t in [0,1] along the edge: corners (near 0/1) wobble more.
      const corner = Math.min(t, 1 - t) < 0.18 ? 1.8 : 0.55;
      return (rnd() - 0.5) * 2 * wobble * corner;
    };
    const sample = (x0, y0, x1, y1, pts) => {
      for (let i = 0; i < steps; i += 1) {
        const t = i / steps;
        pts.push([x0 + (x1 - x0) * t + wobbleAt(t), y0 + (y1 - y0) * t + wobbleAt(t)]);
      }
    };
    const r = 13;
    const pts = [];
    // top edge (left to right)
    sample(x + r, y, x + w - r, y, pts);
    // right edge (top to bottom)
    sample(x + w, y + r, x + w, y + h - r, pts);
    // bottom edge: straight segments around the tail
    const first = side === 'right' ? x + w - 36 : x + 56;
    const second = side === 'right' ? x + w - 56 : x + 36;
    const tipX = side === 'right' ? x + w - 20 : x + 20;
    if (tail > 0) {
      sample(x + w - r, y + h, first, y + h, pts);
      pts.push([tipX, y + h + tail]);
      sample(second, y + h, x + r, y + h, pts);
    } else {
      sample(x + w - r, y + h, x + r, y + h, pts);
    }
    // left edge (bottom to top)
    sample(x, y + h - r, x, y + r, pts);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    ctx.closePath();
    return;
  }
  const r = 13;
  // The tail points down-left or down-right, whichever side the speaker is on.
  const first = side === 'right' ? x + w - 36 : x + 56;
  const second = side === 'right' ? x + w - 56 : x + 36;
  const tipX = side === 'right' ? x + w - 20 : x + 20;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  if (tail > 0) {
    ctx.lineTo(first, y + h);
    ctx.lineTo(tipX, y + h + tail);
    ctx.lineTo(second, y + h);
  }
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function bubbleShade(ctx, x, y, w, h, fill, tailDrop = 24) {
  const dark = fillIsDark(fill);
  const gradient = ctx.createLinearGradient(0, y, 0, y + h);
  if (dark) {
    gradient.addColorStop(0, 'rgba(255,255,255,0.10)');
    gradient.addColorStop(0.32, 'rgba(255,255,255,0.035)');
    gradient.addColorStop(0.62, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.20)');
  } else {
    gradient.addColorStop(0, 'rgba(255,255,255,0.36)');
    gradient.addColorStop(0.24, 'rgba(255,255,255,0.10)');
    gradient.addColorStop(0.58, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(12,7,18,0.10)');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h + tailDrop);
}

function drawBubble(ctx, x, y, line, m) {
  const style = m.style || speakerStyle(line.speaker);
  const accent = style.accent;
  const fill = style.fill;
  const ink = style.ink;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.58)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = fill;
  ctx.strokeStyle = style.border;
  ctx.lineWidth = line.speaker === 'shinon' ? 2 : 3;
  ctx.lineJoin = 'round';
  const tail = m.tail ?? 20;
  const side = line.tailSide === 'right' ? 'right' : 'left';
  const wobble = Number.isFinite(style.wobble) ? style.wobble : 0;
  bubblePath(ctx, x, y, m.w, m.h, tail, side, wobble);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  bubblePath(ctx, x, y, m.w, m.h, tail, side, wobble);
  ctx.clip();
  bubbleShade(ctx, x, y, m.w, m.h, fill, Math.max(0, tail));
  ctx.restore();
  // A dark bubble on a dark page has no edge of its own. A paper ring under
  // the accent border gives the shape a boundary without changing the night.
  if (style.edge) {
    bubblePath(ctx, x - 1, y - 1, m.w + 2, m.h + 2, tail, side, wobble);
    ctx.strokeStyle = style.edge;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  bubblePath(ctx, x, y, m.w, m.h, tail, side, wobble);
  ctx.stroke();
  ctx.textAlign = 'left';
  const labelH = line.label === false ? 0 : m.labelH;
  if (line.label !== false) {
    ctx.font = `${Math.max(9, (style.labelSize || 11) - 2)}px BarlowSemi`;
    ctx.fillStyle = accent;
    ctx.fillText(style.label, x + m.padX, y + m.padTop + 11);
  }
  ctx.font = `${m.size}px ${m.font}`;
  ctx.fillStyle = ink;
  m.lines.forEach((l, i) => {
    const r = (mulberry32(hashString(`line:${Math.round(x)}:${Math.round(y)}:${i}`))() - 0.5) * 0.017; // ~±0.5 deg
    ctx.save();
    ctx.translate(x + m.padX, y + m.padTop + labelH + m.size + i * m.lineH);
    ctx.rotate(r);
    ctx.fillText(l, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}

function drawDialogue(ctx, lines, W, H, reserve = null) {
  for (const place of dialoguePlacements(ctx, lines, W, H, reserve)) {
    drawBubble(ctx, place.x, place.y, place.line, place.m);
  }
}

// The drawn tail tip, in panel pixels. The build uses it to prove a tail is
// not pointing at a face; nothing else reads it.
export function tailTip(place) {
  const tail = place.m.tail ?? 20;
  if (!(tail > 0)) return null;
  const side = place.line.tailSide === 'right' ? 'right' : 'left';
  return { x: side === 'right' ? place.x + place.m.w - 20 : place.x + 20, y: place.y + place.m.h + tail };
}

function drawCaption(ctx, data, W, H) {
  if (!data?.text) return;
  ctx.save();
  const g = captionBox(ctx, data, W, H);
  ctx.fillStyle = 'rgba(3,8,14,0.84)';
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, g.x, g.y, g.w, g.h, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.vannon;
  ctx.fillRect(g.x, g.y, 4, g.h);
  ctx.fillStyle = 'rgba(247,242,231,0.94)';
  g.lines.forEach((l, i) => ctx.fillText(l, g.x + g.pad, g.y + g.pad + g.size + i * g.lineH));
  ctx.restore();
}

function drawSfx(ctx, sfx, W, H) {
  for (const s of sfx || []) {
    ctx.save();
    const size = s.size || 56;
    ctx.font = `${size}px Bangers`;
    ctx.translate((s.x ?? 0.5) * W, (s.y ?? 0.3) * H);
    ctx.rotate(((s.rotate || 0) * Math.PI) / 180);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 9;
    ctx.strokeText(String(s.text).toUpperCase(), 0, 0);
    ctx.fillStyle = s.color || PALETTE.vannon;
    ctx.shadowColor = s.color || PALETTE.vannon;
    ctx.shadowBlur = 22;
    ctx.fillText(String(s.text).toUpperCase(), 0, 0);
    ctx.restore();
  }
}

const COVER_FILL = {
  'cover-kicker': PALETTE.shinon,
  'cover-title': '#f4efe3',
  'cover-subtitle': 'rgba(244,239,227,0.86)',
  'cover-tagline': PALETTE.vannon,
  'cover-credits': 'rgba(244,239,227,0.6)',
};

function drawCoverText(ctx, layer, W, H) {
  const items = coverLayout(ctx, layer, W, H);
  if (!items.length) return;
  const scale = W / 1080;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,0.72)';
  ctx.shadowBlur = 22 * scale;
  ctx.shadowOffsetY = 5 * scale;
  for (const item of items) {
    if (item.subtype === 'cover-kicker') {
      ctx.fillStyle = PALETTE.shinon;
      ctx.fillRect(item.x, item.y - 15 * scale, 56 * scale, 3 * scale);
    }
    ctx.font = `${item.size}px ${item.font}`;
    ctx.fillStyle = COVER_FILL[item.subtype] || '#f4efe3';
    ctx.fillText(item.text, item.x, item.y);
    if (item.subtype === 'cover-credits') {
      ctx.fillStyle = PALETTE.shinon;
      ctx.fillRect(W * 0.055, H * 0.965, 34 * scale, 2 * scale);
    }
  }
  ctx.restore();
}

function drawTextLayer(ctx, layer, W, H) {
  switch (layer.subtype) {
    case 'sceneLabel': drawSceneLabel(ctx, layer.data, W); break;
    case 'cover-kicker':
    case 'cover-title':
    case 'cover-subtitle':
    case 'cover-tagline':
    case 'cover-credits': drawCoverText(ctx, layer, W, H); break;
    case 'caption': drawCaption(ctx, layer.data, W, H); break;
    case 'dialogue': drawDialogue(ctx, layer.lines, W, H, layer.reserve || null); break;
    case 'sfx': drawSfx(ctx, layer.sfx, W, H); break;
    default: throw new Error(`Unbekannter Text-Layer-Subtyp: ${layer.subtype}`);
  }
}

// Every visible part of a panel becomes a layer. The contract keeps the
// direction fields (emotion/acting/camera/composition); this compiler turns
// the actual drawing instructions into a serializable, panel-agnostic plan.
// A legacy V1 page can be supplied as a full-page `plate`. Its text/overlay
// data is still serialized as separate metadata layers, but marked as baked:
// the pixels are already in the plate and must not be painted twice.
export function compilePanelLayers(panel, { plate = null } = {}) {
  const baked = Boolean(plate);
  const layers = plate
    ? [{ id: 'plate', type: 'plate', src: plate, z: -1000, intent: 'V1-Rasterbasis; keine semantische Figur/kein semantischer Hintergrund' }]
    : [...(panel.layers || [])];
  const textLayer = (layer) => ({ ...layer, render: !baked, bakedIntoPlate: baked });
  let z = 1000;
  if (panel.sceneLabel) {
    layers.push(textLayer({ id: 'text-scene-label', type: 'text', subtype: 'sceneLabel', z: z++, data: panel.sceneLabel, intent: 'Scene-Label als Text-Layer' }));
  }
  if (panel.caption) {
    layers.push(textLayer({ id: 'text-caption', type: 'text', subtype: 'caption', z: z++, data: { text: panel.caption, pos: panel.captionPos || 'top' }, intent: 'Caption als Text-Layer' }));
  }
  if (panel.dialogue?.length) {
    // `bubble` is the area the layout reserves, in panel fractions. The text
    // layer carries it so the renderer can never place a bubble elsewhere.
    const reserve = panel.bubble ? { x: panel.bubble.x, y: panel.bubble.y, w: panel.bubble.w, h: panel.bubble.h } : null;
    layers.push(textLayer({ id: 'text-dialogue', type: 'text', subtype: 'dialogue', z: z++, lines: panel.dialogue, reserve, intent: 'Sprechblasen im reservierten Bereich' }));
  }
  for (const [i, sfx] of (panel.sfx || []).entries()) {
    layers.push(textLayer({ id: `text-sfx-${i + 1}`, type: 'text', subtype: 'sfx', z: z++, sfx: [sfx], intent: 'SFX als Text-Layer' }));
  }
  for (const [role, value] of [
    ['kicker', panel.kicker],
    ['title', Array.isArray(panel.title) ? panel.title.join(' ') : panel.title],
    ['subtitle', panel.subtitle],
    ['tagline', panel.tagline],
    ['credits', panel.credits],
  ]) {
    if (!value) continue;
    layers.push(textLayer({ id: `text-cover-${role}`, type: 'text', subtype: `cover-${role}`, z: z++, data: { text: value }, intent: `Cover-${role} als Text-Layer` }));
  }
  if (panel.overlay) {
    layers.push({ id: `overlay-${panel.overlay}`, type: 'overlay', subtype: panel.overlay, z: 950, render: false, bakedIntoPlate: baked, data: { overlay: panel.overlay }, intent: 'V1-Overlay; im Plate eingebrannt' });
  }
  for (const [kind, data] of [
    ['terminal', panel.terminal],
    ['ui', panel.ui],
    ['game', panel.game],
    ['seven', panel.seven],
    ['note', panel.note],
  ]) {
    if (!data) continue;
    layers.push({ id: `overlay-${kind}`, type: 'overlay', subtype: kind, z: 951, render: false, bakedIntoPlate: baked, data: { [kind]: data }, intent: `V1-${kind}-Overlay; im Plate eingebrannt` });
  }
  return layers;
}

export async function composeLayerPlan(layers, { width = 1080, height } = {}) {
  if (!Number.isFinite(height)) throw new Error('composeLayerPlan benötigt height');
  await preloadLayers(layers);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, width, height);
  applyLayers(ctx, layers, width, height);
  return canvas;
}

export async function composePanel(panel, { width = 1080 } = {}) {
  const height = panel.height;
  if (!Number.isFinite(height)) throw new Error('composePanel benötigt height');
  if (!panel.cells?.length) {
    // A tear needs a page split; a single-layer page would drop it silently.
    if (panel.break) throw new Error(`${panel.id}: break auf einer Seite ohne Zellen`);
    return composeLayerPlan(compilePanelLayers(panel), { width, height });
  }
  // A manga page is a stack of clipped panels, not one poster. Each cell is
  // rendered on its own canvas at cell size and then placed in the page.
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, width, height);
  for (const cell of panel.cells) {
    const r = cell.rect;
    const cw = Math.max(1, Math.round(r.w * width));
    const ch = Math.max(1, Math.round(r.h * height));
    const x = Math.round(r.x * width);
    const y = Math.round(r.y * height);
    const sub = await composeLayerPlan(compilePanelLayers({ ...cell, height: ch }), { width: cw, height: ch });
    ctx.save();
    rr(ctx, x, y, cw, ch, cell.radius ?? 2);
    ctx.clip();
    ctx.drawImage(sub, x, y);
    ctx.restore();
    // On a torn page the sheet has no frames: the tear is the only border.
    if (!panel.break && cell.border !== false) {
      ctx.save();
      ctx.strokeStyle = 'rgba(2,4,8,0.92)';
      ctx.lineWidth = 3;
      rr(ctx, x + 1.5, y + 1.5, cw - 3, ch - 3, cell.radius ?? 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Both the pixels and the layout record come from this one dressing.
  const dressing = pageDressing(panel, { width, height });
  if (dressing?.rect) drawTornDivider(ctx, { ...dressing.rect, seed: dressing.seed });
  return canvas;
}

/* ------------------------------------------------------------- geometry */

// The renderer reports the boxes it draws. It never decides whether they are
// good. layout-guard.mjs judges the record; the build copies it into
// report.json so the proof can check it without re-rendering.
let castIndex = null;
function castVariantFor(src) {
  if (!castIndex) {
    castIndex = new Map();
    for (const character of loadCast().characters || []) {
      for (const variant of character.variants || []) {
        // Keyed by file name, so a store cache path and a repo path both hit.
        castIndex.set(path.basename(variant.store || variant.file), { ...variant, characterId: character.id });
      }
    }
  }
  return castIndex.get(path.basename(src)) || null;
}

const round4 = (value) => Math.round(value * 10000) / 10000;
const boxOf = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });

async function layoutSingle(panel, width) {
  const height = panel.height;
  if (!Number.isFinite(height)) throw new Error('layoutPanel benötigt height');
  const layers = compilePanelLayers(panel);
  await preloadLayers(layers);
  const ctx = createCanvas(8, 8).getContext('2d');
  const text = [];
  const actors = [];
  const plates = [];
  // Every object that stands on the floor reports its base line, its z and its
  // contact shadow. The depth gate judges this record, not the pixels.
  const depth = [];
  const shadowRecord = (layer, { cx, floorY, width }) => {
    if (!layer.light) return { mode: 'legacy', floorY: round4(floorY) };
    const shadow = contactShadowBox({ cx, floorY, width, light: layer.light });
    return {
      mode: 'floor',
      floorY: round4(shadow.floorY),
      box: boxOf(shadow.x, shadow.y, shadow.w, shadow.h),
      light: shadow.light,
    };
  };

  for (const layer of [...layers].sort((a, b) => (a.z ?? 0) - (b.z ?? 0))) {
    if (layer.render === false) continue;
    if (layer.type === 'cutout' || layer.type === 'silhouette') {
      const img = imageCache.get(matteKey(layer.src)) || imageCache.get(layer.src);
      if (!img) continue;
      const box = cutoutBox(img, layer, width, height);
      const floorY = Number.isFinite(layer.floor) ? layer.floor * height : box.dy + box.dh;
      // Only a stack layer reports depth. A free z layer (the seven Abnahme
      // pages) keeps its frozen record.
      if (layer.storeRole) {
        depth.push({
          id: layer.id || path.basename(layer.src),
          file: path.basename(layer.src),
          role: layer.storeRole,
          z: layer.z ?? 0,
          box: boxOf(box.dx, box.dy, box.dw, box.dh),
          floor: round4(floorY / height),
          shadow: shadowRecord(layer, { cx: box.cx, floorY, width: box.dw }),
        });
      }
      const variant = castVariantFor(layer.src);
      const face = variant?.anchors?.face;
      // The head is a fraction of the drawn height, not of the narrower side.
      const headRadius = variant?.framing === 'close' ? 0.17 : 0.07;
      const anchorX = layer.mirror && Array.isArray(face) ? 1 - face[0] : face?.[0];
      actors.push({
        src: layer.src,
        file: path.basename(layer.src),
        character: variant?.characterId || null,
        variant: variant?.id || null,
        slot: variant?.slot || null,
        rect: layer.rect || null,
        mirror: Boolean(layer.mirror),
        box: boxOf(box.dx, box.dy, box.dw, box.dh),
        source: { w: img.width, h: img.height },
        scale: round4(box.dw / img.width),
        face: Array.isArray(face)
          ? { x: Math.round(box.dx + anchorX * box.dw), y: Math.round(box.dy + face[1] * box.dh), r: Math.round(headRadius * box.dh) }
          : null,
      });
      continue;
    }
    if (layer.type === 'plate' || layer.type === 'image') {
      const img = imageCache.get(layer.src);
      if (!img) continue;
      const r = layer.rect || { x: 0, y: 0, w: 1, h: 1 };
      const bw = r.w * width;
      const bh = r.h * height;
      const ir = img.width / img.height;
      const tr = bw / bh;
      const zoom = layer.zoom || 1;
      const sw = ir > tr ? (img.height / zoom) * tr : img.width / zoom;
      // drawPlateLayer stretches to W x H; image layers crop like coverDraw.
      const scale = layer.type === 'plate' ? Math.max(width / img.width, height / img.height) : bw / sw;
      plates.push({
        src: layer.src,
        file: path.basename(layer.src),
        kind: layer.type,
        source: { w: img.width, h: img.height },
        box: boxOf(r.x * width, r.y * height, bw, bh),
        scale: round4(scale),
      });
      continue;
    }
    if (layer.type === 'prop') {
      const r = layer.rect || { x: 0.1, y: 0.7, w: 0.16, h: 0.16 };
      const floorY = Number.isFinite(layer.floor) ? layer.floor * height : (r.y + r.h) * height;
      if (!layer.storeRole) continue;
      depth.push({
        id: layer.id || layer.prop || 'prop',
        file: layer.src ? path.basename(layer.src) : null,
        role: layer.storeRole,
        z: layer.z ?? 0,
        box: boxOf(r.x * width, r.y * height, r.w * width, r.h * height),
        floor: round4(floorY / height),
        shadow: shadowRecord(layer, { cx: (r.x + r.w / 2) * width, floorY, width: r.w * width }),
      });
      continue;
    }
    if (layer.type !== 'text') continue;
    if (layer.subtype === 'dialogue') {
      for (const place of dialoguePlacements(ctx, layer.lines || [], width, height, layer.reserve || null)) {
        const tail = place.m.tail ?? 20;
        const box = boxOf(place.x, place.y, place.m.w, place.m.h + tail);
        const record = { kind: 'dialogue', speaker: place.line.speaker, box };
        // Only a reserved bubble carries the reserve and its text metrics; a
        // free-floating bubble keeps its frozen record.
        if (layer.reserve) {
          const r = reservePx(layer.reserve, width, height);
          record.reserve = boxOf(r.x, r.y, r.w, r.h);
          record.lines = place.m.lines.length;
          record.size = place.m.size;
        }
        text.push(record);
      }
    } else if (layer.subtype === 'caption') {
      const g = captionBox(ctx, layer.data, width, height);
      text.push({ kind: 'caption', box: boxOf(g.x, g.y, g.w, g.h) });
    } else if (layer.subtype === 'sceneLabel') {
      text.push({ kind: 'sceneLabel', box: { ...SCENE_LABEL_BOX } });
    } else if (layer.subtype === 'sfx') {
      for (const s of layer.sfx || []) {
        const size = s.size || 56;
        ctx.font = `${size}px Bangers`;
        const w = ctx.measureText(String(s.text).toUpperCase()).width;
        text.push({ kind: 'sfx', approximate: true, box: boxOf((s.x ?? 0.5) * width - w / 2, (s.y ?? 0.3) * height - size, w, size * 1.2) });
      }
    } else if (String(layer.subtype).startsWith('cover-')) {
      for (const item of coverLayout(ctx, layer, width, height)) {
        text.push({ kind: item.subtype, box: boxOf(item.x, item.y - item.size, item.w, item.size * 1.2) });
      }
    }
  }
  const out = { format: LAYOUT_FORMAT, width, height, text, actors, plates };
  // A page with no standing stack layer gets no key at all: the frozen Abnahme
  // report must stay byte-identical.
  if (depth.length) out.depth = depth;
  return out;
}

// Page-level geometry. Cells are offset into page coordinates and carry their
// clip rect, so the guard can tell "cropped on purpose" from "head cut off".
export async function layoutPanel(panel, { width = 1080 } = {}) {
  const height = panel.height;
  if (!Number.isFinite(height)) throw new Error('layoutPanel benötigt height');
  if (!panel.cells?.length) {
    if (panel.break) throw new Error(`${panel.id}: break auf einer Seite ohne Zellen`);
    const single = await layoutSingle(panel, width);
    return { ...single, width, height };
  }
  const page = { format: LAYOUT_FORMAT, width, height, kind: panel.layoutKind || 'panels', cells: [], text: [], actors: [], plates: [] };
  const depth = [];
  if (panel.overlay) page.overlay = panel.overlay;
  if (Number.isFinite(panel.shade)) page.shade = panel.shade;
  const dressing = pageDressing(panel, { width, height });
  if (dressing) {
    page.break = {
      axis: dressing.axis, at: dressing.at, seed: dressing.seed,
      band: dressing.rect
        ? { x: Math.round(dressing.rect.x), y: Math.round(dressing.rect.y), w: Math.round(dressing.rect.w), h: Math.round(dressing.rect.h) }
        : null,
    };
  }
  for (const cell of panel.cells) {
    const r = cell.rect;
    const cw = Math.max(1, Math.round(r.w * width));
    const ch = Math.max(1, Math.round(r.h * height));
    const x = Math.round(r.x * width);
    const y = Math.round(r.y * height);
    const clip = { x, y, w: cw, h: ch };
    page.cells.push(clip);
    const sub = await layoutSingle({ ...cell, height: ch }, cw);
    for (const item of sub.text) {
      const entry = { ...item, clip, box: { ...item.box, x: item.box.x + x, y: item.box.y + y } };
      // The reserved area travels with the text, in page coordinates.
      if (item.reserve) entry.reserve = { ...item.reserve, x: item.reserve.x + x, y: item.reserve.y + y };
      page.text.push(entry);
    }
    for (const actor of sub.actors) {
      page.actors.push({
        ...actor,
        clip,
        box: { ...actor.box, x: actor.box.x + x, y: actor.box.y + y },
        face: actor.face ? { ...actor.face, x: actor.face.x + x, y: actor.face.y + y } : null,
      });
    }
    for (const plate of sub.plates) page.plates.push({ ...plate, x, y, clip });
    for (const item of sub.depth || []) {
      const box = { ...item.box, x: item.box.x + x, y: item.box.y + y };
      const shadow = item.shadow
        ? { ...item.shadow, floorY: item.shadow.floorY + y, ...(item.shadow.box ? { box: { ...item.shadow.box, x: item.shadow.box.x + x, y: item.shadow.box.y + y } } : {}) }
        : null;
      depth.push({ ...item, clip, box, shadow });
    }
  }
  if (depth.length) page.depth = depth;
  return page;
}
