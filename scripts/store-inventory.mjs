#!/usr/bin/env node
// One source: how many images the repo still ships, how many of them are just
// copies of a store file, and which repo files the store does not have.
//
//   node scripts/store-inventory.mjs            measure, write the three docs
//   node scripts/store-inventory.mjs --check    fail on any drift or regression
//
// The measurement is by content, not by name: every tracked image is hashed
// and compared with the store index (sha256 per file). A hit is a duplicate,
// a miss is a gap. A gap is not deleted — it is listed in docs/store-gaps.md
// with the reason why it is still here.
//
// The `migrated` records are the receipt of the migration: repo path, store
// id, sha256, bytes and the commit that deleted the repo copy. They are
// verified on every run — the store copy must still hash the same, the repo
// path must be gone, and `git show <commit>^:<repo>` must still produce the
// recorded sha256. That is the proof, not a claim.
//
// Network: one fetch of the store index, the same one `store:catalog` reads.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { CHAPTER, ROOT, abs } from '../chapter.config.mjs';

const CHECK = process.argv.includes('--check');
const STORE = CHAPTER.store.repo;
const REF = 'main';
const INDEX_URL = `https://raw.githubusercontent.com/${STORE}/${REF}/index/assets.json`;
const INVENTORY = 'docs/store-inventory.json';
const GAPS = 'docs/store-gaps.md';
const DUPLICATES = 'docs/store-duplicates.md';
const FORMAT = 'agent-factory.store-inventory/1';
const IMAGE = /\.(png|jpe?g|webp|gif)$/i;
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

function git(args, { binary = false, allowFail = false } = {}) {
  try {
    const out = execFileSync('git', args, {
      cwd: ROOT,
      maxBuffer: 256 * 1024 * 1024,
      stdio: ['ignore', 'pipe', allowFail ? 'ignore' : 'inherit'],
    });
    return binary ? out : out.toString('utf8');
  } catch (error) {
    if (allowFail) return null;
    throw error;
  }
}

function trackedImages() {
  return git(['ls-files', '-z', 'assets']).split('\0').filter((rel) => rel && IMAGE.test(rel)).sort();
}

function bandFile(p) {
  if (p.startsWith('assets/chapter01/')) return 'chapter01';
  if (p.startsWith('assets/templates/characters/')) return 'templates/characters';
  if (p.startsWith('assets/templates/references/')) return 'templates/references';
  if (p.startsWith('assets/templates/ambiente/')) return 'templates/ambiente';
  if (p.startsWith('assets/templates/effects/')) return 'templates/effects';
  if (p.startsWith('assets/portraits/')) return 'portraits';
  return 'other';
}

// Why a repo-only image is still here. One rule per directory, no prose per
// file: the rule is the reason, the file list is the evidence.
function gapReason(p) {
  if (p === `${CHAPTER.cast.cutouts}${CHAPTER.store.localCutouts[0]}.png`) {
    return 'Der Store hat nur die Rohdatei, nicht den freigestellten PNG. Kandidat: cutouts/ (mit Alpha).';
  }
  if (p.startsWith('assets/chapter01/')) {
    return 'Platte ohne Store-Kopie. Kandidat: backgrounds/ als ext- oder room-Familie, mit Herkunft im Index.';
  }
  if (p.startsWith('assets/templates/characters/')) {
    return 'Template-Slot, im Store als cutouts/tpl-* vorhanden? Nein: dieser Slot fehlt dort. Kandidat oder Ableitung.';
  }
  if (p.startsWith('assets/templates/ambiente/')) {
    return 'Arbeitsausschnitt einer Platte, im Store nicht vorhanden. Kandidat: Ableitung, kein eigenes Asset.';
  }
  if (p.startsWith('assets/templates/references/')) {
    return 'Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen.';
  }
  return 'Im Store nicht vorhanden. Kandidat für den Store; Grund hier eintragen.';
}

