import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const RENDERER_VERSION = '2.1.0';

export function sha256File(rel) {
  const abs = path.resolve(ROOT, rel);
  if (!fs.existsSync(abs)) throw new Error(`Asset fehlt: ${rel}`);
  return crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
}

export function sceneFingerprint(scene) {
  return crypto.createHash('sha256').update(JSON.stringify({
    referenceLock: scene.referenceLock,
    roles: scene.roles,
    title: scene.title,
    time: scene.time,
  })).digest('hex');
}

export function panelFingerprint(panel, sceneFingerprintValue) {
  const assets = {};
  for (const layer of panel.layers || []) {
    if (layer.src) assets[layer.src] = sha256File(layer.src);
  }
  return crypto.createHash('sha256').update(JSON.stringify({
    renderer: RENDERER_VERSION,
    scene: sceneFingerprintValue,
    panel,
    assets,
  })).digest('hex');
}
