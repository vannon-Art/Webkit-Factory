#!/usr/bin/env node
// Webkit-Factory Audio-Wrapper: Node rein/raus, Python-Pipeline darunter.
// Kein Daemon: ein Prozess pro Kapitel, wie die uebrigen scripts/*.mjs.
//   node scripts/audio.mjs --contract scene.json --out out/kapitel.mp3
//   node scripts/audio.mjs --chapter-config ../Webkit-Factory/chapter.config.mjs \
//        --contract scene.json --out out/kapitel.mp3
// Mit --chapter-config liest der Wrapper CHAPTER (id, cast.catalog, out)
// aus der echten Webkit-Config und loest den Cast-Katalog relativ dazu auf.
// stdout: genau ein JSON-Objekt. Fehler: {"ok":false,"fehler":{code,meldung}}
// Exit: 0 ok, 2 Eingabe, 3 Validierung, 5 Gate rot, 6 Produktion.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const fail = (code, meldung) => {
  console.log(JSON.stringify({ ok: false, fehler: { code, meldung } }));
  process.exit(code);
};

const contract = opt('--contract');
let out = opt('--out');
if (!contract) fail(2, '--contract <scene.json> fehlt');
if (!fs.existsSync(contract)) fail(2, `Contract fehlt: ${contract}`);

let cast = opt('--cast');
const chapterConfig = opt('--chapter-config');
let chapter = null;
if (chapterConfig) {
  if (!fs.existsSync(chapterConfig)) fail(2, `chapter.config fehlt: ${chapterConfig}`);
  const mod = await import(pathToFileURL(path.resolve(chapterConfig)).href);
  chapter = mod.CHAPTER;
  if (!chapter?.cast?.catalog) fail(3, 'CHAPTER.cast.catalog fehlt in chapter.config.mjs');
  cast = cast || path.join(path.dirname(path.resolve(chapterConfig)), chapter.cast.catalog);
  if (!fs.existsSync(cast)) fail(2, `Cast-Katalog aus CHAPTER fehlt: ${cast}`);
  out = out || path.join(path.dirname(path.resolve(chapterConfig)), chapter.out || 'out', 'audio.mp3');
}
if (!out) fail(2, '--out <datei.mp3> fehlt (oder --chapter-config fuer CHAPTER.out)');
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });

const pyArgs = [path.join(ROOT, 'webkit.py'), '--contract', path.resolve(contract),
  '--out', path.resolve(out)];
if (cast) pyArgs.push('--cast', path.resolve(cast));
for (const flag of ['--scene', '--tts', '--dauer']) {
  const v = opt(flag); if (v) pyArgs.push(flag, v);
}
if (args.includes('--script-only')) pyArgs.push('--script-only');

const python = process.env.HOERBUCH_PYTHON || (fs.existsSync(new URL('../.venv-tts/bin/python', import.meta.url)) ? new URL('../.venv-tts/bin/python', import.meta.url).pathname : 'python3');
const run = spawnSync(python, pyArgs, { encoding: 'utf8', cwd: ROOT });
const lastLine = (run.stdout || '').trim().split('\n').filter(Boolean).pop();
let result;
try { result = JSON.parse(lastLine); }
catch { fail(6, `Pipeline ohne JSON-Ausgabe (exit ${run.status}): ${(run.stderr || run.stdout || '').slice(-500)}`); }
if (chapter) result.chapter = { id: chapter.id, title: chapter.title, castCatalog: chapter.cast.catalog };
console.log(JSON.stringify(result));
process.exit(result.ok ? 0 : (result.fehler?.code || 6));
