// Entity registry and rename ledger. The canon of a character is the chosen
// reference image, not the text in cast.json's referenceLock. Features are
// searchable tags, not a second identity lock. A rename is a registered event:
// chapter, reason and date are mandatory. An unregistered former name becomes a
// hard finding; it never passes as an unknown reference.

import { DATE, isObject, isStringArray, isText, rejectUnknown } from './validation.mjs';

export const REGISTRY_FORMAT = 'agent-factory.story-registry/1';

const KEBAB = /^[a-z0-9][a-z0-9-]*$/;
const RENAME_ID = /^rename:[a-z0-9][a-z0-9-]*$/;

function validatePronouns(value, where, errors) {
  if (value === null || value === undefined) return;
  if (isText(value)) return;
  if (isStringArray(value) && value.every(isText)) return;
  errors.push(`${where}: Pronomen als Text, Liste oder null erwarten.`);
}

function validateGender(value, where, errors) {
  if (value === null || value === undefined) return;
  if (isText(value)) return;
  errors.push(`${where}: Geschlecht als Text oder null erwarten.`);
}

export function validateRegistry(registry) {
  const errors = [];
  if (!isObject(registry)) return { ok: false, errors: ['registry: Objekt fehlt.'] };
  rejectUnknown(registry, new Set(['format', 'asOf', 'note', 'characters', 'renames']), 'registry', errors);
  if (registry.format !== REGISTRY_FORMAT) errors.push(`registry.format: erwartet ${REGISTRY_FORMAT}.`);
  if (!DATE.test(registry.asOf ?? '') || Number.isNaN(Date.parse(registry.asOf))) {
    errors.push('registry.asOf: Datum YYYY-MM-DD fehlt.');
  }
  if (!Array.isArray(registry.characters) || registry.characters.length === 0) {
    errors.push('registry.characters: nicht-leere Liste fehlt.');
    return { ok: false, errors };
  }

  const ids = new Set();
  const characters = new Map();
  for (const character of registry.characters) {
    if (!isObject(character)) {
      errors.push('registry.characters: Eintrag ist kein Objekt.');
      continue;
    }
    const where = `registry.characters.${character.id ?? '?'}`;
    rejectUnknown(
      character,
      new Set(['id', 'registeredName', 'name', 'canon', 'features', 'formerNames', 'pronouns', 'gender', 'perChapter']),
      where,
      errors,
    );
    if (!KEBAB.test(character.id ?? '')) errors.push(`${where}.id: gültige Cast-ID fehlt.`);
    if (ids.has(character.id)) errors.push(`${where}.id: ${character.id} ist doppelt.`);
    ids.add(character.id);
    if (!isText(character.registeredName)) errors.push(`${where}.registeredName: registrierter Name fehlt.`);
    if (!isText(character.name)) errors.push(`${where}.name: Name fehlt.`);
    if (!isText(character.canon)) errors.push(`${where}.canon: Pfad zum Kanon-Bild fehlt.`);
    if (!isStringArray(character.features) || character.features.length === 0) {
      errors.push(`${where}.features: nicht-leere Liste von Merkmalen fehlt.`);
    }
    if (!isStringArray(character.formerNames)) {
      errors.push(`${where}.formerNames: Liste fehlt.`);
    } else {
      if (new Set(character.formerNames).size !== character.formerNames.length) {
        errors.push(`${where}.formerNames: ein Name ist doppelt.`);
      }
      if (character.formerNames.includes(character.name)) {
        errors.push(`${where}.formerNames: der aktuelle Name steht auch in formerNames.`);
      }
      if (character.name !== character.registeredName && !character.formerNames.includes(character.registeredName)) {
        errors.push(`${where}.formerNames: ${character.registeredName} fehlt als registrierter Name.`);
      }
    }
    validatePronouns(character.pronouns, `${where}.pronouns`, errors);
    validateGender(character.gender, `${where}.gender`, errors);
    if (!isObject(character.perChapter)) {
      errors.push(`${where}.perChapter: Objekt fehlt.`);
    } else {
      for (const [chapter, value] of Object.entries(character.perChapter)) {
        if (!isText(chapter) || !isObject(value)) {
          errors.push(`${where}.perChapter.${chapter}: Kapitel-Objekt fehlt.`);
          continue;
        }
        rejectUnknown(value, new Set(['pronouns', 'gender']), `${where}.perChapter.${chapter}`, errors);
        validatePronouns(value.pronouns, `${where}.perChapter.${chapter}.pronouns`, errors);
        validateGender(value.gender, `${where}.perChapter.${chapter}.gender`, errors);
      }
    }
    characters.set(character.id, character);
  }

  if (!Array.isArray(registry.renames)) {
    errors.push('registry.renames: Liste fehlt.');
    return { ok: errors.length === 0, errors };
  }

  const renameIds = new Set();
  for (const rename of registry.renames) {
    if (!isObject(rename)) {
      errors.push('registry.renames: Eintrag ist kein Objekt.');
      continue;
    }
    const where = `registry.renames.${rename.id ?? '?'}`;
    rejectUnknown(rename, new Set(['id', 'character', 'from', 'to', 'chapter', 'reason', 'at']), where, errors);
    if (!RENAME_ID.test(rename.id ?? '')) errors.push(`${where}.id: Rename-ID fehlt.`);
    if (renameIds.has(rename.id)) errors.push(`${where}.id: ${rename.id} ist doppelt.`);
    renameIds.add(rename.id);
    const character = characters.get(rename.character);
    if (!character) {
      errors.push(`${where}.character: Cast-ID ${rename.character} fehlt in characters.`);
    } else {
      if (!Array.isArray(character.formerNames) || !character.formerNames.includes(rename.from)) {
        errors.push(`${where}.from: ${rename.from} steht nicht in formerNames von ${rename.character}.`);
      }
      if (rename.to !== character.name) {
        errors.push(`${where}.to: ${rename.to} ist nicht der aktuelle Name ${character.name}.`);
      }
    }
    if (!isText(rename.from)) errors.push(`${where}.from: früherer Name fehlt.`);
    if (!isText(rename.to)) errors.push(`${where}.to: neuer Name fehlt.`);
    if (!isText(rename.chapter)) errors.push(`${where}.chapter: Kapitel fehlt.`);
    if (!isText(rename.reason) || rename.reason.trim().length < 8) {
      errors.push(`${where}.reason: Begründung fehlt.`);
    }
    if (!DATE.test(rename.at ?? '') || Number.isNaN(Date.parse(rename.at))) {
      errors.push(`${where}.at: Datum YYYY-MM-DD fehlt.`);
    }
  }

  return { ok: errors.length === 0, errors };
}

