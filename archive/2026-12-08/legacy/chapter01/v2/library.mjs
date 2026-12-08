import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from './validate.mjs';

export const LIBRARY_PATH = path.join(ROOT, 'assets/chapter01/v2/library.json');

export function loadLibrary(file = LIBRARY_PATH) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export async function validateLibrary(library, scene, file = LIBRARY_PATH) {
  const errors = [];
  const warnings = [];
  if (library.format !== 'agent-factory.webtoon.asset-library/2') errors.push('Asset-Library-Format falsch');
  if (!library.referenceLock?.hair || !library.referenceLock?.eyes || !library.referenceLock?.jacket) errors.push('referenceLock unvollständig');
  const assets = library.assets || [];
  const ids = new Set();
  const kinds = {};
  const files = new Map();
  for (const asset of assets) {
    if (!asset.id) errors.push('Asset ohne id');
    if (ids.has(asset.id)) errors.push(`Doppelte Asset-ID: ${asset.id}`);
    ids.add(asset.id);
    kinds[asset.kind] = (kinds[asset.kind] || 0) + 1;
    if (asset.file) {
      const abs = path.join(ROOT, asset.file);
      if (!fs.existsSync(abs)) {
        errors.push(`Asset ${asset.id}: Datei fehlt: ${asset.file}`);
        continue;
      }
      files.set(asset.file, asset);
      if (['expression', 'hands', 'silhouette'].includes(asset.kind)) {
        const meta = await sharp(abs).metadata();
        if (!meta.hasAlpha) errors.push(`Asset ${asset.id}: ${asset.kind} braucht Alpha`);
      }
    } else if (asset.mode !== 'procedural') {
      errors.push(`Asset ${asset.id}: weder Datei noch procedural`);
    }
    if (asset.source && !fs.existsSync(path.join(ROOT, asset.source))) errors.push(`Asset ${asset.id}: Quelle fehlt: ${asset.source}`);
  }
  const sceneFiles = new Set();
  for (const panel of scene.panels || []) {
    for (const layer of panel.layers || []) {
      if (layer.src) sceneFiles.add(layer.src);
      if (layer.type === 'prop' && !(layer.kind || layer.prop)) errors.push(`${panel.id}: prop ohne kind`);
    }
  }
  for (const filePath of sceneFiles) {
    if (!files.has(filePath)) warnings.push(`Szene nutzt nicht registriertes Asset: ${filePath}`);
  }
  const usedKinds = new Set();
  for (const panel of scene.panels || []) {
    for (const layer of panel.layers || []) {
      const asset = layer.src ? files.get(layer.src) : null;
      if (asset) usedKinds.add(asset.kind);
      if (layer.type === 'prop') usedKinds.add('prop');
      if (layer.type === 'silhouette') usedKinds.add('silhouette');
    }
  }
  const requiredKinds = { expression: 3, hands: 1, silhouette: 2, prop: 1, background: 3, cutout: 2 };
  for (const [kind, min] of Object.entries(requiredKinds)) {
    if ((kinds[kind] || 0) < min) errors.push(`Asset-Bibliothek: ${kind} ${kinds[kind] || 0}/${min}`);
  }
  for (const kind of ['expression', 'silhouette', 'prop']) {
    if (!usedKinds.has(kind)) warnings.push(`Asset-Kategorie ${kind} ist registriert, wird aber in der Szene nicht verwendet`);
  }
  return { ok: errors.length === 0, errors, warnings, metrics: { assets: assets.length, kinds, usedKinds: [...usedKinds], registeredSceneFiles: sceneFiles.size, library: path.relative(ROOT, file) } };
}
