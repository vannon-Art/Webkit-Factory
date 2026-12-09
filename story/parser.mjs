// Markup parser for the story layer. Chapter text with {{markers}} becomes
// agent-factory.story-beats/2. The parser is strict and deterministic: every
// marker is known, every value is typed, every error carries a line number. It
// does not read the clock and it does not invent a field the source does not
// contain. Missing optional fields become null/[] and payloadStatus stays
// "partial"; the schema then tells the truth about what is still open.

import {
  BEAT_STATUSES, KINDS, PACES, STATE_AXES, WALL_KINDS, WALL_STYLES,
  isChangeKey, isRequirement, isThreadId,
} from './schema.mjs';
import { isG, isNullableText, isText } from './validation.mjs';

const BEAT_ID = /^B\d{2,3}$/;
const ATTR_KEY = /^[A-Za-z][A-Za-z0-9-]*$/;
const MARKER = /^\/?[a-z][a-z-]*$/;
const BEAT_KEYS = ['id', 'kind', 'pace', 'pov', 'status', 'title', 'pages', 'g', 'payloadStatus'];
const BEAT_REQUIRED = ['id', 'kind', 'pace', 'pov', 'title', 'pages'];
const KNOWN = new Set([
  'beat', '/beat', 'characters', 'requires', 'because', 'opens', 'closes',
  'change', 'continuity', 'emotion', 'line', 'caption', 'sfx', 'wall',
  'state', 'expression', 'note',
]);

const fail = (errors, line, message) => errors.push(`Zeile ${line}: ${message}`);

function checkKeys(attrs, allowed, line, where, errors) {
  for (const key of Object.keys(attrs)) {
    if (!allowed.includes(key)) fail(errors, line, `${where}: unbekanntes Attribut „${key}“.`);
  }
}

function requireAttrs(attrs, keys, line, where, errors) {
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(attrs, key)) fail(errors, line, `${where}: Attribut „${key}“ fehlt.`);
  }
}

function parseAttrs(text, line, errors) {
  const attrs = {};
  let index = 0;
  while (index < text.length) {
    while (index < text.length && /\s/.test(text[index])) index += 1;
    if (index >= text.length) break;
    const equals = text.indexOf('=', index);
    if (equals === -1) {
      fail(errors, line, `Attribut ohne '=': „${text.slice(index)}“.`);
      break;
    }
    const key = text.slice(index, equals).trim();
    if (!ATTR_KEY.test(key)) {
      fail(errors, line, `Ungültiger Attributname „${key}“.`);
      break;
    }
    index = equals + 1;
    let value;
    if (text[index] === '"' || text[index] === "'") {
      const quote = text[index];
      const end = text.indexOf(quote, index + 1);
      if (end === -1) {
        fail(errors, line, `Attribut „${key}“ hat kein schließendes ${quote}.`);
        break;
      }
      value = text.slice(index + 1, end);
      index = end + 1;
    } else {
      const start = index;
      while (index < text.length && !/\s/.test(text[index])) index += 1;
      value = text.slice(start, index);
    }
    if (Object.prototype.hasOwnProperty.call(attrs, key)) {
      fail(errors, line, `Attribut „${key}“ ist doppelt.`);
      continue;
    }
    attrs[key] = value;
  }
  return attrs;
}

function splitMarker(line) {
  const open = line.indexOf('{{');
  const close = line.indexOf('}}', open + 2);
  if (open === -1 || close === -1) return null;
  const inner = line.slice(open + 2, close).trim();
  const space = inner.search(/\s/);
  return {
    name: space === -1 ? inner : inner.slice(0, space),
    attrText: space === -1 ? '' : inner.slice(space).trim(),
    rest: line.slice(close + 2),
  };
}

function parseList(value, line, errors, where) {
  const parts = String(value).split(',').map((part) => part.trim());
  if (parts.some((part) => part === '')) fail(errors, line, `${where}: leeres Listenelement.`);
  return parts.filter(Boolean);
}

