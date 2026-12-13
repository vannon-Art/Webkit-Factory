// One place, one id.
//
// A place is not a plate, a scene and a room that happen to fit together. It is
// exactly one id, and that id carries every role of the place: the kit scene,
// the master plate, the room plate, the opening, the props, the masks, the
// states and the views. `story/backgrounds/places.json` holds these ids.
//
// There is no default place. An id the registry does not know throws
// `PlaceUnknownError`; a place that lacks a role you asked for throws
// `PlaceIncompleteError`. A wrong background must never be drawn silently.
//
// The old story spellings (`city-normal`, `door`, `lobby`, `apartment`) live in
// `story/backgrounds/locations.json` as an alias table with an end date. They
// are a translation, not a key: the key is always the place id.
import fs from 'node:fs';

export const PLACES_FORMAT = 'agent-factory.places/1';
export const ALIAS_FORMAT = 'agent-factory.place-aliases/1';
export const PLACES_FILE = new URL('./backgrounds/places.json', import.meta.url);
export const ALIASES_FILE = new URL('./backgrounds/locations.json', import.meta.url);

// Every role a place can carry. `scene` is the kit scene id; the others are
// store ids. A missing role is reported in `missingRoles`.
export const PLACE_ROLES = Object.freeze([
  'scene', 'master', 'room', 'opening', 'props', 'masks', 'states', 'views',
]);

// What the page recipe needs: a scene to name. The recipe does not draw a store
// plate, so a store role is reported, not required. The page gate asks for more.
export const RECIPE_ROLES = Object.freeze(['scene']);

export class PlaceUnknownError extends Error {
  constructor(id, reason) {
    super(`Unbekannter Ort „${id ?? 'null'}“: ${reason}`);
    this.name = 'PlaceUnknownError';
    this.code = 'PLACE_UNKNOWN';
    this.id = typeof id === 'string' ? id : null;
  }
}

export class PlaceIncompleteError extends Error {
  constructor(id, missing) {
    super(`Ort „${id}“ ist unvollständig: ${missing.join(', ')} fehlt`);
    this.name = 'PlaceIncompleteError';
    this.code = 'PLACE_INCOMPLETE';
    this.id = id;
    this.missing = [...missing];
  }
}

const cache = new Map();

function readJson(file, label) {
  const key = String(file);
  if (cache.has(key)) return cache.get(key);
  let doc;
  try {
    doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${label}: ${error.message}`);
  }
  cache.set(key, doc);
  return doc;
}

export function loadPlaces(file = PLACES_FILE) {
  const doc = readJson(file, 'Orts-Registry ist kein JSON');
  if (doc?.format !== PLACES_FORMAT) throw new Error(`Orts-Registry: format ${doc?.format} != ${PLACES_FORMAT}`);
  if (!doc.places || typeof doc.places !== 'object' || Array.isArray(doc.places)) throw new Error('Orts-Registry: keine places');
  return doc;
}

export function placeIds() {
  return Object.keys(loadPlaces().places).sort();
}

export function loadAliases(file = ALIASES_FILE) {
  const doc = readJson(file, 'Orts-Aliase sind kein JSON');
  if (doc?.format !== ALIAS_FORMAT) throw new Error(`Orts-Aliase: format ${doc?.format} != ${ALIAS_FORMAT}`);
  if (!doc.aliases || typeof doc.aliases !== 'object' || Array.isArray(doc.aliases)) throw new Error('Orts-Aliase: keine aliases');
  return doc.aliases;
}

/** The place name a beat names, or null. `location` wins over `place`. */
export function placeNameOf(beat) {
  const continuity = beat?.continuity ?? {};
  if (typeof continuity.location === 'string' && continuity.location) return continuity.location;
  if (typeof continuity.place === 'string' && continuity.place) return continuity.place;
  return null;
}

/**
 * Translate a story spelling to a place id. An alias is a translation, so an
 * unknown spelling comes back unchanged and fails in `resolvePlace`.
 */
export function placeIdFor(name) {
  if (typeof name !== 'string' || !name) {
    throw new PlaceUnknownError(name, 'der Beat nennt keinen Ort (continuity.location oder continuity.place)');
  }
  const aliases = loadAliases();
  return Object.prototype.hasOwnProperty.call(aliases, name) ? aliases[name] : name;
}

const filled = (value) => {
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === 'object') return Object.keys(value).length > 0;
  return typeof value === 'string' && value.length > 0;
};

/**
 * Resolve one place id. No fallback, no default, no neighbouring place.
 * @returns {object} the place entry plus `missingRoles`
 * @throws {PlaceUnknownError} the id is empty or not in the registry
 * @throws {PlaceIncompleteError} a role in `require` is empty
 */
export function resolvePlace(id, { require = RECIPE_ROLES, places = loadPlaces() } = {}) {
  if (typeof id !== 'string' || !id) {
    throw new PlaceUnknownError(id, 'der Beat nennt keinen Ort (continuity.location oder continuity.place)');
  }
  const place = places.places[id];
  if (!place) {
    throw new PlaceUnknownError(id, `die Registry kennt: ${Object.keys(places.places).sort().join(', ')}`);
  }
  const missingRoles = PLACE_ROLES.filter((role) => !filled(place[role]));
  const missing = require.filter((role) => missingRoles.includes(role));
  if (missing.length) throw new PlaceIncompleteError(id, missing);
  return { ...place, id, missingRoles };
}

/** Resolve a story spelling straight to a place. */
export function resolvePlaceName(name, options) {
  return resolvePlace(placeIdFor(name), options);
}
