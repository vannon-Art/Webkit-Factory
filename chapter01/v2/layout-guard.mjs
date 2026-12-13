// Layout guard. The renderer reports the boxes it drew (composer.layoutPanel);
// this module judges them. It is deliberately pure: no canvas, no files, no
// pixels. Every rule is a structural defect class that already happened in
// Abnahme 01, so a new page cannot repeat it silently.
//
// A finding is either new (fails the build) or listed in
// the chapter baseline with a written reason (accepted debt). A
// baseline entry that no longer matches a finding is stale and fails too:
// when a defect is fixed, its permission has to be deleted.
export const GUARD_VERSION = '2';
export const LAYOUT_FORMAT = 'agent-factory.layout/1';
export const BASELINE_FORMAT = 'agent-factory.layout-baseline/1';

// A cutout drawn wider than its source is soft line art. 1.25 is the point
// where the edge stops being crisp at 1080 px. Plates tolerate more because
// they are background texture, not line work.
export const LIMITS = {
  cutoutScale: 1.25,
  plateScale: 1.6,
  variantShare: 0.5,
  minPlacementsForShare: 2,
  // A shot that moved less than this (normalized page size) is the same shot.
  shotTolerance: 0.015,
  // A head may touch the frame. It is cut when more than this fraction of the
  // face radius lies outside the page.
  faceClip: 0.5,
};

// Rhythms that map 1:1 to a cast slot. "rest" and "peak" are narrative beats
// with no slot, so they are not judged. Any other value is an error: renaming
// a rhythm must not be a way to switch the rule off.
export const RHYTHM_SLOT = {
  establishing: 'establishing',
  action: 'action',
  reaction: 'dialogue',
  dialogue: 'dialogue',
};
export const UNMAPPED_RHYTHMS = new Set(['rest', 'peak']);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const circleHitsBox = (circle, box) => {
  const x = clamp(circle.x, box.x, box.x + box.w);
  const y = clamp(circle.y, box.y, box.y + box.h);
  return (circle.x - x) ** 2 + (circle.y - y) ** 2 <= circle.r ** 2;
};
const finiteBox = (box) => box && ['x', 'y', 'w', 'h'].every((key) => Number.isFinite(box[key]));
const near = (a, b) => Math.abs((a ?? 0) - (b ?? 0)) <= LIMITS.shotTolerance;
// Compare drawn page boxes, not rects: the same rect inside two different cells
// is two different shots.
const norm = (actor, layout) => ({
  x: actor.box.x / layout.width,
  y: actor.box.y / layout.height,
  w: actor.box.w / layout.width,
  h: actor.box.h / layout.height,
});
const sameShot = (a, b, layoutA, layoutB) => {
  if (a.file !== b.file) return false;
  const left = norm(a, layoutA);
  const right = norm(b, layoutB);
  return near(left.x, right.x) && near(left.y, right.y) && near(left.w, right.w) && near(left.h, right.h);
};
const pct = (value) => `${(value * 100).toFixed(1)}%`;