function layerReferences() {
  const catalog = JSON.parse(fs.readFileSync(abs(CHAPTER.store.catalog), 'utf8'));
  const ids = new Set(Object.keys(catalog.assets || {}));
  const files = fs.readdirSync(abs(path.dirname(CHAPTER.store.contractGlob)))
    .filter((name) => name.startsWith(path.basename(CHAPTER.store.contractGlob)) && name.endsWith('.json'))
    .sort();
  const out = { total: 0, store: 0, repo: 0, repoPaths: new Set() };
  const walk = (value) => {
    if (Array.isArray(value)) { value.forEach(walk); return; }
    if (!value || typeof value !== 'object') return;
    if (typeof value.src === 'string' && /\.(png|jpe?g|webp)$/i.test(value.src)) {
      out.total += 1;
      if (ids.has(value.src)) out.store += 1;
      else { out.repo += 1; out.repoPaths.add(value.src); }
    }
    Object.values(value).forEach(walk);
  };
  for (const name of files) walk(JSON.parse(fs.readFileSync(abs(path.join(path.dirname(CHAPTER.store.contractGlob), name)), 'utf8')));
  return { ...out, repoPaths: [...out.repoPaths].sort() };
}

// The commit that deleted a repo copy. Its first parent still holds the bytes.
function deletionCommit(repo) {
  return git(['log', '--diff-filter=D', '-1', '--format=%H', '--', repo]).trim() || null;
}

// The receipt: repo path -> store id for every file that moved. Derived from
// the config, the cast and `store.retired` on every run, then carried forward
// and verified.
function deriveMigrated(indexByPath) {
  const records = [];
  const cast = JSON.parse(fs.readFileSync(abs(CHAPTER.cast.catalog), 'utf8'));
  const add = (repo, store) => {
    if (!repo || !store) return;
    const entry = indexByPath.get(store);
    if (!entry) throw new Error(`store-inventory: ${store} fehlt im Store-Index`);
    const head = git(['show', `HEAD:${repo}`], { binary: true, allowFail: true });
    if (head && sha256(head) !== entry.sha256) {
      throw new Error(`store-inventory: ${repo} != ${store} (Hash verschieden)`);
    }
    let commit = deletionCommit(repo);
    if (head) {
      // Still tracked: the receipt can only be written after the deletion.
      commit = git(['log', '-1', '--format=%H', '--', repo]).trim() || null;
    }
    records.push({ repo, store, sha256: entry.sha256, bytes: entry.bytes, commit });
  };
  for (const [name, store] of Object.entries(CHAPTER.store.plates)) add(`assets/chapter01/${name}.jpg`, store);
  for (const character of cast.characters || []) {
    for (const variant of character.variants || []) {
      if (variant.store) add(`${CHAPTER.cast.cutouts}${variant.id}.png`, variant.store);
      if (variant.rawStore) add(`assets/chapter01/v2/cast/raw/${variant.id}.jpg`, variant.rawStore);
    }
  }
  // The cast contact sheet was a build product tracked in assets/. It is now
  // written to out/ (gitignored); the store keeps the one published sheet.
  add('assets/chapter01/v2/cast/contact-sheet.jpg', 'references/chapter01-contact-sheet.jpg');
  for (const [repo, store] of Object.entries(CHAPTER.store.retired || {})) add(repo, store);
  return records.sort((a, b) => a.repo.localeCompare(b.repo));
}

async function storeIndex() {
  const response = await fetch(INDEX_URL, { headers: { 'User-Agent': 'webkit-factory-store-inventory' } });
  if (!response.ok) throw new Error(`store-inventory: ${response.status} ${INDEX_URL}`);
  const index = await response.json();
  const byPath = new Map((index.assets || []).map((entry) => [entry.path, entry]));
  return { byPath, count: byPath.size };
}

const { byPath: indexByPath, count: storeCount } = await storeIndex();
const files = trackedImages();
const gaps = [];
const duplicates = [];
const byBand = {};
for (const rel of files) {
  const buffer = fs.readFileSync(abs(rel));
  const hash = sha256(buffer);
  const band = bandFile(rel);
  byBand[band] = byBand[band] || { images: 0, duplicates: 0, bytes: 0, duplicateBytes: 0 };
  byBand[band].images += 1;
  byBand[band].bytes += buffer.length;
  const matches = [...indexByPath.values()].filter((entry) => entry.sha256 === hash).map((entry) => entry.path).sort();
  if (matches.length) {
    duplicates.push({ repo: rel, store: matches[0], also: matches.slice(1), sha256: hash, bytes: buffer.length });
    byBand[band].duplicates += 1;
    byBand[band].duplicateBytes += buffer.length;
  } else {
    gaps.push({ path: rel, bytes: buffer.length, reason: gapReason(rel) });
  }
}

