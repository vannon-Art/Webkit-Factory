// Greenscreen key for store layers that ship their matte as green instead of
// alpha (`opening-<place>-<type>.png`, `prop-<place>-<object>.png`).
//
// A plain threshold key leaves a green fringe on every edge. The measured case
// is the wave-2 window opening: "a green fringe sits on the left window jamb"
// (store inbox/wave-2/REPORT.md). So the key does three things, in this order:
//
//   1. threshold  green is not colour, it is absence: g > r+t and g > b+t
//   2. choke      pull the matte in by N px, so no green survives on the edge
//   3. despill    for the pixels that keep alpha, cap green at max(r, b)
//
// The output is a PNG buffer with a real alpha channel. Deterministic, no
// random, no locale: the same input bytes give the same output bytes.
import sharp from 'sharp';

export const KEY_DEFAULTS = Object.freeze({ threshold: 40, choke: 1, feather: 1, despill: true });

function boxBlurAlpha(alpha, width, height, radius) {
  if (radius <= 0) return alpha;
  const out = new Uint8Array(alpha.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sum = 0;
      let count = 0;
      for (let dy = -radius; dy <= radius; dy += 1) {
        const sy = y + dy;
        if (sy < 0 || sy >= height) continue;
        for (let dx = -radius; dx <= radius; dx += 1) {
          const sx = x + dx;
          if (sx < 0 || sx >= width) continue;
          sum += alpha[sy * width + sx];
          count += 1;
        }
      }
      out[y * width + x] = Math.round(sum / count);
    }
  }
  return out;
}

export function keyPixels(data, width, height, options = {}) {
  const { threshold, choke, feather, despill } = { ...KEY_DEFAULTS, ...options };
  const out = Buffer.from(data);
  const alpha = new Uint8Array(width * height);
  for (let i = 0; i < alpha.length; i += 1) {
    const r = out[i * 4];
    const g = out[i * 4 + 1];
    const b = out[i * 4 + 2];
    alpha[i] = g > r + threshold && g > b + threshold ? 0 : 255;
  }
  let matte = alpha;
  if (choke > 0) {
    let current = alpha;
    for (let pass = 0; pass < choke; pass += 1) {
      const next = new Uint8Array(current);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const i = y * width + x;
          if (current[i] === 0) continue;
          if (
            (x > 0 && current[i - 1] === 0) ||
            (x < width - 1 && current[i + 1] === 0) ||
            (y > 0 && current[i - width] === 0) ||
            (y < height - 1 && current[i + width] === 0)
          ) {
            next[i] = 0;
          }
        }
      }
      current = next;
    }
    matte = current;
  }
  matte = boxBlurAlpha(matte, width, height, feather);
  let keyed = 0;
  for (let i = 0; i < matte.length; i += 1) {
    const a = matte[i];
    out[i * 4 + 3] = a;
    if (a === 0) {
      keyed += 1;
      continue;
    }
    if (!despill) continue;
    const r = out[i * 4];
    const g = out[i * 4 + 1];
    const b = out[i * 4 + 2];
    const cap = Math.max(r, b);
    if (g > cap) out[i * 4 + 1] = cap;
  }
  return { data: out, keyed, ratio: keyed / (width * height) };
}

/**
 * The glass of a keyed opening.
 *
 * After keying, an `opening-*.png` is transparent in two different places: the
 * backdrop outside the frame, and the glass inside it. Only the second one is a
 * hole. So: take the bbox of the opaque pixels (the frame), flood the
 * transparent pixels from the bbox border, and everything transparent inside
 * the bbox that the flood cannot reach is glass.
 *
 * A frame with a gap leaks, the glass is not found, and the room keeps its own
 * window. That fails visibly (the exterior stops showing), never silently.
 */
export function glassMask(data, width, height) {
  const opaqueAt = (i) => data[i * 4 + 3] > 8;
  const clearAt = (i) => data[i * 4 + 3] <= 8;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!opaqueAt(y * width + x)) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  const mask = new Uint8Array(width * height);
  if (x1 < 0) return { mask, bbox: null, count: 0 };
  const inside = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const outside = new Uint8Array(width * height);
  const stack = [];
  const seed = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    if (!inside(x, y)) return;
    const i = y * width + x;
    if (outside[i] || !clearAt(i)) return;
    outside[i] = 1;
    stack.push(i);
  };
  for (let x = x0; x <= x1; x += 1) { seed(x, y0); seed(x, y1); }
  for (let y = y0; y <= y1; y += 1) { seed(x0, y); seed(x1, y); }
  while (stack.length) {
    const i = stack.pop();
    const x = i % width;
    const y = (i - x) / width;
    seed(x - 1, y);
    seed(x + 1, y);
    seed(x, y - 1);
    seed(x, y + 1);
  }
  let count = 0;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const i = y * width + x;
      if (!clearAt(i) || outside[i]) continue;
      mask[i] = 1;
      count += 1;
    }
  }
  return { mask, bbox: { x0, y0, x1, y1 }, count };
}

/** Key a greenscreen PNG/JPG buffer into a PNG buffer with real alpha. */
export async function keyImage(buffer, options = {}) {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const result = keyPixels(data, info.width, info.height, options);
  const png = await sharp(result.data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  return { buffer: png, width: info.width, height: info.height, keyedRatio: Math.round(result.ratio * 10000) / 10000 };
}