export function guardLayout({ pages = [], baseline = null } = {}) {
  const findings = [];
  const add = (rule, page, key, detail) => findings.push({ id: `${rule}:${page}:${key}`, rule, page, detail });
  const byScene = new Map();

  for (const page of pages) {
    const layout = page.layout;
    if (!layout) {
      add('layout-missing', page.id, 'record', 'Seite ohne layout-Record im Report');
      continue;
    }
    if (layout.format !== LAYOUT_FORMAT) {
      add('layout-format', page.id, String(layout.format || 'fehlt'), 'fremdes Layout-Format, Geometrie nicht prüfbar');
      continue;
    }
    const scene = page.scene || 'unknown';
    if (!byScene.has(scene)) byScene.set(scene, []);
    byScene.get(scene).push({ ...page, layout });

    if (page.rhythm && !RHYTHM_SLOT[page.rhythm] && !UNMAPPED_RHYTHMS.has(page.rhythm)) {
      add('rhythm-unmapped', page.id, page.rhythm, `Rhythm ${page.rhythm} hat keinen Slot und keine Ausnahme`);
    }
    const expected = RHYTHM_SLOT[page.rhythm];

    for (const actor of layout.actors || []) {
      if (!actor.face) {
        add('actor-unmapped', page.id, actor.file, 'Cutout ohne Cast-Variante oder ohne Gesichtsanker');
      } else {
        const { x, y, r } = actor.face;
        // The visible area is the clip (the cell) or the page itself.
        const clip = actor.clip || { x: 0, y: 0, w: layout.width, h: layout.height };
        const overflow = Number.isFinite(r)
          ? Math.max(clip.x - (x - r), clip.y - (y - r), x + r - (clip.x + clip.w), y + r - (clip.y + clip.h), 0)
          : Infinity;
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(r) || overflow > r * LIMITS.faceClip) {
          add('face-out-of-frame', page.id, actor.file, `Gesicht ${Math.round(x)},${Math.round(y)} r${Math.round(r)} ragt ${Math.round(overflow)}px aus dem Panel`);
        }
      }
      if (!Number.isFinite(actor.scale) || actor.scale > LIMITS.cutoutScale) {
        add('upscale', page.id, actor.file, `Cutout ${actor.scale}× aus ${actor.source?.w}px Quelle`);
      }
      if (expected && actor.slot && actor.slot !== expected) {
        add('slot-mismatch', page.id, actor.variant || actor.file, `rhythm ${page.rhythm} braucht ${expected}, benutzt ${actor.slot}`);
      }
      // A cutout without a cast anchor has no face circle to test. It was
      // already reported as actor-unmapped; guessing a head here would turn a
      // missing entry into a silent pass, so the loop simply does not run.
      if (!actor.face) continue;
      for (const box of layout.text || []) {
        if (!finiteBox(box.box)) continue;
        if (!circleHitsBox(actor.face, box.box)) continue;
        add('text-over-face', page.id, `${box.kind}-${actor.character || actor.file}`, `${box.kind} liegt auf dem Gesicht von ${actor.character || actor.file}`);
      }
    }

    for (const plate of layout.plates || []) {
      if (!Number.isFinite(plate.scale) || plate.scale > LIMITS.plateScale) {
        add('upscale', page.id, plate.file, `Plate ${plate.scale}× aus ${plate.source?.w}×${plate.source?.h}`);
      }
    }

    for (const box of layout.text || []) {
      if (!finiteBox(box.box)) {
        add('text-invalid-box', page.id, box.kind, 'Textbox ohne endliche Zahlen');
        continue;
      }
      const { x, y, w, h } = box.box;
      const clip = box.clip || { x: 0, y: 0, w: layout.width, h: layout.height };
      if (x < clip.x || y < clip.y || x + w > clip.x + clip.w || y + h > clip.y + clip.h) {
        add('text-out-of-frame', page.id, box.kind, `${box.kind} ${w}×${h} bei ${x},${y} verlässt das Panel`);
      }
    }
  }

  // Same bitmap in the same box inside one scene is not a new shot.
  for (const [, scenePages] of byScene) {
    const seen = [];
    for (const page of scenePages) {
      for (const actor of page.layout.actors || []) {
        const twin = seen.find((entry) => sameShot(entry.actor, actor, entry.layout, page.layout));
        if (!twin) {
          seen.push({ page: page.id, actor, layout: page.layout });
          continue;
        }
        add('duplicate-shot', page.id, actor.file, `gleiches Bitmap und rect wie ${twin.page}${actor.mirror ? ' (nur gespiegelt)' : ''}`);
      }
    }
  }

  // One variant may carry a scene, but not more than half of it.
  for (const [scene, scenePages] of byScene) {
    const placements = scenePages.flatMap((page) => (page.layout.actors || []).map((actor) => actor.file));
    if (placements.length < LIMITS.minPlacementsForShare) continue;
    const counts = new Map();
    for (const file of placements) counts.set(file, (counts.get(file) || 0) + 1);
    const [topFile, topCount] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    const share = topCount / placements.length;
    if (share > LIMITS.variantShare) {
      add('variant-share', scene, topFile, `${topCount}/${placements.length} Platzierungen = ${pct(share)} (max ${pct(LIMITS.variantShare)})`);
    }
  }

  const accepted = Array.isArray(baseline?.accepted) ? baseline.accepted : [];
  const errors = [];
  const today = new Date().toISOString().slice(0, 10);
  if (baseline && baseline.format !== BASELINE_FORMAT) errors.push(`baseline: format=${baseline.format || 'fehlt'}`);
  for (const entry of accepted) {
    if (!entry.id) errors.push('baseline: Eintrag ohne id');
    else if (!entry.reason || String(entry.reason).trim().length < 8) errors.push(`baseline: ${entry.id} ohne Begründung`);
    if (entry.id) {
      if (!entry.owner) errors.push(`baseline: ${entry.id} ohne owner`);
      if (!entry.expires) errors.push(`baseline: ${entry.id} ohne Ablaufdatum`);
      else if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.expires) || entry.expires < today) errors.push(`baseline: ${entry.id} ist abgelaufen (${entry.expires})`);
    }
  }
  // A ceiling, not a target: the list may shrink, never grow without a new decision.
  if (Number.isFinite(baseline?.maxAccepted) && accepted.length > baseline.maxAccepted) {
    errors.push(`baseline: ${accepted.length} Einträge über maxAccepted ${baseline.maxAccepted}`);
  }
  const causes = {};
  for (const entry of accepted) {
    const cause = entry.cause || 'uncategorized';
    causes[cause] = (causes[cause] || 0) + 1;
  }
  const acceptedIds = new Set(accepted.map((entry) => entry.id));
  const known = findings.filter((finding) => acceptedIds.has(finding.id));
  const fresh = findings.filter((finding) => !acceptedIds.has(finding.id));
  const stale = accepted.filter((entry) => !findings.some((finding) => finding.id === entry.id)).map((entry) => entry.id);

  const byRule = {};
  for (const finding of findings) byRule[finding.rule] = (byRule[finding.rule] || 0) + 1;

  return {
    ok: fresh.length === 0 && stale.length === 0 && errors.length === 0,
    findings,
    fresh,
    accepted: known.map((finding) => finding.id),
    stale,
    errors,
    summary: {
      pages: pages.length,
      findings: findings.length,
      fresh: fresh.length,
      accepted: known.length,
      stale: stale.length,
      errors: errors.length,
      byRule,
      causes,
      maxAccepted: baseline?.maxAccepted ?? null,
      limits: LIMITS,
    },
  };
}
