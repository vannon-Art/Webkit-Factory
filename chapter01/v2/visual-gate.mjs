// AP-6 Gate Null: Visual Acceptance Gate als Report. Ergaenzt die
// technischen Gates, ersetzt sie nicht. Ein Nein = kein Keep.
export const VISUAL_CHECKS = Object.freeze([
  'identitaet', 'perspektive', 'boden', 'licht', 'kanten',
  'verdeckung', 'massstab', 'atmosphaere', 'stil', 'komposition',
]);
export function visualGateReport(panelId, checks = {}) {
  const fehler = [];
  for (const c of VISUAL_CHECKS) {
    if (!(c in checks)) fehler.push(`${panelId}: ${c} nicht geprueft`);
    else if (checks[c] !== true) fehler.push(`${panelId}: ${c} rot`);
  }
  return { panel: panelId, ok: fehler.length === 0, fehler,
    checks: Object.fromEntries(VISUAL_CHECKS.map((c) => [c, checks[c] === true])) };
}
export function assertVisualGate(panelId, checks) {
  const r = visualGateReport(panelId, checks);
  if (!r.ok) throw new Error(r.fehler.join('\n'));
  return r;
}
