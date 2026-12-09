// 2D grid ingest for contact sheets (Node/sharp): cut a fixed rows x cols
// sheet into cells, names them by row/column, and writes a manifest that a
// human curates into catalog entries. This is the Node twin of
// tools/ingest/sheets.py's strip slicer, but for true 2D grids (4x4 contact
// sheets, 4x2 expression sheets, ...). It NEVER guesses seam positions:
// either the caller gives an explicit grid (--cols/--rows, equal cells) or a
// regions file with measured cuts. Auto seam *detection* lives in the
// Python slicer; here --dry-run prints the exact boxes first.
//
// The composer is untouched: cells are ingredient images. Matting stays in
// tools/ingest (rembg) or feather-cast; this script only cuts + registers.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../chapter.config.mjs';

function fail(msg) { console.error(`FEHLER: ${msg}`); process.exit(2); }
function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : fallback;
}
const flag = (name) => process.argv.includes(`--${name}`);

const sheetPath = process.argv.find((a) => /\.(png|jpe?g|webp)$/i.test(a));
if (!sheetPath) fail('Sheet-Pfad fehlt, z. B. node scripts/ingest-grid.mjs SHEET --cols 4 --rows 4 --out DIR');
const sheetAbs = path.isAbsolute(sheetPath) ? sheetPath : path.join(ROOT, sheetPath);
if (!fs.existsSync(sheetAbs)) fail(`Sheet fehlt: ${sheetPath}`);
const outDir = path.resolve(ROOT, arg('out', 'tools/ingest/out/grid'));
const dryRun = flag('dry-run');
const bleed = Number(arg('bleed', 2));
const prefix = arg('prefix', path.basename(sheetAbs, path.extname(sheetAbs)));

let cols = Number(arg('cols', 0)) || 0;
let rows = Number(arg('rows', 0)) || 0;
let xCuts = null, yCuts = null;
const regionsFile = arg('regions');
if (regionsFile) {
  const regions = JSON.parse(fs.readFileSync(regionsFile, 'utf8'));
  if (regions.format !== 'agent-factory.ingest-grid-regions/1') fail(`regions format falsch: ${regions.format}`);
  xCuts = regions.xCuts; yCuts = regions.yCuts;
  cols = xCuts.length + 1; rows = yCuts.length + 1;
}
if (!xCuts && (!cols || !rows)) fail('--cols und --rows (oder --regions mit xCuts/yCuts) nötig. Auto-Erkennung macht der Python-Slicer.');
cols = Math.trunc(cols); rows = Math.trunc(rows);

const meta = await sharp(sheetAbs).metadata();
if (!meta.width || !meta.height) fail('Sheet ohne Dimensionen');
const xs = xCuts || Array.from({ length: cols - 1 }, (_, i) => Math.round(((i + 1) * meta.width) / cols));
const ys = yCuts || Array.from({ length: rows - 1 }, (_, i) => Math.round(((i + 1) * meta.height) / rows));

const cell = (cuts, length, index) => {
  const start = (index > 0 ? cuts[index - 1] + bleed : 0);
  const end = (index < cuts.length ? cuts[index] - bleed : length);
  if (end - start <= 0) fail(`Zelle ${index} leer nach bleed (${start}..${end})`);
  return [start, end];
};

const cells = [];
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const [left, widthEnd] = cell(xs, meta.width, c);
    const [top, heightEnd] = cell(ys, meta.height, r);
    cells.push({
      index: r * cols + c + 1, row: r + 1, col: c + 1,
      box: [left, top, widthEnd, heightEnd], width: widthEnd - left, height: heightEnd - top,
      name: `${prefix}-r${r + 1}c${c + 1}.png`,
    });
  }
}
const manifest = {
  format: 'agent-factory.ingest-grid/1',
  source: path.relative(ROOT, sheetAbs), width: meta.width, height: meta.height,
  cols, rows, xCuts: xs, yCuts: ys, bleed, dryRun,
  cells: cells.map((c) => ({ ...c, file: dryRun ? null : path.join(outDir, c.name) })),
};
if (!dryRun) {
  fs.mkdirSync(outDir, { recursive: true });
  for (const c of cells) {
    await sharp(sheetAbs).extract({ left: c.box[0], top: c.box[1], width: c.width, height: c.height }).png().toFile(path.join(outDir, c.name));
  }
  fs.writeFileSync(path.join(outDir, `${prefix}.grid.json`), JSON.stringify(manifest, null, 2) + '\n');
}
console.log(`${cells.length} Zellen (${cols}x${rows}) · cuts x[${xs.join(',')}] y[${ys.join(',')}] · ${dryRun ? 'dry run' : outDir}`);
for (const c of cells.slice(0, 20)) console.log(`  r${c.row}c${c.col} ${c.width}x${c.height} ${dryRun ? '(dry)' : c.name}`);
if (cells.length > 20) console.log(`  … +${cells.length - 20} weitere`);
if (flag('json')) console.log(JSON.stringify(manifest));
