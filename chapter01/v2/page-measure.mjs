// Measure a rendered store page. Pixels in, numbers out. No canvas, no store,
// no network: every function here takes a raw buffer and returns a rectangle,
// a row or a count. The build script (`scripts/build-store-pages.mjs`) feeds
// these functions from the same bitmaps the composer drew.
//
// Four questions, four answers:
//   1. does the opening sit in the window of the room plate?  -> glassBox vs aperture
//   2. does the exterior really show through the hole?        -> closestToExt
//   3. does the prop stand on the floor, or float?            -> floorLine vs propBottom
//   4. is the figure covered by a layer above it?             -> overlap counts
//
// A number that cannot be measured is reported as null, never as "looks fine".

const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Bounding box of the dark pixels of the biggest blobs inside a region. */
export function darkComponents({ data, width, height, channels, threshold, region, minArea = 1 }) {
  const rx0 = Math.max(0, Math.floor(region.x * width));
  const ry0 = Math.max(0, Math.floor(region.y * height));
  const rx1 = Math.min(width - 1, Math.ceil((region.x + region.w) * width) - 1);
  const ry1 = Math.min(height - 1, Math.ceil((region.y + region.h) * height) - 1);
  const rw = rx1 - rx0 + 1;
  const rh = ry1 - ry0 + 1;
  if (rw <= 0 || rh <= 0) return { region: null, components: [], bbox: null, pixels: 0 };
  const dark = new Uint8Array(rw * rh);
  for (let y = 0; y < rh; y += 1) {
    for (let x = 0; x < rw; x += 1) {
      const i = ((y + ry0) * width + (x + rx0)) * channels;
      dark[y * rw + x] = lum(data[i], data[i + 1], data[i + 2]) < threshold ? 1 : 0;
    }
  }
  const seen = new Uint8Array(rw * rh);
  const components = [];
  const stack = [];
  for (let start = 0; start < dark.length; start += 1) {
    if (!dark[start] || seen[start]) continue;
    seen[start] = 1;
    stack.push(start);
    let pixels = 0;
    let x0 = rw; let y0 = rh; let x1 = -1; let y1 = -1;
    while (stack.length) {
      const p = stack.pop();
      const x = p % rw;
      const y = (p - x) / rw;
      pixels += 1;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x > 0 && dark[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
      if (x < rw - 1 && dark[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
      if (y > 0 && dark[p - rw] && !seen[p - rw]) { seen[p - rw] = 1; stack.push(p - rw); }
      if (y < rh - 1 && dark[p + rw] && !seen[p + rw]) { seen[p + rw] = 1; stack.push(p + rw); }
    }
    if (pixels < minArea) continue;
    components.push({
      pixels,
      x0: x0 + rx0, y0: y0 + ry0, x1: x1 + rx0, y1: y1 + ry0,
      w: x1 - x0 + 1, h: y1 - y0 + 1,
    });
  }
  components.sort((a, b) => b.pixels - a.pixels);
  if (!components.length) {
    return { region: { x0: rx0, y0: ry0, x1: rx1, y1: ry1 }, components, bbox: null, pixels: 0 };
  }
  const bbox = components.reduce((box, part) => ({
    x0: Math.min(box.x0, part.x0), y0: Math.min(box.y0, part.y0),
    x1: Math.max(box.x1, part.x1), y1: Math.max(box.y1, part.y1),
  }), { x0: width, y0: height, x1: -1, y1: -1 });
  bbox.w = bbox.x1 - bbox.x0 + 1;
  bbox.h = bbox.y1 - bbox.y0 + 1;
  return {
    region: { x0: rx0, y0: ry0, x1: rx1, y1: ry1 },
    components,
    bbox,
    pixels: components.reduce((sum, part) => sum + part.pixels, 0),
  };
}

/** Bounding box of the drawn pixels of one layer (alpha above a threshold). */
export function alphaBox({ data, width, height, channels, alphaMin = 8 }) {
  let x0 = width; let y0 = height; let x1 = -1; let y1 = -1; let pixels = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * channels + 3] <= alphaMin) continue;
      pixels += 1;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return { bbox: null, pixels: 0, bottom: null };
  return {
    bbox: { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 },
    pixels,
    bottom: { y: y1, rows: countBottomRows(data, width, height, channels, y1, alphaMin) },
  };
}

function countBottomRows(data, width, height, channels, y, alphaMin) {
  let count = 0;
  for (let x = 0; x < width; x += 1) if (data[(y * width + x) * channels + 3] > alphaMin) count += 1;
  return count;
}

/**
 * The strongest horizontal edge in a band: the wall/floor junction, i.e. the
 * far edge of the floor. Everything below it is floor plane. It cannot tell
 * depth on its own — one plate has no second view — so the caller reports the
 * row and the distance from it, never "it looks grounded".
 */
export function floorLine({ data, width, height, channels, xFrom, xTo, yFrom, yTo, radius = 2 }) {
  const x0 = Math.max(0, Math.round(xFrom));
  const x1 = Math.min(width - 1, Math.round(xTo));
  const y0 = Math.max(radius, Math.round(yFrom));
  const y1 = Math.min(height - 1 - radius, Math.round(yTo));
  if (x1 <= x0 || y1 <= y0) return { y: null, strength: 0, median: 0, rows: [] };
  const rows = [];
  for (let y = y0; y <= y1; y += 1) {
    let sum = 0;
    for (let x = x0; x <= x1; x += 1) {
      const a = (y - radius) * width + x;
      const b = (y + radius) * width + x;
      const la = lum(data[a * channels], data[a * channels + 1], data[a * channels + 2]);
      const lb = lum(data[b * channels], data[b * channels + 1], data[b * channels + 2]);
      sum += Math.abs(lb - la);
    }
    rows.push({ y, strength: sum / (x1 - x0 + 1) });
  }
  const sorted = [...rows].sort((a, b) => b.strength - a.strength);
  const best = sorted[0];
  const median = rows.map((row) => row.strength).sort((a, b) => a - b)[Math.floor(rows.length / 2)];
  return { y: best.y, strength: round2(best.strength), median: round2(median), rows };
}

const round2 = (value) => Math.round(value * 100) / 100;
const round4 = (value) => Math.round(value * 10000) / 10000;

/** Map a source box through the composer's `rect` + `crop` draw call. */
export function mapBox(srcBox, srcW, srcH, rect, pageW, pageH, crop = null) {
  const c = crop || { x: 0, y: 0, w: 1, h: 1 };
  const cropPx = { x: c.x * srcW, y: c.y * srcH, w: c.w * srcW, h: c.h * srcH };
  const scaleX = (rect.w * pageW) / cropPx.w;
  const scaleY = (rect.h * pageH) / cropPx.h;
  const x = rect.x * pageW + (srcBox.x0 - cropPx.x) * scaleX;
  const y = rect.y * pageH + (srcBox.y0 - cropPx.y) * scaleY;
  const w = srcBox.w * scaleX;
  const h = srcBox.h * scaleY;
  return {
    x0: Math.round(x), y0: Math.round(y), x1: Math.round(x + w - 1), y1: Math.round(y + h - 1),
    w: Math.round(w), h: Math.round(h), scaleX: round4(scaleX), scaleY: round4(scaleY),
    anisotropy: round2(Math.max(scaleX, scaleY) / Math.min(scaleX, scaleY)),
  };
}

/** Edge-to-edge deviation of two boxes, in pixels. Positive means b is bigger. */
export function boxDelta(a, b) {
  return {
    left: b.x0 - a.x0,
    top: b.y0 - a.y0,
    right: b.x1 - a.x1,
    bottom: b.y1 - a.y1,
    centerX: Math.round((b.x0 + b.x1) / 2 - (a.x0 + a.x1) / 2),
    centerY: Math.round((b.y0 + b.y1) / 2 - (a.y0 + a.y1) / 2),
    width: b.w - a.w,
    height: b.h - a.h,
  };
}

/** Share of `aperture` that the hole really covers. */
export function coverage(aperture, hole) {
  const x0 = Math.max(aperture.x0, hole.x0);
  const y0 = Math.max(aperture.y0, hole.y0);
  const x1 = Math.min(aperture.x1, hole.x1);
  const y1 = Math.min(aperture.y1, hole.y1);
  const inner = x1 >= x0 && y1 >= y0 ? (x1 - x0 + 1) * (y1 - y0 + 1) : 0;
  const area = aperture.w * aperture.h;
  return { share: area ? round4(inner / area) : 0, overlapPx: inner };
}

/**
 * Which image is visible inside the mask: the exterior plate or the room plate?
 * Compares every masked pixel against both candidates. This is the only honest
 * answer to "shows the exterior", because it does not trust the layer order.
 */
export function closestToExt({ page, ext, room, mask, width, height, channels, alphaMin = 8 }) {
  let count = 0; let toExt = 0; let toRoom = 0; let sumExt = 0; let sumRoom = 0;
  for (let i = 0; i < width * height; i += 1) {
    if (!mask[i]) continue;
    const o = i * channels;
    if (page[o + 3] <= alphaMin) continue;
    let de = 0; let dr = 0;
    for (let c = 0; c < 3; c += 1) {
      de += Math.abs(page[o + c] - ext[o + c]);
      dr += Math.abs(page[o + c] - room[o + c]);
    }
    count += 1;
    sumExt += de;
    sumRoom += dr;
    if (de < dr) toExt += 1; else toRoom += 1;
  }
  return {
    pixels: count,
    shareToExt: count ? round4(toExt / count) : 0,
    shareToRoom: count ? round4(toRoom / count) : 0,
    meanAbsToExt: count ? round2(sumExt / count / 3) : null,
    meanAbsToRoom: count ? round2(sumRoom / count / 3) : null,
  };
}

/**
 * Where the visible patch sits best inside the exterior plate. A shift other
 * than 0,0 px means the plate transform and the hole disagree.
 */
export function bestShift({ page, ext, mask, width, height, channels, maxShift = 6, alphaMin = 8 }) {
  const evaluate = (dx, dy) => {
    let sum = 0; let count = 0;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = y * width + x;
        if (!mask[i]) continue;
        const o = i * channels;
        if (page[o + 3] <= alphaMin) continue;
        const sx = x + dx;
        const sy = y + dy;
        if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
        const p = (sy * width + sx) * channels;
        sum += Math.abs(page[o] - ext[p]) + Math.abs(page[o + 1] - ext[p + 1]) + Math.abs(page[o + 2] - ext[p + 2]);
        count += 1;
      }
    }
    return { dx, dy, count, error: count ? round2(sum / count / 3) : null };
  };
  let best = null;
  for (let dy = -maxShift; dy <= maxShift; dy += 1) {
    for (let dx = -maxShift; dx <= maxShift; dx += 1) {
      const result = evaluate(dx, dy);
      if (result.error === null) continue;
      if (!best || result.error < best.error) best = result;
    }
  }
  const zero = evaluate(0, 0);
  return { best, zero, maxShift };
}

