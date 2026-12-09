// Deterministic story evaluator. No model, no taste, no random seed: the same
// beats always produce the same findings. The engine answers one question:
// "Was braucht die Story jetzt?" It ranks the answer, it does not decide.
//
// Hard rules are causality: a missing prerequisite, an orphan beat, a decision
// without a motive, an effect that no later beat picks up. Soft rules are taste:
// a thread that stays open too long, three beats of the same density. Soft
// findings can be accepted in story/allow.json with a reason, an owner and an
// expiry. Hard findings cannot.

import { BEATS_FORMAT_V2, DENSITY, REPORT_FORMAT, isRequirement, normalizeBeat } from './schema.mjs';
import { bandIssues } from './bands.mjs';
import { registryIssues } from './registry.mjs';

export const RULE_DEFAULTS = {
  maxThreadAge: 5,
  maxThreadAgePages: 10,
  tensionFloor: 6,
  pacingRun: 3,
};

const unique = (list) => [...new Set(list)];
const compareId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const short = (list, max = 4) => (list.length <= max ? list.join(', ') : `${list.slice(0, max).join(', ')} +${list.length - max}`);

function factOf(entry) {
  return typeof entry === 'string' ? entry : entry?.id;
}

function splitKnowledge(key) {
  const [, who, ...rest] = key.split(':');
  return { who, fact: rest.join(':') };
}

export function initialState(world) {
  return {
    facts: new Set((world.facts ?? []).map(factOf).filter(Boolean)),
    knowledge: Object.fromEntries(
      Object.entries(world.knowledge ?? {}).map(([who, list]) => [who, new Set(list ?? [])]),
    ),
    relations: { ...(world.relations ?? {}) },
    places: { ...(world.places ?? {}) },
  };
}

function applyChanges(state, changes = {}) {
  for (const [key, value] of Object.entries(changes)) {
    if (key.startsWith('fact:')) {
      if (value) state.facts.add(key);
      else state.facts.delete(key);
    } else if (key.startsWith('knows:')) {
      const { who, fact } = splitKnowledge(key);
      state.knowledge[who] ??= new Set();
      if (value) state.knowledge[who].add(fact);
      else state.knowledge[who].delete(fact);
    } else if (key.startsWith('trust.')) {
      state.relations[key] = Math.round(((state.relations[key] ?? 0) + value) * 100) / 100;
    } else if (key.startsWith('place:')) {
      state.places[key.slice(6)] = value;
    }
  }
}

export function hasRequirement(state, requirement) {
  if (requirement.startsWith('fact:')) return state.facts.has(requirement);
  if (requirement.startsWith('knows:')) {
    const { who, fact } = splitKnowledge(requirement);
    return state.knowledge[who]?.has(fact) ?? false;
  }
  return false;
}

function producerMap(story) {
  const map = new Map();
  const add = (subject, beat, index) => {
    if (!map.has(subject)) map.set(subject, []);
    map.get(subject).push({ beat, index });
  };
  const world = story.world ?? {};
  for (const entry of world.facts ?? []) add(factOf(entry), null, -1);
  for (const [who, list] of Object.entries(world.knowledge ?? {})) {
    for (const fact of list ?? []) add(`knows:${who}:${fact}`, null, -1);
  }
  story.beats.forEach((beat, index) => {
    for (const [key, value] of Object.entries(beat.changes ?? {})) {
      if (value === true && isRequirement(key)) add(key, beat.id, index);
    }
  });
  for (const list of map.values()) list.sort((a, b) => a.index - b.index);
  return map;
}

const whoLabel = (who) => who.charAt(0).toUpperCase() + who.slice(1);

function requirementLabel(requirement) {
  if (requirement.startsWith('knows:')) {
    const { who, fact } = splitKnowledge(requirement);
    return `Wissen: ${whoLabel(who)} kennt „${fact}“`;
  }
  return `Fakt „${requirement.slice(5)}“`;
}

