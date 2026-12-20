#!/usr/bin/env node
// Studio-UI-Produktion: lokaler Node-Server (nur 127.0.0.1), der
// studio.html ausliefert und POST /api/produce ausfuehrt.
//   node scripts/studio-server.mjs            # http://127.0.0.1:8765/studio.html
//   STUDIO_PORT=18765 node scripts/studio-server.mjs
// Eingaben (genau eine):
//   {"contract": {...scene-contract...}, "format": "story"|"audio",
//    "scene": "...", "tts": "mix", "dauer": 78}
//       -> scripts/story.mjs (Storyboard+Audio+panels) bzw. scripts/audio.mjs
//   {"contractPath": "examples/webkit-faden.scene.json", ...wie oben}
//       -> Pfad muss innerhalb des Pipeline-Verzeichnisses liegen
//   {"script": "Shinon: ...\nLhytaria: ...", "mode": "beat"|"mehrspur",
//    "title": "...", "ambience": "auto"|"none"}
//       -> studio.py produce (bestehende Skript-Produktion, Gates bleiben)
// Ausgaben landen unter ausgaben/studio-jobs/<job>/ und sind ueber
// /ausgaben/studio-jobs/<job>/... abrufbar (nur mp3/html/json/txt, kein
// Verzeichniswechsel). Die Pipeline wird nur aufgerufen, nie umgangen:
// Validierung, Lizenz- und QS-Gate der Kindprozesse gelten unveraendert.
// Antwort immer JSON: Erfolg {"ok":true,"job":...,"audio_url":...,
// "ergebnis":{...Kind-JSON...}}; Fehler {"ok":false,"fehler":{"code":<n>,
// "meldung":"..."}} mit den Pipeline-Codes 2 Eingabe, 3 Validierung,
// 4 Lizenz, 5 Gate rot, 6 Produktion (HTTP 400/422/422/422/500; dazu
// 404/405/409/413/504 fuer Routing/Methode/besetzt/zu gross/Timeout).
// Eine Produktion zur Zeit (CPU/TTS); paralleler POST -> 409 statt Queue-Luege.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const MAX_BODY = 5 * 1024 * 1024;
const TIMEOUT_MS = Number(process.env.STUDIO_PRODUCE_TIMEOUT_MS || 15 * 60 * 1000);
const HTTP_FUER_CODE = { 2: 400, 3: 422, 4: 422, 5: 422, 6: 500 };
const SZENEN = ['archiv-nacht', 'markt-tag', 'sturm-delta'];
const TTS = ['hatch', 'piper', 'pocket', 'mix'];

class ApiError extends Error {
  constructor(code, meldung, httpStatus) {
    super(meldung); this.code = code; this.http = httpStatus || HTTP_FUER_CODE[code] || 500;
  }
}
const eingabe = (m) => new ApiError(2, m);

function jsonAntwort(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'x-content-type-options': 'nosniff',
    'cache-control': 'no-store',
  });
  res.end(body);
}
const fehlerAntwort = (res, e) => jsonAntwort(res, e.http || 500,
  { ok: false, fehler: { code: e.code ?? 6, meldung: e.message } });

function hostOk(req) {
  // DNS-Rebinding-Schutz: nur lokale Hosts, Server bindet ohnehin 127.0.0.1.
  const host = String(req.headers.host || '').toLowerCase();
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host);
}

function bodyLesen(req) {
  return new Promise((resolve, reject) => {
    const teile = []; let bytes = 0;
    req.on('data', (c) => {
      bytes += c.length;
      if (bytes > MAX_BODY) {
        reject(new ApiError(2, `Body zu gross (>${MAX_BODY} Bytes)`, 413));
        req.destroy();
      } else teile.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(teile).toString('utf8')));
    req.on('error', reject);
  });
}

// Kind-JSON parsen: story/audio drucken einzeilig, studio.py eingerueckt
// mehrzeilig - erst ganzes stdout, dann letzte Zeile versuchen.
export function parseKindJson(stdout) {
  try { return JSON.parse(stdout.trim()); } catch { /* weiter unten */ }
  const letzte = stdout.trim().split('\n').filter(Boolean).pop();
  return JSON.parse(letzte);
}

