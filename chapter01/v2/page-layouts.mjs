// 20 fixed page layouts for the V0 chapter. A layout is a page partition, not a
// picture: the cells carry no content. The storyboard picks a layout by id and
// may move the weights, never the structure.
//
//   strip   3–6 rectangular cells
//   splash  one cell that covers the page, plus a shade and an optional figure
//   torn    a page with a visible tear line (the tear is a divider, not a cell edge)
//
// Every number is normalized to the page (0..1). `build` keeps the outer margin
// and the gutters exact, so two layouts never disagree about the page.

const MARGIN = 0.028;
const GUTTER = 0.012;

const round = (value) => Math.round(value * 10000) / 10000;

// rows: [ [weight, [cellWidths...]], ... ] — weights are relative.
function rowsToCells(rows, { margin = MARGIN, gutter = GUTTER } = {}) {
  const pageW = 1 - margin * 2;
  const pageH = 1 - margin * 2;
  const weight = rows.reduce((sum, [w]) => sum + w, 0);
  const unit = (pageH - gutter * (rows.length - 1)) / weight;
  const cells = [];
  let y = margin;
  for (const [height, widths] of rows) {
    const h = unit * height;
    const widthSum = widths.reduce((a, b) => a + b, 0);
    const gapTotal = gutter * (widths.length - 1);
    let x = margin;
    for (const width of widths) {
      const w = ((pageW - gapTotal) * width) / widthSum;
      cells.push({ x: round(x), y: round(y), w: round(w), h: round(h) });
      x += w + gutter;
    }
    y += h + gutter;
  }
  return cells;
}

// Column-first: cols: [ [widthWeight, [cellHeights...]], ... ]
function colsToCells(cols, { margin = MARGIN, gutter = GUTTER } = {}) {
  const pageW = 1 - margin * 2;
  const pageH = 1 - margin * 2;
  const weight = cols.reduce((sum, [w]) => sum + w, 0);
  const unit = (pageW - gutter * (cols.length - 1)) / weight;
  const cells = [];
  let x = margin;
  for (const [width, heights] of cols) {
    const w = unit * width;
    const heightSum = heights.reduce((a, b) => a + b, 0);
    const gapTotal = gutter * (heights.length - 1);
    let y = margin;
    for (const height of heights) {
      const h = ((pageH - gapTotal) * height) / heightSum;
      cells.push({ x: round(x), y: round(y), w: round(w), h: round(h) });
      y += h + gutter;
    }
    x += w + gutter;
  }
  return cells;
}

const strip = (id, name, intent, rows, extra = {}) => ({
  id, name, intent, kind: 'strip', cells: rowsToCells(rows), rows, ...extra,
});
const column = (id, name, intent, cols, extra = {}) => ({
  id, name, intent, kind: 'strip', cells: colsToCells(cols), cols, ...extra,
});
const splash = (id, name, intent, extra = {}) => ({
  id, name, intent, kind: 'splash', cells: [{ x: 0, y: 0, w: 1, h: 1 }], ...extra,
});
const custom = (id, name, intent, cells, extra = {}) => ({ id, name, intent, kind: 'strip', cells, ...extra });

