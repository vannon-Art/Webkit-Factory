#!/usr/bin/env node
// Turns one place plate into one weather or light state.
//
//   node scripts/place-state.mjs <place-id> <state>
//   node scripts/place-state.mjs vannon-rooftop rain
//
// A state is not a tint. Three things happen, in this order:
//
//   1. Sky replacement. Every rectangle in `sky` of the place mask is filled
//      with the state gradient and feathered into the plate, so dawn and dusk
//      change the light source itself. A place without a sky rectangle keeps
//      its own sky; the state then works through light and particles only.
//   2. Light direction. The place owns the source angle; each state tilts it,
//      so the lit side moves instead of the whole image getting warmer.
//   3. Particles. Rain streaks, fog haze, aftermath smoke and scorch are drawn
//      as geometry, not as noise. A windowless room gets no rain streaks.
//
// Everything is deterministic: positions come from a seeded LCG keyed by place
// and state, never from Math.random or the clock. The same input gives the
// same bytes.
//
// Reads  story/backgrounds/cast-places.json   (files.wide, character)
//        story/backgrounds/place-masks.json    (sky rectangles, light anchor)
// Writes out/places/<character>/<id>-<state>.jpg

import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PLACES = path.join(ROOT, 'story/backgrounds/cast-places.json');
const MASKS = path.join(ROOT, 'story/backgrounds/place-masks.json');

// Sky top and bottom colour, light colour and strength, particle kind.
// `angle` is the direction the light comes from, in degrees, 0 = from the right.
export const STATES = {
  dawn: {
    sky: ['#5a6f9e', '#ffb07a'],
    light: { color: '#ffb070', strength: 0.36, angle: -25, tilt: -12 },
    particles: null,
    grade: { brightness: 1.05, saturation: 1.0 },
    curve: { contrast: 1.02, lift: 6 },
  },
  dusk: {
    sky: ['#1e1840', '#ff8a63'],
    light: { color: '#ff7a4a', strength: 0.4, angle: 200, tilt: 14 },
    particles: null,
    grade: { brightness: 0.98, saturation: 1.06 },
    curve: { contrast: 1.04, lift: 0 },
  },
  rain: {
    sky: ['#141b24', '#37414d'],
    light: { color: '#7d9cb6', strength: 0.14, angle: 250, tilt: 0 },
    particles: { kind: 'rain', count: 1500 },
    grade: { brightness: 0.94, saturation: 0.82 },
    curve: { contrast: 0.94, lift: 2 },
  },
  fog: {
    sky: ['#6b747d', '#c2c8cc'],
    light: { color: '#d7dde2', strength: 0.12, angle: 180, tilt: -6 },
    particles: { kind: 'fog' },
    grade: { brightness: 1.0, saturation: 0.78 },
    curve: { contrast: 0.85, lift: 24 },
  },
  aftermath: {
    sky: ['#241a14', '#7a4227'],
    light: { color: '#c05a2a', strength: 0.32, angle: 160, tilt: 8 },
    particles: { kind: 'dust' },
    grade: { brightness: 1.02, saturation: 1.08 },
    curve: { contrast: 1.02, lift: 4 },
  },
};

function fail(message) {
  console.error(`place-state: ${message}`);
  process.exit(2);
}

