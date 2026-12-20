#!/usr/bin/env node
// Studio-Server: Routen, JSON-Fehlercodes, localhost-/Traversal-Schutz.
// Keine echte Produktion (fail-closed Faelle brechen vor dem Rendern ab);
// der Erfolgs-Pfad wird per curl gegen den echten Server geprueft.
import assert from 'node:assert';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createStudioServer, parseKindJson } from './scripts/studio-server.mjs';

// Kind-JSON: einzeilig (story/audio) und eingerueckt mehrzeilig (studio.py).
assert.equal(parseKindJson('{"ok":true}\n').ok, true);
assert.equal(parseKindJson(JSON.stringify({ ok: true, ergebnis: { gate: 'gruen' } }, null, 1)).ergebnis.gate, 'gruen');
assert.throws(() => parseKindJson('kein json'));

const jobsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-jobs-'));
const server = createStudioServer({ jobsDir });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const basis = `http://127.0.0.1:${server.address().port}`;
const post = (body, roh = false) => fetch(`${basis}/api/produce`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: roh ? body : JSON.stringify(body),
});
try {
  // UI wird ausgeliefert, inkl. Produktions-Knopf.
  const ui = await fetch(`${basis}/studio.html`);
  assert.equal(ui.status, 200);
  const html = await ui.text();
  assert.match(html, /Hörbuch-Studio/);
  assert.match(html, /produce\(\)/);

  const health = await (await fetch(`${basis}/api/health`)).json();
  assert.equal(health.ok, true);
  assert.equal(health.besetzt, false);

  // Fehlercodes: kein JSON / keine oder doppelte Eingabe -> 400 Code 2.
  let r = await post('{kaputt', true);
  assert.equal(r.status, 400); assert.equal((await r.json()).fehler.code, 2);
  r = await post({});
  assert.equal(r.status, 400); assert.equal((await r.json()).fehler.code, 2);
  r = await post({ contract: {}, script: 'Shinon: Hallo.' });
  assert.equal(r.status, 400); assert.equal((await r.json()).fehler.code, 2);
  r = await post({ script: 'Shinon: Hallo.', mode: 'falsch' });
  assert.equal(r.status, 400); assert.equal((await r.json()).fehler.code, 2);
  r = await post({ contract: {}, tts: 'falsch' });
  assert.equal(r.status, 400); assert.equal((await r.json()).fehler.code, 2);

  // Contract mit falschem Format: story.mjs validiert fail-closed -> 422 Code 3,
  // keine Audio-Ausgabe im Job-Verzeichnis.
  r = await post({ contract: { format: 'x', panels: [] } });
  assert.equal(r.status, 422);
  const fehler = await r.json();
  assert.equal(fehler.ok, false); assert.equal(fehler.fehler.code, 3);
  const jobs = fs.readdirSync(jobsDir);
  assert.ok(jobs.length >= 1);
  for (const j of jobs) assert.ok(!fs.existsSync(path.join(jobsDir, j, 'audio.mp3')));

  // contractPath darf das Pipeline-Verzeichnis nicht verlassen.
  r = await post({ contractPath: '../ausserhalb.json' });
  assert.equal(r.status, 400); assert.equal((await r.json()).fehler.code, 2);
  r = await post({ contractPath: 'examples/gibt-es-nicht.json' });
  assert.equal(r.status, 400);

  // Routing/Methode/Traversal.
  assert.equal((await fetch(`${basis}/nope`)).status, 404);
  assert.equal((await fetch(`${basis}/api/produce`)).status, 405);
  const traversal = await new Promise((resolve) => {
    http.get({ host: '127.0.0.1', port: server.address().port,
      path: '/ausgaben/../cast.json' }, (res) => resolve(res.statusCode));
  });
  assert.equal(traversal, 404);
  // Fremder Host (DNS-Rebinding) wird abgelehnt.
  const fremd = await new Promise((resolve) => {
    http.get({ host: '127.0.0.1', port: server.address().port, path: '/api/health',
      headers: { host: 'evil.example' } }, (res) => resolve(res.statusCode));
  });
  assert.equal(fremd, 403);

  console.log('OK   Studio-Server UI/Health/Fehlercodes/Traversal/Host-Schutz');
} finally {
  server.close();
  fs.rmSync(jobsDir, { recursive: true, force: true });
}
