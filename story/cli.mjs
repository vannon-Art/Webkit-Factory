#!/usr/bin/env node
// `npm run story:status` — the ranked answer to "Was braucht die Story jetzt?"
//
//   node story/cli.mjs            report
//   node story/cli.mjs --json     machine-readable report
//   node story/cli.mjs --strict   exit 1 when a finding is still open
//
// Exit codes: 0 report, 1 strict with open findings, 2 invalid story data or
// invalid acceptance file. The report itself never blocks: the engine ranks,
// the author decides.

import { loadStory, validateStory } from './schema.mjs';
import { evaluateStory } from './engine.mjs';

const FLAGS = new Set(['--json', '--strict', '--help', '-h']);
const args = process.argv.slice(2);
const unknown = args.filter((arg) => !FLAGS.has(arg));
if (args.includes('--help') || args.includes('-h')) {
  console.log('npm run story:status [-- --json] [-- --strict]');
  console.log('  --json    vollständigen Report als JSON');
  console.log('  --strict  Exit 1, wenn ein Finding offen ist');
  process.exit(0);
}
if (unknown.length) {
  console.error(`Unbekannte Option: ${unknown.join(' ')}`);
  process.exit(2);
}

const asJson = args.includes('--json');
const strict = args.includes('--strict');

let story;
try {
  story = loadStory();
} catch (error) {
  console.error(`STORY-DATEN NICHT LESBAR\n  ${error.message}`);
  process.exit(2);
}

const validation = validateStory(story);
if (!validation.ok) {
  console.error('STORY-DATEN UNGÜLTIG');
  for (const error of validation.errors) console.error(`  - ${error}`);
  if (validation.warnings.length) {
    console.error('HINWEISE');
    for (const warning of validation.warnings) console.error(`  - ${warning}`);
  }
  process.exit(2);
}

if (!story.asOf) {
  console.error('STORY-DATEN OHNE asOf\n  Die Ausgabe braucht ein festes Datum; kein stiller Sprung auf heute.');
  process.exit(2);
}

const report = evaluateStory(story, { today: story.asOf });

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
  if (report.allowErrors.length) process.exit(2);
  process.exit(strict && !report.clean ? 1 : 0);
}

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const compareId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const byDebt = [...report.ledger].sort((a, b) => Number(b.open) - Number(a.open) || b.debt - a.debt || compareId(a, b));

console.log(`STORY-STATUS · ${report.chapter ?? 'ohne Kapitel'}`);
console.log(
  `${plural(report.counts.beats, 'Beat', 'Beats')} · ${plural(report.counts.pages, 'Seite', 'Seiten')} · `
  + `${plural(report.counts.openThreads, 'offener Faden', 'offene Fäden')} · `
  + `${plural(report.counts.threads - report.counts.openThreads, 'geschlossener Faden', 'geschlossene Fäden')} · `
  + `${plural(report.counts.ideas, 'Idee', 'Ideen')} (${report.counts.parked} geparkt)`,
);
console.log(
  `${report.counts.hard} hart · ${report.counts.soft} weich offen · `
  + `${report.counts.accepted} akzeptiert${story.allow?.maxAccepted !== undefined ? ` (Decke ${story.allow.maxAccepted})` : ''}`,
);
console.log('');

if (report.ranking.length === 0) {
  console.log('WAS DIE STORY JETZT BRAUCHT');
  console.log('  Nichts. Keine offenen Findings.');
} else {
  console.log('WAS DIE STORY JETZT BRAUCHT');
  const shown = report.ranking.slice(0, 8);
  shown.forEach((finding, index) => {
    console.log(`${String.fromCharCode(65 + index)}) [${finding.severity === 'hard' ? 'hart' : 'weich'}] ${finding.title}`);
    console.log(`   ${finding.why}`);
    if (finding.pages.length) console.log(`   Seiten: ${finding.pages.join(', ')}`);
    console.log(`   → ${finding.action}`);
  });
  if (report.ranking.length > shown.length) console.log(`   … ${report.ranking.length - shown.length} weitere im JSON-Report.`);
}
console.log('');

if (report.bands) {
  console.log('SWEET-SPOT-BÄNDER (Zielbereich je Abschnitt)');
  for (const section of report.bands.sections) {
    const span = section.from === section.to ? section.from : `${section.from}-${section.to}`;
    const weight = `g ${section.g[0]}-${section.g[1]}`;
    const density = `Dichte ${section.density[0]}-${section.density[1]}`;
    console.log(
      `  ${section.title.padEnd(16)} ${span.padEnd(9)} ${weight.padEnd(7)} ${density.padEnd(19)} `
      + `Gewicht ${section.measured}/${section.beats.length} · ${section.outside} außerhalb`,
    );
  }
  const { coverage } = report.bands;
  console.log(
    `  Gesamt: ${coverage.outside} außerhalb · `
    + `Gewicht ${coverage.measured}/${coverage.beats} deklariert (${coverage.unknown} ohne g)`,
  );
  console.log('');
}