const previous = fs.existsSync(abs(INVENTORY)) ? JSON.parse(fs.readFileSync(abs(INVENTORY), 'utf8')) : null;
const derived = deriveMigrated(indexByPath);
// A recorded commit wins: it is the one historical fact a shallow clone may
// lack. Everything else is recomputed from git.
const priorByRepo = new Map((previous?.migrated || []).filter((record) => record.commit).map((record) => [record.repo, record]));
const migrated = derived.map((record) => priorByRepo.get(record.repo) || record);
const tracked = new Set(git(['ls-files', '-z']).split('\0').filter(Boolean));

const problems = [];
for (const record of migrated) {
  const entry = indexByPath.get(record.store);
  if (!entry) problems.push(`${record.repo}: Store-ID ${record.store} fehlt im Index`);
  else if (entry.sha256 !== record.sha256) problems.push(`${record.repo}: Store-Hash ${entry.sha256.slice(0, 12)} != ${record.sha256.slice(0, 12)}`);
  if (tracked.has(record.repo)) problems.push(`${record.repo} ist wieder versioniert — die Kopie muss weg`);
  if (fs.existsSync(abs(record.repo))) problems.push(`${record.repo} liegt wieder im Arbeitsbaum`);
  if (!record.commit) problems.push(`${record.repo}: Quittung ohne Commit`);
  else {
    const old = git(['show', `${record.commit}^:${record.repo}`], { binary: true, allowFail: true });
    if (!old) problems.push(`${record.repo}: Commit ${record.commit.slice(0, 12)} enthält die Datei nicht`);
    else if (sha256(old) !== record.sha256) problems.push(`${record.repo}: Bytes in ${record.commit.slice(0, 12)}^ passen nicht zum Quittungs-Hash`);
    else if (old.length !== record.bytes) problems.push(`${record.repo}: Bytes in ${record.commit.slice(0, 12)}^ haben ${old.length} statt ${record.bytes} Byte`);
  }
}

const references = layerReferences();
const counts = {
  storeAssets: storeCount,
  repoImages: files.length,
  duplicates: duplicates.length,
  repoOnly: gaps.length,
  migrated: migrated.length,
};
const inventory = {
  format: FORMAT,
  store: STORE,
  ref: REF,
  note: 'Gemessen, nicht behauptet: jedes versionierte Bild wird gehasht und mit dem Store-Index verglichen. duplicates = gleiche Bytes wie eine Store-Datei. repoOnly = keine Store-Entsprechung, gelistet in docs/store-gaps.md. migrated = Quittung der Migration; der Check prüft Store-Hash und Abwesenheit der Repo-Kopie.',
  counts,
  references,
  bands: byBand,
  migrated,
  gaps,
  duplicates,
};
const text = `${JSON.stringify(inventory, null, 2)}\n`;

