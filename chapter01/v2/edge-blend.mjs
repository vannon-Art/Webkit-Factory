// Edge-band texture blend for alpha-feathered cutouts.
//
// The cutout is still drawn with source-over so its silhouette and opacity stay
// intact. After that draw — and therefore after the lower layers are already
// on the canvas — the backdrop is sampled back through the feathered alpha band
// with a soft-light/multiply pass. The band is derived from the cutout alpha
// itself, so the feather from feather-cast.mjs is the only mask definition.
//
// The blend is deterministic: no random source, no per-run state. The optional
// `seed` is accepted for scene/plan provenance, but it never changes pixels.
import { createCanvas } from '@napi-rs/canvas';

export const EDGE_BLEND_DEFAULTS = Object.freeze({
  mode: 'soft-light',
  strength: 0.72,
  low: 0.02,
  peak: 0.48,
  high: 0.995,
});

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function edgeBlendConfig(layer) {
  if (!layer || layer.edgeBlend === false) return null;
  const raw = layer.edgeBlend && typeof layer.edgeBlend === 'object' ? layer.edgeBlend : {};
  const mode = raw.mode || EDGE_BLEND_DEFAULTS.mode;
  if (mode !== 'soft-light' && mode !== 'multiply') {
    throw new Error(`edge-blend: mode muss soft-light oder multiply sein, gefunden: ${mode}`);
  }
  const strength = Number.isFinite(raw.strength) ? clamp(raw.strength, 0, 1) : EDGE_BLEND_DEFAULTS.strength;
  if (strength <= 0) return null;
  const low = Number.isFinite(raw.low) ? clamp(raw.low, 0, 0.49) : EDGE_BLEND_DEFAULTS.low;
  const peak = Number.isFinite(raw.peak) ? clamp(raw.peak, low + 0.01, 0.98) : EDGE_BLEND_DEFAULTS.peak;
  const high = Number.isFinite(raw.high) ? clamp(raw.high, peak + 0.01, 1) : EDGE_BLEND_DEFAULTS.high;
  return {
    mode,
    strength,
    low,
    peak,
    high,
    seed: layer.seed || raw.seed || 'cast-edge',
  };
}

// A triangular window over the partial-alpha ramp. Fully transparent and fully
// opaque pixels are both outside the band; only the feathered transition gets
// the backdrop blend.
export function edgeBandAlpha(alpha, config = EDGE_BLEND_DEFAULTS) {
  if (!(alpha > config.low && alpha < config.high)) return 0;
  const rise = (alpha - config.low) / (config.peak - config.low);
  const fall = (config.high - alpha) / (config.high - config.peak);
  return clamp(Math.min(rise, fall), 0, 1);
}

// Build a full-page RGBA texture containing only the already-composited
// backdrop within the alpha band. RGB outside the band is transparent and can
// therefore not alter the finished page.
export function buildEdgeTexture({ backdropData, maskData, width, height, config }) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const out = ctx.createImageData(width, height);
  let pixels = 0;
  let maxBand = 0;
  for (let i = 0; i < width * height; i += 1) {
    const maskAlpha = maskData[i * 4 + 3] / 255;
    const band = edgeBandAlpha(maskAlpha, config);
    if (band <= 0) continue;
    const backdropAlpha = backdropData[i * 4 + 3] / 255;
    if (backdropAlpha <= 0) continue;
    out.data[i * 4] = backdropData[i * 4];
    out.data[i * 4 + 1] = backdropData[i * 4 + 1];
    out.data[i * 4 + 2] = backdropData[i * 4 + 2];
    out.data[i * 4 + 3] = Math.round(band * backdropAlpha * 255);
    pixels += 1;
    if (band > maxBand) maxBand = band;
  }
  if (!pixels) return null;
  ctx.putImageData(out, 0, 0);
  return { canvas, pixels, maxBand };
}
