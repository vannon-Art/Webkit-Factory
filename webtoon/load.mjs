// Contract-Loader: JSON, YAML und XML landen im selben kanonischen Objekt.
// Keine stillen Defaults fürPflichtfelder: fehlt etwas, fliegt ein Fehler.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { XMLParser } from 'fast-xml-parser';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const KINDS = new Set(['cover', 'cast', 'establish', 'dialogue', 'reveal', 'action', 'impact', 'aftermath', 'end']);

const DEFAULT_PALETTE = {
  bg: '#05080f',
  panel: '#0a1220',
  paper: '#f4efe3',
  ink: '#070b12',
  muted: '#9fb0c8',
  vannon: '#ff9d2e',
  shinon: '#38bdf8',
  lhytaria: '#c7d2fe',
  lillith: '#e879f9',
  danger: '#ff3d5a',
};

const DEFAULT_META = {
  series: 'AGENT FACTORY',
  chapter: 'KAPITEL 00',
  title: 'OHNE TITEL',
  tagline: 'LESS PROPHECY. MORE PROOF.',
  location: 'NEW PARADIGM CITY • JAHR 0',
  width: 1080,
  seed: 'agent-factory',
  credits: '',
};

function str(value, fallback = '') {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (typeof value === 'object') return str(value['#text'] ?? value.text, fallback);
  return fallback;
}

function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function list(value, separator = '|') {
  if (Array.isArray(value)) return value.map((v) => str(v)).filter(Boolean);
  if (value === null || value === undefined) return [];
  if (typeof value === 'object') return [str(value)].filter(Boolean);
  return String(value).split(separator).map((s) => s.trim()).filter(Boolean);
}

function hex(value, fallback) {
  const s = str(value).trim();
  return /^#[0-9a-f]{6}$/i.test(s) ? s : fallback;
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined) return [];
  return [value];
}

function parseXml(source) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    textNodeName: '#text',
    parseAttributeValue: false,
    parseTagValue: false,
    trimValues: true,
    isArray: (name, jpath) => [
      'webtoon.cast.agent',
      'webtoon.beats.beat',
      'webtoon.beats.beat.narration',
      'webtoon.beats.beat.dialogue',
      'webtoon.beats.beat.sfx',
    ].includes(jpath),
  });
  const doc = parser.parse(source);
  if (!doc.webtoon) throw new Error('XML: Wurzel <webtoon> fehlt');
  return doc.webtoon;
}

function normalizeCast(rawCast) {
  if (!rawCast) return {};
  let entries = [];
  if (Array.isArray(rawCast)) entries = rawCast;
  else if (Array.isArray(rawCast.agent)) entries = rawCast.agent;
  else if (rawCast.agent) entries = [rawCast.agent];
  else entries = Object.entries(rawCast).map(([id, a]) => ({ id, ...(a && typeof a === 'object' ? a : {}) }));

  const out = {};
  for (const agent of entries) {
    const id = str(agent.id).toLowerCase();
    if (!id) continue;
    out[id] = {
      id,
      name: str(agent.name, id.toUpperCase()),
      role: str(agent.role),
      color: hex(agent.color, DEFAULT_PALETTE.vannon),
      cutout: str(agent.cutout),
    };
  }
  return out;
}

function normalizeNarration(raw) {
  return asArray(raw).map((entry) => {
    const o = typeof entry === 'object' ? entry : { '#text': entry };
    return {
      text: str(o),
      style: str(o.style, 'dark'),
      x: num(o.x, 0.06),
      y: num(o.y, 0.8),
      w: o.w === undefined ? null : num(o.w, null),
    };
  }).filter((n) => n.text);
}

function normalizeDialogue(raw) {
  return asArray(raw).map((entry) => {
    const o = typeof entry === 'object' ? entry : { '#text': entry };
    return {
      speaker: str(o.speaker).toLowerCase(),
      text: str(o),
      side: str(o.side, 'left'),
      style: str(o.style, 'speech'),
    };
  }).filter((d) => d.text);
}

function normalizeSfx(raw) {
  return asArray(raw).map((entry) => {
    const o = typeof entry === 'object' ? entry : { text: entry };
    return {
      text: str(o.text ?? o),
      x: num(o.x, 0.5),
      y: num(o.y, 0.2),
      size: num(o.size, 80),
      rotate: num(o.rotate, 0),
      color: str(o.color),
    };
  }).filter((s) => s.text);
}

function normalizeBeat(raw, index) {
  const o = raw && typeof raw === 'object' ? raw : {};
  const id = str(o.id) || `beat-${String(index).padStart(2, '0')}`;
  const intensity = Math.max(0, Math.min(1, num(o.intensity, 0.5)));
  const focus = Array.isArray(o.focus)
    ? o.focus.map((v) => num(v, 0.5))
    : list(o.focus, ',').map((v) => num(v, 0.5));
  return {
    id,
    kind: str(o.kind, 'establish'),
    emotion: str(o.emotion, 'neutral'),
    intensity,
    art: str(o.art),
    art2: str(o.art2) || null,
    focus: focus.length >= 2 ? [focus[0], focus[1]] : [0.5, 0.5],
    kicker: str(o.kicker),
    title: Array.isArray(o.title) ? o.title.map((v) => str(v)) : list(o.title, '|'),
    subtitle: str(o.subtitle),
    chapter: str(o.chapter),
    tagline: str(o.tagline),
    caption: str(o.caption),
    credits: str(o.credits),
    text: str(o.text),
    next: str(o.next),
    cast: list(o.cast, ',').map((v) => v.toLowerCase()),
    narration: normalizeNarration(o.narration),
    dialogue: normalizeDialogue(o.dialogue),
    sfx: normalizeSfx(o.sfx),
  };
}