function requirementAction(requirement, beforeBeat) {
  if (requirement.startsWith('knows:')) {
    const { who, fact } = splitKnowledge(requirement);
    return `Ein Beat vor ${beforeBeat} muss zeigen, wie ${whoLabel(who)} „${fact}“ erfährt.`;
  }
  return `Ein Beat vor ${beforeBeat} muss ${requirement} herstellen.`;
}

function pageAgeOf(beats, startIndex, endIndex) {
  return unique(beats.slice(startIndex + 1, endIndex + 1).flatMap((beat) => beat.pages ?? [])).length;
}

function threadAge(beats, openedIndex, closedIndex) {
  const endIndex = closedIndex ?? beats.length - 1;
  return {
    age: Math.max(0, endIndex - openedIndex),
    pageAge: pageAgeOf(beats, openedIndex, endIndex),
  };
}

function evaluateThreads(story, lifecycles, options) {
  const findings = [];
  const ledger = story.threads.map((thread) => {
    const life = lifecycles.get(thread.id) ?? {};
    const closed = Boolean(life.closedBy);
    const { age, pageAge } = life.openedBy
      ? threadAge(story.beats, life.openedIndex, closed ? life.closedIndex : undefined)
      : { age: 0, pageAge: 0 };
    return {
      id: thread.id,
      kind: thread.kind,
      weight: thread.weight,
      question: thread.question,
      openedBy: life.openedBy ?? null,
      openedPage: life.openedBy ? story.beats[life.openedIndex]?.pages?.[0] ?? null : null,
      closedBy: life.closedBy ?? null,
      open: !closed,
      age,
      pageAge,
      debt: thread.weight * age,
    };
  });

  const open = ledger.filter((thread) => thread.open);
  const maxDebt = Math.max(0, ...open.map((thread) => thread.debt));

  for (const thread of open) {
    if (!thread.openedBy) continue;
    const byAge = thread.age > options.maxThreadAge || thread.pageAge > options.maxThreadAgePages;
    const byDebt = thread.debt === maxDebt && thread.debt >= options.tensionFloor;
    if (!byAge && !byDebt) continue;
    const reasons = [];
    if (thread.age > options.maxThreadAge) reasons.push(`${thread.age} Beats offen (Grenze ${options.maxThreadAge})`);
    if (thread.pageAge > options.maxThreadAgePages) reasons.push(`${thread.pageAge} Seiten offen (Grenze ${options.maxThreadAgePages})`);
    if (byDebt && !byAge) reasons.push(`höchste Schuld im Ledger`);
    findings.push({
      id: `thread-overdue:${thread.id}`,
      code: 'thread-overdue',
      severity: 'soft',
      urgency: 3,
      weight: 40 + thread.debt,
      subject: thread.id,
      beats: thread.openedBy ? [thread.openedBy] : [],
      pages: thread.openedPage ? [thread.openedPage] : [],
      title: `Faden zu lange offen: ${thread.question}`,
      why: `Seit ${thread.openedBy ?? '?'} ${reasons.join(', ')}, Gewicht ${thread.weight}, Schuld ${thread.debt}.`,
      action: 'Ein Beat muss den Faden schließen oder ihn neu anheizen. Ein neuer Fakt allein zahlt die Schuld nicht.',
    });
  }
  return { ledger, findings };
}

function evaluatePacing(story, options) {
  const findings = [];
  const beats = story.beats;
  let start = 0;
  for (let index = 1; index <= beats.length; index += 1) {
    const same = index < beats.length && DENSITY[beats[index].pace] === DENSITY[beats[start].pace];
    if (same) continue;
    const run = beats.slice(start, index);
    const paid = run.some((beat) => beat.pace === 'rest' || beat.pace === 'peak');
    if (run.length >= options.pacingRun && !paid) {
      const density = DENSITY[run[0].pace];
      findings.push({
        id: `pacing-debt:${run[0].id}`,
        code: 'pacing-debt',
        severity: 'soft',
        urgency: 2,
        weight: 30 + run.length,
        subject: density,
        beats: run.map((beat) => beat.id),
        pages: unique(run.flatMap((beat) => beat.pages ?? [])),
        title: `Pacing-Schuld: ${run.length} × ${density} hintereinander`,
        why: `${short(run.map((beat) => beat.id))} liegen alle auf Dichte ${density}, ohne rest oder peak.`,
        action: 'Einen der Beats auf rest oder peak setzen, oder einen Beat dazwischen einfügen.',
      });
    }
    start = index;
  }
  return findings;
}

