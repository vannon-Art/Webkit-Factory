// Render one chapter page from the store alone and say exactly which files it used.
//
// This is a proof, not part of Abnahme 01. The golden fixture (7 pages, 45/45
// proof) stays frozen: it reads `assets/chapter01/` and keeps doing so. This
// script renders a separate page from `chapter01/v2/scene-store-proof.json`,
// whose stack names store ids only. Every id is resolved through
// chapter01/v2/store-catalog.json, downloaded, and sha256-verified.
//
//   node scripts/build-store-proof.mjs          render -> out/store-proof/
//
// The report names every store file by path, ref and sha256. That is the only
// thing that separates "it comes from the store" from "it looks like it does".
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { CHAPTER, ROOT, abs } from '../chapter.config.mjs';
import { loadChapterModule } from './chapter-modules.mjs';

const { composePanel, getMatteStats, getKeyStats } = await loadChapterModule('composer');
const { compileStack, stackRolesOf } = await loadChapterModule('layerStack');
const { resetStoreUsage, listCatalog, usedStoreAssets } = await loadChapterModule('storeResolve');

const OUT = abs(CHAPTER.storeProof.out);
const contract = JSON.parse(fs.readFileSync(abs(CHAPTER.storeProof.contract), 'utf8'));
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const catalog = listCatalog();
if (!catalog.length) throw new Error('store-proof: Katalog ist leer (npm run store:catalog)');

resetStoreUsage();
const pages = [];
for (const panel of contract.panels || []) {
  if (!panel.stack?.length) throw new Error(`${panel.id}: kein stack`);
  const width = contract.width || 1080;
  const { layers, used, warnings } = await compileStack(panel.stack, { light: panel.light || null });
  const canvas = await composePanel({ ...panel, layers }, { width });
  const file = `store-proof-${String(pages.length + 1).padStart(2, '0')}.jpg`;
  const jpeg = await sharp(canvas.toBuffer('image/png')).jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer();
  fs.writeFileSync(path.join(OUT, file), jpeg);
  const meta = await sharp(jpeg).metadata();
  pages.push({
    id: panel.id,
    file,
    width: meta.width,
    height: meta.height,
    outputSha256: sha256(jpeg),
    roles: stackRolesOf(layers),
    warnings,
    stack: used.map((entry) => ({
      role: entry.role,
      z: entry.z,
      storeId: entry.id,
      file: path.relative(ROOT, entry.src),
      sha256: entry.sha256,
      ref: entry.ref,
    })),
  });
  console.log(`rendered ${panel.id} ${meta.width}x${meta.height} -> ${file}`);
  for (const entry of pages.at(-1).stack) {
    console.log(`  ${entry.role.padEnd(7)} z ${String(entry.z).padStart(3)}  ${entry.storeId}  sha ${entry.sha256.slice(0, 12)}  ${entry.ref.slice(0, 12)}`);
  }
  for (const warning of warnings) console.log(`  WARN ${warning}`);
}

const report = {
  format: 'agent-factory.store-proof/1',
  contract: CHAPTER.storeProof.contract,
  catalog: { file: CHAPTER.store.catalog, assets: catalog.length },
  pages,
  keying: getKeyStats(),
  matte: getMatteStats(),
  used: usedStoreAssets().map((entry) => ({ id: entry.id, family: entry.family, sha256: entry.sha256, ref: entry.ref })),
};
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
const total = pages.reduce((sum, page) => sum + page.stack.length, 0);
console.log(`STORE PROOF: ${pages.length} page(s), ${total} store layers -> ${path.relative(ROOT, OUT)}`);
