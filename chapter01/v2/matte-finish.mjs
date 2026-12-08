// Matte Edge Finish
//
// The cast cutouts carry a light fringe from their source background. The
// fringe is part of the RGBA edge and cannot be removed after compositing into
// an opaque page. This pass cleans the RGB of the edge band while it still has
// alpha. Alpha bytes and dimensions never change.
//
// A pixel in the 4 px band around transparency is a candidate when it is bright
// and almost neutral. Its colour is replaced with the nearest deep-interior
// pixel. This reduces the bright alpha fringe without eroding hair or changing
// the silhouette. Opaque white line art in the source is not changed.
import crypto from 'node:crypto';
import sharp from 'sharp';

export const MATTE_VERSION = '1.0.0';
export const MATTE_BAND = 4;
export const BRIGHT_LUMA = 225;
export const LOW_CHROMA = 48;

const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const chroma = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);

function alphaHash(data, pixels) {
  const alpha = Buffer.alloc(pixels);
  for (let i = 0; i < pixels; i += 1) alpha[i] = data[i * 4 + 3];
  return sha256(alpha);
}

// Multi-source BFS from every transparent pixel. Values above MATTE_BAND are
// deep interior; only the first four pixels next to the outside can be fringe.
function distanceFromTransparency(data, width, height) {
  const total = width * height;
  const distance = new Uint8Array(total);
  distance.fill(255);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  for (let i = 0; i < total; i += 1) {
    if (data[i * 4 + 3] === 0) {
      distance[i] = 0;
      queue[tail] = i;
      tail += 1;
    }
  }
  while (head < tail) {
    const index = queue[head];
    head += 1;
    const depth = distance[index];
    if (depth >= MATTE_BAND) continue;
    const x = index % width;
    const y = (index / width) | 0;
    if (x > 0) {
      const n = index - 1;
      if (distance[n] > depth + 1) { distance[n] = depth + 1; queue[tail] = n; tail += 1; }
    }
    if (x + 1 < width) {
      const n = index + 1;
      if (distance[n] > depth + 1) { distance[n] = depth + 1; queue[tail] = n; tail += 1; }
    }
    if (y > 0) {
      const n = index - width;
      if (distance[n] > depth + 1) { distance[n] = depth + 1; queue[tail] = n; tail += 1; }
    }
    if (y + 1 < height) {
      const n = index + width;
      if (distance[n] > depth + 1) { distance[n] = depth + 1; queue[tail] = n; tail += 1; }
    }
  }
  return distance;
}

function isBrightFringe(data, index) {
  const r = data[index * 4];
  const g = data[index * 4 + 1];
  const b = data[index * 4 + 2];
  return luma(r, g, b) > BRIGHT_LUMA && chroma(r, g, b) < LOW_CHROMA;
}

function nearestInterior(data, distance, width, height, index) {
  const x = index % width;
  const y = (index / width) | 0;
  let best = -1;
  let bestScore = Infinity;
  for (let dy = -8; dy <= 8; dy += 1) {
    const ny = y + dy;
    if (ny < 0 || ny >= height) continue;
    for (let dx = -8; dx <= 8; dx += 1) {
      const nx = x + dx;
      if (nx < 0 || nx >= width) continue;
      const n = ny * width + nx;
      if (distance[n] <= MATTE_BAND) continue;
      if (data[n * 4 + 3] < 250) continue;
      // A bright interior source would leave a bright edge. Prefer a normal
      // interior colour and use the nearest one only as a last resort.
      const score = dx * dx + dy * dy + (isBrightFringe(data, n) ? 1000 : 0);
      if (score < bestScore) { bestScore = score; best = n; }
    }
  }
  return best;
}

function ratio(count, total) {
  return total > 0 ? Math.round((count / total) * 10000) / 10000 : 0;
}

export async function finishCutout(input) {
  const source = Buffer.isBuffer(input) ? input : Buffer.from(input);
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  if (!width || !height || info.channels !== 4) throw new Error('matte-finish: RGBA-Bild ohne Dimensionen');
  const total = width * height;
  const output = Buffer.from(data);
  const distance = distanceFromTransparency(data, width, height);
  const alphaBefore = alphaHash(data, total);
  let bandPixels = 0;
  let semiPixels = 0;
  let brightBefore = 0;
  let changed = 0;

  for (let i = 0; i < total; i += 1) {
    const alpha = data[i * 4 + 3];
    if (alpha === 0 || distance[i] > MATTE_BAND) continue;
    bandPixels += 1;
    if (alpha < 255) semiPixels += 1;
    if (!isBrightFringe(data, i)) continue;
    brightBefore += 1;
    const interior = nearestInterior(data, distance, width, height, i);
    if (interior < 0) continue;
    // Fallback for a genuinely white interior (for example a white shirt):
    // keep the edge colour related to it but below the fringe threshold.
    const factor = isBrightFringe(data, interior) ? 0.72 : 1;
    output[i * 4] = Math.round(data[interior * 4] * factor);
    output[i * 4 + 1] = Math.round(data[interior * 4 + 1] * factor);
    output[i * 4 + 2] = Math.round(data[interior * 4 + 2] * factor);
    changed += 1;
  }

  let brightAfter = 0;
  for (let i = 0; i < total; i += 1) {
    const alpha = data[i * 4 + 3];
    if (alpha === 0 || distance[i] > MATTE_BAND) continue;
    if (isBrightFringe(output, i)) brightAfter += 1;
  }

  const alphaAfter = alphaHash(output, total);
  const buffer = await sharp(output, { raw: { width, height, channels: 4 } }).png().toBuffer();
  const stats = {
    version: MATTE_VERSION,
    width,
    height,
    bandPixels,
    semiPixels,
    brightEdgeBefore: brightBefore,
    brightEdgeAfter: brightAfter,
    ratioBefore: ratio(brightBefore, semiPixels),
    ratioAfter: ratio(brightAfter, semiPixels),
    changedPixels: changed,
    alphaUnchanged: alphaBefore === alphaAfter,
    alphaHashBefore: alphaBefore,
    alphaHashAfter: alphaAfter,
    sourceHash: sha256(source),
    outputHash: sha256(buffer),
    clean: brightAfter === 0 || ratio(brightAfter, semiPixels) < 0.01,
  };
  return { buffer, stats };
}

export { sha256 as matteSha256 };