/** Overlap of two layer masks, and which layer wins on those pixels. */
export function maskOverlap(a, b) {
  let overlap = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] && b[i]) overlap += 1;
  return overlap;
}

/**
 * Share of a mask that carries the documented placeholder colour.
 * The placeholder is a 14 % magenta wash, so the test is "magenta dominates
 * green", not "magenta is bright": a dark magenta tint still has to count.
 */
export function placeholderTintShare({ data, mask, width, height, channels, alphaMin = 8 }) {
  let count = 0; let hit = 0;
  for (let i = 0; i < width * height; i += 1) {
    if (!mask[i]) continue;
    const o = i * channels;
    if (data[o + 3] <= alphaMin) continue;
    count += 1;
    const r = data[o]; const g = data[o + 1]; const b = data[o + 2];
    if (r > g + 20 && b > g + 10 && r >= 24) hit += 1;
  }
  return { pixels: count, share: count ? round4(hit / count) : 0, hits: hit };
}

/** Turn a glass mask in source pixels into a page-space boolean mask. */
export function glassMaskToPage({ mask, srcW, srcH, rect, pageW, pageH, crop = null }) {
  const c = crop || { x: 0, y: 0, w: 1, h: 1 };
  const cropPx = { x: c.x * srcW, y: c.y * srcH, w: c.w * srcW, h: c.h * srcH };
  const scaleX = (rect.w * pageW) / cropPx.w;
  const scaleY = (rect.h * pageH) / cropPx.h;
  const out = new Uint8Array(pageW * pageH);
  for (let y = 0; y < srcH; y += 1) {
    for (let x = 0; x < srcW; x += 1) {
      if (!mask[y * srcW + x]) continue;
      const px = Math.round(rect.x * pageW + (x - cropPx.x) * scaleX);
      const py = Math.round(rect.y * pageH + (y - cropPx.y) * scaleY);
      if (px < 0 || py < 0 || px >= pageW || py >= pageH) continue;
      out[py * pageW + px] = 1;
    }
  }
  return out;
}

/** Alpha of one layer as a page-space boolean mask. */
export function alphaMask({ data, width, height, channels, alphaMin = 8 }) {
  const out = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    if (data[i * channels + 3] > alphaMin) out[i] = 1;
  }
  return out;
}

export { round2, round4 };
