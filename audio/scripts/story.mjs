#!/usr/bin/env node
// Ein Quelle, zwei Formate: derselbe Webkit Scene-Contract erzeugt
// (1) storyboard.html  Panel-Liste/Storyboard-Vorschau (Canvas-Vorstufe,
//     KEIN echtes Webkit Canvas/PDF) mit Audio-Sync-Highlight
// (2) audio.mp3 + panels.json  Kapitel-Audio mit Panel-Timing-Manifest
// aus einem Befehl:
//   node scripts/story.mjs --contract scene.json --out-dir out/kapitel
//   node scripts/story.mjs --chapter-config ../Webkit-Factory/chapter.config.mjs \
//        --contract scene.json --out-dir out/kapitel
// Konsistenzpruefung vor Auslieferung (fail-closed): jedes Panel (Cell) in
// beiden Formaten in gleicher Reihenfolge, gesprochene Texte (caption/
// dialogue/thought) im Audio-Report exakt wie im Contract und im Storyboard,
// Turn-Abdeckung lueckenlos, Timing monoton, Gate gruen. Bei Abweichung:
// Exit != 0, JSON-Fehler, keine neuen Ausgaben (Staging wird verworfen,
// vorherige Ausgaben im out-dir bleiben unberuehrt).
// stdout: genau ein JSON-Objekt. Exit: 0 ok, 2 Eingabe, 3 Validierung/
// Konsistenz, 5 Gate rot, 6 Produktion.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

export class StoryError extends Error {
  constructor(code, meldung) { super(meldung); this.code = code; }
}

export const esc = (s) => String(s)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');
const norm = (t) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ');

// Cast-ID -> Anzeigename, gleiche Regel wie webkit.py: Webkit cast.json
// (agent-factory.cast/1) hat Vorrang, lokale cast.json fuellt auf.
export function loadCastNames(castPath) {
  const names = {};
  if (castPath && fs.existsSync(castPath)) {
    const d = JSON.parse(fs.readFileSync(castPath, 'utf8'));
    for (const c of d.characters || []) {
      if (c.id && c.name) names[String(c.id).toLowerCase()] = c.name;
    }
  }
  const local = JSON.parse(fs.readFileSync(path.join(ROOT, 'cast.json'), 'utf8')).speakers;
  for (const name of Object.keys(local)) names[name.toLowerCase()] ??= name;
  return names;
}

// Panel-Einheiten in Lesereihenfolge, identisch zu webkit.py units():
// cells eines Panels als <panel-id>-01..., sonst das Panel selbst.
export function units(contract) {
  if (contract?.format !== 'agent-factory.scene/2') {
    throw new StoryError(3, `format muss agent-factory.scene/2 sein, ist ${JSON.stringify(contract?.format)}`);
  }
  const out = [];
  for (const panel of contract.panels || []) {
    if (!panel || typeof panel !== 'object' || !panel.id) {
      throw new StoryError(3, 'Panel ohne id');
    }
    if (Array.isArray(panel.cells) && panel.cells.length) {
      panel.cells.forEach((cell, i) => out.push({
        panel_id: `${panel.id}-${String(i + 1).padStart(2, '0')}`,
        page_id: panel.id, height: panel.height ?? null, cell,
      }));
    } else {
      out.push({ panel_id: panel.id, page_id: panel.id, height: panel.height ?? null, cell: panel });
    }
  }
  if (!out.length) throw new StoryError(3, 'Contract ohne Panels');
  return out;
}

// Gesprochene Turns je Einheit, Reihenfolge wie webkit.py convert():
// caption (Erzaehler) -> dialogue -> thought. sfx wird nie gesprochen.
export function expectedTurns(contract, names) {
  const speaker = (sid) => {
    const name = names[String(sid ?? '').toLowerCase()];
    if (!name) throw new StoryError(3, `Unbekannte Cast-ID ${JSON.stringify(sid)} (nicht in cast.json)`);
    return name;
  };
  const textOk = (t, was) => {
    const s = norm(t);
    if (!s || s.includes('[') || s.includes(']')) {
      throw new StoryError(3, `${was}: leer oder Annotation im Text: ${JSON.stringify(s)}`);
    }
    return s;
  };
  return units(contract).map((u) => {
    const turns = [];
    if (u.cell.caption) turns.push({ modus: 'erzaehlung', sprecher: 'Erzähler', text: textOk(u.cell.caption, 'caption') });
    for (const d of u.cell.dialogue || []) {
      turns.push({ modus: 'dialog', sprecher: speaker(d.speaker), side: d.side ?? null, text: textOk(d.text, 'dialogue') });
    }
    for (const th of u.cell.thought || []) {
      turns.push({ modus: 'gedanke', sprecher: speaker(th.speaker), text: textOk(th.text, 'thought') });
    }
    return { ...u, turns, sfx: (u.cell.sfx || []).map((s) => norm(s.text)).filter(Boolean) };
  });
}