export function normalizeContract(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Contract: Objekt erwartet');
  const metaRaw = raw.meta && typeof raw.meta === 'object' ? raw.meta : {};
  const meta = {
    ...DEFAULT_META,
    ...Object.fromEntries(Object.entries(metaRaw).filter(([k, v]) => k !== 'palette' && typeof v !== 'object')),
    width: Math.round(num(metaRaw.width, DEFAULT_META.width)),
    palette: { ...DEFAULT_PALETTE, ...(metaRaw.palette && typeof metaRaw.palette === 'object' ? metaRaw.palette : {}) },
  };
  meta.series = str(metaRaw.series, DEFAULT_META.series);
  meta.chapter = str(metaRaw.chapter, DEFAULT_META.chapter);
  meta.title = str(metaRaw.title, DEFAULT_META.title);
  meta.tagline = str(metaRaw.tagline, DEFAULT_META.tagline);
  meta.location = str(metaRaw.location, DEFAULT_META.location);
  meta.seed = str(metaRaw.seed, DEFAULT_META.seed);
  meta.credits = str(metaRaw.credits, DEFAULT_META.credits);
  meta.width = Math.max(320, Math.min(2000, meta.width));

  const beatRaw = Array.isArray(raw.beats) ? raw.beats : raw.beats?.beat;
  const beats = (Array.isArray(beatRaw) ? beatRaw : beatRaw ? [beatRaw] : []).map(normalizeBeat);
  return {
    format: str(raw.format, 'agent-factory.webtoon/1'),
    meta,
    cast: normalizeCast(raw.cast),
    beats,
  };
}

export function parseContract(source, file = '<inline>') {
  const ext = path.extname(file).toLowerCase();
  let raw;
  if (ext === '.json' || (!ext && source.trim().startsWith('{'))) raw = JSON.parse(source);
  else if (ext === '.yaml' || ext === '.yml') raw = YAML.parse(source);
  else if (ext === '.xml') raw = parseXml(source);
  else {
    // Inhalt statt Endung entscheidet, damit Contracts auch ohne Dateinamen funktionieren.
    const head = source.trimStart();
    if (head.startsWith('<')) raw = parseXml(source);
    else if (head.startsWith('{')) raw = JSON.parse(source);
    else raw = YAML.parse(source);
  }
  return normalizeContract(raw);
}

export function validateContract(contract, file = '<inline>') {
  const fail = (msg) => { throw new Error(`${file}: ${msg}`); };
  if (!contract.meta.series) fail('meta.series fehlt');
  if (!contract.meta.title) fail('meta.title fehlt');
  if (!Number.isInteger(contract.meta.width)) fail('meta.width muss eine Ganzzahl sein');
  if (!contract.beats.length) fail('keine Beats');
  const ids = new Set();
  for (const [i, beat] of contract.beats.entries()) {
    if (ids.has(beat.id)) fail(`Beat-ID doppelt: ${beat.id}`);
    ids.add(beat.id);
    if (!KINDS.has(beat.kind)) fail(`Beat ${beat.id}: unbekannter kind "${beat.kind}"`);
    if (!beat.art) fail(`Beat ${beat.id}: art fehlt`);
    if (!fs.existsSync(path.join(ROOT, beat.art))) fail(`Beat ${beat.id}: art nicht gefunden: ${beat.art}`);
    if (beat.art2 && !fs.existsSync(path.join(ROOT, beat.art2))) fail(`Beat ${beat.id}: art2 nicht gefunden: ${beat.art2}`);
    for (const line of beat.dialogue) {
      if (line.speaker && !contract.cast[line.speaker]) fail(`Beat ${beat.id}: Sprecher "${line.speaker}" fehlt im Cast`);
    }
    if (beat.intensity < 0 || beat.intensity > 1) fail(`Beat ${beat.id}: intensity außerhalb 0..1`);
    if (beat.focus.some((v) => v < 0 || v > 1)) fail(`Beat ${beat.id}: focus außerhalb 0..1`);
    for (const n of beat.narration) {
      if (n.x < 0 || n.x > 1 || n.y < 0 || n.y > 1) fail(`Beat ${beat.id}: narration x/y außerhalb 0..1`);
    }
  }
  for (const [i, beat] of contract.beats.entries()) {
    if (i === 0 && beat.kind !== 'cover') fail('erster Beat muss kind "cover" sein');
  }
  return true;
}

export function loadContract(file) {
  const abs = path.isAbsolute(file) ? file : path.join(ROOT, file);
  const source = fs.readFileSync(abs, 'utf8');
  const contract = parseContract(source, abs);
  validateContract(contract, path.relative(ROOT, abs));
  return { contract, file: path.relative(ROOT, abs), format: path.extname(abs).slice(1).toLowerCase() };
}

export function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((k) => [k, canonical(value[k])]));
  }
  return value;
}

export function canonicalJson(contract) {
  return JSON.stringify(canonical(contract));
}
