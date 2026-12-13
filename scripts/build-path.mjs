#!/usr/bin/env node
// The build path, written from a real run. This script does not describe the
// pipeline from memory: it reads the contracts, the store catalog, the built
// pages, the report, the proof and the PDF, and writes every
// number it finds into docs/BUILD-PATH.md.
//
//   node scripts/build-path.mjs           write docs/BUILD-PATH.md
//   node scripts/build-path.mjs --check   regenerate in memory, fail on drift
//
// Deterministic: no Date, no random, no locale. The timestamp in the document
// is CHAPTER.generatedAt, the same fixed time the pipeline uses.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import { CHAPTER, ROOT, abs } from '../chapter.config.mjs';
import { ROLE_Z, ROLE_FAMILY, STACK_ROLES } from '../chapter01/v2/layer-stack.mjs';

const CHECK = process.argv.includes('--check');
const TARGET = abs('docs/BUILD-PATH.md');
const REPORT = abs(`${CHAPTER.out}/report.json`);
const PROOF = abs(`${CHAPTER.out}/proof.json`);
const PDF = abs(`${CHAPTER.out}/abnahme.pdf`);
const CATALOG = abs(CHAPTER.store.catalog);
const CACHE = abs(CHAPTER.store.cache);

const sha = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const read = (file) => fs.readFileSync(file, 'utf8');
const json = (file) => JSON.parse(read(file));
const mib = (bytes) => `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
const short = (hash) => `${hash.slice(0, 16)}…`;
const esc = (value) => String(value).replace(/\|/g, '\\|');

if (!fs.existsSync(REPORT)) throw new Error(`${CHAPTER.out}/report.json fehlt. Zuerst npm run abnahme.`);
const report = json(REPORT);
const proof = fs.existsSync(PROOF) ? json(PROOF) : null;
const catalog = json(CATALOG);

// ---------------------------------------------------------------- contracts
const contracts = CHAPTER.scenes.map((scene) => ({
  scene,
  contract: json(abs(scene.contract)),
}));
const pagesByPanel = new Map(report.pages.map((page) => [page.id, page]));

function layersOf(panel) {
  return panel.cells?.length ? panel.cells.flatMap((cell) => cell.layers || []) : panel.layers || [];
}

const storeIds = new Set(Object.keys(catalog.assets));
const panels = [];
for (const { scene, contract } of contracts) {
  for (const panel of contract.panels || []) {
    const layers = layersOf(panel);
    const withSource = layers.filter((layer) => typeof layer.src === 'string');
    const fromStore = withSource.filter((layer) => storeIds.has(layer.src));
    const fromRepo = withSource.filter((layer) => !storeIds.has(layer.src));
    const z = layers.map((layer) => layer.z).filter(Number.isFinite).sort((a, b) => a - b);
    const page = pagesByPanel.get(panel.id) || null;
    const pageFile = page ? abs(`${CHAPTER.out}/${page.file}`) : null;
    panels.push({
      id: panel.id,
      scene: scene.id,
      width: contract.width || 1080,
      height: panel.height,
      cells: panel.cells?.length || 0,
      layers: layers.length,
      sourced: withSource.length,
      store: fromStore.length,
      repo: fromRepo.length,
      repoPaths: [...new Set(fromRepo.map((layer) => layer.src))].sort(),
      storeIds: [...new Set(fromStore.map((layer) => layer.src))].sort(),
      z,
      zDistinct: [...new Set(z)],
      page,
      pageHash: pageFile && fs.existsSync(pageFile) ? sha(fs.readFileSync(pageFile)) : null,
    });
  }
}

// Geometry the plan stage really produced: actors, plates and text boxes.
const geometry = report.pages.reduce((sum, page) => ({
  actors: sum.actors + (page.layout?.actors?.length || 0),
  plates: sum.plates + (page.layout?.plates?.length || 0),
  text: sum.text + (page.layout?.text?.length || 0),
}), { actors: 0, plates: 0, text: 0 });
const largest = panels.reduce((best, panel) => (panel.width * panel.height > best.width * best.height ? panel : best), panels[0]);

const total = panels.reduce((sum, panel) => ({
  layers: sum.layers + panel.layers,
  sourced: sum.sourced + panel.sourced,
  store: sum.store + panel.store,
  repo: sum.repo + panel.repo,
  cells: sum.cells + panel.cells,
}), { layers: 0, sourced: 0, store: 0, repo: 0, cells: 0 });

// --------------------------------------------------------------------- store
const catalogIds = Object.keys(catalog.assets).sort();
const indexedIds = catalogIds.filter((id) => catalog.assets[id].indexed);
const pinnedIds = catalogIds.filter((id) => !catalog.assets[id].indexed);
const families = {};
for (const id of catalogIds) {
  const family = catalog.assets[id].family;
  families[family] = (families[family] || 0) + 1;
}

// One worked example, taken from a page that really exists: the cover plate.
const examplePage = panels.find((panel) => panel.id === 'ABN-ART-01') || panels[0];
const exampleId = examplePage.storeIds.find((id) => catalog.assets[id].family === 'background') || examplePage.storeIds[0];
const example = exampleId ? catalog.assets[exampleId] : null;
const exampleCache = example ? path.join(CACHE, example.path) : null;
const exampleCacheExists = exampleCache ? fs.existsSync(exampleCache) : false;
const exampleCacheHash = exampleCacheExists ? sha(fs.readFileSync(exampleCache)) : null;
const exampleCacheOk = example ? exampleCacheHash === example.sha256 : false;

let cacheFiles = [];
if (fs.existsSync(CACHE)) {
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else cacheFiles.push(path.relative(ROOT, full));
    }
  };
  walk(CACHE);
  cacheFiles.sort();
}

// ----------------------------------------------------------------------- pdf
let pdfPages = null;
let pdfBytes = null;
let pdfHash = null;
if (fs.existsSync(PDF)) {
  pdfBytes = fs.readFileSync(PDF);
  pdfHash = sha(pdfBytes);
  pdfPages = (await PDFDocument.load(pdfBytes)).getPageCount();
}

// ---------------------------------------------------------------------- text
const line = (values) => `| ${values.map(esc).join(' | ')} |`;
const lines = [];
const push = (...items) => lines.push(...items);

push(
  '# Der Bauweg: von der Story zur fertigen Seite',
  '',
  'Dieses Dokument wird **erzeugt**, nicht getippt: `node scripts/build-path.mjs` liest',
  'Verträge, Store-Katalog, gebaute Seiten, Report, Proof und PDF eines echten Laufs und',
  'schreibt die Zahlen hierher. `node scripts/build-path.mjs --check` schlägt fehl, wenn',
  'die Datei nicht mehr zum Lauf passt. Fester Zeitstempel des Laufs:',
  `\`${CHAPTER.generatedAt}\` (aus \`chapter.config.mjs\`).`,
  '',
  '## Ein Satz pro Stufe',
  '',
  'Eine Seite ist keine Zeichnung, sondern ein Vertrag, der abgearbeitet wird:',
  'Die Story erzeugt einen Contract, der Contract nennt Store-IDs, der Katalog',
  'macht aus einer ID eine geprüfte Datei, der Composer malt die Layer in fester',
  'z-Reihenfolge auf eine Leinwand, der Post-Finish-Pass läuft einmal über alle',
  'Seiten, und am Ende steht eine PDF.',
  '',
  '## Der Lauf in einer Tabelle',
  '',
  line(['Stufe', 'Eingang', 'Ausgang', 'Befehl', 'Zahl']),
  line(['---', '---', '---', '---', '---:']),
  line(['Contract', '`chapter01/v2/story-abnahme01.mjs`', `${contracts.length} × \`chapter01/v2/scene-abnahme-*.json\``, '`npm run scenes:build`', `${panels.length} Seiten`]),
  line(['Store-Katalog', `\`${CHAPTER.store.contractGlob}*.json\` + \`${CHAPTER.cast.catalog}\``, `\`${CHAPTER.store.catalog}\``, '`npm run store:catalog`', `${catalogIds.length} IDs`]),
  // The cache is local and gitignored: a count of its files makes this checked
  // document depend on what this machine happened to build. The catalog is the
  // contract, so the row counts IDs.
  line(['Asset-Auflösung', 'ID im Contract oder im Cast', `\`${CHAPTER.store.cache}/<path>\``, 'beim Rendern (`store-resolve.mjs`)', `${catalogIds.length} IDs`]),
  line(['Plan', 'Contract', 'Layer-Liste + Geometrie-Record pro Seite', '`npm run abnahme` → `layoutPanel`', `${total.sourced} Bild-Layer, ${geometry.actors} Figuren, ${geometry.plates} Platten`]),
  line(['Canvas', 'Plan + geprüfte Dateien', 'Leinwand je Seite', '`composePanel`', `${report.pages.length} Leinwände, größte ${largest.width}×${largest.height}`]),
  line(['Seiten', 'Canvas + Post-Finish', `\`${CHAPTER.out}/pages/*.jpg\``, '`npm run abnahme`', `${report.pages.length} Seiten, ${total.layers} Layer gesamt`]),
  line(['PDF', 'fertige Seiten', `\`${CHAPTER.out}/abnahme.pdf\``, '`npm run abnahme`', `${pdfPages ?? '?'} Seiten, ${pdfBytes ? mib(pdfBytes.length) : '?'}`]),
  line(['Beweis', 'Report + Seiten + Verträge', `\`${CHAPTER.out}/proof.json\``, '`npm run abnahme:check`', proof ? `${Object.values(proof.checks || {}).filter((check) => check.ok).length}/${Object.keys(proof.checks || {}).length} Prüfungen` : 'kein Proof']),
  line(['Golden', 'Report + Proof', `\`${CHAPTER.golden}\``, '`npm run golden:check`', `${report.pages.length} Seiten-Hashes`]),
  '',
  `Der Plan-Schritt ist keine Zeichnung: \`layoutPanel\` liefert pro Seite die Kästen, die der`,
  `Composer danach wirklich malt (${geometry.actors} Figuren, ${geometry.plates} Platten, ${geometry.text} Textboxen).`,
  'Der Guard urteilt über diesen Record, nicht über das fertige Bild.',
  '',
  `Beleg-Lauf: Status \`${report.status}\`${proof ? `, Proof \`${proof.status}\`` : ''}.`,
  '',
);

push('## Seite für Seite', '');
push(line(['Seite', 'Szene', 'Pixel', 'Zellen', 'Layer', 'davon Store', 'davon Repo', 'sha256', 'Mean Δ']));
push(line(['---', '---', '---', '---:', '---:', '---:', '---:', '---', '---:']));
for (const panel of panels) {
  push(line([
    panel.id,
    panel.scene,
    `${panel.width}×${panel.height}`,
    panel.cells || '—',
    panel.layers,
    panel.store,
    panel.repo,
    panel.pageHash ? `\`${short(panel.pageHash)}\`` : '—',
    panel.page ? panel.page.meanAbsDiff.toFixed(3) : '—',
  ]));
}
push(
  line(['**Summe**', '', '', total.cells || '—', `**${total.layers}**`, `**${total.store}**`, `**${total.repo}**`, '', '']),
  '',
  `Layer mit einer Dateiquelle: ${total.sourced} von ${total.layers}. Davon ${total.store} aus dem`,
  `Store (ID steht im Katalog) und ${total.repo} aus einer Repo-Datei. Die übrigen`,
  `${total.layers - total.sourced} Layer sind Code: Text, Kamera, Effekte, Terminal, Vignette, Korn.`,
  'Quelle: `chapter01/v2/scene-abnahme-*.json` gegen `chapter01/v2/store-catalog.json`.',
  '',
);

