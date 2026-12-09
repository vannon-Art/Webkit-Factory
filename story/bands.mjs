// Sweet-spot bands: the target range for each section of the chapter. A band
// has two axes. `g` is the beat weight 1-6; `density` is the pace density
// low/mid/high. A beat outside its section's band is a soft finding: taste,
// not causality.
//
// A null `g` is unmeasured, never zero. It is counted in the coverage, not
// judged against the band. The live chapter declares no weight yet, so its
// weight bands are open, not passed.
//
// The sections must cover the chapter in reading order: every beat in exactly
// one band. A gap or an overlap is a schema error, not a finding, because a
// missing definition is not a matter of taste.

import { isObject, rejectUnknown, requireKeys } from './validation.mjs';

export const BANDS_FORMAT = 'agent-factory.story-bands/1';

// The ordered density scale. Every pace maps onto one of these three names.
export const DENSITY_LEVELS = ['low', 'mid', 'high'];

// Three beats of the same density in a row are pacing debt. A rest or a peak
// inside the run pays it off. The band check uses the same scale.
export const DENSITY = {
  establishing: 'low',
  transition: 'low',
  rest: 'low',
  interaction: 'mid',
  reaction: 'mid',
  action: 'high',
  peak: 'high',
};

const SECTION_ID = /^section:[a-z0-9][a-z0-9-]*$/;
const BANDS_KEYS = new Set(['format', 'note', 'sections']);
const SECTION_KEYS = new Set(['id', 'title', 'from', 'to', 'g', 'density', 'note']);

function validateG(section, at, errors) {
  const range = section.g;
  if (!Array.isArray(range) || range.length !== 2 || !range.every(Number.isInteger)) {
    errors.push(`${at}.g: [min, max] mit ganzen Zahlen erwarten.`);
    return;
  }
  const [min, max] = range;
  if (min < 1 || max > 6) {
    errors.push(`${at}.g: ganze Zahlen 1-6 erwarten.`);
    return;
  }
  if (min > max) errors.push(`${at}.g: min ${min} liegt über max ${max}.`);
}

function validateDensity(section, at, errors) {
  const range = section.density;
  if (!Array.isArray(range) || range.length !== 2 || !range.every((level) => DENSITY_LEVELS.includes(level))) {
    errors.push(`${at}.density: [min, max] aus ${DENSITY_LEVELS.join(', ')} erwarten.`);
    return;
  }
  const [min, max] = range;
  if (DENSITY_LEVELS.indexOf(min) > DENSITY_LEVELS.indexOf(max)) {
    errors.push(`${at}.density: ${min} liegt über ${max}.`);
  }
}

// `beatOrder` is the beat ID list in reading order, not a set: a band is a
// range in the chapter, and "B07 before B03" must be an error.
export function validateBands(bands, beatOrder, errors) {
  if (!isObject(bands)) {
    errors.push('bands: Objekt fehlt.');
    return;
  }
  rejectUnknown(bands, BANDS_KEYS, 'bands', errors);
  if (bands.format !== BANDS_FORMAT) errors.push(`bands.format: erwartet ${BANDS_FORMAT}.`);
  if (bands.note !== undefined && typeof bands.note !== 'string') errors.push('bands.note: Text fehlt.');
  if (!Array.isArray(bands.sections) || bands.sections.length === 0) {
    errors.push('bands.sections: nicht-leere Liste fehlt.');
    return;
  }

  const order = new Map(beatOrder.map((id, index) => [id, index]));
  const owner = new Array(beatOrder.length).fill(null);
  const ids = new Set();
  let previousStart = -1;

  bands.sections.forEach((section, position) => {
    const at = `bands.sections[${position}]`;
    if (!isObject(section)) {
      errors.push(`${at}: Objekt fehlt.`);
      return;
    }
    rejectUnknown(section, SECTION_KEYS, at, errors);
    requireKeys(section, ['id', 'title', 'from', 'to', 'g', 'density'], at, errors);
    if (!SECTION_ID.test(section.id ?? '')) errors.push(`${at}.id: „${section.id}“ ist keine Abschnitts-ID.`);
    if (ids.has(section.id)) errors.push(`${at}.id: ${section.id} ist doppelt.`);
    ids.add(section.id);
    if (typeof section.title !== 'string' || section.title.trim().length < 4) errors.push(`${at}.title: Titel fehlt.`);
    if (section.note !== undefined && typeof section.note !== 'string') errors.push(`${at}.note: Text fehlt.`);

    validateG(section, at, errors);
    validateDensity(section, at, errors);

    const start = order.get(section.from);
    const end = order.get(section.to);
    if (start === undefined) errors.push(`${at}.from: Beat „${section.from}“ existiert nicht.`);
    if (end === undefined) errors.push(`${at}.to: Beat „${section.to}“ existiert nicht.`);
    if (start === undefined || end === undefined) return;
    if (start > end) {
      errors.push(`${at}: „${section.from}“ liegt nach „${section.to}“.`);
      return;
    }
    if (start <= previousStart) errors.push(`${at}: die Bänder müssen in Lesereihenfolge stehen.`);
    previousStart = start;
    for (let index = start; index <= end; index += 1) {
      if (owner[index]) {
        errors.push(`bands.sections: „${beatOrder[index]}“ liegt in zwei Bändern.`);
        continue;
      }
      owner[index] = section.id;
    }
  });

  owner.forEach((sectionId, index) => {
    if (!sectionId) errors.push(`bands.sections: „${beatOrder[index]}“ liegt in keinem Band.`);
  });
}