function typed(value) {
  if (value === undefined) return undefined;
  if (value === 'null') return null;
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

function buildBeat(attrs, line, errors, cast) {
  checkKeys(attrs, BEAT_KEYS, line, '{{beat}}', errors);
  requireAttrs(attrs, BEAT_REQUIRED, line, '{{beat}}', errors);

  const id = attrs.id ?? '';
  if (!BEAT_ID.test(id)) fail(errors, line, `Beat-ID „${id}“ ist ungültig (erwartet B01).`);
  if (!KINDS.includes(attrs.kind)) {
    fail(errors, line, `kind „${attrs.kind}“ ist unbekannt (${KINDS.join(', ')}).`);
  }
  if (!PACES.includes(attrs.pace)) {
    fail(errors, line, `pace „${attrs.pace}“ ist unbekannt (${PACES.join(', ')}).`);
  }
  if (cast && !cast.has(attrs.pov)) fail(errors, line, `pov „${attrs.pov}“ ist keine Cast-ID.`);

  const status = attrs.status ?? 'planned';
  if (!BEAT_STATUSES.includes(status)) {
    fail(errors, line, `status „${status}“ ist unbekannt (${BEAT_STATUSES.join(', ')}).`);
  }
  const payloadStatus = attrs.payloadStatus ?? 'partial';
  if (!['partial', 'complete'].includes(payloadStatus)) {
    fail(errors, line, `payloadStatus „${payloadStatus}“ ist unbekannt (partial oder complete).`);
  }
  if (!isText(attrs.title) || attrs.title.trim().length < 4) {
    fail(errors, line, '{{beat}}: title fehlt oder ist kürzer als 4 Zeichen.');
  }

  const pages = attrs.pages === undefined ? [] : parseList(attrs.pages, line, errors, '{{beat}}.pages');
  if (pages.length === 0) fail(errors, line, '{{beat}}: pages braucht mindestens eine Seite.');
  if (new Set(pages).size !== pages.length) fail(errors, line, '{{beat}}: eine Seite ist doppelt.');

  const g = attrs.g === undefined ? null : Number(attrs.g);
  if (g !== null && !isG(g)) fail(errors, line, `{{beat}}: g „${attrs.g}“ ist keine ganze Zahl 1-6.`);

  return {
    id,
    kind: attrs.kind ?? '',
    pace: attrs.pace ?? '',
    pov: attrs.pov ?? '',
    status,
    title: attrs.title ?? '',
    pages,
    requires: [],
    because: [],
    opens: [],
    closes: [],
    changes: {},
    continuity: { time: null, place: null, weather: null },
    emotion: { from: null, to: null, intensity: null },
    g,
    dialogue: [],
    caption: [],
    sfx: [],
    wall: [],
    state: [],
    expression: [],
    payloadStatus,
  };
}

function finishBeat(beat, line, errors, seen) {
  const characters = beat.characters ?? [beat.pov];
  if (!characters.includes(beat.pov)) fail(errors, line, `characters enthält pov „${beat.pov}“ nicht.`);
  for (const entry of beat.dialogue) {
    if (!characters.includes(entry.who)) fail(errors, line, `dialogue.who „${entry.who}“ fehlt in characters.`);
  }
  for (const entry of beat.state) {
    if (!characters.includes(entry.character)) {
      fail(errors, line, `state.character „${entry.character}“ fehlt in characters.`);
    }
  }
  for (const entry of beat.expression) {
    if (!characters.includes(entry.character)) {
      fail(errors, line, `expression.character „${entry.character}“ fehlt in characters.`);
    }
  }
  if (beat.payloadStatus === 'complete') {
    for (const key of ['time', 'place', 'weather']) {
      if (!isText(beat.continuity[key])) fail(errors, line, `complete: continuity.${key} braucht Text.`);
    }
    for (const key of ['from', 'to']) {
      if (!isText(beat.emotion[key])) fail(errors, line, `complete: emotion.${key} braucht Text.`);
    }
    if (!isG(beat.emotion.intensity)) fail(errors, line, 'complete: emotion.intensity braucht 1-5.');
    if (!isG(beat.g)) fail(errors, line, 'complete: g braucht 1-6.');
  }
  if (seen.has(beat.id)) fail(errors, line, `Beat-ID ${beat.id} ist doppelt.`);
  seen.add(beat.id);

  // Canonical order: the same order as beats.json and story-v2.json. The
  // parser output is committed and diffed, so key order is part of the format.
  return {
    id: beat.id,
    kind: beat.kind,
    pace: beat.pace,
    pov: beat.pov,
    status: beat.status,
    title: beat.title,
    pages: beat.pages,
    requires: beat.requires,
    because: beat.because,
    opens: beat.opens,
    closes: beat.closes,
    changes: beat.changes,
    ...(beat.note === undefined ? {} : { note: beat.note }),
    characters,
    continuity: beat.continuity,
    emotion: beat.emotion,
    g: beat.g,
    dialogue: beat.dialogue,
    caption: beat.caption,
    sfx: beat.sfx,
    wall: beat.wall,
    state: beat.state,
    expression: beat.expression,
    payloadStatus: beat.payloadStatus,
  };
}

export function parseMarkup(text, options = {}) {
  const errors = [];
  const beats = [];
  const beatLine = new Map();
  const seen = new Set();
  const cast = options.cast ? new Set(options.cast) : null;
  const lines = String(text).replace(/^\uFEFF/, '').split(/\r?\n/);
  let open = null;

  const singleton = (name, line) => {
    if (open.singletons.has(name)) {
      fail(errors, line, `{{${name}}} ist doppelt.`);
      return false;
    }
    open.singletons.add(name);
    return true;
  };

  lines.forEach((raw, offset) => {
    const line = offset + 1;
    if (!raw.trim()) return;
    const markerAt = raw.indexOf('{{');
    if (markerAt === -1) {
      if (open) fail(errors, line, 'Text im Beat ohne Marker. Nutze {{line}}, {{caption}}, {{sfx}} oder {{note}}.');
      return;
    }
    if (markerAt !== raw.search(/\S/)) {
      fail(errors, line, 'Ein Marker muss am Zeilenanfang stehen.');
      return;
    }
    const marker = splitMarker(raw);
    if (!marker) {
      fail(errors, line, 'Marker ist nicht mit }} geschlossen.');
      return;
    }
    const { name, attrText, rest } = marker;
    if (!name) {
      fail(errors, line, 'Leerer Marker.');
      return;
    }
    if (!MARKER.test(name) || !KNOWN.has(name)) {
      fail(errors, line, `Unbekannter Marker „${name}“.`);
      return;
    }

    if (name === 'beat') {
      if (open) {
        fail(errors, line, `Beat ${open.beat.id} ist noch offen; {{/beat}} fehlt.`);
        return;
      }
      if (rest.trim()) fail(errors, line, '{{beat}} nimmt keinen Text nach dem Marker.');
      const beat = buildBeat(parseAttrs(attrText, line, errors), line, errors, cast);
      open = { beat, line, singletons: new Set() };
      return;
    }

    if (name === '/beat') {
      if (!open) {
        fail(errors, line, '{{/beat}} ohne offenen Beat.');
        return;
      }
      if (rest.trim()) fail(errors, line, '{{/beat}} nimmt keinen Text nach dem Marker.');
      const beat = finishBeat(open.beat, open.line, errors, seen);
      beatLine.set(beat.id, open.line);
      beats.push(beat);
      open = null;
      return;
    }

    if (!open) {
      fail(errors, line, `{{${name}}} steht außerhalb eines Beats.`);
      return;
    }

    if (name === 'characters') {
      if (rest.trim()) fail(errors, line, '{{characters}} nimmt keinen Text nach dem Marker.');
      const ids = parseList(attrText, line, errors, '{{characters}}');
      if (ids.length === 0) fail(errors, line, '{{characters}} braucht mindestens eine ID.');
      if (open.beat.characters === undefined) open.beat.characters = [];
      for (const id of ids) {
        if (cast && !cast.has(id)) fail(errors, line, `Figur „${id}“ ist keine Cast-ID.`);
        if (open.beat.characters.includes(id)) fail(errors, line, `Figur „${id}“ ist doppelt.`);
        else open.beat.characters.push(id);
      }
      return;
    }

    if (name === 'requires') {
      if (rest.trim()) fail(errors, line, '{{requires}} nimmt keinen Text nach dem Marker.');
      const ids = parseList(attrText, line, errors, '{{requires}}');
      if (ids.length === 0) fail(errors, line, '{{requires}} braucht mindestens eine Voraussetzung.');
      for (const id of ids) {
        if (!isRequirement(id)) fail(errors, line, `„${id}“ ist keine Voraussetzung (fact:… oder knows:…).`);
        else if (open.beat.requires.includes(id)) fail(errors, line, `Voraussetzung „${id}“ ist doppelt.`);
        else open.beat.requires.push(id);
      }
      return;
    }

    if (name === 'because') {
      if (rest.trim()) fail(errors, line, '{{because}} nimmt keinen Text nach dem Marker.');
      const ids = parseList(attrText, line, errors, '{{because}}');
      if (ids.length === 0) fail(errors, line, '{{because}} braucht mindestens eine Beat-ID.');
      for (const id of ids) {
        if (!BEAT_ID.test(id)) fail(errors, line, `„${id}“ ist keine Beat-ID.`);
        else if (open.beat.because.includes(id)) fail(errors, line, `because „${id}“ ist doppelt.`);
        else open.beat.because.push(id);
      }
      return;
    }

    if (name === 'opens' || name === 'closes') {
      if (rest.trim()) fail(errors, line, `{{${name}}} nimmt keinen Text nach dem Marker.`);
      const ids = parseList(attrText, line, errors, `{{${name}}}`);
      if (ids.length === 0) fail(errors, line, `{{${name}}} braucht mindestens eine Faden-ID.`);
      for (const id of ids) {
        if (!isThreadId(id)) fail(errors, line, `„${id}“ ist keine Faden-ID (thread:…).`);
        else if (open.beat[name].includes(id)) fail(errors, line, `${name} „${id}“ ist doppelt.`);
        else open.beat[name].push(id);
      }
      return;
    }

    if (name === 'change') {
      if (rest.trim()) fail(errors, line, '{{change}} nimmt keinen Text nach dem Marker.');
      const attrs = parseAttrs(attrText, line, errors);
      checkKeys(attrs, ['key', 'value'], line, '{{change}}', errors);
      requireAttrs(attrs, ['key', 'value'], line, '{{change}}', errors);
      const key = attrs.key ?? '';
      if (!isChangeKey(key)) {
        fail(errors, line, `„${key}“ ist kein gültiger Change.`);
        return;
      }
      const value = typed(attrs.value);
      if (key.startsWith('fact:') || key.startsWith('knows:')) {
        if (typeof value !== 'boolean') fail(errors, line, `changes.${key}: true oder false erwarten.`);
      } else if (key.startsWith('trust.')) {
        if (typeof value !== 'number' || !Number.isFinite(value)) fail(errors, line, `changes.${key}: Zahl erwarten.`);
        const [, from, to] = key.split('.');
        if (cast && (!cast.has(from) || !cast.has(to))) fail(errors, line, `changes.${key}: Figur nicht in world.cast.`);
      } else if (key.startsWith('place:')) {
        if (!isText(value)) fail(errors, line, `changes.${key}: Ort erwarten.`);
        if (cast && !cast.has(key.slice(6))) fail(errors, line, `changes.${key}: Figur nicht in world.cast.`);
      }
      if (Object.prototype.hasOwnProperty.call(open.beat.changes, key)) {
        fail(errors, line, `changes.${key} ist doppelt.`);
      } else {
        open.beat.changes[key] = value;
      }
      return;
    }

    if (name === 'continuity') {
      if (rest.trim()) fail(errors, line, '{{continuity}} nimmt keinen Text nach dem Marker.');
      if (!singleton('continuity', line)) return;
      const attrs = parseAttrs(attrText, line, errors);
      const keys = ['time', 'place', 'weather'];
      checkKeys(attrs, keys, line, '{{continuity}}', errors);
      requireAttrs(attrs, keys, line, '{{continuity}}', errors);
      for (const key of keys) {
        if (!Object.prototype.hasOwnProperty.call(attrs, key)) continue;
        const value = attrs[key] === 'null' ? null : attrs[key];
        if (!isNullableText(value)) fail(errors, line, `continuity.${key}: Text oder null erwarten.`);
        else open.beat.continuity[key] = value;
      }
      return;
    }

    if (name === 'emotion') {
      if (rest.trim()) fail(errors, line, '{{emotion}} nimmt keinen Text nach dem Marker.');
      if (!singleton('emotion', line)) return;
      const attrs = parseAttrs(attrText, line, errors);
      const keys = ['from', 'to', 'intensity'];
      checkKeys(attrs, keys, line, '{{emotion}}', errors);
      requireAttrs(attrs, keys, line, '{{emotion}}', errors);
      for (const key of ['from', 'to']) {
        if (!Object.prototype.hasOwnProperty.call(attrs, key)) continue;
        const value = attrs[key] === 'null' ? null : attrs[key];
        if (!isNullableText(value)) fail(errors, line, `emotion.${key}: Text oder null erwarten.`);
        else open.beat.emotion[key] = value;
      }
      if (Object.prototype.hasOwnProperty.call(attrs, 'intensity')) {
        const value = attrs.intensity === 'null' ? null : Number(attrs.intensity);
        if (value !== null && !(Number.isInteger(value) && value >= 1 && value <= 5)) {
          fail(errors, line, `emotion.intensity: ganze Zahl 1-5 oder null erwarten.`);
        } else {
          open.beat.emotion.intensity = value;
        }
      }
      return;
    }

    if (name === 'line') {
      const text = rest.trim();
      if (!text) fail(errors, line, '{{line}} braucht Text nach dem Marker.');
      const attrs = parseAttrs(attrText, line, errors);
      checkKeys(attrs, ['who', 'g'], line, '{{line}}', errors);
      requireAttrs(attrs, ['who', 'g'], line, '{{line}}', errors);
      const g = Number(attrs.g);
      if (!isG(g)) fail(errors, line, `{{line}}: g „${attrs.g}“ ist keine ganze Zahl 1-6.`);
      if (cast && !cast.has(attrs.who)) fail(errors, line, `{{line}}: who „${attrs.who}“ ist keine Cast-ID.`);
      open.beat.dialogue.push({ who: attrs.who ?? '', text, g });
      return;
    }

    if (name === 'caption' || name === 'sfx') {
      const text = rest.trim();
      if (!text) fail(errors, line, `{{${name}}} braucht Text nach dem Marker.`);
      open.beat[name].push(text);
      return;
    }

    if (name === 'wall') {
      if (rest.trim()) fail(errors, line, '{{wall}} nimmt keinen Text nach dem Marker.');
      const attrs = parseAttrs(attrText, line, errors);
      checkKeys(attrs, ['kind', 'ref', 'style', 'g'], line, '{{wall}}', errors);
      requireAttrs(attrs, ['kind', 'style', 'g'], line, '{{wall}}', errors);
      if (!WALL_KINDS.includes(attrs.kind)) fail(errors, line, `wall.kind „${attrs.kind}“ ist unbekannt.`);
      if (!WALL_STYLES.includes(attrs.style)) fail(errors, line, `wall.style „${attrs.style}“ ist unbekannt.`);
      const g = Number(attrs.g);
      if (!isG(g)) fail(errors, line, `{{wall}}: g „${attrs.g}“ ist keine ganze Zahl 1-6.`);
      if (attrs.ref !== undefined && !isText(attrs.ref)) fail(errors, line, 'wall.ref: Text fehlt.');
      const entry = attrs.ref === undefined
        ? { kind: attrs.kind ?? '', style: attrs.style ?? '', g }
        : { kind: attrs.kind ?? '', ref: attrs.ref, style: attrs.style ?? '', g };
      open.beat.wall.push(entry);
      return;
    }

    if (name === 'state') {
      if (rest.trim()) fail(errors, line, '{{state}} nimmt keinen Text nach dem Marker.');
      const attrs = parseAttrs(attrText, line, errors);
      checkKeys(attrs, ['character', 'axis', 'from', 'to', 'reason'], line, '{{state}}', errors);
      requireAttrs(attrs, ['character', 'axis', 'from', 'to'], line, '{{state}}', errors);
      if (cast && !cast.has(attrs.character)) fail(errors, line, `state.character „${attrs.character}“ ist keine Cast-ID.`);
      if (!STATE_AXES.includes(attrs.axis)) fail(errors, line, `state.axis „${attrs.axis}“ ist unbekannt.`);
      if (!isText(attrs.from)) fail(errors, line, 'state.from: Text fehlt.');
      if (!isText(attrs.to)) fail(errors, line, 'state.to: Text fehlt.');
      if (attrs.reason !== undefined && !isText(attrs.reason)) fail(errors, line, 'state.reason: Text fehlt.');
      const entry = {
        character: attrs.character ?? '',
        axis: attrs.axis ?? '',
        from: attrs.from ?? '',
        to: attrs.to ?? '',
      };
      if (attrs.reason !== undefined) entry.reason = attrs.reason;
      open.beat.state.push(entry);
      return;
    }

    if (name === 'expression') {
      if (rest.trim()) fail(errors, line, '{{expression}} nimmt keinen Text nach dem Marker.');
      const attrs = parseAttrs(attrText, line, errors);
      checkKeys(attrs, ['character', 'from', 'to'], line, '{{expression}}', errors);
      requireAttrs(attrs, ['character', 'from', 'to'], line, '{{expression}}', errors);
      if (cast && !cast.has(attrs.character)) {
        fail(errors, line, `expression.character „${attrs.character}“ ist keine Cast-ID.`);
      }
      if (!isText(attrs.from)) fail(errors, line, 'expression.from: Text fehlt.');
      if (!isText(attrs.to)) fail(errors, line, 'expression.to: Text fehlt.');
      open.beat.expression.push({
        character: attrs.character ?? '',
        from: attrs.from ?? '',
        to: attrs.to ?? '',
      });
      return;
    }

    if (name === 'note') {
      const text = rest.trim();
      if (!text) fail(errors, line, '{{note}} braucht Text nach dem Marker.');
      if (open.beat.note !== undefined) fail(errors, line, '{{note}} ist doppelt.');
      else open.beat.note = text;
    }
  });

  if (open) fail(errors, open.line, `Beat ${open.beat.id} ist nicht mit {{/beat}} geschlossen.`);

  const index = new Map();
  beats.forEach((beat, position) => {
    if (!index.has(beat.id)) index.set(beat.id, position);
  });
  beats.forEach((beat, position) => {
    const line = beatLine.get(beat.id) ?? 1;
    for (const id of beat.because) {
      if (!index.has(id)) fail(errors, line, `because „${id}“ existiert nicht.`);
      else if (index.get(id) >= position) fail(errors, line, `because „${id}“ liegt nicht vor ${beat.id}.`);
    }
  });

  return { ok: errors.length === 0, errors, beats };
}