// Deterministic generator. Same seed, same sequence, on every machine.
function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function seedOf(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// White rectangles on black, then a box blur so the edge is not a cut.
function buildSkyMask(W, H, rects, alpha = 1, soft = true) {
  if (!rects || rects.length === 0) return null;
  const m = new Float32Array(W * H);
  for (const [x0, y0, x1, y1] of rects) {
    const ax = Math.max(0, Math.round(x0 * W));
    const ay = Math.max(0, Math.round(y0 * H));
    const bx = Math.min(W, Math.round(x1 * W));
    const by = Math.min(H, Math.round(y1 * H));
    // A hard rectangle reads as a pasted block. The default ramps the alpha
    // down over the lower part of the rectangle, so the fill fades into the
    // skyline instead of cutting across it.
    for (let y = ay; y < by; y += 1) {
      const t = (y - ay) / Math.max(1, by - ay);
      const ramp = soft ? (t < 0.1 ? 1 : Math.max(0, 1 - (t - 0.1) / 0.9)) : 1;
      for (let x = ax; x < bx; x += 1) m[y * W + x] = Math.max(0, alpha * ramp);
    }
  }
  const r = Math.max(4, Math.round(W * 0.012));
  const tmp = new Float32Array(W * H);
  for (let y = 0; y < H; y += 1) {
    let sum = 0;
    for (let x = -r; x <= r; x += 1) sum += m[y * W + Math.min(W - 1, Math.max(0, x))];
    for (let x = 0; x < W; x += 1) {
      tmp[y * W + x] = sum / (2 * r + 1);
      sum -= m[y * W + Math.min(W - 1, Math.max(0, x - r))];
      sum += m[y * W + Math.min(W - 1, Math.max(0, x + r + 1))];
    }
  }
  const out = new Float32Array(W * H);
  for (let x = 0; x < W; x += 1) {
    let sum = 0;
    for (let y = -r; y <= r; y += 1) sum += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
    for (let y = 0; y < H; y += 1) {
      out[y * W + x] = sum / (2 * r + 1);
      sum -= tmp[Math.min(H - 1, Math.max(0, y - r)) * W + x];
      sum += tmp[Math.min(H - 1, Math.max(0, y + r + 1)) * W + x];
    }
  }
  return out;
}

function skyGradient(W, H, top, bottom) {
  const [tr, tg, tb] = hexToRgb(top);
  const [br, bg, bb] = hexToRgb(bottom);
  const buf = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y += 1) {
    const t = y / (H - 1);
    const r = tr + (br - tr) * t;
    const g = tg + (bg - tg) * t;
    const b = tb + (bb - tb) * t;
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 3;
      buf[i] = r;
      buf[i + 1] = g;
      buf[i + 2] = b;
    }
  }
  return buf;
}