if (report.contract) {
  const { contract } = report;
  console.log('KAPITELVERTRAG (was das Kapitel verspricht)');
  console.log(`  Prämisse: ${contract.premise}`);
  console.log(
    `  Budget: ${plural(report.counts.beats, 'Beat', 'Beats')} / ${contract.budget.beats[0]}-${contract.budget.beats[1]} · `
    + `${plural(report.counts.pages, 'Seite', 'Seiten')} / ${contract.budget.pages[0]}-${contract.budget.pages[1]}`,
  );
  console.log(
    `  Fäden: ${contract.counts.answered} beantwortet · ${contract.counts.carried} vertagt · `
    + `${contract.counts.open} offen · ${contract.counts.promises} entschieden`,
  );
  const achieved = contract.exit.required - contract.exit.unmet.length - contract.exit.inherited.length;
  console.log(
    `  Ausgang: ${achieved}/${contract.exit.required} erreicht`
    + (contract.exit.inherited.length ? ` · ${contract.exit.inherited.length} nicht erarbeitet` : ''),
  );
  console.log('');
}

console.log('FÄDEN (Schuld = Gewicht × Alter)');
for (const thread of byDebt) {
  const mark = !thread.open ? 'zu' : thread.accepted ? 'akzeptiert' : 'offen';
  const since = thread.closedBy ? `${thread.openedBy}→${thread.closedBy}` : thread.openedBy;
  const question = thread.question.length > 74 ? `${thread.question.slice(0, 73)}…` : thread.question;
  console.log(
    `  ${mark.padEnd(10)} ${String(thread.debt).padStart(3)}  ${thread.weight}×${String(thread.age).padEnd(2)}  `
    + `${String(since).padEnd(9)} ${question}`,
  );
}
console.log('');

const parked = report.ideas.filter((idea) => idea.parked === 'parked' || idea.parked === 'promoted');
if (parked.length) {
  console.log(`IDEEN (${report.counts.parked} geparkt)`);
  for (const idea of parked) {
    const label = idea.status === 'blocked' ? 'blockiert' : idea.status === 'conflict' ? 'Konflikt' : 'bereit';
    const { placement } = idea;
    const price = placement.mode === 'insert'
      ? `insert vor ${placement.before} · ${plural(placement.beats, 'Beat', 'Beats')} · ${plural(placement.pages.length, 'Seite', 'Seiten')}`
      : `rewrite vor ${placement.before} · 0 Beats · ${placement.pages.join(', ') || '—'}`;
    console.log(`  ${label.padEnd(9)} ${idea.id}`);
    console.log(`            ${price} · Wert ${idea.value}`);
    for (const miss of idea.missing) {
      if (miss.needsIdea) console.log(`            braucht ${miss.requirement} → ${miss.needsIdea} (${miss.ideaStatus})`);
      else if (miss.reason === 'self') console.log(`            braucht ${miss.requirement} — hängt an sich selbst`);
      else if (miss.lateBeat) console.log(`            braucht ${miss.requirement} erst in ${miss.lateBeat} — nach ${placement.before}`);
      else console.log(`            braucht ${miss.requirement} — kein Beat stellt es her`);
    }
    for (const conflict of idea.conflicts) {
      const parts = [];
      if (conflict.beats.length) parts.push(`${conflict.beats.join(', ')} braucht es`);
      if (conflict.ideas.length) parts.push(`kollidiert mit ${conflict.ideas.join(', ')}`);
      console.log(`            zerstört ${conflict.fact}: ${parts.join('; ')}`);
    }
    for (const unblock of idea.unblocks) console.log(`            deckt ${unblock.provides} · entlastet ${unblock.beats.join(', ')}`);
    for (const close of idea.closes) {
      console.log(`            schließt ${close.id}${close.open ? ` (Schuld ${close.debt})` : ' (schon zu)'}`);
    }
  }
  console.log('');
}

if (report.accepted.length) {
  console.log(`AKZEPTIERT (weich, ${report.accepted.length}/${story.allow?.maxAccepted ?? report.accepted.length})`);
  for (const entry of report.accepted) {
    console.log(`  ${entry.id} · ${entry.owner} bis ${entry.expires}`);
    if (entry.reason) console.log(`    ${entry.reason}`);
  }
  console.log('');
}

if (report.allowErrors.length) {
  console.error('AKZEPTANZ-FEHLER');
  for (const error of report.allowErrors) console.error(`  - ${error}`);
  process.exit(2);
}

if (strict) {
  console.log(`STRICT: ${report.ranking.length} offene Findings. Exit 1.`);
  process.exit(report.clean ? 0 : 1);
}