function evaluateDangling(story) {
  const findings = [];
  const beats = story.beats;
  for (let index = 0; index < beats.length - 1; index += 1) {
    const beat = beats[index];
    for (const [key, value] of Object.entries(beat.changes ?? {})) {
      if (value !== true || !isRequirement(key)) continue;
      const usedLater = beats.slice(index + 1).some((later) => {
        if ((later.requires ?? []).includes(key)) return true;
        return Object.prototype.hasOwnProperty.call(later.changes ?? {}, key);
      });
      if (usedLater) continue;
      findings.push({
        id: `effect-dangling:${key}`,
        code: 'effect-dangling',
        severity: 'soft',
        urgency: 1,
        weight: 20,
        subject: key,
        beats: [beat.id],
        pages: beat.pages ?? [],
        title: `Wirkung ohne Folge: ${key}`,
        why: `${beat.id} setzt ${key}, aber kein späterer Beat braucht oder ändert es.`,
        action: 'Einen Folgebeat auf den Change zeigen lassen, oder den Change streichen.',
      });
    }
  }
  return findings;
}

function evaluateIdeas(story, findings, ledger) {
  const producers = producerMap(story);
  const beatIndex = new Map(story.beats.map((beat, index) => [beat.id, index]));
  const providers = new Map();
  for (const idea of story.ideas) {
    for (const provision of idea.provides ?? []) providers.set(provision, idea);
  }

  return story.ideas.map((idea) => {
    const beforeIndex = beatIndex.get(idea.before) ?? 0;
    const missing = [];
    for (const requirement of idea.requires ?? []) {
      const list = producers.get(requirement) ?? [];
      if (list.length === 0) {
        const provider = providers.get(requirement);
        if (provider && provider.id === idea.id) {
          missing.push({ requirement, reason: 'self' });
        } else if (provider) {
          missing.push({ requirement, needsIdea: provider.id, ideaStatus: provider.status });
        } else {
          missing.push({ requirement, reason: 'never-produced' });
        }
      } else if (list[0].index >= beforeIndex) {
        missing.push({ requirement, lateBeat: list[0].beat, lateIndex: list[0].index });
      }
    }

    const placement = idea.mode === 'insert'
      ? {
        mode: 'insert',
        before: idea.before,
        beats: story.beats.length - beforeIndex,
        pages: unique(story.beats.slice(beforeIndex).flatMap((beat) => beat.pages ?? [])),
      }
      : {
        mode: 'rewrite',
        before: idea.before,
        beats: 0,
        pages: unique(story.beats[beforeIndex]?.pages ?? []),
      };

    const conflicts = [];
    for (const broken of idea.breaks ?? []) {
      const beaten = story.beats
        .filter((beat, index) => index >= beforeIndex && (beat.requires ?? []).includes(broken))
        .map((beat) => beat.id);
      const ideas = story.ideas
        .filter((other) => other.id !== idea.id && (other.requires ?? []).includes(broken))
        .map((other) => other.id);
      if (beaten.length || ideas.length) conflicts.push({ fact: broken, beats: beaten, ideas });
    }

    const unblocks = [];
    for (const provision of idea.provides ?? []) {
      const finding = findings.find(
        (entry) => entry.severity === 'hard' && entry.code === 'requirement-unmet' && entry.subject === provision,
      );
      if (!finding) continue;
      // An idea placed after a consumer cannot fix that consumer. Price tag
      // and benefit must describe the same placement.
      const reachable = finding.beats.filter((id) => (beatIndex.get(id) ?? -1) >= beforeIndex);
      if (reachable.length) unblocks.push({ provides: provision, beats: reachable });
    }

    const closes = (idea.closes ?? []).map((id) => {
      const thread = ledger.find((entry) => entry.id === id);
      return { id, question: thread?.question ?? '', debt: thread?.debt ?? 0, open: thread?.open ?? false };
    });

    const status = missing.length > 0 ? 'blocked' : conflicts.length > 0 ? 'conflict' : 'ready';
    return {
      id: idea.id,
      title: idea.title,
      claim: idea.claim,
      parked: idea.status,
      value: idea.value,
      status,
      missing,
      placement,
      conflicts,
      unblocks,
      closes,
      note: idea.note,
    };
  });
}