function drawParticles(buf, W, H, particle, rand, interior = false) {
  if (!particle) return;
  // Inside there is no sky to rain from. Streaks on a wall read as a bug, so
  // a windowless room gets no rain geometry at all; the state then works
  // through light and curve only.
  if (particle.kind === 'rain' && interior) return;
  if (particle.kind === 'rain') {
    const count = particle.count ?? 1000;
    for (let i = 0; i < count; i += 1) {
      const x = rand() * W * 1.2 - W * 0.1;
      const y = rand() * H * 1.1 - H * 0.05;
      const len = 18 + rand() * 46;
      const slant = 0.32 + rand() * 0.18;
      const bright = 90 + rand() * 90;
      const alpha = 0.1 + rand() * 0.22;
      const steps = Math.round(len);
      for (let s = 0; s < steps; s += 1) {
        const px = Math.round(x + s * slant);
        const py = Math.round(y + s);
        if (px < 0 || px >= W || py < 0 || py >= H) continue;
        const i = (py * W + px) * 3;
        buf[i] += (bright - buf[i]) * alpha;
        buf[i + 1] += (bright - buf[i + 1]) * alpha;
        buf[i + 2] += (bright - buf[i + 2]) * alpha;
      }
    }
    return;
  }
  if (particle.kind === 'fog') {
    // Low-frequency haze from smooth blobs, plus a floor lift.
    const blobs = interior ? 14 : 30;
    for (let b = 0; b < blobs; b += 1) {
      const cx = rand() * W;
      const cy = H * (0.3 + rand() * 0.8);
      const r = W * (0.2 + rand() * 0.38);
      const lift = 0.05 + rand() * 0.09;
      const x0 = Math.max(0, Math.round(cx - r));
      const x1 = Math.min(W, Math.round(cx + r));
      const y0 = Math.max(0, Math.round(cy - r * 0.6));
      const y1 = Math.min(H, Math.round(cy + r * 0.6));
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          const dx = (x - cx) / r;
          const dy = (y - cy) / (r * 0.6);
          const d = 1 - (dx * dx + dy * dy);
          if (d <= 0) continue;
          const a = lift * d * d;
          const i = (y * W + x) * 3;
          buf[i] += (196 - buf[i]) * a;
          buf[i + 1] += (203 - buf[i + 1]) * a;
          buf[i + 2] += (210 - buf[i + 2]) * a;
        }
      }
    }
    return;
  }
  if (particle.kind === 'dust') {
    // Warm smoke lying low, so aftermath reads as a place after something
    // happened and not as the same plate with the lights down.
    const smoke = 18;
    for (let b = 0; b < smoke; b += 1) {
      const cx = rand() * W;
      const cy = H * (0.62 + rand() * 0.42);
      const r = W * (0.16 + rand() * 0.28);
      const lift = 0.05 + rand() * 0.09;
      const x0 = Math.max(0, Math.round(cx - r));
      const x1 = Math.min(W, Math.round(cx + r));
      const y0 = Math.max(0, Math.round(cy - r * 0.45));
      const y1 = Math.min(H, Math.round(cy + r * 0.45));
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          const dx = (x - cx) / r;
          const dy = (y - cy) / (r * 0.45);
          const d = 1 - (dx * dx + dy * dy);
          if (d <= 0) continue;
          const a = lift * d * d;
          const i = (y * W + x) * 3;
          buf[i] += (150 - buf[i]) * a;
          buf[i + 1] += (118 - buf[i + 1]) * a;
          buf[i + 2] += (98 - buf[i + 2]) * a;
        }
      }
    }
    // Scorch and debris. Light alone could never separate aftermath from an
    // evening plate; the state needs geometry in the frame.
    // Only on the ground. Soot on a wall or a ceiling reads as a dirty lens,
    // not as a room after a fire.
    const scorch = 16;
    for (let s = 0; s < scorch; s += 1) {
      const cx = rand() * W;
      const cy = H * (0.75 + rand() * 0.24);
      const rx = W * (0.05 + rand() * 0.1);
      const ry = rx * (0.22 + rand() * 0.22);
      const depth = 0.22 + rand() * 0.28;
      const x0 = Math.max(0, Math.round(cx - rx));
      const x1 = Math.min(W, Math.round(cx + rx));
      const y0 = Math.max(0, Math.round(cy - ry));
      const y1 = Math.min(H, Math.round(cy + ry));
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          const dx = (x - cx) / rx;
          const dy = (y - cy) / ry;
          const d = 1 - (dx * dx + dy * dy);
          if (d <= 0) continue;
          const a = depth * d * d;
          const i = (y * W + x) * 3;
          buf[i] += (16 - buf[i]) * a;
          buf[i + 1] += (12 - buf[i + 1]) * a;
          buf[i + 2] += (10 - buf[i + 2]) * a;
        }
      }
    }
    for (let s = 0; s < 90; s += 1) {
      const x = Math.round(rand() * W);
      const y = Math.round(H * (0.6 + rand() * 0.38));
      const w = 2 + Math.round(rand() * 3);
      const a = 0.3 + rand() * 0.4;
      for (let dy = 0; dy < 2; dy += 1) {
        for (let dx = 0; dx < w; dx += 1) {
          const px = x + dx;
          const py = y + dy;
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          const i = (py * W + px) * 3;
          buf[i] += (128 - buf[i]) * a;
          buf[i + 1] += (110 - buf[i + 1]) * a;
          buf[i + 2] += (94 - buf[i + 2]) * a;
        }
      }
    }
    const count = 520;
    for (let i = 0; i < count; i += 1) {
      const x = Math.round(rand() * W);
      const y = Math.round(rand() * H);
      const r = 0.9 + rand() * 2.2;
      const alpha = 0.1 + rand() * 0.24;
      const warm = rand() < 0.18;
      const cr = warm ? 255 : 210;
      const cg = warm ? 176 : 190;
      const cb = warm ? 120 : 175;
      const rr = Math.ceil(r);
      for (let dy = -rr; dy <= rr; dy += 1) {
        for (let dx = -rr; dx <= rr; dx += 1) {
          if (dx * dx + dy * dy > r * r) continue;
          const px = x + dx;
          const py = y + dy;
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          const j = (py * W + px) * 3;
          buf[j] += (cr - buf[j]) * alpha;
          buf[j + 1] += (cg - buf[j + 1]) * alpha;
          buf[j + 2] += (cb - buf[j + 2]) * alpha;
        }
      }
    }
  }
}

const args = process.argv.slice(2);
if (args.length < 2) fail('usage: place-state <place-id> <state>');
const [placeId, stateId] = args;
const state = STATES[stateId];
if (!state) fail(`unknown state "${stateId}". Known: ${Object.keys(STATES).join(', ')}`);