function markdownGaps(entry) {
  const lines = [
    '# Store-Lücken: Repo-Bilder ohne Store-Entsprechung',
    '',
    `Erzeugt von \`npm run store:inventory\` aus \`git ls-files\` und dem Store-Index (\`${STORE}@${REF}\`). Prüfen: \`npm run store:inventory:check\`.`,
    '',
    entry.counts.repoOnly === 0
      ? `**${entry.counts.repoImages} von ${entry.counts.repoImages} Repo-Bildern loesen sich per Inhalt im Store auf.** Keine Luecke.`
      : `**${entry.counts.repoOnly} von ${entry.counts.repoImages} Repo-Bildern haben keine Store-Entsprechung.** Keines davon wird gelöscht: ein Bild ohne Store-Kopie würde beim Löschen verschwinden, und der Store ist in diesem Job nur lesbar.`,
    '',
    '## Was das für den Store bedeutet',
    '',
    'Der Store ist die Bezugsquelle für alles, was schon dort liegt. Diese Liste ist die Arbeitsliste für den Store: jede Zeile ist ein Kandidat, den jemand in den Store legen und danach hier entfernen muss. Die Reihenfolge ist die Größe, nicht die Wichtigkeit.',
    '',
    '## Kandidaten',
    '',
    '| Datei | KiB | Grund |',
    '|---|---:|---|',
  ];
  for (const gap of [...entry.gaps].sort((a, b) => b.bytes - a.bytes)) {
    lines.push(`| \`${gap.path}\` | ${(gap.bytes / 1024).toFixed(1)} | ${gap.reason} |`);
  }
  const bytes = entry.gaps.reduce((sum, gap) => sum + gap.bytes, 0);
  lines.push('', `Summe: ${(bytes / 1024 / 1024).toFixed(2)} MiB in ${entry.gaps.length} Dateien.`);
  lines.push('', '## Bewusst noch nicht migriert', '');
  lines.push('Diese Dateien liegen byte-identisch im Store und bleiben trotzdem im Repo. Jede Zeile nennt den Grund und die Zahl. Sie sind keine stille Ausnahme: `store:inventory:check` prueft sie bei jedem Lauf.');
  lines.push('');
  lines.push('| Bereich | Dateien | doppelt im Store | Größe | Grund |');
  lines.push('|---|---:|---:|---:|---|');
  const reasons = {
    chapter01: 'Abnahme-Vertraege und Cast/Template-Build lesen lokale Pfade; die Store-Kopien sind `proto/` und damit keine Abnahme-Familie.',
    'templates/characters': 'Produkt der Template-Matrix: `templates.json` und der Template-Pack lesen lokale Dateien. Migration braucht Download-Pfad im Pack.',
    'templates/ambiente': 'Quelle fuer `templates.json` und `scripts/build-templates.mjs`; das Pack liest lokale Dateien.',
    'templates/effects': 'Wie characters: Teil des Template-Packs.',
    'templates/references': 'Referenzblatt, kein Render-Input; `scripts/audit-templates.mjs` verlangt die lokalen Dateien.',
    portraits: 'Wird von `cast.json` als `source` geprueft; Migration braucht Store-Aufloesung im Cast-Gate.',
  };
  for (const [band, stats] of Object.entries(entry.bands)) {
    if (!stats.duplicates) continue;
    lines.push(`| \`${band}\` | ${stats.images} | ${stats.duplicates} | ${(stats.bytes / 1024 / 1024).toFixed(2)} MiB | ${reasons[band] || 'Kein Verbraucher im Renderpfad; Migration ist ein eigener Job.'} |`);
  }
  lines.push('');
  return lines.join('\n');
}

function markdownDuplicates(entry) {
  const lines = [
    '# Doppelungen: Repo-Bild und Store-Datei mit gleichem Inhalt',
    '',
    `Erzeugt von \`npm run store:inventory\`. Gleicher Inhalt heißt: gleicher sha256 über die ganze Datei, nicht ähnlich, nicht gleicher Name.`,
    '',
    `**${entry.counts.duplicates} Repo-Bilder sind Kopien einer Store-Datei.** ${entry.counts.migrated} Repo-Kopien wurden insgesamt entfernt; die Quittung steht in \`docs/store-inventory.json\` unter \`migrated\`.`,
    '',
    '| Repo-Pfad | Store-Pfad | sha256 | KiB | Status |',
    '|---|---|---|---:|---|',
  ];
  const removed = new Set(entry.migrated.map((record) => record.repo));
  for (const dup of [...entry.duplicates].sort((a, b) => a.repo.localeCompare(b.repo))) {
    lines.push(`| \`${dup.repo}\` | \`${dup.store}\` | \`${dup.sha256.slice(0, 12)}…\` | ${(dup.bytes / 1024).toFixed(1)} | bleibt (bewusst im Repo, siehe unten) |`);
  }
  lines.push('', '## Entfernt (Quittung)', '');
  lines.push('| Repo-Pfad (weg) | Store-Pfad (behalten) | sha256 | KiB | Commit (loescht die Kopie) |');
  lines.push('|---|---|---|---:|---|');
  for (const record of entry.migrated) {
    lines.push(`| \`${record.repo}\` | \`${record.store}\` | \`${record.sha256.slice(0, 12)}…\` | ${(record.bytes / 1024).toFixed(1)} | \`${(record.commit || 'fehlt').slice(0, 12)}…\` |`);
  }
  lines.push('', '## Verweise im Vertrag', '');
  lines.push(`Die drei Abnahme-Verträge nennen ${entry.references.total} Bild-Verweise: **${entry.references.store} Store-IDs** und **${entry.references.repo} Repo-Pfade** (${entry.references.repoPaths.join(', ') || 'keine'}).`);
  lines.push('');
  return lines.join('\n');
}