export function storyboardHtml(contract, plan, manifest) {
  const timing = new Map(manifest.panels.map((p) => [p.panel_id, p]));
  let lastPage = null;
  const sections = [];
  for (const u of plan) {
    if (u.page_id !== lastPage) {
      sections.push(`<h2>${esc(u.page_id)}${u.height ? ` <small>Hoehe ${esc(u.height)}</small>` : ''}</h2>`);
      lastPage = u.page_id;
    }
    const t = timing.get(u.panel_id) || {};
    const body = u.turns.map((turn) => {
      if (turn.modus === 'erzaehlung') return `<p class="caption">${esc(turn.text)}</p>`;
      if (turn.modus === 'gedanke') return `<p class="thought"><b>${esc(turn.sprecher)} (Gedanke):</b> ${esc(turn.text)}</p>`;
      return `<p class="bubble ${esc(turn.side || '')}"><b>${esc(turn.sprecher)}:</b> ${esc(turn.text)}</p>`;
    }).join('\n');
    const sfx = u.sfx.map((s) => `<p class="sfx">${esc(s)}</p>`).join('\n');
    const layers = Array.isArray(u.cell.layers) && u.cell.layers.length
      ? `<p class="layers">${u.cell.layers.length} Layer (nur Vorschau, kein Canvas-Render)</p>` : '';
    sections.push(
      `<section class="panel" data-panel-id="${esc(u.panel_id)}" data-start="${t.start_s ?? ''}" data-end="${t.end_s ?? ''}">`
      + `<header>${esc(u.panel_id)} <small>${t.start_s ?? '?'}s – ${t.end_s ?? '?'}s</small></header>`
      + `${body}${sfx}${layers}</section>`);
  }
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8">
<title>${esc(contract.title || contract.id || 'Storyboard')}</title>
<style>
body{font-family:system-ui,sans-serif;max-width:720px;margin:2rem auto;padding:0 1rem;background:#111;color:#eee}
.panel{border:1px solid #444;border-radius:12px;padding:1rem;margin:1rem 0;cursor:pointer}
.panel.aktiv{border-color:#ffb300;background:#1d1a12}
.panel header{color:#ffb300;font-weight:700;margin-bottom:.5rem}
.caption{font-style:italic;color:#ccc}.thought{color:#9ecbff}
.bubble{background:#222;border-radius:12px;padding:.5rem .8rem}
.bubble.right{text-align:right}.sfx{font-weight:900;letter-spacing:.1em}
.layers{color:#888;font-size:.85em}audio{position:sticky;top:0;width:100%}
</style></head><body>
<h1>${esc(contract.title || contract.id || 'Storyboard')}</h1>
<p>Storyboard-Vorschau aus demselben Scene-Contract wie das Audio.
Kein echtes Webkit Canvas/PDF. Panel klicken = Audio springt dorthin,
laufendes Panel wird markiert.</p>
<audio id="audio" controls src="audio.mp3"></audio>
${sections.join('\n')}
<script>
const audio=document.getElementById('audio');
const panels=[...document.querySelectorAll('.panel')];
for(const p of panels)p.addEventListener('click',()=>{audio.currentTime=parseFloat(p.dataset.start||0);audio.play();});
audio.addEventListener('timeupdate',()=>{for(const p of panels){
  const s=parseFloat(p.dataset.start),e=parseFloat(p.dataset.end);
  p.classList.toggle('aktiv',audio.currentTime>=s&&audio.currentTime<e);}});
</script>
</body></html>
`;
}

// Fail-closed Konsistenz: Contract-Plan vs. Audio-Manifest vs. Director-
// Report vs. Storyboard-HTML. Wirft StoryError(3) bei jeder Abweichung.
export function checkConsistency(plan, manifest, report, html) {
  const fehler = [];
  const manifestIds = (manifest.panels || []).map((p) => p.panel_id);
  const planIds = plan.map((u) => u.panel_id);
  if (JSON.stringify(manifestIds) !== JSON.stringify(planIds)) {
    fehler.push(`Panel-IDs Audio ${JSON.stringify(manifestIds)} != Contract ${JSON.stringify(planIds)}`);
  }
  const expected = plan.flatMap((u) => u.turns);
  const reportTurns = report.turns || [];
  if (reportTurns.length !== expected.length) {
    fehler.push(`Turn-Anzahl Audio ${reportTurns.length} != Contract ${expected.length}`);
  } else {
    expected.forEach((turn, i) => {
      if (norm(reportTurns[i].text) !== turn.text) {
        fehler.push(`Turn ${i} Text Audio ${JSON.stringify(reportTurns[i].text)} != Contract ${JSON.stringify(turn.text)}`);
      }
      if (reportTurns[i].sprecher !== turn.sprecher) {
        fehler.push(`Turn ${i} Sprecher Audio ${JSON.stringify(reportTurns[i].sprecher)} != Contract ${JSON.stringify(turn.sprecher)}`);
      }
    });
  }
  let idx = 0;
  (manifest.panels || []).forEach((p, i) => {
    const want = plan[i] ? plan[i].turns.map((_, j) => idx + j) : [];
    if (JSON.stringify(p.turns) !== JSON.stringify(want)) {
      fehler.push(`Panel ${p.panel_id} Turns ${JSON.stringify(p.turns)} != erwartet ${JSON.stringify(want)}`);
    }
    idx += plan[i]?.turns.length || 0;
    if (!(p.start_s <= p.end_s) || p.end_s > manifest.dauer_s + 0.01) {
      fehler.push(`Panel ${p.panel_id} Timing ${p.start_s}-${p.end_s} ausserhalb 0-${manifest.dauer_s}`);
    }
    if (i && p.start_s < manifest.panels[i - 1].start_s) {
      fehler.push(`Panel ${p.panel_id} Start nicht monoton`);
    }
  });
  for (const u of plan) {
    if (!html.includes(`data-panel-id="${esc(u.panel_id)}"`)) {
      fehler.push(`Panel ${u.panel_id} fehlt im Storyboard`);
    }
    for (const turn of u.turns) {
      if (!html.includes(esc(turn.text))) fehler.push(`Text fehlt im Storyboard: ${JSON.stringify(turn.text)}`);
    }
    for (const s of u.sfx) {
      if (!html.includes(esc(s))) fehler.push(`SFX fehlt im Storyboard: ${JSON.stringify(s)}`);
    }
  }
  if (manifest.gate !== 'gruen') fehler.push(`Gate nicht gruen: ${manifest.gate}`);
  if (fehler.length) throw new StoryError(3, `Konsistenzpruefung fehlgeschlagen: ${fehler.join('; ')}`);
  return {
    panels_beide_formate: true, dialogtexte_identisch: true,
    panel_anzahl: plan.length, turn_anzahl: expected.length,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
  const contractPath = opt('--contract');
  const outDir = opt('--out-dir');
  if (!contractPath) throw new StoryError(2, '--contract <scene.json> fehlt');
  if (!outDir) throw new StoryError(2, '--out-dir <dir> fehlt');
  if (!fs.existsSync(contractPath)) throw new StoryError(2, `Contract fehlt: ${contractPath}`);
  let contract;
  try { contract = JSON.parse(fs.readFileSync(contractPath, 'utf8')); }
  catch (e) { throw new StoryError(2, `Contract kein JSON: ${e.message}`); }

  let cast = opt('--cast');
  const chapterConfig = opt('--chapter-config');
  let chapter = null;
  if (chapterConfig) {
    if (!fs.existsSync(chapterConfig)) throw new StoryError(2, `chapter.config fehlt: ${chapterConfig}`);
    const mod = await import(pathToFileURL(path.resolve(chapterConfig)).href);
    chapter = mod.CHAPTER;
    if (!chapter?.cast?.catalog) throw new StoryError(3, 'CHAPTER.cast.catalog fehlt in chapter.config.mjs');
    cast = cast || path.join(path.dirname(path.resolve(chapterConfig)), chapter.cast.catalog);
    if (!fs.existsSync(cast)) throw new StoryError(2, `Cast-Katalog aus CHAPTER fehlt: ${cast}`);
  }

  // Plan zuerst validieren, bevor irgendetwas produziert wird.
  const plan = expectedTurns(contract, loadCastNames(cast));
  if (!plan.some((u) => u.turns.length)) {
    throw new StoryError(3, 'Contract ohne caption/dialogue/thought');
  }

  fs.mkdirSync(outDir, { recursive: true });
  const staging = fs.mkdtempSync(path.join(path.resolve(outDir), '.story-staging-'));
  try {
    const stagedAudio = path.join(staging, 'audio.mp3');
    const pyArgs = [path.join(ROOT, 'webkit.py'), '--contract', path.resolve(contractPath),
      '--out', stagedAudio];
    if (cast) pyArgs.push('--cast', path.resolve(cast));
    for (const flag of ['--scene', '--tts', '--dauer']) {
      const v = opt(flag); if (v) pyArgs.push(flag, v);
    }
    const python = process.env.HOERBUCH_PYTHON || (fs.existsSync(new URL('../.venv-tts/bin/python', import.meta.url)) ? new URL('../.venv-tts/bin/python', import.meta.url).pathname : 'python3');
    const run = spawnSync(python, pyArgs, { encoding: 'utf8', cwd: ROOT });
    const lastLine = (run.stdout || '').trim().split('\n').filter(Boolean).pop();
    let result;
    try { result = JSON.parse(lastLine); }
    catch {
      throw new StoryError(6, `Pipeline ohne JSON-Ausgabe (exit ${run.status}): ${(run.stderr || run.stdout || '').slice(-500)}`);
    }
    if (!result.ok) throw new StoryError(result.fehler?.code || 6, result.fehler?.meldung || 'Produktion fehlgeschlagen');
    if (!fs.existsSync(stagedAudio) || !fs.statSync(stagedAudio).size) {
      throw new StoryError(6, 'Audio-Datei fehlt oder leer');
    }
    const manifest = JSON.parse(fs.readFileSync(`${stagedAudio}.panels.json`, 'utf8'));
    const report = JSON.parse(fs.readFileSync(`${stagedAudio}.report.json`, 'utf8'));
    manifest.audio = 'audio.mp3';
    const html = storyboardHtml(contract, plan, manifest);
    const konsistenz = checkConsistency(plan, manifest, report, html);

    // Erst nach bestandener Pruefung in den out-dir uebernehmen.
    const ziel = {
      storyboard: path.join(path.resolve(outDir), 'storyboard.html'),
      audio: path.join(path.resolve(outDir), 'audio.mp3'),
      panels: path.join(path.resolve(outDir), 'panels.json'),
      report: path.join(path.resolve(outDir), 'audio.mp3.report.json'),
    };
    fs.writeFileSync(path.join(staging, 'storyboard.html'), html);
    fs.writeFileSync(path.join(staging, 'panels.json'), JSON.stringify(manifest, null, 1));
    fs.renameSync(path.join(staging, 'storyboard.html'), ziel.storyboard);
    fs.renameSync(stagedAudio, ziel.audio);
    fs.renameSync(path.join(staging, 'panels.json'), ziel.panels);
    fs.renameSync(`${stagedAudio}.report.json`, ziel.report);
    const out = {
      ok: true, contract: contract.id ?? null, chapter: contract.chapter ?? null,
      quelle: path.resolve(contractPath), out_dir: path.resolve(outDir),
      storyboard: ziel.storyboard, audio: ziel.audio, panels: ziel.panels,
      report: ziel.report, dauer_s: manifest.dauer_s, gate: manifest.gate,
      konsistenz,
      grenzen: 'Storyboard ist Vorschau (Canvas-Vorstufe), kein echtes Webkit Canvas/PDF; '
        + 'Audio-Timing je Panel aus dem Director-Report.',
    };
    if (chapter) out.chapter_config = { id: chapter.id, title: chapter.title, castCatalog: chapter.cast.catalog };
    console.log(JSON.stringify(out));
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    const code = e instanceof StoryError ? e.code : 6;
    console.log(JSON.stringify({ ok: false, fehler: { code, meldung: e.message } }));
    process.exit(code);
  });
}