export function matchCharacter(registry, { name = '', features = [] } = {}) {
  const wanted = String(name).trim().toLowerCase();
  if (wanted) {
    for (const character of registry.characters ?? []) {
      const names = [character.id, character.registeredName, character.name, ...(character.formerNames ?? [])];
      if (names.some((entry) => String(entry).toLowerCase() === wanted)) {
        return {
          id: character.id,
          score: 1,
          reason: character.name.toLowerCase() === wanted ? 'name' : 'former-name',
        };
      }
    }
  }

  const target = new Set((features ?? []).map(String));
  if (target.size === 0) return null;
  let best = null;
  for (const character of registry.characters ?? []) {
    const source = new Set(character.features ?? []);
    const intersection = [...target].filter((tag) => source.has(tag)).length;
    const union = new Set([...source, ...target]).size;
    const score = union > 0 ? intersection / union : 0;
    if (!best || score > best.score) best = { id: character.id, score, reason: 'features' };
  }
  return best && best.score >= 0.5 ? { ...best, score: Number(best.score.toFixed(4)) } : null;
}

// Findings are part of the report, not schema errors. A silent rename must
// surface as a hard finding and never disappear as a dead cast reference.
export function registryIssues(story) {
  const registry = story.registry;
  if (!registry) return [];
  const characters = new Map((registry.characters ?? []).map((character) => [character.id, character]));
  const findings = [];

  for (const id of story.world?.cast ?? []) {
    if (characters.has(id)) continue;
    findings.push({
      id: `registry-unknown-cast:${id}`,
      code: 'registry-unknown-cast',
      severity: 'hard',
      urgency: 5,
      weight: 110,
      subject: id,
      beats: [],
      pages: [],
      title: `Cast-ID nicht in der Registry: ${id}`,
      why: `world.cast nennt „${id}“, aber registry.json kennt diese ID nicht.`,
      action: 'Die Cast-ID in registry.json aufnehmen oder den Namen im Cast korrigieren. Ein stiller Rename ist kein toter Verweis.',
    });
  }

  for (const character of registry.characters ?? []) {
    const formerNames = character.formerNames ?? [];
    const changedNames = new Set(formerNames);
    if (character.registeredName && character.name !== character.registeredName) {
      changedNames.add(character.registeredName);
    }
    const missing = [...changedNames].filter(
      (from) => !(registry.renames ?? []).some(
        (rename) => rename.character === character.id && rename.from === from && rename.to === character.name,
      ),
    );
    if (missing.length === 0) continue;
    findings.push({
      id: `rename-unlogged:${character.id}`,
      code: 'rename-unlogged',
      severity: 'hard',
      urgency: 5,
      weight: 105,
      subject: character.id,
      beats: [],
      pages: [],
      title: `Rename nicht registriert: ${character.name}`,
      why: `${character.id} führt ${missing.join(', ')} als früheren Namen, aber das Rename-Ledger hat keinen Eintrag mit Kapitel und Grund.`,
      action: 'Einen Eintrag in registry.renames anlegen, oder formerNames bereinigen. Ein stiller Name ist keine Identität.',
    });
  }

  for (const rename of registry.renames ?? []) {
    if (characters.has(rename.character)) continue;
    findings.push({
      id: `rename-dangling:${rename.id}`,
      code: 'rename-dangling',
      severity: 'hard',
      urgency: 5,
      weight: 105,
      subject: rename.character,
      beats: [],
      pages: [],
      title: `Rename zeigt auf keine Figur: ${rename.id}`,
      why: `Das Rename-Ledger nennt ${rename.character}, aber die Registry hat diese Figur nicht.`,
      action: 'Den Character im Ledger korrigieren oder die Figur in registry.json aufnehmen.',
    });
  }

  return findings;
}