if (CHECK) {
  const current = fs.existsSync(abs(INVENTORY)) ? fs.readFileSync(abs(INVENTORY), 'utf8') : '';
  const stripContext = (json) => {
    const copy = JSON.parse(json);
    if (copy?.counts) delete copy.counts.storeAssets;
    return `${JSON.stringify(copy, null, 2)}\n`;
  };
  if (!current || stripContext(current) !== stripContext(text)) {
    console.error(`STORE INVENTORY FAIL: ${INVENTORY} weicht von der Messung ab (npm run store:inventory)`);
    const before = current ? JSON.parse(current).counts : {};
    // `storeAssets` is context, not a signal: the store may gain files this
    // chapter never reads. Every other count is about this repo and must match.
    for (const key of Object.keys(counts)) {
      if (key === 'storeAssets') continue;
      if (before[key] !== counts[key]) console.error(`  ${key}: ${before[key]} -> ${counts[key]}`);
    }
    process.exit(1);
  }
  for (const doc of [[GAPS, markdownGaps(inventory)], [DUPLICATES, markdownDuplicates(inventory)]]) {
    const disk = fs.existsSync(abs(doc[0])) ? fs.readFileSync(abs(doc[0]), 'utf8') : '';
    if (!disk.endsWith(`${doc[1]}\n`) || disk !== `${doc[1]}\n`) {
      console.error(`STORE INVENTORY FAIL: ${doc[0]} weicht ab (npm run store:inventory)`);
      process.exit(1);
    }
  }
  if (problems.length) {
    console.error('STORE INVENTORY FAIL: Migrations-Quittung stimmt nicht');
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  if (duplicates.length > counts.duplicates) {
    console.error('STORE INVENTORY FAIL: Doppelungen sind gewachsen');
    process.exit(1);
  }
  console.log(`STORE INVENTORY PASS: ${counts.repoImages} Repo-Bilder, ${counts.duplicates} doppelt, ${counts.repoOnly} ohne Store-Entsprechung, ${counts.migrated} migriert`);
  console.log(`  Vertrags-Verweise: ${references.store} Store-IDs, ${references.repo} Repo-Pfade`);
  process.exit(0);
}

if (problems.length) {
  for (const problem of problems) console.error(`FAIL ${problem}`);
  process.exit(1);
}
fs.writeFileSync(abs(INVENTORY), text);
fs.writeFileSync(abs(GAPS), `${markdownGaps(inventory)}\n`);
fs.writeFileSync(abs(DUPLICATES), `${markdownDuplicates(inventory)}\n`);
console.log(`store-inventory: ${counts.repoImages} Repo-Bilder, ${counts.duplicates} doppelt, ${counts.repoOnly} ohne Store-Entsprechung, ${counts.migrated} migriert`);
console.log(`  Store: ${counts.storeAssets} Dateien (${STORE}@${REF})`);
console.log(`  Vertrags-Verweise: ${references.store} Store-IDs, ${references.repo} Repo-Pfade`);
for (const [band, stats] of Object.entries(byBand)) console.log(`  ${band.padEnd(24)} ${String(stats.images).padStart(4)} Bilder, ${String(stats.duplicates).padStart(4)} doppelt, ${(stats.bytes / 1024 / 1024).toFixed(2)} MiB`);