push('### Welche Repo-Dateien noch auf einer Seite liegen', '');
const repoTotals = new Map();
for (const panel of panels) for (const rel of panel.repoPaths) repoTotals.set(rel, (repoTotals.get(rel) || 0) + 1);
if (repoTotals.size) {
  push(line(['Datei', 'Seiten', 'Warum']));
  push(line(['---', '---:', '---']));
  for (const [rel, count] of [...repoTotals.entries()].sort()) {
    const listed = CHAPTER.store.localCutouts.includes(path.basename(rel, '.png'));
    push(line([`\`${rel}\``, count, listed ? 'Store hat keine Kopie (`CHAPTER.store.localCutouts`)' : 'Store hat keine Kopie; Kandidat in `docs/store-gaps.md`']));
  }
} else {
  push('Keine. Jede Bildquelle einer Abnahme-Seite ist eine Store-ID.');
}
push('');

push(
  '## Schichtfolge',
  '',
  'Ein Store-Stack hat fünf Rollen. Nur die Hintergründe tragen ein festes z-Band.',
  '`prop` und `figure` bekommen ihr z aus der Fusslinie (`depth.mjs`): wer tiefer',
  'steht, ist näher und wird später gezeichnet. Damit kann ein Tisch vor einer',
  'Figur liegen. Zwei Objekte auf derselben Fusslinie, die sich überlappen, lehnt',
  'der Compiler ab; er rät keine Ordnung (`chapter01/v2/layer-stack.mjs`).',
  '',
  line(['Rolle', 'z', 'Familie', 'Zeichnung']),
  line(['---', '---:', '---', '---']),
  line(['ext', ROLE_Z.ext, ROLE_FAMILY.ext, 'Platte, randlos']),
  line(['room', ROLE_Z.room, ROLE_FAMILY.room, 'Raum, stanzt seine Fenster']),
  line(['opening', ROLE_Z.opening, ROLE_FAMILY.opening, 'Rahmen, Glas gekeyt']),
  line(['prop', '300–900', ROLE_FAMILY.prop, 'Objekt auf Grün, z aus der Fusslinie']),
  line(['figure', '300–900', ROLE_FAMILY.figure, 'Cutout mit Alpha, z aus der Fusslinie']),
  '',
);

