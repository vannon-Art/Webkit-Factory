// Kapitel 01 als PDF: eine Seite pro Panel, Breite 540 pt, Höhe proportional.
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'out/chapter01');
const manifest = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'));
const pdf = await PDFDocument.create();
pdf.setTitle(`Agent Factory — Kapitel 01: ${manifest.title}`);
pdf.setSubject(manifest.subtitle);
pdf.setAuthor('Agent Factory');
pdf.setCreator('chapter01/make-pdf.mjs');
pdf.setProducer('Agent Factory Webtoon Kit');

for (const page of manifest.pages) {
  const file = path.join(OUT, page.file);
  const jpg = await pdf.embedJpg(fs.readFileSync(file));
  const w = 540;
  const h = Math.round((page.height / manifest.width) * w * 100) / 100;
  const p = pdf.addPage([w, h]);
  p.drawImage(jpg, { x: 0, y: 0, width: w, height: h });
}
const bytes = await pdf.save();
const target = path.join(OUT, 'agent-factory-kapitel-01.pdf');
fs.writeFileSync(target, bytes);
console.log(`PDF: ${target}`);
console.log(`pages: ${pdf.getPageCount()} // bytes: ${bytes.length}`);
