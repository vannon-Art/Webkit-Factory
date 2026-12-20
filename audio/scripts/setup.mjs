#!/usr/bin/env node
// Gemeinsames Setup: ein Produkt (Webkit+Audio), ein Installer.
//   node scripts/setup.mjs           Voll: .venv-tts + torch-CPU + requirements.txt
//   node scripts/setup.mjs --core    Kern ohne lokale TTS-Provider (requirements-core.txt)
//   node scripts/setup.mjs --check   Nur pruefen, nichts installieren (JSON, Exit 0/3)
//   node scripts/setup.mjs --skip-models  Modelle nicht anfassen (Default: nur melden)
// Modelle/Gewichte werden nie still geladen: fehlende Modelle = klare Meldung
// mit Download-Anleitung (README), Produktion bricht dann fail-closed ab.
// stdout: genau ein JSON-Objekt. Exit: 0 ok, 2 Eingabe, 3 Voraussetzung fehlt, 6 Installation.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const known = new Set(['--check', '--core', '--skip-models']);
for (const a of args) if (!known.has(a)) {
  console.log(JSON.stringify({ ok: false, fehler: { code: 'EINGABE', meldung: `unbekannt: ${a}` } }));
  process.exit(2);
}
const checkOnly = args.includes('--check');
const core = args.includes('--core');

const run = (cmd, a, opts = {}) => spawnSync(cmd, a, { cwd: ROOT, encoding: 'utf8', ...opts });
const ver = (cmd, a) => { const r = run(cmd, a); return r.status === 0 ? (r.stdout + r.stderr).trim().split('\n')[0] : null; };

function pruefen() {
  const node = process.version;
  const nodeOk = /^v24\./.test(node);
  const python = ver('python3', ['--version']);
  const pyOk = !!python && /3\.(1[1-9]|[2-9]\d)/.test(python);
  const ffmpeg = ver('ffmpeg', ['-version']);
  const ffprobe = ver('ffprobe', ['-version']);
  const venvPy = path.join(ROOT, '.venv-tts', 'bin', 'python');
  const venv = fs.existsSync(venvPy);
  let pakete = {};
  if (venv) {
    const r = run(venvPy, ['-c',
      'import importlib.metadata as m,json\n' +
      'def v(p):\n try: return m.version(p)\n except Exception: return None\n' +
      'print(json.dumps({p:v(p) for p in ' +
      '["numpy","scipy","pedalboard","pydub","piper-tts","pocket-tts","tokenizers","torch"]}))']);
    try { pakete = JSON.parse(r.stdout.trim().split('\n').pop()); } catch { pakete = {}; }
  }
  const modelle = {
    piper: fs.existsSync(path.join(ROOT, 'models/piper')) &&
      fs.readdirSync(path.join(ROOT, 'models/piper')).some(f => f.endsWith('.onnx')),
    pocket: fs.existsSync(path.join(ROOT, 'models/hf')),
  };
  const dirs = ['ausgaben', 'segment-cache', 'models/piper', 'models/pocket', 'samples', 'examples', 'contracts'];
  const layout = Object.fromEntries(dirs.map(d => [d, fs.existsSync(path.join(ROOT, d))]));
  return { node, nodeOk, python, pyOk, ffmpeg: !!ffmpeg, ffprobe: !!ffprobe, venv, pakete, modelle, layout };
}

function layoutAnlegen() {
  for (const d of ['ausgaben', 'segment-cache', 'models/piper', 'models/pocket'])
    fs.mkdirSync(path.join(ROOT, d), { recursive: true });
}

let s = pruefen();
if (checkOnly) {
  const ok = s.nodeOk && s.pyOk && s.ffmpeg && s.ffprobe;
  console.log(JSON.stringify({ ok, modus: 'check', ...s,
    hinweis: s.venv ? undefined : '.venv-tts fehlt: node scripts/setup.mjs [--core]' }, null, 1));
  process.exit(ok ? 0 : 3);
}
if (!s.nodeOk || !s.pyOk || !s.ffmpeg || !s.ffprobe) {
  console.log(JSON.stringify({ ok: false, fehler: { code: 'VORAUSSETZUNG',
    meldung: `Node 24, Python >=3.11, ffmpeg/ffprobe noetig; gefunden: node=${s.node} python=${s.python} ffmpeg=${s.ffmpeg}` } }));
  process.exit(3);
}
layoutAnlegen();
const schritte = [];
function schritt(name, cmd, a) {
  const r = run(cmd, a, { stdio: 'inherit' });
  schritte.push({ name, ok: r.status === 0 });
  if (r.status !== 0) {
    console.log(JSON.stringify({ ok: false, fehler: { code: 'INSTALLATION', meldung: name }, schritte }));
    process.exit(6);
  }
}
if (!s.venv) schritt('venv', 'python3', ['-m', 'venv', '.venv-tts']);
fs.mkdirSync(path.join(ROOT,'.tmp'),{recursive:true}); process.env.TMPDIR=path.join(ROOT,'.tmp');
const pip = path.join(ROOT, '.venv-tts', 'bin', 'pip');
if (!core) schritt('torch-cpu', pip, ['install', 'torch==2.16.0', '--index-url', 'https://download.pytorch.org/whl/cpu']);
schritt(core ? 'requirements-core' : 'requirements', pip,
  ['install', '-r', core ? 'requirements-core.txt' : 'requirements.txt']);
s = pruefen();
console.log(JSON.stringify({ ok: true, modus: core ? 'core' : 'voll', schritte, ...s,
  modelle_hinweis: (s.modelle.piper && s.modelle.pocket) ? undefined :
    'Modelle fehlen teilweise: Piper-Stimmen nach models/piper/, Pocket-Gewichte einmalig laden (README Installation). Produktion ohne Modell bricht fail-closed ab.' }, null, 1));