const stackContracts = ['chapter01/v2/scene-store-proof.json', 'chapter01/v2/scene-store-pages.json']
  .filter((rel) => fs.existsSync(abs(rel)))
  .map((rel) => ({ rel, data: json(abs(rel)) }));
const stackPages = [];
for (const { rel, data } of stackContracts) {
  const stacks = data.panels ? data.panels.map((panel) => ({ id: panel.id, stack: panel.stack || [] })) : [{ id: data.id || 'stack', stack: data.stack || [] }];
  for (const entry of stacks) {
    if (!entry.stack.length) continue;
    const bands = entry.stack.map((layer) => (layer.role === 'prop' || layer.role === 'figure'
      ? `${layer.role} (z aus Fusslinie)`
      : `${layer.role} (z ${ROLE_Z[layer.role] ?? '?'})`));
    stackPages.push({ contract: rel, id: entry.id, roles: entry.stack.map((layer) => layer.role), bands });
  }
}
if (stackPages.length) {
  push('### Die Store-Stack-Seiten', '');
  push(line(['Seite', 'Contract', 'Layer', 'Reihenfolge', 'z-Bänder']));
  push(line(['---', '---', '---:', '---', '---']));
  for (const page of stackPages) {
    push(line([page.id, `\`${page.contract}\``, page.roles.length, page.roles.join(' > '), page.bands.join(' · ')]));
  }
  push('');
}
push(
  '### Die Abnahme-Seiten',
  '',
  'Die sieben Abnahme-Seiten sind ältere Verträge: eine flache Layer-Liste mit freiem z,',
  'keine Rollen. Das ist der Grund, warum ihre z-Werte von −100 bis 50 laufen und nicht in',
  'den fünf Bändern liegen. Die Store-Anbindung ändert daran nichts; sie ändert nur,',
  '**woher** ein Layer seine Bytes bekommt.',
  '',
  line(['Seite', 'Layer', 'z min', 'z max', 'verschiedene z']),
  line(['---', '---:', '---:', '---:', '---:']),
);
for (const panel of panels) {
  push(line([panel.id, panel.layers, panel.z[0] ?? '—', panel.z[panel.z.length - 1] ?? '—', panel.zDistinct.length]));
}
push('');

