// Declarative scene editor.
//
// A page is data, not code. This tool edits the contract JSON directly, so
// adding a page, changing its text or moving a figure never touches a script.
//
//   node story/render/edit.mjs list
//   node story/render/edit.mjs add CL-15 "Die Kante" --room workshop-night
//   node story/render/edit.mjs set CL-02 bubble.h 0.18
//   node story/render/edit.mjs remove CL-15
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const CONTRACT = path.join(ROOT, 'docs/world/scene-city-of-layers.json');

const args = process.argv.slice(2);
const cmd = args[0];
const contract = JSON.parse(fs.readFileSync(CONTRACT, 'utf8'));

const save = () => fs.writeFileSync(CONTRACT, JSON.stringify(contract, null, 2) + '\n');

function get(obj, p) {
  return p.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), obj);
}
function set(obj, p, value) {
  const keys = p.split('.');
  const last = keys.pop();
  const target = keys.reduce((acc, key) => {
    if (acc[key] == null) acc[key] = {};
    return acc[key];
  }, obj);
  target[last] = value;
}

if (cmd === 'list') {
  for (const page of contract.panels) {
    console.log(`${page.id}  ${page.form}  (${page.stack.length} Schichten, ${page.dialogue?.length || 0} Blasen)`);
  }
  process.exit(0);
}

if (cmd === 'add') {
  const id = args[1];
  const form = args[2];
  if (!id || !form) { console.error('usage: add <id> <form> [--room PLACE]'); process.exit(2); }
  if (contract.panels.some((page) => page.id === id)) { console.error(`${id} gibt es schon`); process.exit(1); }
  const room = args.includes('--room') ? args[args.indexOf('--room') + 1] : 'workshop-night';
  const page = {
    id,
    form,
    label: form,
    purpose: '',
    rhythm: 'rest',
    height: 1620,
    bubble: { x: 0.05, y: 0.035, w: 0.52, h: 0.17 },
    light: { from: [0.72, -0.66], strength: 0.6, softness: 1 },
    dialogue: [{ speaker: 'stadt', text: '', tail: 0 }],
    stack: [{ role: 'room', pick: { place: room } }],
    layers: [],
  };
  contract.panels.push(page);
  save();
  console.log(`angelegt: ${id} ${form}`);
  process.exit(0);
}

if (cmd === 'remove') {
  const id = args[1];
  const before = contract.panels.length;
  contract.panels = contract.panels.filter((page) => page.id !== id);
  if (contract.panels.length === before) { console.error(`${id} nicht gefunden`); process.exit(1); }
  save();
  console.log(`entfernt: ${id}`);
  process.exit(0);
}

if (cmd === 'set') {
  const id = args[1];
  const key = args[2];
  const raw = args[3];
  if (!id || !key || raw === undefined) { console.error('usage: set <id> <key> <value>'); process.exit(2); }
  const page = contract.panels.find((entry) => entry.id === id);
  if (!page) { console.error(`${id} nicht gefunden`); process.exit(1); }
  let value = raw;
  try { value = JSON.parse(raw); } catch { /* keep as string */ }
  set(page, key, value);
  save();
  console.log(`${id}.${key} = ${JSON.stringify(get(page, key))}`);
  process.exit(0);
}

console.error('Befehle: list | add <id> <form> [--room PLACE] | remove <id> | set <id> <key> <value>');
process.exit(2);
