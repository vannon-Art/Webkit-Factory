// Speech bubbles inside the area a layout reserves.
//
// The layout owns the place, the text owns the size. `fitBubble` measures the
// real text (wrap, line height, padding) and returns a box that stays inside
// the reserve. If no size in the allowed range fits, it throws: a clipped or
// silently shrunk bubble is a broken page, not a design choice.
import { wrap } from './composer-layers.mjs';

// Reserve-mode metrics. They are tighter than the free-floating bubble
// (22 px side padding, 16 px top and bottom) because a reserved band is
// small; every number is still a real measurement, not a scale fudge.
export const RESERVE = Object.freeze({
  minSize: 12,
  padX: 14,
  padTop: 10,
  padBottom: 10,
  labelH: 15,
  lineHeight: 1.3,
  tail: 14,
});

const EPS = 0.5;

export class BubbleOverflowError extends Error {
  constructor({ speaker, reserve, needed, lines, size, reason }) {
    const box = `${Math.round(reserve.w)}x${Math.round(reserve.h)}px`;
    const detail = reason || `${lines} Zeile(n) bei ${size}px brauchen ${Math.round(needed)}px Höhe, reserviert sind ${Math.round(reserve.h)}px (${box})`;
    super(`Sprechblase passt nicht (${speaker || 'ohne Sprecher'}): ${detail}`);
    this.name = 'BubbleOverflowError';
    this.code = 'BUBBLE_OVERFLOW';
    this.speaker = speaker;
    this.reserve = { ...reserve };
    this.needed = needed;
    this.lines = lines;
    this.size = size;
  }
}

/**
 * Fit one dialogue line into a reserved box.
 * @param {CanvasRenderingContext2D} ctx measuring context
 * @param {{speaker?:string,text:string}} line
 * @param {{x:number,y:number,w:number,h:number}} reserve in panel pixels
 * @param {{size:number,font:string}} style speaker type size and font
 */
export function fitBubble(ctx, line, reserve, style) {
  if (!(reserve?.w > 0) || !(reserve?.h > 0)) {
    throw new BubbleOverflowError({ speaker: line?.speaker, reserve: reserve || { w: 0, h: 0 }, needed: 0, lines: 0, size: 0, reason: 'reservierte Fläche fehlt oder ist leer' });
  }
  const textWidth = reserve.w - RESERVE.padX * 2;
  if (textWidth < RESERVE.minSize) {
    throw new BubbleOverflowError({ speaker: line?.speaker, reserve, needed: 0, lines: 0, size: RESERVE.minSize, reason: `reservierte Breite ${Math.round(reserve.w)}px lässt keinen Text zu` });
  }
  let last = null;
  for (let size = style.size; size >= RESERVE.minSize; size -= 1) {
    ctx.font = `${size}px ${style.font}`;
    const lines = wrap(ctx, line.text, textWidth);
    // The name line is part of the bubble. A short line next to a long label
    // gave the label half the box; the width is the wider of the two.
    const bodyWidest = Math.max(...lines.map((text) => ctx.measureText(text).width));
    let labelWidth = 0;
    if (style.label && line.label !== false) {
      ctx.font = `${style.labelSize || 11}px BarlowSemi`;
      labelWidth = ctx.measureText(style.label).width + 8;
      ctx.font = `${size}px ${style.font}`;
    }
    const widest = Math.max(bodyWidest, labelWidth);
    const lineH = Math.round(size * RESERVE.lineHeight * 10) / 10;
    // A single word wider than the band cannot be broken: the bubble would
    // overflow horizontally, so this size is not a fit.
    const tooWide = widest > textWidth + EPS;
    // A follow-up bubble of the same speaker carries no name line. The caller
    // says so; the space is then really free, not reserved and left empty.
    const labelH = style.label === false ? 0 : RESERVE.labelH;
    const bodyH = RESERVE.padTop + labelH + lines.length * lineH + RESERVE.padBottom;
    const tail = bodyH + RESERVE.tail <= reserve.h + EPS ? RESERVE.tail : 0;
    last = { size, lines, lineH, bodyH, tail, needed: bodyH + tail };
    if (tooWide) continue;
    if (bodyH + tail > reserve.h + EPS) continue;
    const w = Math.min(reserve.w, Math.ceil(widest + RESERVE.padX * 2));
    return {
      // Centred in the band, never outside it.
      x: reserve.x + (reserve.w - w) / 2,
      y: reserve.y,
      w,
      h: bodyH,
      tail,
      lines,
      size,
      lineH,
      padX: RESERVE.padX,
      padTop: RESERVE.padTop,
      padBottom: RESERVE.padBottom,
      labelH,
      shrunkBy: style.size - size,
      reserve: { ...reserve },
    };
  }
  throw new BubbleOverflowError({
    speaker: line?.speaker,
    reserve,
    needed: last.needed,
    lines: last.lines.length,
    size: RESERVE.minSize,
  });
}

const overlaps = (a, b, pad) =>
  Math.min(a.x + a.w + pad, b.x + b.w + pad) - Math.max(a.x - pad, b.x - pad) > EPS &&
  Math.min(a.y + a.h + pad, b.y + b.h + pad) - Math.max(a.y - pad, b.y - pad) > EPS;

/**
 * Which figures does a drawn bubble cover? The caller passes the alpha boxes
 * the layout placed, so the answer is the drawn silhouette, not a guess.
 * @returns {{id:string,character:string,rect:object,cover:number}[]}
 */
export function bubbleHits(bubble, figures, pad = 0) {
  const hits = [];
  for (const figure of figures || []) {
    const rect = figure.rect || figure.box;
    if (!rect || !overlaps(bubble, rect, pad)) continue;
    const w = Math.min(bubble.x + bubble.w, rect.x + rect.w) - Math.max(bubble.x, rect.x);
    const h = Math.min(bubble.y + bubble.h, rect.y + rect.h) - Math.max(bubble.y, rect.y);
    hits.push({ id: figure.id, character: figure.character, rect, cover: Math.max(0, w) * Math.max(0, h) });
  }
  return hits;
}

export const insideReserve = (bubble, reserve, eps = EPS) =>
  bubble.x >= reserve.x - eps && bubble.y >= reserve.y - eps &&
  bubble.x + bubble.w <= reserve.x + reserve.w + eps &&
  bubble.y + bubble.h + (bubble.tail || 0) <= reserve.y + reserve.h + eps;