function applyAllow(findings, allow, today) {
  const accepted = [];
  const stale = [];
  const errors = [];
  if (!allow) return { accepted, stale, errors };
  if (!today) {
    errors.push('Akzeptanz braucht ein festes asOf. Kein stiller Sprung auf das Systemdatum.');
    return { accepted, stale, errors };
  }
  const entries = allow.accepted ?? [];
  if (Number.isInteger(allow.maxAccepted) && entries.length > allow.maxAccepted) {
    errors.push(`Akzeptanz: ${entries.length} Einträge über maxAccepted ${allow.maxAccepted}.`);
    return { accepted, stale, errors };
  }
  const byId = new Map(findings.map((finding) => [finding.id, finding]));
  for (const entry of entries) {
    const finding = byId.get(entry.id);
    if (!finding) {
      stale.push(entry.id);
      errors.push(`Akzeptanz ${entry.id}: kein Finding mehr. Eintrag entfernen.`);
      continue;
    }
    if (finding.severity !== 'soft') {
      errors.push(`Akzeptanz ${entry.id}: harte Findings sind nicht akzeptierbar.`);
      continue;
    }
    if (entry.expires < today) {
      errors.push(`Akzeptanz ${entry.id}: abgelaufen am ${entry.expires}.`);
      continue;
    }
    accepted.push(entry);
  }
  return { accepted, stale, errors };
}

