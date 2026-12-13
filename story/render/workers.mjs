// Parallel page renderer.
//
// A pool of worker threads, one page per message. The pool is the only render
// path: `workers: 1` runs the same code in one thread, so a serial run and a
// parallel run produce the same bytes. That is what makes the speedup a
// measurement and not a hope.
import { Worker } from 'node:worker_threads';

/**
 * @param {object[]} panels contract panels
 * @param {{width:number, speakers?:object, workers?:number}} options
 * @returns {Promise<{pages:object[], ms:number, workers:number, perPage:{id:string,ms:number}[]}>}
 */
export async function renderPages(panels, { width, speakers = {}, workers = 1 } = {}) {
  if (!panels.length) return { pages: [], ms: 0, workers: 0, perPage: [] };
  const n = Math.max(1, Math.min(workers, panels.length));
  const chunks = Array.from({ length: n }, () => []);
  panels.forEach((panel, i) => chunks[i % n].push(panel));
  const results = new Map();
  const started = performance.now();
  await Promise.all(chunks.map((chunk) => new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./page-worker.mjs', import.meta.url), {
      workerData: { panels: chunk, width, speakers },
    });
    worker.on('message', (msg) => {
      if (msg.done) { resolve(); return; }
      results.set(msg.id, msg);
    });
    worker.on('error', reject);
    worker.on('exit', (code) => { if (code !== 0) reject(new Error(`render: Worker endet mit ${code}`)); });
  })));
  const pages = panels.map((panel) => {
    const page = results.get(panel.id);
    if (!page) throw new Error(`render: ${panel.id} fehlt`);
    return page;
  });
  return {
    pages,
    ms: Math.round(performance.now() - started),
    workers: n,
    perPage: pages.map((page) => ({ id: page.id, ms: page.ms })),
  };
}
