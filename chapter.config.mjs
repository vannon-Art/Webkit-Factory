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
    // The legacy repo prefix. It is a name, not a source: a variant that names
    // `store` is read from the store, and this prefix only holds the cutouts
    // the store does not have yet (CHAPTER.store.localCutouts).
    cutouts: 'assets/chapter01/v2/cast/cutouts/',
    // A build product, not an input: out/ is gitignored.
    contactSheet: 'out/cast-sheet.jpg',
  }),
  // The real asset store. The catalog is the committed contract (id -> family,
  // path, size, alpha, sha256); the cache is the verified download, gitignored.
  // See docs/store-resolution.md.
  store: Object.freeze({
    repo: 'vannon-Art/factory-assets',
    catalog: 'chapter01/v2/store-catalog.json',
    cache: 'out/store-cache',
    // Every scene contract names its store ids; the catalog is built from them.
    contractGlob: 'chapter01/v2/scene-',
    // Plates the store holds byte-identically. A story names the store id for
    // these; `assets/chapter01/<name>.jpg` is gone. npm run store:inventory
    // proves the hash equality and fails when the store copy drifts.
    plates: Object.freeze({
      backstreet: 'backgrounds/backstreet-night.jpg',
      'city-normal': 'backgrounds/city-street-night-legacy.jpg',
      'server-room': 'backgrounds/server-room-rack.jpg',
      stairwell: 'backgrounds/room-corridor-lobby-night.jpg',
    }),
    // Cutouts the store has no copy of. The repo keeps exactly these files;
    // adding one here without a file on disk breaks the cast gate.
    localCutouts: Object.freeze([]),
    // Store ids named by builds that assemble panels in memory instead of from
    // a scene contract (ZERO, Beispiel 02). The catalog includes them like any
    // other id, so a store drift fails the same check.
    namedIds: Object.freeze([
      'backgrounds/server-room-rack.jpg',
      // The retro plate the action pages lay under their panels. The store
      // keeps it as a prototype; no stack role accepts `proto`, so the page
      // build names the id directly and the catalog verifies the bytes.
      'proto/proto-bg-workshop-wide.jpg',
    ]),
    // Repo images with no consumer left. Their bytes are byte-identical to a
    // store file, so the repo copy is pure ballast. Each entry here is a
    // receipt: `npm run store:inventory` proves store hash and commit.
    retired: Object.freeze({
      'assets/chapter01/ad-face.jpg': 'proto/proto-bg-ad-face.jpg',
      'assets/chapter01/vannon-street-2.jpg': 'proto/proto-bg-vannon-street-2.jpg',
      'assets/chapter01/workshop-wide.jpg': 'proto/proto-bg-workshop-wide.jpg',
      'assets/chapter01/workshop-vertical.jpg': 'proto/proto-bg-workshop-vertical.jpg',
      'assets/chapter01/door.jpg': 'proto/proto-bg-door.jpg',
      'assets/chapter01/robot-rain.jpg': 'proto/proto-bg-robot-rain.jpg',
      'assets/chapter01/vannon-desk-2.jpg': 'proto/proto-bg-vannon-desk-2.jpg',
      'assets/chapter01/v2/cast/cutouts/lhytaria-close-skeptical.png': 'proto/proto-cast-lhytaria-close-skeptical.png',
      'assets/portraits/shinon.jpg': 'references/shinon-portrait.jpg',
      'assets/portraits/vannon.jpg': 'references/vannon-portrait.jpg',
      'assets/portraits/lhytaria.jpg': 'references/lhytaria-portrait.jpg',
      'assets/portraits/lillith.jpg': 'references/lillith-portrait.jpg',
    }),
  }),
  // One page that renders from the store alone. Proof, not part of Abnahme 01:
  // the golden fixture stays frozen.
      storeProof: Object.freeze({ contract: 'chapter01/v2/scene-store-proof.json', out: 'out/store-proof' }),
  // One scene twice: the old class z bands against depth from the foot line.
  // The images land in out/ (gitignored), the gate reads the same contract.
  depthProof: Object.freeze({ contract: 'chapter01/v2/scene-depth-proof.json', out: 'out/depth-proof' }),
  // Three real pages for three places, each one measured against the room plate.
  // The report names every store path; the contact sheet ships in docs/.
  storePages: Object.freeze({
    contract: 'chapter01/v2/scene-store-pages.json',
    out: 'out/store-pages',
    docs: 'docs/store-pages',
    // Accepted findings of the store pages run. Same shape as the layout
    // baseline: a page, its rules, a count, a cause, an owner and a due date.
    baseline: 'chapter01/store-pages-baseline.json',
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
    storeResolve: 'chapter01/v2/store-resolve.mjs',
    layerStack: 'chapter01/v2/layer-stack.mjs',
    greenscreen: 'chapter01/v2/greenscreen.mjs',
    composerLayers: 'chapter01/v2/composer-layers.mjs',
    bubble: 'chapter01/v2/bubble.mjs',
    depth: 'chapter01/v2/depth.mjs',
    contactShadow: 'chapter01/v2/contact-shadow.mjs',
    depthGate: 'chapter01/v2/depth-gate.mjs',
    pageMeasure: 'chapter01/v2/page-measure.mjs',
    effects: 'chapter01/v2/effects.mjs',
  }),
});
