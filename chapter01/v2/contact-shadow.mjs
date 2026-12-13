// Contact shadow for an object that stands on the floor.
//
// The old shadow was a hard radial ellipse under the drawn image box: same
// direction for every object, no light, no soft edge. This one is tied to the
// place's light: the shadow falls away from the light, is anchored on the foot
// line, and fades with four stops so the rim never reads as a drawn ellipse.
//
// It is drawn before the object that casts it. The object then covers the half
// that lies behind its base, and only the band at the feet stays visible.
export const LIGHT_DEFAULT = Object.freeze({ from: Object.freeze([-0.35, -0.85]), strength: 0.5, softness: 1 });

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Validate and normalise a place light. Missing data falls back to the default. */
export function normalizeLight(light, warn = null) {
  if (!light) {
    if (warn) warn('keine Lichtrichtung: Standardlicht von oben links');
    return { ...LIGHT_DEFAULT, from: [...LIGHT_DEFAULT.from], declared: false };
  }
  const from = Array.isArray(light.from) && light.from.length === 2 &&
    light.from.every((value) => Number.isFinite(value)) ? light.from : LIGHT_DEFAULT.from;
  const length = Math.hypot(from[0], from[1]);
  const unit = length > 1e-6 ? [from[0] / length, from[1] / length] : [...LIGHT_DEFAULT.from];
  const strength = Number.isFinite(light.strength) ? clamp(light.strength, 0, 1) : LIGHT_DEFAULT.strength;
  const softness = Number.isFinite(light.softness) ? clamp(light.softness, 0.2, 2) : LIGHT_DEFAULT.softness;
  return { from: unit, strength, softness, declared: true };
}

/**
 * The box the shadow occupies. The gate reads this, the renderer draws it, so
 * "there is a shadow" and "the shadow is where the feet are" are the same fact.
 * @param {{cx:number, floorY:number, width:number, light:object}} input pixels
 */
export function contactShadowBox({ cx, floorY, width, light }) {
  const l = normalizeLight(light);
  const rx = Math.max(8, width * 0.34);
  const ry = Math.max(3, width * 0.085 * (0.8 + 0.4 * l.softness));
  // The shadow falls to the side the light does not come from.
  const shift = -l.from[0] * width * 0.42;
  return {
    x: cx + shift - rx,
    y: floorY - ry,
    w: rx * 2,
    h: ry * 2,
    cx: cx + shift,
    floorY,
    rx,
    ry,
    lean: l.from[0] * 0.45,
    light: { from: l.from, strength: l.strength, softness: l.softness },
  };
}

export function drawContactShadow(ctx, { cx, floorY, width, light }) {
  const box = contactShadowBox({ cx, floorY, width, light });
  const alpha = box.light.strength;
  if (alpha <= 0) return box;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  // Anchor on the foot line, lean the far side away from the light.
  ctx.translate(box.cx, box.floorY);
  ctx.transform(1, 0, -box.lean, 1, 0, 0);
  ctx.scale(box.rx, box.ry);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, `rgba(0,0,0,${0.52 * alpha})`);
  gradient.addColorStop(0.45, `rgba(0,0,0,${0.33 * alpha})`);
  gradient.addColorStop(0.78, `rgba(0,0,0,${0.11 * alpha})`);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return box;
}
