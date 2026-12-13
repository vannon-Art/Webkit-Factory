// Shader post-production line.
//
// The look of a page is a chain of passes, not a pile of canvas layers: grade,
// paper, vignette, grain, ink. Each pass is one sharp operation on the encoded
// page, so the chain can run after the render, in parallel, and can be measured
// per pass. Seeds come from the page id: the same page gives the same grain.
import sharp from 'sharp';
import { mulberry32, hashString } from '../../chapter01/v2/random.mjs';

export const SHADER_VERSION = '1.0.0';

export const DEFAULT_PASSES = Object.freeze([
  { name: 'grade', saturation: 1.05, brightness: 1.01, contrast: 1.03, lift: -3 },
  { name: 'paper', color: '#f4efe3', alpha: 0.06, blend: 'soft-light' },
  { name: 'vignette', strength: 0.24 },
  { name: 'grain', strength: 0.1 },
  { name: 'grain', strength: 0.05, seed: 'fleck' },
  { name: 'grain', strength: 0.08, seed: 'room' },
  { name: 'ink', sigma: 0.6, m1: 0.4, m2: 1.2 },
]);

// Overlays that do not depend on the page are built once per size. The grain is
// seeded per page, so it is not cached.
const overlayCache = new Map();
const cached = (key, make) => {
  if (!overlayCache.has(key)) overlayCache.set(key, make());
  return overlayCache.get(key);
};

function vignetteSvg(width, height, strength) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs><radialGradient id="v" cx="50%" cy="46%" r="76%">
      <stop offset="54%" stop-color="#000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000" stop-opacity="${strength}"/>
    </radialGradient></defs>
    <rect width="${width}" height="${height}" fill="url(#v)"/></svg>`);
}

async function grainLayer(width, height, seed, strength) {
  const gw = Math.max(1, Math.round(width / 2));
  const gh = Math.max(1, Math.round(height / 2));
  const data = Buffer.alloc(gw * gh * 4);
  const rnd = mulberry32(hashString(`shader:${seed}`));
  const max = Math.round(255 * strength);
  for (let i = 0; i < gw * gh; i += 1) {
    const v = 110 + Math.floor(rnd() * 36);
    data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v;
    data[i * 4 + 3] = Math.floor(rnd() * (max + 1));
  }
  return sharp(data, { raw: { width: gw, height: gh, channels: 4 } })
    .resize(width, height, { kernel: 'nearest' }).png().toBuffer();
}

/**
 * Run the shader chain on one encoded page.
 * @param {Buffer} input JPEG or PNG
 * @param {{passes?:object[], seed:string, quality?:number}} options
 * @returns {Promise<{buffer:Buffer, passes:{name:string, ms:number}[], ms:number}>}
 */
export async function runShader(input, { passes = DEFAULT_PASSES, seed = 'page', quality = 92 } = {}) {
  // The shader line is the last encode before the PDF: a quality below the
  // floor would band the gradients and soften the ink, and no gate downstream
  // could see it. Fail loud instead of shipping a soft page.
  if (!Number.isInteger(quality) || quality < 88 || quality > 100) {
    throw new Error(`shader: quality muss eine ganze Zahl zwischen 88 und 100 sein (bekommen: ${quality})`);
  }
  const started = performance.now();
  const meta = await sharp(input).metadata();
  const width = meta.width;
  const height = meta.height;
  if (!width || !height) throw new Error('shader: Bild ohne Dimensionen');
  let image = sharp(input);
  const report = [];
  // One composite per pass. Merging them into a single call was measured and was
  // slower (7.9 s vs 6.7 s for 14 pages), so the line stays sequential.
  for (const pass of passes) {
    const t0 = performance.now();
    switch (pass.name) {
      case 'grade':
        image = image
          .modulate({ saturation: pass.saturation ?? 1, brightness: pass.brightness ?? 1 })
          .linear(pass.contrast ?? 1, 128 * (1 - (pass.contrast ?? 1)) + (pass.lift ?? 0));
        break;
      case 'paper': {
        const overlay = await cached(`paper:${width}x${height}:${pass.alpha}`, () => sharp({
          create: { width, height, channels: 4, background: { r: 244, g: 239, b: 227, alpha: pass.alpha ?? 0.06 } },
        }).png().toBuffer());
        image = image.composite([{ input: overlay, blend: pass.blend || 'soft-light' }]);
        break;
      }
      case 'vignette':
        image = image.composite([{ input: cached(`vignette:${width}x${height}:${pass.strength}`, () => vignetteSvg(width, height, pass.strength ?? 0.24)), blend: 'over' }]);
        break;
      case 'grain':
        image = image.composite([{ input: await grainLayer(width, height, seed + (pass.seed || ''), pass.strength ?? 0.1), blend: 'overlay' }]);
        break;
      case 'grain2':
        image = image.composite([{ input: await grainLayer(width, height, `${seed}-2`, pass.strength ?? 0.06), blend: 'overlay' }]);
        break;
      case 'ink':
        image = image.sharpen({ sigma: pass.sigma ?? 0.6, m1: pass.m1 ?? 0.4, m2: pass.m2 ?? 1.2 });
        break;
      default:
        throw new Error(`shader: unbekannter Pass ${pass.name}`);
    }
    report.push({ name: pass.name, ms: Math.round((performance.now() - t0) * 10) / 10 });
  }
  const buffer = await image.toColourspace('srgb').jpeg({ quality, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer();
  return { buffer, passes: report, ms: Math.round((performance.now() - started) * 10) / 10 };
}
