// Phase 0: one chapter, one config. Every script reads chapter data paths from
// here instead of spelling them out. A second chapter with its own renderer
// modules is a second config entry, not a search-and-replace across the pipeline.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const abs = (rel) => path.join(ROOT, rel);

const scene = (id, contract, prefix, naming, panels, expect = {}) =>
  Object.freeze({ id, contract, prefix, naming, panels, ...expect });

export const CHAPTER = Object.freeze({
  id: 'chapter01',
  v2: 'chapter01/v2',
  title: 'Abnahme 01',
  code: 'ABNAHME',
  number: '01',
  // Release part within this chapter ('Kapitel X Teil Y'); bump manually
  // when a new part is published. See scripts/release-config.mjs.
  releasePart: 1,
  time: '03:12–03:16',
  location: 'Treppenhaus / Hinterhof / Werkstatt',
  story: 'chapter01/v2/story-abnahme01.mjs',
  sourceGlob: 'chapter01/v2/scene-abnahme-*.json',
  out: 'out/abnahme',
  golden: 'chapter01/golden/abnahme01.json',
  baseline: 'chapter01/layout-baseline.json',
  qualityBudget: 'chapter01/quality-budget.json',
  // Human sign-off is an input, not a build product: it lives tracked in the
  // repo (not under out/), so a fresh CI clone can run the proof.
  review: 'chapter01/review.json',
  cast: Object.freeze({
    catalog: 'assets/chapter01/v2/cast/cast.json',
    cutouts: 'assets/chapter01/v2/cast/cutouts/',
    contactSheet: 'assets/chapter01/v2/cast/contact-sheet.jpg',
  }),
  pages: 7,
  // Fixed build timestamp. SOURCE_DATE_EPOCH may override it; the wall clock may not.
  generatedAt: '2026-12-09T00:00:00.000Z',
  scenes: Object.freeze([
    scene('artwork', 'chapter01/v2/scene-abnahme-artwork.json', '00-artwork', 'hd', 1, { width: 1600, height: 2200 }),
    scene('action', 'chapter01/v2/scene-abnahme-action.json', '01-action', 'sequence', 5),
    scene('dialogue', 'chapter01/v2/scene-abnahme-dialogue.json', '06-dialogue', 'plain', 1, { dialogueLines: 4 }),
  ]),
  // Scripts load chapter code through this map. No script spells a chapter path.
  modules: Object.freeze({
    composer: 'chapter01/v2/composer.mjs',
    matteFinish: 'chapter01/v2/matte-finish.mjs',
    usage: 'chapter01/v2/usage.mjs',
    postProduction: 'chapter01/post-production.mjs',
    castMatrix: 'chapter01/v2/cast-matrix.mjs',
    cast: 'chapter01/v2/cast.mjs',
    qualityGate: 'chapter01/v2/quality-gate.mjs',
    layoutGuard: 'chapter01/v2/layout-guard.mjs',
    pageLayouts: 'chapter01/v2/page-layouts.mjs',
    actionLayouts: 'chapter01/v2/action-layouts.mjs',
    slotFit: 'chapter01/v2/slot-fit.mjs',
    slotAlpha: 'chapter01/v2/slot-alpha.mjs',
    pageDressing: 'chapter01/v2/page-dressing.mjs',
  }),
});
