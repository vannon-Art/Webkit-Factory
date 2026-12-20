#!/usr/bin/env node
// Konsistenzpruefung Ein-Quelle-zwei-Formate: ok-Fall + fail-closed Faelle.
// Laeuft ohne Audio-Produktion (Manifest/Report als Fixtures).
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkConsistency, expectedTurns, loadCastNames, storyboardHtml, StoryError } from './scripts/story.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const contract = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/webkit-faden.scene.json'), 'utf8'));
const plan = expectedTurns(contract, loadCastNames());
assert.equal(plan.length, 9);
assert.equal(plan.flatMap((u) => u.turns).length, 10);

let idx = 0;
const manifest = {
  format: 'webkit.audio-panels/1', dauer_s: 78, gate: 'gruen',
  panels: plan.map((u, i) => {
    const turns = u.turns.map((_, j) => idx + j); idx += u.turns.length;
    return { panel_id: u.panel_id, page_id: u.page_id, turns, start_s: i * 8, end_s: i * 8 + 7, dauer_s: 7 };
  }),
};
const report = { turns: plan.flatMap((u) => u.turns.map((t) => ({ sprecher: t.sprecher, text: t.text }))) };
const html = storyboardHtml(contract, plan, manifest);
const ok = checkConsistency(plan, manifest, report, html);
assert.equal(ok.panels_beide_formate, true);
assert.equal(ok.dialogtexte_identisch, true);

const wirft = (fn, muster) => assert.throws(fn, (e) => e instanceof StoryError && e.code === 3 && muster.test(e.message));
// Dialogtext im Audio abweichend -> fail-closed
const reportFalsch = structuredClone(report);
reportFalsch.turns[0].text = 'Ganz anderer Satz.';
wirft(() => checkConsistency(plan, manifest, reportFalsch, html), /Turn 0 Text/);
// Panel im Audio fehlend -> fail-closed
const manifestKurz = structuredClone(manifest);
manifestKurz.panels.pop();
wirft(() => checkConsistency(plan, manifestKurz, report, html), /Panel-IDs/);
// Panel im Storyboard fehlend -> fail-closed
wirft(() => checkConsistency(plan, manifest, report, html.replace('data-panel-id="FADEN-01-01"', 'data-x="1"')), /fehlt im Storyboard/);
// Gate rot -> fail-closed
const manifestRot = structuredClone(manifest);
manifestRot.gate = 'rot';
wirft(() => checkConsistency(plan, manifestRot, report, html), /Gate nicht gruen/);
// Unbekannte Cast-ID -> fail-closed schon im Plan
const contractFalsch = structuredClone(contract);
contractFalsch.panels[0].cells[0].dialogue[0].speaker = 'unbekannt';
wirft(() => expectedTurns(contractFalsch, loadCastNames()), /Unbekannte Cast-ID/);

console.log('OK   Story Konsistenz ok + 5x fail-closed');
