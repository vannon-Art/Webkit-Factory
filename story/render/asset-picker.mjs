// Mechanical asset choice from the store catalog.
//
// The picker never invents an asset and never reads a repo path. It answers one
// question per role: which store file can carry this role on this page, and why?
// Every answer carries the numbers that decided it, so a wrong pick is a wrong
// number, not a taste.
//
// Hard filters (a candidate that fails one is out, not down-ranked):
//   family      role -> family (ext, room, opening, prop, cutout)
//   alpha       a figure needs real alpha; a keyed prop needs green
//   upscale     drawn width / source width may not pass 1.25
// Ranking (deterministic, id breaks every tie):
//   place match, resolution headroom, usage balance
export const ROLE_FAMILY = Object.freeze({
  ext: 'ext', room: 'room', opening: 'opening', prop: 'prop', figure: 'cutout',
});

export const MAX_UPSCALE = 1.25;

// A store id is a path of words: `cutouts/vannon-stand-wary.png`. The place is
// any of those words, so `vannon` finds both vannon cutouts and `workshop`
// finds the workshop props, without a naming table.
const tokensOf = (id) => id.split('/').pop().replace(/\.(png|jpg|jpeg|webp)$/i, '').split('-');

/**
 * @param {Record<string, {family:string,width:number,height:number,alpha:string}>} catalog
 * @param {{role:string, place?:string, drawnWidth?:number, count?:number, exclude?:string[], usage?:Record<string,number>}} request
 * @returns {{id:string, score:number, reason:string, rejected:{id:string, why:string}[]}[]}
 */
export function pickAssets(catalog, request) {
  const { role, place = null, drawnWidth = null, count = 1, exclude = [], usage = {} } = request;
  const family = ROLE_FAMILY[role];
  if (!family) throw new Error(`asset-picker: unbekannte Rolle ${role}`);
  const rejected = [];
  const scored = [];
  for (const [id, asset] of Object.entries(catalog)) {
    if (exclude.includes(id)) { rejected.push({ id, why: 'ausgeschlossen' }); continue; }
    if (asset.family !== family) continue;
    if (role === 'figure' && asset.alpha !== 'rgba') { rejected.push({ id, why: `alpha=${asset.alpha}` }); continue; }
    if ((role === 'prop' || role === 'opening') && asset.alpha !== 'green') { rejected.push({ id, why: `alpha=${asset.alpha}` }); continue; }
    if (drawnWidth && asset.width) {
      const upscale = drawnWidth / asset.width;
      if (upscale > MAX_UPSCALE) { rejected.push({ id, why: `upscale ${upscale.toFixed(2)}x > ${MAX_UPSCALE}` }); continue; }
    }
    let score = 0;
    const reasons = [];
    if (place) {
      const tokens = tokensOf(id);
      const wanted = place.split('-');
      if (wanted.every((word) => tokens.includes(word))) {
        score += 40;
        reasons.push(`Ort ${wanted.join('-')}`);
      }
    }
    if (drawnWidth && asset.width) {
      const headroom = asset.width / drawnWidth;
      score += Math.min(20, Math.round(headroom * 10));
      reasons.push(`Auflösung ${asset.width}px / ${Math.round(drawnWidth)}px = ${headroom.toFixed(2)}x`);
    }
    const used = usage[id] || 0;
    score -= used * 8;
    reasons.push(`Einsatz ${used}`);
    scored.push({ id, score, reason: reasons.join(', '), width: asset.width });
  }
  scored.sort((a, b) => (b.score - a.score) || a.id.localeCompare(b.id));
  if (scored.length < count) {
    throw new Error(`asset-picker: ${count} ${role} verlangt, ${scored.length} im Store (abgelehnt: ${rejected.map((r) => `${r.id} ${r.why}`).join('; ') || 'keine'})`);
  }
  return scored.slice(0, count).map(({ id, score, reason }) => ({ id, score, reason, rejected }));
}

/** Fill every stack item that asks for a pick. Returns the resolved stack and the receipts. */
export function resolvePicks(stack, catalog, usage = {}) {
  const receipts = [];
  const out = stack.map((item) => {
    if (!item.pick) return item;
    const [chosen] = pickAssets(catalog, {
      role: item.role,
      place: item.pick.place || null,
      drawnWidth: item.rect ? item.rect.w * (item.pick.pageWidth || 1080) : null,
      exclude: item.pick.exclude || [],
      usage,
    });
    usage[chosen.id] = (usage[chosen.id] || 0) + 1;
    receipts.push({ role: item.role, id: chosen.id, score: chosen.score, reason: chosen.reason });
    return { ...item, store: chosen.id };
  });
  return { stack: out, receipts };
}
