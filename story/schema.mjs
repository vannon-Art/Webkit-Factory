// Schema and loader for the story layer. The story layer sits above the page
// storyboard: a beat is an intention, not a page. Nothing here renders and
// nothing here calls a model. The same data always gives the same report.
//
// Files:
//   story/world.json    who knows what, who is where, how the trust stands
//   story/threads.json  the ledger of open questions, promises and guns
//   story/beats.json    the causal chain, in reading order
//   story/ideas.json    parked ideas with a price tag
//   story/allow.json    accepted taste debt (never logic debt)
//   story/bands.json    the sweet-spot range for each chapter section
//   story/contract.json the chapter's size, thread decisions and exit state

import fs from 'node:fs';
import path from 'node:path';

import { BANDS_FORMAT, DENSITY, validateBands } from './bands.mjs';
import { CONTRACT_FORMAT, validateContract } from './contract.mjs';
import { FACT, KNOWS, THREAD, isRequirement, isThreadId } from './keys.mjs';
import { REGISTRY_FORMAT, validateRegistry } from './registry.mjs';
import {
  DATE, isG, isNullableText, isObject, isStringArray, isText, rejectUnknown, requireKeys,
} from './validation.mjs';

export const STORY_FORMAT = 'agent-factory.story/1';
export const WORLD_FORMAT = 'agent-factory.story-world/1';
export const BEATS_FORMAT = 'agent-factory.story-beats/1';
export const BEATS_FORMAT_V2 = 'agent-factory.story-beats/2';
export const THREADS_FORMAT = 'agent-factory.story-threads/1';
export const IDEAS_FORMAT = 'agent-factory.story-ideas/1';
export const ALLOW_FORMAT = 'agent-factory.story-allow/1';
export const REPORT_FORMAT = 'agent-factory.story-report/2';
export { BANDS_FORMAT, CONTRACT_FORMAT, DENSITY, REGISTRY_FORMAT, isRequirement, isThreadId };

// The pacing vocabulary already used by the intro storyboard.
export const PACES = ['establishing', 'interaction', 'reaction', 'action', 'peak', 'rest', 'transition'];
// What a beat does for the story. A decision can sit on a peak.
export const KINDS = ['setup', 'interaction', 'decision', 'reaction', 'reveal', 'rest', 'transition'];
export const BEAT_STATUSES = ['rendered', 'drafted', 'planned'];
export const IDEA_STATUSES = ['parked', 'promoted', 'rejected'];
export const THREAD_KINDS = ['question', 'promise', 'gun'];
export const IDEA_MODES = ['insert', 'rewrite'];
export const WALL_KINDS = ['meta', 'fourth-wall'];
export const WALL_STYLES = ['eye-contact', 'bubble-over-border', 'torn-page'];
export const STATE_AXES = ['outfit', 'eyes'];

const KEBAB = /^[a-z0-9][a-z0-9-]*$/;
const TRUST = /^trust\.[a-z]+\.[a-z]+$/;
const PLACE = /^place:[a-z]+$/;
const IDEA = /^idea:[a-z0-9][a-z0-9-]*$/;
const BEAT_ID = /^B\d{2,3}$/;
const V2_BEAT_KEYS = new Set([
  'id', 'kind', 'pace', 'pov', 'status', 'title', 'pages', 'requires', 'because',
  'opens', 'closes', 'changes', 'note', 'characters', 'continuity', 'emotion',
  'payloadStatus', 'g', 'dialogue', 'caption', 'sfx', 'wall', 'state', 'expression',
]);
const V2_REQUIRED_KEYS = [
  'payloadStatus', 'characters', 'continuity', 'emotion', 'g', 'dialogue', 'caption', 'sfx', 'wall', 'state', 'expression',
];
const V2_CONTINUITY_KEYS = new Set(['time', 'place', 'weather']);
const V2_EMOTION_KEYS = new Set(['from', 'to', 'intensity']);
const V2_DIALOGUE_KEYS = new Set(['who', 'text', 'g']);
const V2_WALL_KEYS = new Set(['kind', 'ref', 'style', 'g']);
const V2_STATE_KEYS = new Set(['character', 'axis', 'from', 'to', 'reason']);
const V2_EXPRESSION_KEYS = new Set(['character', 'from', 'to']);

export const isChangeKey = (value) => typeof value === 'string' && (FACT.test(value) || KNOWS.test(value) || TRUST.test(value) || PLACE.test(value));