export function evaluateStory(story, options = {}) {
  const opts = { ...RULE_DEFAULTS, ...options };
  const today = options.today ?? story.asOf ?? null;
  const beats = story.beats;
  const state = initialState(story.world);
  const findings = [];
  const checks = new Map();
  const lifecycles = new Map();
  const producersBySubject = producerMap(story);

  // Pass 1: consume requirements against the world state, then apply the beat.
  beats.forEach((beat, index) => {
    const missing = [];
    const met = [];
    for (const requirement of beat.requires ?? []) {
      if (hasRequirement(state, requirement)) met.push(requirement);
      else missing.push(requirement);
    }
    checks.set(beat.id, { met, missing });
    applyChanges(state, beat.changes);

    if (beat.kind === 'decision' && missing.length === 0) {
      const cited = (beat.because ?? []).map((id) => beats.find((entry) => entry.id === id)).filter(Boolean);
      const motives = new Set();
      for (const source of cited) {
        for (const [key, value] of Object.entries(source.changes ?? {})) {
          if (value === true && isRequirement(key)) motives.add(key);
        }
      }
      const traceable = (beat.because ?? []).length > 0 && (beat.requires ?? []).some((requirement) => motives.has(requirement));
      if (!traceable) {
        findings.push({
          id: `decision-unmotivated:${beat.id}`,
          code: 'decision-unmotivated',
          severity: 'hard',
          urgency: 4,
          weight: 90,
          subject: beat.id,
          beats: [beat.id],
          pages: beat.pages ?? [],
          title: `Entscheidung ohne Motiv: ${beat.id}`,
          why: (beat.because ?? []).length
            ? `${beat.id} entscheidet, aber keiner der zitierten Beats (${short(beat.because)}) stellt eine Voraussetzung der Entscheidung her.`
            : `${beat.id} entscheidet, aber because ist leer.`,
          action: 'Einen Beat zitieren, der das Motiv herstellt, oder because füllen.',
        });
      }
    }

    if (index > 0 && (beat.requires ?? []).length === 0 && (beat.because ?? []).length === 0) {
      findings.push({
        id: `beat-orphan:${beat.id}`,
        code: 'beat-orphan',
        severity: 'hard',
        urgency: 4,
        weight: 80,
        subject: beat.id,
        beats: [beat.id],
        pages: beat.pages ?? [],
        title: `Beat ohne Ursache: ${beat.id}`,
        why: `${beat.id} hat keine Voraussetzung und keinen because-Verweis.`,
        action: 'Einen because-Verweis auf den Beat setzen, der den Zustand herstellt, oder den Beat streichen.',
      });
    }

    for (const thread of beat.opens ?? []) {
      if (!lifecycles.has(thread)) {
        lifecycles.set(thread, { openedBy: beat.id, openedIndex: index, closedBy: null, closedIndex: null });
      }
    }
    for (const thread of beat.closes ?? []) {
      const life = lifecycles.get(thread);
      if (!life || life.closedBy) {
        findings.push({
          id: `close-without-open:${beat.id}:${thread}`,
          code: 'close-without-open',
          severity: 'hard',
          urgency: 5,
          weight: 95,
          subject: thread,
          beats: [beat.id],
          pages: beat.pages ?? [],
          title: `Faden geschlossen, der nicht offen war: ${thread}`,
          why: `${beat.id} schließt ${thread}, aber ${life ? `der Faden ist schon in ${life.closedBy} geschlossen` : 'kein früherer Beat öffnet ihn'}.`,
          action: 'opens im früheren Beat ergänzen oder closes streichen.',
        });
        continue;
      }
      life.closedBy = beat.id;
      life.closedIndex = index;
    }
  });

  // Pass 2: group unmet requirements by subject. One root cause, one finding.
  const unmet = new Map();
  beats.forEach((beat) => {
    const { missing } = checks.get(beat.id);
    for (const requirement of missing) {
      if (!unmet.has(requirement)) unmet.set(requirement, { beats: [], pages: [] });
      const entry = unmet.get(requirement);
      entry.beats.push(beat.id);
      entry.pages.push(...(beat.pages ?? []));
    }
  });
  for (const [requirement, entry] of unmet) {
    const firstConsumer = beats.findIndex((beat) => beat.id === entry.beats[0]);
    const producers = producersBySubject.get(requirement) ?? [];
    const later = producers.find((producer) => producer.index >= firstConsumer);
    const consumers = short(entry.beats);
    const cause = later
      ? `Der erste Beat, der es herstellt, ist ${later.beat} — zu spät.`
      : producers.length > 0
        ? 'Ein früherer Beat stellt es her, aber zum Zeitpunkt des Beats gilt es nicht.'
        : 'Kein Beat stellt es her.';
    findings.push({
      id: `requirement-unmet:${requirement}`,
      code: 'requirement-unmet',
      severity: 'hard',
      urgency: 5,
      weight: 100 + entry.beats.length * 10 + (later ? 5 : 0),
      subject: requirement,
      beats: entry.beats,
      pages: unique(entry.pages),
      title: `Voraussetzung fehlt: ${requirementLabel(requirement)}`,
      why: `${entry.beats.length === 1 ? `${consumers} braucht` : `${consumers} brauchen`} ${requirement}. ${cause}`,
      action: requirementAction(requirement, entry.beats[0]),
    });
  }

  const { ledger, findings: threadFindings } = evaluateThreads(story, lifecycles, opts);
  // A v1 beat has no declared g. Normalize before the band check, so a stray
  // field cannot become a weight the report does not show.
  const sourceFormat = story.beatFormat ?? story.formats?.beats ?? null;
  const bandBeats = sourceFormat === BEATS_FORMAT_V2 ? beats : beats.map((beat) => normalizeBeat(beat, sourceFormat));
  const bands = bandIssues(bandBeats, story.bands ?? null);
  findings.push(...threadFindings, ...evaluatePacing(story, opts), ...evaluateDangling(story), ...bands.findings);
  if (story.registry) findings.push(...registryIssues(story));

  const allowed = applyAllow(findings, story.allow, today);
  const acceptedIds = new Set(allowed.accepted.map((entry) => entry.id));
  for (const thread of ledger) thread.accepted = acceptedIds.has(`thread-overdue:${thread.id}`);
  const active = findings.filter((finding) => !acceptedIds.has(finding.id));
  active.sort(
    (a, b) => Number(b.severity === 'hard') - Number(a.severity === 'hard')
      || (b.urgency ?? 0) - (a.urgency ?? 0)
      || b.weight - a.weight
      || compareId(a, b),
  );

  const ideas = evaluateIdeas(story, active, ledger);
  const openThreads = ledger.filter((thread) => thread.open);
  const hottest = openThreads.length
    ? openThreads.reduce((best, thread) => (thread.debt > best.debt ? thread : best), openThreads[0])
    : null;
  return {
    format: REPORT_FORMAT,
    beatFormat: BEATS_FORMAT_V2,
    sourceBeatFormat: sourceFormat,
    asOf: today,
    chapter: story.chapter ?? null,
    counts: {
      beats: beats.length,
      pages: unique(beats.flatMap((beat) => beat.pages ?? [])).length,
      rendered: beats.filter((beat) => beat.status === 'rendered').length,
      threads: ledger.length,
      openThreads: openThreads.length,
      hard: active.filter((finding) => finding.severity === 'hard').length,
      soft: active.filter((finding) => finding.severity === 'soft').length,
      accepted: allowed.accepted.length,
      ideas: ideas.length,
      parked: ideas.filter((idea) => idea.parked === 'parked').length,
    },
    world: {
      at: story.world.at,
      facts: [...state.facts].sort(),
      knowledge: Object.fromEntries(
        Object.entries(state.knowledge).map(([who, list]) => [who, [...list].sort()]),
      ),
      relations: state.relations,
      places: state.places,
    },
    chain: beats.map((beat) => {
      const view = normalizeBeat(beat, sourceFormat);
      return {
        id: view.id,
        kind: view.kind,
        pace: view.pace,
        pov: view.pov,
        characters: view.characters,
        continuity: view.continuity,
        emotion: view.emotion,
        g: view.g,
        dialogue: view.dialogue,
        caption: view.caption,
        sfx: view.sfx,
        wall: view.wall,
        state: view.state,
        expression: view.expression,
        status: view.status,
        pages: view.pages,
        opens: view.opens ?? [],
        closes: view.closes ?? [],
      };
    }),
    checks: beats.map((beat) => ({ id: beat.id, ...checks.get(beat.id) })),
    ledger,
    registry: story.registry
      ? {
        format: story.registry.format,
        asOf: story.registry.asOf,
        characters: (story.registry.characters ?? []).map((character) => ({
          id: character.id,
          name: character.name,
          canon: character.canon,
        })),
        renames: story.registry.renames ?? [],
      }
      : null,
    bands: story.bands
      ? { format: story.bands.format, sections: bands.sections, coverage: bands.coverage }
      : null,
    hottest: hottest
      ? { id: hottest.id, question: hottest.question, weight: hottest.weight, age: hottest.age, debt: hottest.debt }
      : null,
    findings,
    accepted: allowed.accepted,
    stale: allowed.stale,
    allowErrors: allowed.errors,
    ranking: active,
    ideas,
    ok: active.every((finding) => finding.severity !== 'hard'),
    clean: active.length === 0,
  };
}
