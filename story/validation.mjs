// Small shared validators. Story and registry use the same rules for objects,
// text, unknown fields and required fields. No schema library, no dependency.

export const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
export const isStringArray = (value) => Array.isArray(value) && value.every((item) => typeof item === 'string');
export const isText = (value) => typeof value === 'string' && value.trim().length > 0;
export const isNullableText = (value) => value === null || isText(value);
export const isG = (value) => Number.isInteger(value) && value >= 1 && value <= 6;

export function rejectUnknown(object, allowed, where, errors) {
  for (const key of Object.keys(object)) {
    if (!allowed.has(key)) errors.push(`${where}.${key}: unbekanntes Feld.`);
  }
}

export function requireKeys(object, keys, where, errors) {
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(object, key)) errors.push(`${where}.${key}: Pflichtfeld fehlt.`);
  }
}
