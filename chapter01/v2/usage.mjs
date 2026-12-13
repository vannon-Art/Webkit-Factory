// Cast usage tracking. The budget gate reads this summary; the build never
// guesses how often a variant appears. A mirror counts as the same variant.
import { variants } from './cast.mjs';

export const USAGE_FORMAT = 'agent-factory.usage/1';

const round = (value) => Math.round(value * 10000) / 10000;

function readLayerVariants(layers, catalog) {
  const found = [];
  for (const layer of layers || []) {
    if (layer.type !== 'cutout' && layer.type !== 'silhouette') continue;
    const variant = catalog.get(layer.src);
    if (!variant) throw new Error(`usage: unbekanntes Cast-Cutout: ${layer.src}`);
    found.push({ variant, mirror: Boolean(layer.mirror) });
  }
  return found;
}

export function summarizeUsage(entries, cast) {
  // A variant answers to its store id and, when it still has one, its repo
  // path: the contracts and the tests name either.
  const catalog = new Map();
  for (const variant of variants(cast)) {
    if (variant.store) catalog.set(variant.store, variant);
    if (variant.file) catalog.set(variant.file, variant);
  }
  const byVariant = new Map();
  const byScene = new Map();
  const pages = new Map();
  let totalPlacements = 0;
  let mirroredPlacements = 0;

  for (const entry of entries || []) {
    if (!entry.scene || !entry.page) throw new Error('usage: scene und page sind Pflicht');
    const found = readLayerVariants(entry.layers, catalog);
    if (!found.length) continue;
    const page = pages.get(entry.page) || { scene: entry.scene, placements: 0, mirrored: 0, variants: {} };
    const scene = byScene.get(entry.scene) || {
      placements: 0,
      mirrored: 0,
      variants: {},
      pages: new Set(),
    };
    scene.pages.add(entry.page);

    for (const { variant, mirror } of found) {
      totalPlacements += 1;
      if (mirror) mirroredPlacements += 1;
      scene.placements += 1;
      if (mirror) scene.mirrored += 1;
      scene.variants[variant.id] = (scene.variants[variant.id] || 0) + 1;
      page.placements += 1;
      if (mirror) page.mirrored += 1;
      page.variants[variant.id] = (page.variants[variant.id] || 0) + 1;

      const item = byVariant.get(variant.id) || {
        id: variant.id,
        character: variant.character,
        uses: 0,
        mirrored: 0,
        scenes: {},
        pages: new Set(),
      };
      item.uses += 1;
      if (mirror) item.mirrored += 1;
      item.scenes[entry.scene] = (item.scenes[entry.scene] || 0) + 1;
      item.pages.add(entry.page);
      byVariant.set(variant.id, item);
    }
    byScene.set(entry.scene, scene);
    pages.set(entry.page, page);
  }

  const sceneOutput = {};
  for (const [id, scene] of [...byScene.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const ranked = Object.entries(scene.variants).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const uniqueVariants = ranked.length;
    const topUses = ranked[0]?.[1] || 0;
    sceneOutput[id] = {
      placements: scene.placements,
      uniqueVariants,
      mirroredPlacements: scene.mirrored,
      topVariant: ranked[0]?.[0] || null,
      topUses,
      topShare: scene.placements ? round(topUses / scene.placements) : 0,
      variants: Object.fromEntries(ranked),
      pages: [...scene.pages].sort(),
    };
  }

  const pageOutput = {};
  for (const [id, page] of [...pages.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    pageOutput[id] = {
      scene: page.scene,
      placements: page.placements,
      mirrored: page.mirrored,
      variants: Object.fromEntries(Object.entries(page.variants).sort((a, b) => a[0].localeCompare(b[0]))),
    };
  }

  const variantOutput = {};
  for (const [id, item] of [...byVariant.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    variantOutput[id] = {
      character: item.character,
      uses: item.uses,
      mirrored: item.mirrored,
      scenes: Object.fromEntries(Object.entries(item.scenes).sort((a, b) => a[0].localeCompare(b[0]))),
      pages: [...item.pages].sort(),
    };
  }

  return {
    format: USAGE_FORMAT,
    totalPlacements,
    uniqueVariants: Object.keys(variantOutput).length,
    mirroredPlacements,
    byScene: sceneOutput,
    byVariant: variantOutput,
    pages: pageOutput,
  };
}