// Kindprozess ohne Shell; stdout muss (wie alle Pipeline-CLIs) ein JSON-
// Objekt sein. Rueckgabe {exit, result}.
function kindLaufen(cmd, args) {
  return new Promise((resolve) => {
    const kind = spawn(cmd, args, { cwd: ROOT });
    let stdout = '', stderr = '', timeout = false;
    const timer = setTimeout(() => { timeout = true; kind.kill('SIGKILL'); }, TIMEOUT_MS);
    kind.stdout.on('data', (c) => { stdout += c; });
    kind.stderr.on('data', (c) => { stderr += c; });
    kind.on('error', (e) => {
      clearTimeout(timer);
      resolve({ exit: 6, result: { ok: false, fehler: { code: 6, meldung: `Start fehlgeschlagen: ${e.message}` } } });
    });
    kind.on('close', (exit) => {
      clearTimeout(timer);
      if (timeout) {
        return resolve({ exit: 6, timeout: true, result: { ok: false, fehler: { code: 6, meldung: `Produktion Timeout nach ${TIMEOUT_MS} ms` } } });
      }
      let result;
      try { result = parseKindJson(stdout); } catch {
        result = { ok: false, fehler: { code: 6, meldung: `Pipeline ohne JSON-Ausgabe (exit ${exit}): ${(stderr || stdout).slice(-500)}` } };
        return resolve({ exit: exit || 6, result });
      }
      resolve({ exit: exit ?? (result.ok ? 0 : 6), result });
    });
  });
}

// Kind-Fehler normalisieren: story/audio liefern code als Zahl, studio.py
// als Name (EINGABE/VALIDIERUNG/LIZENZ/GATE_ROT/PRODUKTION) bei numerischem
// Exit. Massgeblich ist der Exit-Code des Kindprozesses.
function kindFehler({ exit, result, timeout }) {
  const code = [2, 3, 4, 5, 6].includes(exit) ? exit : 6;
  const meldung = result?.fehler?.meldung || 'Produktion fehlgeschlagen';
  return new ApiError(code, meldung, timeout ? 504 : undefined);
}

function pruefeOptionen(body) {
  const opt = {};
  if (body.scene !== undefined) {
    if (!SZENEN.includes(body.scene)) throw eingabe(`scene muss ${SZENEN.join('|')} sein`);
    opt.scene = body.scene;
  }
  if (body.tts !== undefined) {
    if (!TTS.includes(body.tts)) throw eingabe(`tts muss ${TTS.join('|')} sein`);
    opt.tts = body.tts;
  }
  if (body.dauer !== undefined) {
    if (typeof body.dauer !== 'number' || !(body.dauer >= 5 && body.dauer <= 3600)) {
      throw eingabe('dauer muss Zahl 5..3600 (Sekunden) sein');
    }
    opt.dauer = body.dauer;
  }
  return opt;
}

