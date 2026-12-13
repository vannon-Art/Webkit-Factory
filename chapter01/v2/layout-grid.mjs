// Page grid math. One implementation for the 19 fixed layouts and the 20
// action layouts: margin, gutter and weights behave the same everywhere.
export const MARGIN = 0.028;
export const GUTTER = 0.012;

export const round = (value) => Math.round(value * 10000) / 10000;

// rows: [ [weight, [cellWidths...]], ... ] — weights are relative.
export function rowsToCells(rows, { margin = MARGIN, gutter = GUTTER } = {}) {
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
export function colsToCells(cols, { margin = MARGIN, gutter = GUTTER } = {}) {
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