const places = JSON.parse(fs.readFileSync(PLACES, 'utf8'));
const masks = JSON.parse(fs.readFileSync(MASKS, 'utf8'));
const place = places.places.find((p) => p.id === placeId);
if (!place) fail(`unknown place "${placeId}"`);
if (!place.files?.wide) fail(`${placeId} has no wide plate`);
const mask = masks.places[placeId] ?? { sky: [] };

const input = path.join(ROOT, place.files.wide);
if (!fs.existsSync(input)) fail(`missing plate: ${place.files.wide}`);

const graded = await sharp(input).modulate(state.grade).raw().toBuffer({ resolveWithObject: true });
const W = graded.info.width;
const H = graded.info.height;
const C = graded.info.channels;
const buf = new Float32Array(W * H * 3);
for (let i = 0; i < W * H; i += 1) {
  buf[i * 3] = graded.data[i * C];
  buf[i * 3 + 1] = graded.data[i * C + 1];
  buf[i * 3 + 2] = graded.data[i * C + 2];
}

// 1. Sky
const skyMask = buildSkyMask(W, H, mask.sky, mask.alpha ?? 1, mask.soft ?? true);
let skyPixels = 0;
if (skyMask) {
  const sky = skyGradient(W, H, state.sky[0], state.sky[1]);
  for (let p = 0; p < W * H; p += 1) {
    const a = skyMask[p];
    if (a <= 0.001) continue;
    if (a > 0.5) skyPixels += 1;
    const i = p * 3;
    // Mult, not over. A flat fill kills the cloud texture and reads as a
    // pasted block; multiplying the state colour with the plate luminance
    // keeps clouds, roofs and skyline in place and only moves the light.
    const l = (0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2]) / 255;
    const k = 0.42 + 0.78 * l;
    for (let c = 0; c < 3; c += 1) {
      const target = Math.min(255, sky[i + c] * k);
      buf[i + c] += (target - buf[i + c]) * a;
    }
  }
}

// 2. Light direction
// The place owns the light source; the state only tilts it. Without the tilt
// the five state angles were dead code and every state lit from one side.
const lightAngle = (mask.light?.angle ?? 180) + (state.light.tilt ?? 0);
const rad = (lightAngle * Math.PI) / 180;
const lx = Math.cos(rad);
const ly = Math.sin(rad);
const [lr, lg, lb] = hexToRgb(state.light.color);
for (let y = 0; y < H; y += 1) {
  const ny = y / (H - 1) - 0.5;
  for (let x = 0; x < W; x += 1) {
    const nx = x / (W - 1) - 0.5;
    const u = 0.5 + (nx * lx + ny * ly);
    const w = Math.min(1, Math.max(0, u));
    // Cubed, so the gradient is a clear falloff from one side instead of an
    // even warm wash over the whole frame.
    const a = state.light.strength * w * w * w;
    const i = (y * W + x) * 3;
    buf[i] += (lr - buf[i]) * a;
    buf[i + 1] += (lg - buf[i + 1]) * a;
    buf[i + 2] += (lb - buf[i + 2]) * a;
  }
}

// 3. Contrast curve. This is what separates fog from a grey tint: fog lifts
// the blacks and flattens the range, so shapes lose their edge.
const curve = state.curve ?? { contrast: 1, lift: 0 };
for (let i = 0; i < W * H * 3; i += 1) {
  buf[i] = (buf[i] - 128) * curve.contrast + 128 + curve.lift;
}

// 4. Particles
drawParticles(buf, W, H, state.particles, lcg(seedOf(`${placeId}:${stateId}`)), mask.interior === true);

const outBuf = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H * 3; i += 1) outBuf[i] = Math.max(0, Math.min(255, Math.round(buf[i])));

const outPath = path.join(ROOT, 'out/places', place.character, `${placeId}-${stateId}.jpg`);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
await sharp(outBuf, { raw: { width: W, height: H, channels: 3 } })
  .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
  .toFile(outPath);

const share = ((skyPixels / (W * H)) * 100).toFixed(1);
console.log(`${placeId} ${stateId} -> ${path.relative(ROOT, outPath)} (${W}x${H}, sky ${share}%, particles ${state.particles?.kind ?? 'none'})`);