function bandFinding(code, beat, section, value, range) {
  const axis = code === 'band-weight' ? 'Gewicht' : 'Dichte';
  return {
    id: `${code}:${beat.id}`,
    code,
    severity: 'soft',
    urgency: 2,
    weight: 25,
    subject: beat.id,
    beats: [beat.id],
    pages: beat.pages ?? [],
    title: `${axis} außerhalb des Sweet Spots: ${beat.id}`,
    why: `${beat.id} liegt mit ${value} außerhalb von ${range} in „${section.title}“.`,
    action: code === 'band-weight'
      ? 'Das Gewicht ändern, den Beat in einen anderen Abschnitt verschieben, oder das Band mit Grund anpassen.'
      : 'Den Pace ändern, den Beat in einen anderen Abschnitt verschieben, oder das Band mit Grund anpassen.',
  };
}

export function bandIssues(beats, bands) {
  const coverage = { beats: beats.length, measured: 0, unknown: 0, outside: 0 };
  if (!bands || !Array.isArray(bands.sections)) return { sections: [], findings: [], coverage };

  const index = new Map(beats.map((beat, position) => [beat.id, position]));
  const sections = [];
  const findings = [];

  for (const section of bands.sections) {
    const start = index.get(section.from);
    const end = index.get(section.to);
    const members = start === undefined || end === undefined ? [] : beats.slice(start, end + 1);
    const [gMin, gMax] = section.g;
    const densityMin = DENSITY_LEVELS.indexOf(section.density[0]);
    const densityMax = DENSITY_LEVELS.indexOf(section.density[1]);
    let measured = 0;
    let unknown = 0;
    let outside = 0;

    for (const beat of members) {
      const level = DENSITY[beat.pace];
      const levelIndex = DENSITY_LEVELS.indexOf(level);
      if (levelIndex < densityMin || levelIndex > densityMax) {
        outside += 1;
        coverage.outside += 1;
        findings.push(bandFinding(
          'band-density', beat, section, `Dichte ${level}`, `${section.density[0]} bis ${section.density[1]}`,
        ));
      }

      // A missing weight is missing data. It must not read as 0 and must not
      // read as "inside the band".
      if (beat.g === null || beat.g === undefined) {
        unknown += 1;
        coverage.unknown += 1;
        continue;
      }
      measured += 1;
      coverage.measured += 1;
      if (beat.g < gMin || beat.g > gMax) {
        outside += 1;
        coverage.outside += 1;
        findings.push(bandFinding('band-weight', beat, section, `Gewicht ${beat.g}`, `${gMin} bis ${gMax}`));
      }
    }

    sections.push({
      id: section.id,
      title: section.title,
      from: section.from,
      to: section.to,
      beats: members.map((beat) => beat.id),
      g: section.g,
      density: section.density,
      measured,
      unknown,
      outside,
    });
  }

  return { sections, findings, coverage };
}
