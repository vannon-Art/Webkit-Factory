// Depth gate. Judges the geometry record the renderer produces; it never
// looks at pixels and never decides that something "looks fine".
//
// Two defect classes, both already visible on a page:
//   1. depth-order / depth-ambiguous: two standing objects overlap, but the
//      nearer one (lower foot line) is not painted last — or the scene does
//      not say which is nearer. A table that cannot stand in front of a figure
//      is this defect.
//   2. shadow-missing / shadow-unplaced: an object stands on the visible floor
//      and no contact shadow is drawn, or the shadow is not on its foot line.
import { FLOOR_TOLERANCE } from './depth.mjs';

const EPS = 0.5;

const overlaps = (a, b) =>
  Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > EPS &&
  Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > EPS;

/**
 * @param {{page:{id:string,width:number,height:number}, depth:object[]}} input
 * @returns {{ok:boolean, findings:object[], standing:object[]}}
 */
export function guardDepth({ page, depth = [] }) {
  const { width, height } = page;
  const findings = [];
  const add = (rule, id, detail) => findings.push({ rule, id, detail });
  const standing = depth.filter((item) => item.role === 'prop' || item.role === 'figure');

  // 1. Order on the floor line, for every overlapping pair.
  for (let i = 0; i < standing.length; i += 1) {
    for (let j = i + 1; j < standing.length; j += 1) {
      const a = standing[i];
      const b = standing[j];
      if (!overlaps(a.box, b.box)) continue;
      const delta = a.floor - b.floor;
      if (Math.abs(delta) <= FLOOR_TOLERANCE) {
        add('depth-ambiguous', `${a.id}|${b.id}`,
          `${a.id} und ${b.id} überlappen auf derselben Fusslinie (${a.floor.toFixed(4)} / ${b.floor.toFixed(4)}, Toleranz ${FLOOR_TOLERANCE}); die Szene nennt keine Ordnung`);
        continue;
      }
      const near = delta > 0 ? a : b;
      const far = delta > 0 ? b : a;
      if (!(near.z > far.z)) {
        add('depth-order', near.id,
          `${near.id} steht näher (Fusslinie ${near.floor.toFixed(3)} > ${far.id} ${far.floor.toFixed(3)}), hat aber z ${near.z} <= z ${far.z}`);
      }
    }
  }

  // 2. Every object that stands on the visible floor needs a contact shadow on
  //    its own foot line.
  for (const item of standing) {
    const box = item.box;
    const visible = box.x < width && box.x + box.w > 0 && box.y < height && box.y + box.h > 0;
    if (!visible) continue;
    const floorY = item.floor * height;
    const floorOnPage = floorY <= height + 2;
    if (!item.shadow || (floorOnPage && item.shadow.mode !== 'floor')) {
      add('shadow-missing', item.id,
        `${item.id} steht auf Fusslinie ${Math.round(floorY)} px (${item.role}) und hat keinen Kontaktschatten aus der Ortslichtrichtung (mode ${item.shadow?.mode || 'keiner'})`);
      continue;
    }
    if (floorOnPage && Math.abs(item.shadow.floorY - floorY) > 1.5) {
      add('shadow-unplaced', item.id,
        `${item.id}: Schatten bei ${Math.round(item.shadow.floorY)} px, Fusslinie ${Math.round(floorY)} px (${(item.shadow.floorY - floorY).toFixed(1)} px daneben)`);
    }
  }

  return {
    ok: findings.length === 0,
    findings,
    standing: standing.map((item) => ({
      id: item.id,
      role: item.role,
      z: item.z,
      floor: item.floor,
      floorY: Math.round(item.floor * height),
      shadow: item.shadow?.mode || null,
    })),
  };
}
