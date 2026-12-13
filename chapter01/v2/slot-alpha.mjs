// Reads the real alpha channel of a cast cutout. The silhouette on the layout
// sheet and every slot rule use this profile: the figure is what the file
// contains, not a box someone typed.
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../../chapter.config.mjs';

const cache = new Map();
const ALPHA_FLOOR = 8; // below this the pixel is matte noise, not figure
// The band that holds hands and held props. A bleed that cuts here is a defect,
// a bleed that cuts the legs below it is intent.
const HAND_BAND = [0.28, 0.82];

export async function alphaProfile(file) {
  const abs = path.isAbsolute(file) ? file : path.join(ROOT, file);
  if (cache.has(abs)) return cache.get(abs);
  const { data, info } = await sharp(abs).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] <= ALPHA_FLOOR) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) throw new Error(`slot-alpha: ${file} hat keinen sichtbaren Alpha-Pixel`);
  const bbox = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  const from = y0 + Math.round(bbox.h * HAND_BAND[0]);
  const to = y0 + Math.round(bbox.h * HAND_BAND[1]);
  let hx0 = width, hx1 = -1, hy0 = height, hy1 = -1;
  for (let y = from; y <= to; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      if (data[(y * width + x) * 4 + 3] <= ALPHA_FLOOR) continue;
      if (x < hx0) hx0 = x;
      if (x > hx1) hx1 = x;
      if (y < hy0) hy0 = y;
      if (y > hy1) hy1 = y;
    }
  }
  const hand = hx1 < 0
    ? { ...bbox }
    : { x: hx0 - bbox.x, y: hy0 - bbox.y, w: hx1 - hx0 + 1, h: hy1 - hy0 + 1 };
  const profile = Object.freeze({
    file,
    width,
    height,
    bbox: Object.freeze(bbox),
    hand: Object.freeze(hand),
  });
  cache.set(abs, profile);
  return profile;
}

export async function profilesFor(layouts) {
  const map = new Map();
  for (const layout of layouts) {
    for (const slot of layout.action.slots) {
      if (!map.has(slot.cutout)) map.set(slot.cutout, await alphaProfile(slot.file));
    }
  }
  return map;
}