export const PAGE_LAYOUTS = Object.freeze([
  strip('three-stack', 'Drei Bänder', 'Ruhiger Beat: Aufstellung, Antwort, Reaktion.', [[1, [1]], [1, [1]], [1, [1]]]),
  strip('four-grid', 'Vierfeld', 'Zwei Blicke, zwei Antworten. Der klassische Schlagabtausch.', [[1, [1, 1]], [1, [1, 1]]]),
  strip('five-classic', 'Fünfklassiker', 'Weit, zwei Reaktionen, zwei Details. Der Standard für eine Wendung.', [[1.25, [1]], [1, [1, 1]], [1, [1, 1]]]),
  strip('six-grid', 'Sechsfeld', 'Sechs Beats, kein Atem. Für Hektik und Streit.', [[1, [1, 1]], [1, [1, 1]], [1, [1, 1]]]),
  strip('wide-open', 'Weit auf, dann drei', 'Ein Raum, drei Köpfe. Einstieg in einen Ort.', [[1.7, [1]], [1, [1, 1, 1]]]),
  strip('three-crown', 'Drei oben, eins groß', 'Drei Reaktionen, dann der Schlag. Das große Panel trägt ihn.', [[0.7, [1, 1, 1]], [2.1, [1]]]),
  column('tall-left', 'Hohe Linke', 'Eine Figur besitzt die Seite, drei Details antworten.', [[1.7, [1]], [1, [1, 1, 1]]]),
  column('tall-right', 'Hohe Rechte', 'Spiegel der hohen Linken: der Blick läuft zurück.', [[1, [1, 1, 1]], [1.7, [1]]]),
  strip('letterbox', 'Kinobalken', 'Zwei schmale Bänder, ein breites Bild. Zeit vergeht.', [[0.35, [1]], [2.2, [1]], [0.35, [1]]]),
  custom('staircase', 'Treppe', 'Vier Panels, der Mittelsteg wandert. Der Blick steigt oder fällt.', [
    { x: 0.03, y: 0.03, w: 0.4, h: 0.42 },
    { x: 0.442, y: 0.03, w: 0.528, h: 0.42 },
    { x: 0.06, y: 0.462, w: 0.5, h: 0.508 },
    { x: 0.572, y: 0.462, w: 0.398, h: 0.508 },
  ]),
  strip('spotlight', 'Spotlicht', 'Ein großes Zentrum, vier Blicke am Rand. Fokus ohne Worte.', [[0.8, [1, 1]], [2.4, [1]], [0.8, [1, 1]]]),
  strip('climax-six', 'Klimax-Sechs', 'Sechs Felder, das Zentrum doppelt so hoch. Der Peak.', [[0.7, [1, 1, 1]], [2.2, [1]], [0.7, [1, 1]]]),
  strip('speed-strip', 'Fünf Streifen', 'Fünf schmale Bänder. Bewegung, Regen, Hetze.', [[1, [1]], [1, [1]], [1, [1]], [1, [1]], [1, [1]]]),
  // A torn page leaves a real gap: 0.03 instead of the 0.012 gutter, so the
  // stroke reads as paper at 1600 px. Cells are fixed, not weighted.
  custom('split-torn', 'Zerrissene Mitte', 'Zwei Zeilen, ein breiter Riss dazwischen. Zeitsprung.', [
    { x: 0.028, y: 0.028, w: 0.944, h: 0.34 },
    { x: 0.028, y: 0.398, w: 0.463, h: 0.19 },
    { x: 0.503, y: 0.398, w: 0.467, h: 0.19 },
    { x: 0.028, y: 0.6, w: 0.944, h: 0.37 },
  ], { break: { axis: 'y', at: 0.383, seed: 11, gap: 0.03 } }),
  splash('splash-silhouette', 'Volle Seite, Silhouette', 'Eine Figur über dem Raum, schattiert. Kein Text außer dem Satz.', { overlay: 'silhouette', shade: 0.55 }),
  splash('splash-torn', 'Volle Seite, Riss', 'Ein Bild, das Papier reißt quer. Der Schnitt ist die Pointe.', { break: { axis: 'y', at: 0.62, seed: 23, gap: 0.03 } }),
  column('cutaway', 'Schnitt links', 'Ein großer Schnitt, vier kleine Folgen. Ursache und Wirkung.', [[2.1, [1]], [1, [1, 1, 1, 1]]]),
  column('triptych', 'Triptychon', 'Drei senkrechte Bahnen, die Mitte breiter. Ein Ort, drei Zeiten.', [[1, [1]], [1.3, [1]], [1, [1]]]),
  strip('beat-five', 'Fünf Beats', 'Fünf Zeilen, fünf Blicke. Der Dialog als Takt.', [[1.2, [1]], [1, [1]], [1, [1]], [1, [1]], [1, [1]]]),
  splash('torn-corner', 'Ecke gerissen', 'Volle Seite, eine Ecke fehlt. Das Bild behauptet, es sei Papier.', { break: { axis: 'corner', at: 0.18, seed: 41 }, shade: 0.35 }),
].map((layout) => Object.freeze(layout)));

export const PAGE_LAYOUT_IDS = PAGE_LAYOUTS.map((layout) => layout.id);

// The full page descriptor: cells plus what the dressings read.
export function pageLayoutSpec(id, options = {}) {
  const layout = PAGE_LAYOUTS.find((entry) => entry.id === id);
  if (!layout) throw new Error(`page-layouts: unbekanntes Layout ${id}`);
  return { ...layout, cells: pageLayout(id, options) };
}

// Resolve a layout to cells. Weights may be scaled by the story; structure may
// not, and margin/gutter come from the library — a fixed page stays fixed.
export function pageLayout(id, options = {}) {
  const unknown = Object.keys(options).filter((key) => key !== 'weights');
  if (unknown.length) throw new Error(`page-layouts: ${id} nimmt keine Optionen außer weights (${unknown.join(', ')})`);
  const { weights } = options;
  const layout = PAGE_LAYOUTS.find((entry) => entry.id === id);
  if (!layout) throw new Error(`page-layouts: unbekanntes Layout ${id}`);
  if (layout.rows) {
    if (!weights) return layout.cells.map((cell) => ({ ...cell }));
    if (weights.length !== layout.rows.length) throw new Error(`page-layouts: ${id} braucht ${layout.rows.length} Höhen`);
    const rows = layout.rows.map(([height, widths], index) => [weights[index] ?? height, widths]);
    return rowsToCells(rows);
  }
  if (layout.cols) {
    if (!weights) return layout.cells.map((cell) => ({ ...cell }));
    if (weights.length !== layout.cols.length) throw new Error(`page-layouts: ${id} braucht ${layout.cols.length} Breiten`);
    const cols = layout.cols.map(([width, heights], index) => [weights[index] ?? width, heights]);
    return colsToCells(cols);
  }
  if (weights) throw new Error(`page-layouts: ${id} hat ein festes Raster und nimmt keine Gewichte`);
  return layout.cells.map((cell) => ({ ...cell }));
}

export const LAYOUT_LIMITS = Object.freeze({ margin: MARGIN, gutter: GUTTER, minCells: 3, maxCells: 6 });
export const PAGE_SHEET = 'out/layouts/20-layouts.jpg';
