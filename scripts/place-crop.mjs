#!/usr/bin/env node
// Crop for place plates: one framing cut out of one existing plate, no new render.
//
//   node scripts/place-crop.mjs <wide.jpg> <out.jpg> [options]
//
// Options
//   --w=0.62          crop width as a fraction of the plate
//   --h=0.72          crop height as a fraction of the plate
//   --anchor=0.5,0.46 anchor inside the plate, x and y as fractions
//   --height=640      output height in px
//   --quality=92      JPEG quality
//
// The default is wider than CLOSE_FRAC for faces (0.36 x 0.44 in
// build-templates.mjs): a room needs more of the frame than a head. The crop
// keeps the pixels of the plate, so a close-up can never show a different
// place than its wide shot.

import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

function fail(message) {
  console.error(`place-crop: ${message}`);
  process.exit(2);
}

const args = process.argv.slice(2);
const positional = args.filter((arg) => !arg.startsWith('--'));
if (positional.length !== 2) fail('usage: place-crop <wide.jpg> <out.jpg> [--w] [--h] [--anchor] [--height] [--quality]');

const opt = (name, fallback) => {
  const hit = args.find((arg) => arg.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const num = (name, fallback) => {
  const raw = opt(name, String(fallback));
  const value = Number(raw);
  if (!Number.isFinite(value)) fail(`--${name} is not a number: ${raw}`);
  return value;
};

const [input, output] = positional;
if (!fs.existsSync(input)) fail(`missing input: ${input}`);

const w = num('w', 0.62);
const h = num('h', 0.72);
const height = Math.round(num('height', 640));
const quality = Math.round(num('quality', 92));
const anchor = opt('anchor', '0.5,0.46').split(',').map(Number);
if (anchor.length !== 2 || anchor.some((n) => !Number.isFinite(n))) fail('--anchor needs two numbers, for example 0.5,0.46');
if (w <= 0 || w > 1 || h <= 0 || h > 1) fail('--w and --h must be inside 0..1');

const meta = await sharp(input).metadata();
const W = meta.width;
const H = meta.height;
if (!W || !H) fail(`cannot read the size of ${input}`);

const cw = Math.round(w * W);
const ch = Math.round(h * H);
const left = Math.max(0, Math.min(W - cw, Math.round(anchor[0] * W - cw / 2)));
const top = Math.max(0, Math.min(H - ch, Math.round(anchor[1] * H - ch * 0.4)));

fs.mkdirSync(path.dirname(output), { recursive: true });
await sharp(input)
  .extract({ left, top, width: cw, height: ch })
  .resize({ height })
  .jpeg({ quality, chromaSubsampling: '4:4:4' })
  .toFile(output);

const out = await sharp(output).metadata();
console.log(`${output} ${out.width}x${out.height} from ${input} ${W}x${H} (crop ${cw}x${ch} at ${left},${top})`);
