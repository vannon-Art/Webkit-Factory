// Schneidet die generierten Master definiert frei (Rahmen/Artefakte) und
// schreibt normalisierte PNGs. Kein KI-Schritt, nur sharp.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
mkdirSync(path.join(ROOT, 'assets', 'master-crop'), { recursive: true });
mkdirSync(path.join(ROOT, 'assets', 'background-crop'), { recursive: true });

// pct = Anteil je Seite; bottomExtra fuer bekanntes Artefakt.
const jobs = [
  { dir: 'masters', out: 'master-crop', file: 'char-01.jpg', pct: 0.025 },
  { dir: 'masters', out: 'master-crop', file: 'char-02.jpg', pct: 0.025 },
  { dir: 'masters', out: 'master-crop', file: 'char-03.jpg', pct: 0.03 }, // schwarzer Rahmen
  { dir: 'masters', out: 'master-crop', file: 'char-04.jpg', pct: 0.025 },
  { dir: 'masters', out: 'master-crop', file: 'char-05.jpg', pct: 0.025, bottomExtra: 0.06 }, // heller Balken unten
  { dir: 'masters', out: 'master-crop', file: 'char-06.jpg', pct: 0.025 },
  { dir: 'backgrounds', out: 'background-crop', file: 'bg-rooftop.jpg', pct: 0.03 }, // Innenrahmen
  { dir: 'backgrounds', out: 'background-crop', file: 'bg-alley.jpg', pct: 0.03 },
  { dir: 'backgrounds', out: 'background-crop', file: 'bg-classroom.jpg', pct: 0.03 },
];

for (const job of jobs) {
  const src = path.join(ROOT, 'assets', job.dir, job.file);
  const meta = await sharp(src).metadata();
  const cutX = Math.round(meta.width * job.pct);
  const cutTop = Math.round(meta.height * job.pct);
  const cutBottom = Math.round(meta.height * (job.pct + (job.bottomExtra ?? 0)));
  const width = meta.width - cutX * 2;
  const height = meta.height - cutTop - cutBottom;
  const out = path.join(ROOT, 'assets', job.out, job.file.replace(/\.jpg$/, '.png'));
  await sharp(src)
    .extract({ left: cutX, top: cutTop, width, height })
    .png()
    .toFile(out);
  console.log(`${job.file} -> ${path.relative(ROOT, out)} ${width}x${height}`);
}