push('## Asset-Auflösung', '');
push(
  `Katalog: \`${CHAPTER.store.catalog}\` mit **${catalogIds.length} IDs**: ${indexedIds.length} über den`,
  `Store-Index auf \`${catalog.ref}\` indiziert, ${pinnedIds.length} per Commit gepinnt.`,
  pinnedIds.length ? `Gepinnt: ${pinnedIds.map((id) => `\`${id}\` (\`${catalog.assets[id].ref.slice(0, 8)}\`)`).join(', ')}.` : '',
  '',
  'Der Weg einer ID ist immer derselbe:',
  '',
  '```',
  `Contract:  { "src": "<id>" }  oder  { "role": "<rolle>", "store": "<id>" }`,
  `Katalog:   ${CHAPTER.store.catalog}   id -> family, path, width, height, alpha, sha256, bytes, ref`,
  `Cache:     ${CHAPTER.store.cache}/<path>   die geprüften Bytes, gitignored`,
  'Renderer:  absoluter Pfad auf eine Datei, deren sha256 stimmt',
  '```',
  '',
  `Familien im Katalog: ${Object.entries(families).sort().map(([family, count]) => `${family} ${count}`).join(', ')}.`,
  '',
);
if (example) {
  push(
    '### Ein durchgerechnetes Beispiel',
    '',
    line(['Feld', 'Wert']),
    line(['---', '---']),
    line(['ID', `\`${exampleId}\``]),
    line(['Familie', example.family]),
    line(['Quelle im Store', `\`${example.path}\``]),
    line(['Maße', `${example.width}×${example.height}`]),
    line(['sha256 im Katalog', `\`${example.sha256}\``]),
    line(['Bytes', String(example.bytes)]),
    line(['ref', `\`${example.ref}\``]),
    line(['Cache-Datei', `\`${path.relative(ROOT, exampleCache)}\``]),
    line(['Cache existiert', exampleCacheExists ? 'ja' : 'nein']),
    line(['Cache-sha256 stimmt', exampleCacheExists ? (exampleCacheOk ? 'ja' : 'NEIN') : 'nicht prüfbar, keine Datei']),
    line(['Benutzt auf', `\`${examplePage.id}\``]),
    '',
    `Befehl für den Nachbau: \`node scripts/store-catalog.mjs --check\` prüft den Katalog`,
    'gegen den Store-Index; `node scripts/build-path.mjs` prüft die Cache-Datei gegen den',
    'Katalog. Beides ohne Pixel zu malen.',
    '',
    '### Wenn etwas fehlt',
    '',
    '| Fall | Verhalten |',
    '|---|---|',
    '| ID nicht im Katalog | `StoreAssetMissingError`, Code `STORE_ASSET_MISSING`, Build bricht ab |',
    '| Download ist kein 200 | derselbe Fehler, mit Status und URL |',
    '| Bytes passen nicht zum sha256 | harter Fehler, kein Weiterbauen |',
    '| Layer setzt `onMissing: "placeholder"` | gezeichneter Platzhalter mit ID, nie ein Ersatzbild |',
    '',
  );
}