export function createStudioServer({ jobsDir } = {}) {
  const jobs = jobsDir || path.join(ROOT, 'ausgaben', 'studio-jobs');
  const ausgaben = path.join(ROOT, 'ausgaben');
  let besetzt = false;

  async function produce(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw eingabe('Body muss JSON-Objekt mit contract, contractPath oder script sein');
    }
    const quellen = ['contract', 'contractPath', 'script'].filter((k) => body[k] !== undefined);
    if (quellen.length !== 1) {
      throw eingabe(`Genau eine Eingabe noetig (contract|contractPath|script), erhalten: ${quellen.join(',') || 'keine'}`);
    }
    const job = `${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomBytes(3).toString('hex')}`;
    const jobDir = path.join(jobs, job);
    fs.mkdirSync(jobDir, { recursive: true });
    const url = (datei) => `/ausgaben/studio-jobs/${job}/${datei}`;
    // Job-Ausgaben ausserhalb von ausgaben/ (Tests) sind nicht per URL
    // abrufbar; dann ehrlich keine URL behaupten.
    const urlOk = path.resolve(jobDir).startsWith(path.resolve(ausgaben) + path.sep);

    if (quellen[0] === 'script') {
      if (typeof body.script !== 'string' || !body.script.trim()) throw eingabe('script leer');
      const mode = body.mode ?? 'beat';
      if (!['beat', 'mehrspur'].includes(mode)) throw eingabe('mode muss beat|mehrspur sein');
      const ambience = body.ambience ?? 'auto';
      if (!['auto', 'none'].includes(ambience)) throw eingabe('ambience muss auto|none sein');
      if (body.title !== undefined && (typeof body.title !== 'string' || body.title.length > 200)) {
        throw eingabe('title muss String <=200 Zeichen sein');
      }
      const skriptPfad = path.join(jobDir, 'script.txt');
      const outPfad = path.join(jobDir, 'audio.mp3');
      fs.writeFileSync(skriptPfad, body.script);
      const args = [path.join(ROOT, 'studio.py'), 'produce', '--mode', mode,
        '--script', skriptPfad, '--out', outPfad, '--ambience', ambience];
      if (body.title) args.push('--title', body.title);
      const lauf = await kindLaufen(process.env.HOERBUCH_PYTHON || (fs.existsSync(new URL('../.venv-tts/bin/python', import.meta.url)) ? new URL('../.venv-tts/bin/python', import.meta.url).pathname : 'python3'), args);
      if (!lauf.result.ok) throw kindFehler(lauf);
      return { ok: true, job, kind: 'script', mode, audio: outPfad,
        ...(urlOk ? { audio_url: url('audio.mp3') } : {}), ergebnis: lauf.result };
    }

    // Contract -> story.mjs (Storyboard+Audio) oder audio.mjs (nur Audio).
    const format = body.format ?? 'story';
    if (!['story', 'audio'].includes(format)) throw eingabe('format muss story|audio sein');
    const opt = pruefeOptionen(body);
    let contractPfad;
    if (quellen[0] === 'contract') {
      if (!body.contract || typeof body.contract !== 'object' || Array.isArray(body.contract)) {
        throw eingabe('contract muss Scene-Contract-Objekt sein');
      }
      contractPfad = path.join(jobDir, 'scene.json');
      fs.writeFileSync(contractPfad, JSON.stringify(body.contract));
    } else {
      if (typeof body.contractPath !== 'string' || !body.contractPath.endsWith('.json')) {
        throw eingabe('contractPath muss relativer .json-Pfad sein');
      }
      contractPfad = path.resolve(ROOT, body.contractPath);
      if (!contractPfad.startsWith(ROOT + path.sep)) {
        throw eingabe('contractPath ausserhalb des Pipeline-Verzeichnisses blockiert');
      }
      if (!fs.existsSync(contractPfad)) throw eingabe(`Contract fehlt: ${body.contractPath}`);
    }
    const extra = [];
    if (opt.scene) extra.push('--scene', opt.scene);
    if (opt.tts) extra.push('--tts', opt.tts);
    if (opt.dauer) extra.push('--dauer', String(opt.dauer));
    let lauf;
    if (format === 'story') {
      lauf = await kindLaufen(process.execPath,
        [path.join(ROOT, 'scripts', 'story.mjs'), '--contract', contractPfad,
         '--out-dir', jobDir, ...extra]);
    } else {
      lauf = await kindLaufen(process.execPath,
        [path.join(ROOT, 'scripts', 'audio.mjs'), '--contract', contractPfad,
         '--out', path.join(jobDir, 'audio.mp3'), ...extra]);
    }
    if (!lauf.result.ok) throw kindFehler(lauf);
    return { ok: true, job, kind: 'contract', format,
      audio: path.join(jobDir, 'audio.mp3'),
      ...(urlOk ? {
        audio_url: url('audio.mp3'),
        ...(format === 'story' ? { storyboard_url: url('storyboard.html'),
          panels_url: url('panels.json') } : {}),
      } : {}),
      ergebnis: lauf.result };
  }

  const server = http.createServer(async (req, res) => {
    try {
      if (!hostOk(req)) throw new ApiError(2, 'Nur localhost-Host erlaubt', 403);
      const pfad = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);

      if (pfad === '/' || pfad === '/studio.html') {
        if (req.method !== 'GET') throw new ApiError(2, 'Methode nicht erlaubt', 405);
        const html = fs.readFileSync(path.join(ROOT, 'studio.html'));
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8',
          'content-length': html.length, 'x-content-type-options': 'nosniff',
          'cache-control': 'no-store' });
        return res.end(html);
      }
      if (pfad === '/api/health') {
        if (req.method !== 'GET') throw new ApiError(2, 'Methode nicht erlaubt', 405);
        return jsonAntwort(res, 200, { ok: true, dienst: 'studio-server',
          besetzt, produce: 'POST /api/produce {contract|contractPath|script}' });
      }
      if (pfad === '/api/produce') {
        if (req.method !== 'POST') throw new ApiError(2, 'POST /api/produce erwartet', 405);
        if (besetzt) throw new ApiError(6, 'Produktion laeuft bereits, spaeter erneut versuchen', 409);
        const roh = await bodyLesen(req);
        let body;
        try { body = JSON.parse(roh); } catch (e) { throw eingabe(`Body kein JSON: ${e.message}`); }
        besetzt = true;
        try {
          return jsonAntwort(res, 200, await produce(body));
        } finally { besetzt = false; }
      }
      if (pfad.startsWith('/ausgaben/')) {
        if (req.method !== 'GET') throw new ApiError(2, 'Methode nicht erlaubt', 405);
        const ziel = path.resolve(ROOT, `.${pfad}`);
        const typen = { '.mp3': 'audio/mpeg', '.html': 'text/html; charset=utf-8',
          '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
        if (!ziel.startsWith(ausgaben + path.sep) || !typen[path.extname(ziel)]) {
          throw new ApiError(2, 'Nicht gefunden', 404);
        }
        if (!fs.existsSync(ziel) || !fs.statSync(ziel).isFile()) {
          throw new ApiError(2, 'Nicht gefunden', 404);
        }
        const groesse = fs.statSync(ziel).size;
        const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
        if (range && (range[1] || range[2])) {
          const start = range[1] ? Number(range[1]) : Math.max(0, groesse - Number(range[2]));
          const ende = range[1] && range[2] ? Math.min(Number(range[2]), groesse - 1) : groesse - 1;
          if (start > ende || start >= groesse) {
            res.writeHead(416, { 'content-range': `bytes */${groesse}` }); return res.end();
          }
          res.writeHead(206, { 'content-type': typen[path.extname(ziel)],
            'content-range': `bytes ${start}-${ende}/${groesse}`,
            'accept-ranges': 'bytes', 'content-length': ende - start + 1,
            'x-content-type-options': 'nosniff' });
          return fs.createReadStream(ziel, { start, end: ende }).pipe(res);
        }
        res.writeHead(200, { 'content-type': typen[path.extname(ziel)],
          'content-length': groesse, 'accept-ranges': 'bytes',
          'x-content-type-options': 'nosniff' });
        return fs.createReadStream(ziel).pipe(res);
      }
      throw new ApiError(2, `Unbekannte Route: ${req.method} ${pfad}`, 404);
    } catch (e) {
      if (res.headersSent) return res.destroy();
      fehlerAntwort(res, e instanceof ApiError ? e : new ApiError(6, e.message));
    }
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.STUDIO_PORT || process.env.PORT || 8765);
  const server = createStudioServer();
  server.listen(port, '127.0.0.1', () => {
    const p = server.address().port;
    console.log(JSON.stringify({ ok: true, dienst: 'studio-server',
      url: `http://127.0.0.1:${p}/studio.html`,
      produce: `POST http://127.0.0.1:${p}/api/produce` }));
  });
  server.on('error', (e) => {
    console.log(JSON.stringify({ ok: false, fehler: { code: 6, meldung: e.message } }));
    process.exit(6);
  });
}