// A v1 beat is still a valid beat. The report normalizes it to the v2 shape and
// marks missing values as null/empty; it never invents a weight, emotion or line.
export function normalizeBeat(beat, format = BEATS_FORMAT) {
  if (format === BEATS_FORMAT_V2) return beat;
  return {
    ...beat,
    payloadStatus: 'partial',
    characters: [beat.pov],
    continuity: { time: null, place: null, weather: null },
    emotion: { from: null, to: null, intensity: null },
    g: null,
    dialogue: [],
    caption: [],
    sfx: [],
    wall: [],
    state: [],
    expression: [],
  };
}

function readJson(file) {
  if (!fs.existsSync(file)) throw new Error(`Story-Datei fehlt: ${path.relative(process.cwd(), file)}`);
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${path.basename(file)} ist kein gültiges JSON: ${error.message}`);
  }
}

export function loadStory(root = path.resolve(import.meta.dirname, '..')) {
  const dir = path.join(root, 'story');
  const world = readJson(path.join(dir, 'world.json'));
  const beats = readJson(path.join(dir, 'beats.json'));
  const threads = readJson(path.join(dir, 'threads.json'));
  const ideas = readJson(path.join(dir, 'ideas.json'));
  const allowFile = path.join(dir, 'allow.json');
  const allow = fs.existsSync(allowFile) ? readJson(allowFile) : null;
  const registryFile = path.join(dir, 'registry.json');
  const registry = fs.existsSync(registryFile) ? readJson(registryFile) : null;
  // The live chapter needs its bands and its contract. A pure fixture is
  // validated in memory, so it can leave them out; the report then says null.
  const bands = readJson(path.join(dir, 'bands.json'));
  const contract = readJson(path.join(dir, 'contract.json'));

  return {
    format: STORY_FORMAT,
    chapter: beats.chapter ?? null,
    asOf: beats.asOf ?? null,
    beatFormat: beats.format,
    formats: {
      world: world.format,
      beats: beats.format,
      threads: threads.format,
      ideas: ideas.format,
      registry: registry?.format ?? null,
      bands: bands.format,
      contract: contract.format,
    },
    world,
    beats: beats.beats,
    threads: threads.threads,
    ideas: ideas.ideas,
    allow,
    registry,
    bands,
    contract,
  };
}

function validateWorld(world, errors) {
  if (world.format !== WORLD_FORMAT) errors.push(`world.format: erwartet ${WORLD_FORMAT}.`);
  if (typeof world.at !== 'string' || !world.at.trim()) errors.push('world.at: Zeitangabe fehlt.');
  if (!isStringArray(world.cast) || world.cast.length === 0) errors.push('world.cast: Liste der Figuren fehlt.');
  const cast = new Set(isStringArray(world.cast) ? world.cast : []);
  for (const name of cast) if (!KEBAB.test(name)) errors.push(`world.cast: „${name}“ ist kein gültiger Name.`);

  if (!Array.isArray(world.facts)) errors.push('world.facts: Liste fehlt.');
  const facts = new Set();
  for (const entry of Array.isArray(world.facts) ? world.facts : []) {
    const id = typeof entry === 'string' ? entry : entry?.id;
    if (!FACT.test(id ?? '')) {
      errors.push(`world.facts: „${JSON.stringify(entry)}“ ist kein Fakt.`);
      continue;
    }
    if (facts.has(id)) errors.push(`world.facts: ${id} ist doppelt.`);
    facts.add(id);
    if (isObject(entry) && entry.note !== undefined && typeof entry.note !== 'string') errors.push(`world.facts.${id}.note: kein Text.`);
  }

  if (!isObject(world.knowledge)) errors.push('world.knowledge: Objekt fehlt.');
  for (const [who, list] of Object.entries(world.knowledge ?? {})) {
    if (!cast.has(who)) errors.push(`world.knowledge: „${who}“ ist nicht in world.cast.`);
    if (!isStringArray(list)) {
      errors.push(`world.knowledge.${who}: Liste fehlt.`);
      continue;
    }
    for (const fact of list) if (!KEBAB.test(fact)) errors.push(`world.knowledge.${who}: „${fact}“ ist kein Faktname.`);
  }

  if (!isObject(world.relations)) errors.push('world.relations: Objekt fehlt.');
  for (const [key, value] of Object.entries(world.relations ?? {})) {
    if (!TRUST.test(key)) errors.push(`world.relations: „${key}“ ist keine Beziehung.`);
    else {
      const [, from, to] = key.split('.');
      if (!cast.has(from) || !cast.has(to)) errors.push(`world.relations.${key}: Figur nicht in world.cast.`);
    }
    if (!Number.isFinite(value)) errors.push(`world.relations.${key}: Zahl fehlt.`);
  }

  if (!isObject(world.places)) errors.push('world.places: Objekt fehlt.');
  for (const [who, place] of Object.entries(world.places ?? {})) {
    if (!cast.has(who)) errors.push(`world.places: „${who}“ ist nicht in world.cast.`);
    if (typeof place !== 'string' || !place) errors.push(`world.places.${who}: Ort fehlt.`);
  }
}

function validateThreads(threads, errors) {
  const ids = new Set();
  for (const thread of threads) {
    if (!isObject(thread)) {
      errors.push('threads: Eintrag ist kein Objekt.');
      continue;
    }
    if (!THREAD.test(thread.id ?? '')) errors.push(`threads.id: „${thread.id}“ ist keine Faden-ID.`);
    if (ids.has(thread.id)) errors.push(`threads: ${thread.id} ist doppelt.`);
    ids.add(thread.id);
    if (!THREAD_KINDS.includes(thread.kind)) errors.push(`threads.${thread.id}.kind: erwartet ${THREAD_KINDS.join(', ')}.`);
    if (!Number.isInteger(thread.weight) || thread.weight < 1 || thread.weight > 5) errors.push(`threads.${thread.id}.weight: ganze Zahl 1-5 fehlt.`);
    if (typeof thread.question !== 'string' || thread.question.trim().length < 8) errors.push(`threads.${thread.id}.question: Frage fehlt.`);
  }
  return ids;
}

function validateChanges(beat, cast, errors) {
  if (!isObject(beat.changes)) {
    errors.push(`beats.${beat.id}.changes: Objekt fehlt.`);
    return;
  }
  for (const [key, value] of Object.entries(beat.changes)) {
    if (!isChangeKey(key)) {
      errors.push(`beats.${beat.id}.changes: „${key}“ ist kein gültiger Change.`);
      continue;
    }
    if (FACT.test(key) || KNOWS.test(key)) {
      if (typeof value !== 'boolean') errors.push(`beats.${beat.id}.changes.${key}: true oder false erwartet.`);
    } else if (TRUST.test(key)) {
      if (!Number.isFinite(value)) errors.push(`beats.${beat.id}.changes.${key}: Zahl erwartet.`);
      const [, from, to] = key.split('.');
      if (!cast.has(from) || !cast.has(to)) errors.push(`beats.${beat.id}.changes.${key}: Figur nicht in world.cast.`);
    } else if (PLACE.test(key)) {
      if (typeof value !== 'string' || !value) errors.push(`beats.${beat.id}.changes.${key}: Ort erwartet.`);
      if (!cast.has(key.slice(6))) errors.push(`beats.${beat.id}.changes.${key}: Figur nicht in world.cast.`);
    }
  }
}

function validateBeatPayload(beat, cast, errors) {
  const where = `beats.${beat.id}`;
  requireKeys(beat, V2_REQUIRED_KEYS, where, errors);
  if (!['complete', 'partial'].includes(beat.payloadStatus)) {
    errors.push(`${where}.payloadStatus: erwartet complete oder partial.`);
  }
  const complete = beat.payloadStatus === 'complete';

  const beatCast = new Set();
  if (!Array.isArray(beat.characters)) {
    errors.push(`${where}.characters: Liste der Figuren fehlt.`);
  } else {
    if (beat.characters.length === 0) errors.push(`${where}.characters: mindestens eine Figur erwarten.`);
    for (const id of beat.characters) {
      if (typeof id !== 'string' || !cast.has(id)) errors.push(`${where}.characters: „${id}“ ist keine Cast-ID in world.cast.`);
      if (beatCast.has(id)) errors.push(`${where}.characters: ${id} ist doppelt.`);
      beatCast.add(id);
    }
    if (!beatCast.has(beat.pov)) errors.push(`${where}.characters: pov ${beat.pov} fehlt in der Figurenliste.`);
  }

  if (!isObject(beat.continuity)) {
    errors.push(`${where}.continuity: Objekt fehlt.`);
  } else {
    rejectUnknown(beat.continuity, V2_CONTINUITY_KEYS, `${where}.continuity`, errors);
    requireKeys(beat.continuity, [...V2_CONTINUITY_KEYS], `${where}.continuity`, errors);
    for (const key of V2_CONTINUITY_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(beat.continuity, key)) continue;
      const valid = complete ? isText(beat.continuity[key]) : isNullableText(beat.continuity[key]);
      if (!valid) errors.push(`${where}.continuity.${key}: ${complete ? 'Text' : 'Text oder null'} erwarten.`);
    }
  }

  if (!isObject(beat.emotion)) {
    errors.push(`${where}.emotion: Objekt fehlt.`);
  } else {
    rejectUnknown(beat.emotion, V2_EMOTION_KEYS, `${where}.emotion`, errors);
    requireKeys(beat.emotion, [...V2_EMOTION_KEYS], `${where}.emotion`, errors);
    for (const key of ['from', 'to']) {
      if (!Object.prototype.hasOwnProperty.call(beat.emotion, key)) continue;
      const valid = complete ? isText(beat.emotion[key]) : isNullableText(beat.emotion[key]);
      if (!valid) errors.push(`${where}.emotion.${key}: ${complete ? 'Text' : 'Text oder null'} erwarten.`);
    }
    if (Object.prototype.hasOwnProperty.call(beat.emotion, 'intensity')) {
      const valid = complete
        ? Number.isInteger(beat.emotion.intensity) && beat.emotion.intensity >= 1 && beat.emotion.intensity <= 5
        : beat.emotion.intensity === null || (Number.isInteger(beat.emotion.intensity) && beat.emotion.intensity >= 1 && beat.emotion.intensity <= 5);
      if (!valid) errors.push(`${where}.emotion.intensity: ${complete ? 'ganze Zahl 1-5' : 'ganze Zahl 1-5 oder null'} erwarten.`);
    }
  }

  if (!(beat.g === null || isG(beat.g))) errors.push(`${where}.g: ganze Zahl 1-6 oder null erwarten.`);
  if (complete && !isG(beat.g)) errors.push(`${where}.g: complete braucht eine ganze Zahl 1-6.`);

  if (!Array.isArray(beat.dialogue)) {
    errors.push(`${where}.dialogue: Liste fehlt.`);
  } else {
    beat.dialogue.forEach((line, index) => {
      const lineWhere = `${where}.dialogue[${index}]`;
      if (!isObject(line)) {
        errors.push(`${lineWhere}: Objekt fehlt.`);
        return;
      }
      rejectUnknown(line, V2_DIALOGUE_KEYS, lineWhere, errors);
      requireKeys(line, [...V2_DIALOGUE_KEYS], lineWhere, errors);
      if (!cast.has(line.who) || !beatCast.has(line.who)) errors.push(`${lineWhere}.who: „${line.who}“ fehlt in characters.`);
      if (!isText(line.text)) errors.push(`${lineWhere}.text: Text fehlt.`);
      if (!isG(line.g)) errors.push(`${lineWhere}.g: ganze Zahl 1-6 fehlt.`);
    });
  }

  for (const key of ['caption', 'sfx']) {
    if (!isStringArray(beat[key]) || !beat[key].every(isText)) {
      errors.push(`${where}.${key}: Liste nicht-leerer Texte fehlt.`);
    }
  }

  if (!Array.isArray(beat.wall)) {
    errors.push(`${where}.wall: Liste fehlt.`);
  } else {
    beat.wall.forEach((marker, index) => {
      const markerWhere = `${where}.wall[${index}]`;
      if (!isObject(marker)) {
        errors.push(`${markerWhere}: Objekt fehlt.`);
        return;
      }
      rejectUnknown(marker, V2_WALL_KEYS, markerWhere, errors);
      requireKeys(marker, ['kind', 'style', 'g'], markerWhere, errors);
      if (!WALL_KINDS.includes(marker.kind)) errors.push(`${markerWhere}.kind: erwartet ${WALL_KINDS.join(', ')}.`);
      if (!WALL_STYLES.includes(marker.style)) errors.push(`${markerWhere}.style: erwartet ${WALL_STYLES.join(', ')}.`);
      if (marker.ref !== undefined && !isText(marker.ref)) errors.push(`${markerWhere}.ref: Text fehlt.`);
      if (!isG(marker.g)) errors.push(`${markerWhere}.g: ganze Zahl 1-6 fehlt.`);
    });
  }

  if (!Array.isArray(beat.state)) {
    errors.push(`${where}.state: Liste fehlt.`);
  } else {
    beat.state.forEach((change, index) => {
      const changeWhere = `${where}.state[${index}]`;
      if (!isObject(change)) {
        errors.push(`${changeWhere}: Objekt fehlt.`);
        return;
      }
      rejectUnknown(change, V2_STATE_KEYS, changeWhere, errors);
      requireKeys(change, ['character', 'axis', 'from', 'to'], changeWhere, errors);
      if (!cast.has(change.character) || !beatCast.has(change.character)) errors.push(`${changeWhere}.character: „${change.character}“ fehlt in characters.`);
      if (!STATE_AXES.includes(change.axis)) errors.push(`${changeWhere}.axis: erwartet ${STATE_AXES.join(', ')}.`);
      if (!isText(change.from)) errors.push(`${changeWhere}.from: Text fehlt.`);
      if (!isText(change.to)) errors.push(`${changeWhere}.to: Text fehlt.`);
      if (change.reason !== undefined && !isText(change.reason)) errors.push(`${changeWhere}.reason: Text fehlt.`);
    });
  }

  if (!Array.isArray(beat.expression)) {
    errors.push(`${where}.expression: Liste fehlt.`);
  } else {
    beat.expression.forEach((change, index) => {
      const changeWhere = `${where}.expression[${index}]`;
      if (!isObject(change)) {
        errors.push(`${changeWhere}: Objekt fehlt.`);
        return;
      }
      rejectUnknown(change, V2_EXPRESSION_KEYS, changeWhere, errors);
      requireKeys(change, [...V2_EXPRESSION_KEYS], changeWhere, errors);
      if (!cast.has(change.character) || !beatCast.has(change.character)) errors.push(`${changeWhere}.character: „${change.character}“ fehlt in characters.`);
      if (!isText(change.from)) errors.push(`${changeWhere}.from: Text fehlt.`);
      if (!isText(change.to)) errors.push(`${changeWhere}.to: Text fehlt.`);
    });
  }
}

function validateBeats(beats, threadIds, cast, errors, strict = false) {
  const index = new Map();
  const opened = new Map();
  let position = 0;

  for (const beat of beats) {
    if (!isObject(beat)) {
      errors.push('beats: Eintrag ist kein Objekt.');
      continue;
    }
    const id = beat.id;
    if (strict) rejectUnknown(beat, V2_BEAT_KEYS, `beats.${id}`, errors);
    if (!BEAT_ID.test(id ?? '')) errors.push(`beats.id: „${id}“ ist keine Beat-ID.`);
    if (index.has(id)) errors.push(`beats: ${id} ist doppelt.`);
    index.set(id, position);
    position += 1;

    if (!KINDS.includes(beat.kind)) errors.push(`beats.${id}.kind: erwartet ${KINDS.join(', ')}.`);
    if (!PACES.includes(beat.pace)) errors.push(`beats.${id}.pace: erwartet ${PACES.join(', ')}.`);
    if (!BEAT_STATUSES.includes(beat.status)) errors.push(`beats.${id}.status: erwartet ${BEAT_STATUSES.join(', ')}.`);
    if (!cast.has(beat.pov)) errors.push(`beats.${id}.pov: „${beat.pov}“ ist nicht in world.cast.`);
    if (typeof beat.title !== 'string' || beat.title.trim().length < 4) errors.push(`beats.${id}.title: Titel fehlt.`);

    if (!isStringArray(beat.pages) || beat.pages.length === 0) errors.push(`beats.${id}.pages: mindestens eine Seite erwarten.`);
    else if (new Set(beat.pages).size !== beat.pages.length) errors.push(`beats.${id}.pages: eine Seite ist doppelt.`);

    for (const field of ['requires', 'because', 'opens', 'closes']) {
      if (!isStringArray(beat[field] ?? [])) errors.push(`beats.${id}.${field}: Liste fehlt.`);
    }
    for (const requirement of beat.requires ?? []) {
      if (!isRequirement(requirement)) errors.push(`beats.${id}.requires: „${requirement}“ ist keine Voraussetzung.`);
    }
    for (const thread of [...(beat.opens ?? []), ...(beat.closes ?? [])]) {
      if (!threadIds.has(thread)) errors.push(`beats.${id}: Faden „${thread}“ fehlt in threads.json.`);
    }
    for (const thread of beat.opens ?? []) {
      if (opened.has(thread)) errors.push(`beats.${id}.opens: ${thread} wird schon in ${opened.get(thread)} geöffnet.`);
      opened.set(thread, id);
    }
    validateChanges(beat, cast, errors);
    if (strict) validateBeatPayload(beat, cast, errors);
  }

  // Second pass: a forward reference must read as "too late", not as "missing".
  for (const beat of beats) {
    if (!isObject(beat)) continue;
    for (const motivation of beat.because ?? []) {
      if (!index.has(motivation)) errors.push(`beats.${beat.id}.because: Beat „${motivation}“ existiert nicht.`);
      else if (index.get(motivation) >= index.get(beat.id)) errors.push(`beats.${beat.id}.because: „${motivation}“ liegt nicht davor.`);
    }
  }

  for (const thread of threadIds) {
    if (!opened.has(thread)) errors.push(`threads: ${thread} wird von keinem Beat geöffnet.`);
  }
  return index;
}

function validateIdeas(ideas, threadIds, beatIndex, errors) {
  const ids = new Set();
  for (const idea of ideas) {
    if (!isObject(idea)) {
      errors.push('ideas: Eintrag ist kein Objekt.');
      continue;
    }
    if (!IDEA.test(idea.id ?? '')) errors.push(`ideas.id: „${idea.id}“ ist keine Ideen-ID.`);
    if (ids.has(idea.id)) errors.push(`ideas: ${idea.id} ist doppelt.`);
    ids.add(idea.id);
    if (!IDEA_STATUSES.includes(idea.status)) errors.push(`ideas.${idea.id}.status: erwartet ${IDEA_STATUSES.join(', ')}.`);
    if (!IDEA_MODES.includes(idea.mode)) errors.push(`ideas.${idea.id}.mode: erwartet ${IDEA_MODES.join(', ')}.`);
    if (typeof idea.title !== 'string' || idea.title.trim().length < 4) errors.push(`ideas.${idea.id}.title: Titel fehlt.`);
    if (typeof idea.claim !== 'string' || idea.claim.trim().length < 8) errors.push(`ideas.${idea.id}.claim: Behauptung fehlt.`);
    if (!beatIndex.has(idea.before)) errors.push(`ideas.${idea.id}.before: Beat „${idea.before}“ existiert nicht.`);
    if (!Number.isInteger(idea.value) || idea.value < 1 || idea.value > 5) errors.push(`ideas.${idea.id}.value: ganze Zahl 1-5 fehlt.`);
    for (const field of ['requires', 'provides', 'breaks', 'closes']) {
      if (!isStringArray(idea[field] ?? [])) errors.push(`ideas.${idea.id}.${field}: Liste fehlt.`);
    }
    for (const requirement of idea.requires ?? []) {
      if (!isRequirement(requirement)) errors.push(`ideas.${idea.id}.requires: „${requirement}“ ist keine Voraussetzung.`);
    }
    for (const provision of idea.provides ?? []) {
      if (!isRequirement(provision)) errors.push(`ideas.${idea.id}.provides: „${provision}“ ist keine Wirkung.`);
    }
    for (const broken of idea.breaks ?? []) {
      if (!FACT.test(broken)) errors.push(`ideas.${idea.id}.breaks: „${broken}“ ist kein Fakt.`);
    }
    for (const thread of idea.closes ?? []) {
      if (!threadIds.has(thread)) errors.push(`ideas.${idea.id}.closes: Faden „${thread}“ fehlt in threads.json.`);
    }
  }
}

function validateAllow(allow, errors) {
  if (!isObject(allow)) {
    errors.push('allow: Objekt oder null erwarten.');
    return;
  }
  if (allow.format !== ALLOW_FORMAT) errors.push(`allow.format: erwartet ${ALLOW_FORMAT}.`);
  if (!Number.isInteger(allow.maxAccepted) || allow.maxAccepted < 0) errors.push('allow.maxAccepted: ganze Zahl fehlt.');
  if (!Array.isArray(allow.accepted)) {
    errors.push('allow.accepted: Liste fehlt.');
    return;
  }
  if (Number.isInteger(allow.maxAccepted) && allow.accepted.length > allow.maxAccepted) {
    errors.push(`allow.accepted: ${allow.accepted.length} Einträge über maxAccepted ${allow.maxAccepted}.`);
  }
  const seen = new Set();
  for (const entry of allow.accepted) {
    if (!isObject(entry)) {
      errors.push('allow.accepted: Eintrag ist kein Objekt.');
      continue;
    }
    if (typeof entry.id !== 'string' || !entry.id.includes(':')) errors.push('allow.accepted.id: Finding-ID fehlt.');
    if (seen.has(entry.id)) errors.push(`allow.accepted: ${entry.id} ist doppelt.`);
    seen.add(entry.id);
    if (typeof entry.reason !== 'string' || entry.reason.trim().length < 12) errors.push(`allow.accepted.${entry.id}.reason: Begründung fehlt.`);
    if (typeof entry.owner !== 'string' || !entry.owner) errors.push(`allow.accepted.${entry.id}.owner: Besitzer fehlt.`);
    if (!DATE.test(entry.expires ?? '') || Number.isNaN(Date.parse(entry.expires))) errors.push(`allow.accepted.${entry.id}.expires: Datum YYYY-MM-DD fehlt.`);
  }
}

export function validateStory(story) {
  const errors = [];
  const warnings = [];
  if (!isObject(story)) return { ok: false, errors: ['Story fehlt oder ist kein Objekt.'], warnings };

  if (story.format !== STORY_FORMAT) errors.push(`format: erwartet ${STORY_FORMAT}.`);
  const formats = isObject(story.formats) ? story.formats : {};
  const expected = { world: WORLD_FORMAT, threads: THREADS_FORMAT, ideas: IDEAS_FORMAT };
  for (const [key, value] of Object.entries(expected)) {
    if (formats[key] !== value) errors.push(`story.formats.${key}: erwartet ${value}.`);
  }
  if (![BEATS_FORMAT, BEATS_FORMAT_V2].includes(formats.beats)) {
    errors.push(`story.formats.beats: erwartet ${BEATS_FORMAT} oder ${BEATS_FORMAT_V2}.`);
  }
  if (story.asOf !== undefined) {
    if (typeof story.asOf !== 'string' || !DATE.test(story.asOf) || Number.isNaN(Date.parse(story.asOf))) {
      errors.push('story.asOf: Datum YYYY-MM-DD erwartet.');
    }
  } else if (formats.beats === BEATS_FORMAT_V2) {
    errors.push('story.asOf: die v2-Nutzlast braucht ein festes Datum.');
  }

  if (!isObject(story.world)) {
    errors.push('world: Objekt fehlt.');
    return { ok: false, errors, warnings };
  }
  validateWorld(story.world, errors);
  const cast = new Set(isStringArray(story.world.cast) ? story.world.cast : []);

  if (!Array.isArray(story.threads)) {
    errors.push('threads: Liste fehlt.');
    return { ok: false, errors, warnings };
  }
  const threadIds = validateThreads(story.threads, errors);

  if (!Array.isArray(story.beats) || story.beats.length === 0) {
    errors.push('beats: Liste fehlt oder ist leer.');
    return { ok: false, errors, warnings };
  }
  const beatIndex = validateBeats(story.beats, threadIds, cast, errors, formats.beats === BEATS_FORMAT_V2);

  if (!Array.isArray(story.ideas)) errors.push('ideas: Liste fehlt.');
  else validateIdeas(story.ideas, threadIds, beatIndex, errors);

  if (story.allow !== null && story.allow !== undefined) validateAllow(story.allow, errors);
  if (story.bands !== null && story.bands !== undefined) {
    const beatOrder = story.beats.filter((entry) => isObject(entry) && typeof entry.id === 'string').map((entry) => entry.id);
    validateBands(story.bands, beatOrder, errors);
  }
  if (story.contract !== null && story.contract !== undefined) {
    validateContract(story.contract, {
      chapter: story.chapter ?? null,
      threads: story.threads,
      beats: story.beats.filter(isObject),
    }, errors);
  }
  if (story.registry !== null && story.registry !== undefined) {
    const registry = validateRegistry(story.registry);
    errors.push(...registry.errors);
  } else if (formats.beats === BEATS_FORMAT_V2) {
    errors.push('story.registry: die v2-Nutzlast braucht die Entitäten-Registry.');
  }

  return { ok: errors.length === 0, errors, warnings };
}