push(
  '## Der Lauf',
  '',
  'Reihenfolge der Befehle und der Beleg, den jeder Schritt hinterlässt. Ein Beleg ist',
  'eine Datei auf der Platte oder ein Gate, das denselben Zustand noch einmal prüft.',
  'Exit-Codes stehen hier nicht: sie sind das Ergebnis eines Laufs, keine Eigenschaft',
  'des Repos. Der Beleg zählt, nicht das Gefühl.',
  '',
  line(['Befehl', 'Wirkung', 'Beleg']),
  line(['---', '---', '---']),
  line(['`npm run scenes:build`', 'Story → Contracts', '`npm run scenes:check`: Vertrag = Story']),
  line(['`npm run store:catalog`', 'Store-Index → Katalog', '`npm run store:catalog:check`: Katalog = Store-Index']),
  line(['`npm run abnahme`', 'Contracts → Seiten + PDF', `\`${CHAPTER.out}/report.json\`: ${report.pages.length} Seiten`]),
  line(['`npm run abnahme:check`', 'Report → Proof + Golden + Budget', '`out/abnahme/proof.json`, `chapter01/golden/abnahme01.json`']),
  line(['`npm test`', 'alle Tests', '`npm run test:budget` zählt die Testfälle gegen das Minimum']),
  line(['`npm run verify`', 'alles zusammen, inkl. Store-Drift', 'bündelt die Schritte oben; ein roter Schritt beendet die Kette']),
  '',
  'Für einen frischen Clone: `npm ci`, dann `npm run scenes:build`, `npm run store:catalog`,',
  '`npm run abnahme`, `npm run abnahme:check`. `out/` und `dist/` sind gitignored und',
  'werden lokal neu gebaut.',
  '',
  '## Was der Lauf gekostet hat',
  '',
  line(['Messwert', 'Wert']),
  line(['---', '---:']),
  line(['Seiten', String(report.pages.length)]),
  line(['PDF', `${pdfPages ?? '?'} Seiten, ${pdfBytes ? mib(pdfBytes.length) : '?'}`]),
  line(['PDF sha256', pdfHash ? `\`${pdfHash}\`` : '—']),
  line(['Mean Δ pro Seite', `${report.pages.map((page) => page.meanAbsDiff.toFixed(2)).join(' / ')}`]),
  line(['Matte-Cutouts', `${report.matte?.cutouts ?? 0} (Ratio vorher ${report.matte?.ratioBefore ?? '—'}, nachher ${report.matte?.ratioAfter ?? '—'})`]),
  line(['Post-Checks', Object.entries(report.post?.checks || {}).map(([name, ok]) => `${name} ${ok ? 'ok' : 'FAIL'}`).join(', ') || '—']),
  line(['Proof-Checks', proof ? `${Object.values(proof.checks || {}).filter((check) => check.ok).length}/${Object.keys(proof.checks || {}).length}` : '—']),
  '',
  '## Grenzen',
  '',
  '- **Kein Browser.** Das Dokument belegt Dateien, Hashes und Maße, nicht wie eine Seite',
  '  auf einem Bildschirm aussieht. Dafür gibt es die Bilder in `docs/`.',
  '- **Post-Finish-Schwellen stehen nicht hier.** Der Pass misst, `chapter01/quality-budget.json`',
  '  und der Proof urteilen. Ändern sich die Schwellen, ändert sich dieses Dokument nicht.',
  '- **Der Golden-Snapshot ist ein Hash-Fixture.** Er beweist, dass sich keine Seite geändert',
  '  hat, nicht dass sie gut ist.',
  '- **Store-Drift braucht Netz.** `store:check` und `store:catalog:check` lesen den Store;',
  '  ohne Netz baut ein frischer Clone aus dem Katalog, prüft aber nicht.',
  '- **Der Cache ist lokal.** `out/store-cache/` ist gitignored: die Datei im Beispiel',
  '  existiert nur, wenn in diesem Arbeitsverzeichnis schon einmal gebaut wurde.',
  '',
  `Erzeugt von \`node scripts/build-path.mjs\`. Prüfen: \`node scripts/build-path.mjs --check\`.`,
  '',
);

const text = `${lines.join('\n')}`;

if (CHECK) {
  const current = fs.existsSync(TARGET) ? read(TARGET) : '';
  if (current !== text) {
    console.error('BUILD-PATH FAIL: docs/BUILD-PATH.md passt nicht zum Lauf (node scripts/build-path.mjs)');
    process.exit(1);
  }
  console.log('BUILD-PATH PASS: docs/BUILD-PATH.md passt zum Lauf');
  process.exit(0);
}

fs.mkdirSync(path.dirname(TARGET), { recursive: true });
fs.writeFileSync(TARGET, text);
console.log(`geschrieben: docs/BUILD-PATH.md (${panels.length} Seiten, ${total.layers} Layer, Katalog ${catalogIds.length})`);
