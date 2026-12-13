// The PDF is a container, not a second render.
//
// The pages are already finished JPEGs: the shader line ran on them. This module
// embeds those bytes as they are. It does not grade them again, and it does not
// decode them to compare pixels — that pass cost 16 s of a 32 s build and put a
// second finish on top of the first.
//
// The two PDF dates come from the release timestamp, so two builds of the same
// pages give the same file and the same hash.
import fs from 'node:fs';
import { PDFDocument } from 'pdf-lib';

/**
 * @param {{file:string, width:number, height:number}[]} pages
 * @param {{title:string, date:Date, width?:number, author?:string, subject?:string}} options
 * @returns {Promise<Buffer>}
 */
export async function buildPdf(pages, { title, date, width = 540, author = 'Vannon / vannon-Art', subject = 'Die Stadt aus Schichten' } = {}) {
  if (!pages.length) throw new Error('pdf: keine Seiten');
  const pdf = await PDFDocument.create();
  pdf.setTitle(title || 'Die Stadt aus Schichten');
  pdf.setSubject(subject);
  pdf.setAuthor(author);
  pdf.setCreator('story/render/pdf.mjs');
  pdf.setProducer('story/render');
  pdf.setCreationDate(date);
  pdf.setModificationDate(date);
  for (const page of pages) {
    const jpg = await pdf.embedJpg(fs.readFileSync(page.file));
    const height = Math.round((page.height / page.width) * width * 100) / 100;
    const sheet = pdf.addPage([width, height]);
    sheet.drawImage(jpg, { x: 0, y: 0, width, height });
  }
  return Buffer.from(await pdf.save());
}
