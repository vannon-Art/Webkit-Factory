// Mechanical quality gate. It evaluates build facts against a committed
// budget: per-scene and per-page finish thresholds, cast usage caps and the
// matte edge thresholds. It does not judge taste or composition.
import { USAGE_FORMAT } from './usage.mjs';

const round = (value) => Math.round(value * 10000) / 10000;

function checkNumber(errors, label, value, min, max) {
  if (!Number.isFinite(value)) {
    errors.push(`${label} fehlt`);
    return;
  }
  if (Number.isFinite(min) && value < min) errors.push(`${label}=${value} < ${min}`);
  if (Number.isFinite(max) && value > max) errors.push(`${label}=${value} > ${max}`);
}

function sceneForPage(page) {
  if (page.scene) return page.scene;
  if (String(page.id).startsWith('ABN-ART')) return 'artwork';
  if (String(page.id).startsWith('ABN-ACT')) return 'action';
  if (String(page.id).startsWith('ABN-DLG')) return 'dialogue';
  return null;
}

export function validateQuality(report, budget) {
  const errors = [];
  const warnings = [];
  const checks = {};

  const budgetErrors = [];
  if (budget?.format !== 'agent-factory.quality-budget/1') {
    budgetErrors.push(`format=${budget?.format || 'fehlt'}`);
  }
  if (!budget?.post?.scenes || !budget?.usage?.scenes || !budget?.matte) {
    budgetErrors.push('post/usage/matte fehlt');
  }
  checks['budget-format'] = {
    ok: budgetErrors.length === 0,
    detail: budgetErrors.join(' | ') || budget.format,
  };
  errors.push(...budgetErrors.map((error) => `budget: ${error}`));

  const postErrors = [];
  const pageIds = new Set();
  for (const page of report.pages || []) {
    pageIds.add(page.id);
    const scene = sceneForPage(page);
    const sceneRules = budget?.post?.scenes?.[scene];
    if (!sceneRules) {
      postErrors.push(`${page.id}: keine Szenen-Schwellen für ${scene || 'unbekannt'}`);
      continue;
    }
    const rules = { ...sceneRules, ...(budget.post.pages?.[page.id] || {}) };
    checkNumber(postErrors, `${page.id} mean`, page.meanAbsDiff, rules.minMeanAbsDiff, rules.maxMeanAbsDiff);
    checkNumber(postErrors, `${page.id} maxDelta`, page.maxDelta, rules.minMaxDelta, rules.maxMaxDelta);
    checkNumber(postErrors, `${page.id} changedRatio`, page.changedRatio, rules.minChangedRatio, rules.maxChangedRatio);
  }
  for (const pageId of Object.keys(budget?.post?.pages || {})) {
    if (!pageIds.has(pageId)) postErrors.push(`${pageId}: Budget-Seite fehlt im Build`);
  }
  checks['post-thresholds'] = {
    ok: postErrors.length === 0,
    detail: postErrors.length ? postErrors.join(' | ') : `${pageIds.size} Seiten in Schwellen`,
  };
  errors.push(...postErrors.map((error) => `post: ${error}`));

  const usageErrors = [];
  const usage = report.usage;
  if (usage?.format !== USAGE_FORMAT) {
    usageErrors.push(`format=${usage?.format || 'fehlt'}`);
  }
  for (const [sceneId, scene] of Object.entries(usage?.byScene || {})) {
    const rules = budget?.usage?.scenes?.[sceneId];
    if (!rules) {
      usageErrors.push(`${sceneId}: kein Usage-Budget`);
      continue;
    }
    if (Number.isFinite(rules.maxPlacements) && scene.placements > rules.maxPlacements) {
      usageErrors.push(`${sceneId}: placements ${scene.placements} > ${rules.maxPlacements}`);
    }
    if (Number.isFinite(rules.minUniqueVariants) && scene.uniqueVariants < rules.minUniqueVariants) {
      usageErrors.push(`${sceneId}: unique ${scene.uniqueVariants} < ${rules.minUniqueVariants}`);
    }
    if (Number.isFinite(rules.maxVariantShare) && scene.topShare > rules.maxVariantShare) {
      usageErrors.push(`${sceneId}: topShare ${scene.topShare} > ${rules.maxVariantShare}`);
    }
    if (Number.isFinite(rules.maxMirroredPlacements) && scene.mirroredPlacements > rules.maxMirroredPlacements) {
      usageErrors.push(`${sceneId}: mirrored ${scene.mirroredPlacements} > ${rules.maxMirroredPlacements}`);
    }
    for (const [variantId, uses] of Object.entries(scene.variants || {})) {
      const cap = rules.variantCaps?.[variantId];
      if (Number.isFinite(cap) && uses > cap) {
        usageErrors.push(`${sceneId}/${variantId}: ${uses} > cap ${cap}`);
      }
    }
    const target = budget?.usage?.targets?.[sceneId];
    if (target) {
      if (Number.isFinite(target.maxVariantShare) && scene.topShare > target.maxVariantShare) {
        warnings.push(`${sceneId}: topShare ${scene.topShare} over target ${target.maxVariantShare} (${scene.topVariant})`);
      }
      for (const [variantId, cap] of Object.entries(target.variantCaps || {})) {
        const uses = scene.variants?.[variantId] || 0;
        if (uses > cap) warnings.push(`${sceneId}/${variantId}: ${uses} over target ${cap}`);
      }
    }
  }
  const perPageMax = budget?.usage?.maxPlacementsPerPage;
  for (const [pageId, page] of Object.entries(usage?.pages || {})) {
    if (Number.isFinite(perPageMax) && page.placements > perPageMax) {
      usageErrors.push(`${pageId}: placements ${page.placements} > ${perPageMax}`);
    }
  }
  checks['usage-caps'] = {
    ok: usageErrors.length === 0,
    detail: usageErrors.length ? usageErrors.join(' | ') : `${usage?.totalPlacements || 0} Platzierungen, ${usage?.uniqueVariants || 0} Varianten`,
  };
  errors.push(...usageErrors.map((error) => `usage: ${error}`));

  const matteErrors = [];
  const matte = report.matte;
  if (Number.isFinite(budget?.matte?.minCutouts) && (matte?.cutouts || 0) < budget.matte.minCutouts) {
    matteErrors.push(`cutouts ${matte?.cutouts || 0} < ${budget.matte.minCutouts}`);
  }
  if (Number.isFinite(budget?.matte?.maxBrightEdgeRatioAfter) && !(matte?.ratioAfter <= budget.matte.maxBrightEdgeRatioAfter)) {
    matteErrors.push(`ratioAfter ${matte?.ratioAfter} > ${budget.matte.maxBrightEdgeRatioAfter}`);
  }
  if (Number.isFinite(budget?.matte?.minReduction) && !(matte?.ratioBefore - matte?.ratioAfter >= budget.matte.minReduction)) {
    matteErrors.push(`reduction ${round((matte?.ratioBefore || 0) - (matte?.ratioAfter || 0))} < ${budget.matte.minReduction}`);
  }
  if (matte?.alphaUnchanged !== true) matteErrors.push('alphaUnchanged=false');
  checks['matte-thresholds'] = {
    ok: matteErrors.length === 0,
    detail: matteErrors.length ? matteErrors.join(' | ') : `${matte?.ratioBefore} -> ${matte?.ratioAfter}`,
  };
  errors.push(...matteErrors.map((error) => `matte: ${error}`));

  return {
    ok: errors.length === 0,
    checks,
    errors,
    warnings,
    debt: warnings,
    metrics: {
      postPages: pageIds.size,
      usagePlacements: usage?.totalPlacements || 0,
      usageVariants: usage?.uniqueVariants || 0,
      matteRatioAfter: matte?.ratioAfter ?? null,
    },
  };
}
