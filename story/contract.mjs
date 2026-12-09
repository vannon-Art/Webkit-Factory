// The chapter contract: what the chapter promises before the compiler turns
// beats into pages. It fixes the premise and the size, decides every thread
// (answered, carried to the next chapter, or left open on purpose) and names
// the state the chapter must earn before the last page.
//
// The contract is data, not a model. A false promise is a hard finding. An
// exit that was already true before B01 is not an exit: it is an inherited
// condition, and it is a hard finding too. A missing thread decision is a
// schema error: the compiler cannot guess.

import { isObject, isText, rejectUnknown, requireKeys } from './validation.mjs';
import { isRequirement, requirementLabel } from './keys.mjs';

export const CONTRACT_FORMAT = 'agent-factory.story-contract/1';
export const PROMISE_STATUSES = ['answered', 'carried', 'open'];

const KEBAB = /^[a-z0-9][a-z0-9-]*$/;
const CONTRACT_KEYS = new Set(['format', 'chapter', 'premise', 'note', 'budget', 'promises', 'exit']);
const BUDGET_KEYS = new Set(['beats', 'pages']);
const PROMISE_KEYS = new Set(['thread', 'status', 'by', 'to', 'reason']);

function validateRange(range, at, errors) {
  if (!Array.isArray(range) || range.length !== 2 || !range.every(Number.isInteger)) {
    errors.push(`${at}: [min, max] mit ganzen Zahlen erwarten.`);
    return;
  }
  const [min, max] = range;
  if (min < 1) {
    errors.push(`${at}: min muss mindestens 1 sein.`);
    return;
  }
  if (min > max) errors.push(`${at}: min ${min} liegt über max ${max}.`);
}

function validatePromise(promise, index, { threads, beats }, seen, errors) {
  const at = `contract.promises[${index}]`;
  if (!isObject(promise)) {
    errors.push(`${at}: Objekt fehlt.`);
    return;
  }
  rejectUnknown(promise, PROMISE_KEYS, at, errors);
  requireKeys(promise, ['thread', 'status'], at, errors);

  if (!(threads ?? []).some((thread) => thread.id === promise.thread)) {
    errors.push(`${at}.thread: Faden „${promise.thread}“ fehlt in threads.json.`);
  }
  if (seen.has(promise.thread)) errors.push(`${at}.thread: ${promise.thread} ist doppelt.`);
  seen.add(promise.thread);

  if (!PROMISE_STATUSES.includes(promise.status)) {
    errors.push(`${at}.status: erwartet ${PROMISE_STATUSES.join(', ')}.`);
  }
  if (promise.reason !== undefined && !isText(promise.reason)) errors.push(`${at}.reason: Text fehlt.`);

  if (promise.status === 'answered') {
    if (!isText(promise.by)) errors.push(`${at}.by: Beat-ID fehlt.`);
    else if (!(beats ?? []).some((beat) => beat.id === promise.by)) {
      errors.push(`${at}.by: Beat „${promise.by}“ existiert nicht.`);
    }
    if (promise.to !== undefined) errors.push(`${at}.to: nur bei carried erlaubt.`);
  }

  if (promise.status === 'carried') {
    if (typeof promise.to !== 'string' || !KEBAB.test(promise.to)) {
      errors.push(`${at}.to: Kapitel-ID fehlt.`);
    }
    if (!isText(promise.reason) || promise.reason.trim().length < 12) {
      errors.push(`${at}.reason: Begründung fehlt.`);
    }
    if (promise.by !== undefined) errors.push(`${at}.by: nur bei answered erlaubt.`);
  }

  if (promise.status === 'open') {
    if (!isText(promise.reason) || promise.reason.trim().length < 12) {
      errors.push(`${at}.reason: Begründung fehlt.`);
    }
    if (promise.by !== undefined) errors.push(`${at}.by: nur bei answered erlaubt.`);
    if (promise.to !== undefined) errors.push(`${at}.to: nur bei carried erlaubt.`);
  }
}

export function validateContract(contract, { chapter, threads, beats }, errors) {
  if (!isObject(contract)) {
    errors.push('contract: Objekt fehlt.');
    return;
  }
  rejectUnknown(contract, CONTRACT_KEYS, 'contract', errors);
  if (contract.format !== CONTRACT_FORMAT) errors.push(`contract.format: erwartet ${CONTRACT_FORMAT}.`);
  if (typeof contract.chapter !== 'string' || !contract.chapter.trim()) {
    errors.push('contract.chapter: Kapitelname fehlt.');
  } else if (contract.chapter !== chapter) {
    errors.push(`contract.chapter: „${contract.chapter}“ ist nicht das Kapitel „${chapter}“.`);
  }
  if (!isText(contract.premise) || contract.premise.trim().length < 20) {
    errors.push('contract.premise: ein Satz mit mindestens 20 Zeichen fehlt.');
  }
  if (contract.note !== undefined && !isText(contract.note)) errors.push('contract.note: Text fehlt.');

  if (!isObject(contract.budget)) {
    errors.push('contract.budget: Objekt fehlt.');
  } else {
    rejectUnknown(contract.budget, BUDGET_KEYS, 'contract.budget', errors);
    requireKeys(contract.budget, ['beats', 'pages'], 'contract.budget', errors);
    validateRange(contract.budget.beats, 'contract.budget.beats', errors);
    validateRange(contract.budget.pages, 'contract.budget.pages', errors);
  }

  if (!Array.isArray(contract.promises) || contract.promises.length === 0) {
    errors.push('contract.promises: nicht-leere Liste fehlt.');
  } else {
    const seen = new Set();
    contract.promises.forEach((promise, index) => {
      validatePromise(promise, index, { threads, beats }, seen, errors);
    });
    for (const thread of threads ?? []) {
      if (!seen.has(thread.id)) errors.push(`contract.promises: Faden „${thread.id}“ fehlt.`);
    }
  }

  if (!Array.isArray(contract.exit) || contract.exit.length === 0) {
    errors.push('contract.exit: nicht-leere Liste fehlt.');
  } else {
    const seen = new Set();
    for (const key of contract.exit) {
      if (!isRequirement(key)) errors.push(`contract.exit: „${key}“ ist keine Voraussetzung.`);
      if (seen.has(key)) errors.push(`contract.exit: ${key} ist doppelt.`);
      seen.add(key);
    }
  }
}

function falsePromiseFinding(promise, thread) {
  const lie = promise.status === 'answered'
    ? thread.closedBy
      ? `Der Vertrag sagt ${promise.by}, geschlossen wird der Faden aber in ${thread.closedBy}.`
      : `Der Vertrag sagt ${promise.by}, aber der Faden ist am Ende offen.`
    : `Der Vertrag sagt ${promise.status}, aber ${thread.closedBy} schließt den Faden.`;
  return {
    id: `contract-promise-false:${promise.thread}`,
    code: 'contract-promise-false',
    severity: 'hard',
    urgency: 4,
    weight: 85,
    subject: promise.thread,
    beats: thread.closedBy ? [thread.closedBy] : thread.openedBy ? [thread.openedBy] : [],
    pages: thread.openedPage ? [thread.openedPage] : [],
    title: `Vertrag unwahr: ${promise.status} für ${promise.thread}`,
    why: lie,
    action: 'Den Vertrag auf den tatsächlichen Faden anpassen, oder den Beat ändern, der ihn schließt.',
  };
}

export function contractIssues(story, ledger, { beats, hasRequirement }) {
  const contract = story.contract;
  if (!contract) return { findings: [], view: null };

  const byThread = new Map(ledger.map((thread) => [thread.id, thread]));
  const findings = [];
  const unmet = [];
  const inherited = [];
  const counts = { answered: 0, carried: 0, open: 0 };

  for (const promise of contract.promises ?? []) {
    const thread = byThread.get(promise.thread);
    if (!thread) continue;
    if (Object.prototype.hasOwnProperty.call(counts, promise.status)) counts[promise.status] += 1;
    const holds = promise.status === 'answered'
      ? !thread.open && thread.closedBy === promise.by
      : thread.open;
    if (!holds) findings.push(falsePromiseFinding(promise, thread));
  }

  // An exit must be earned by the chapter. A key that a beat sets true is an
  // outcome. A key that is only true because the world already had it is a
  // condition, not an exit, and it must not pass as one.
  const produced = new Set();
  for (const beat of beats) {
    for (const [key, value] of Object.entries(beat.changes ?? {})) {
      if (value === true && isRequirement(key)) produced.add(key);
    }
  }

  for (const key of contract.exit ?? []) {
    if (!hasRequirement(key)) {
      unmet.push(key);
      findings.push({
        id: `contract-exit-unmet:${key}`,
        code: 'contract-exit-unmet',
        severity: 'hard',
        urgency: 5,
        weight: 100,
        subject: key,
        beats: [],
        pages: [],
        title: `Kapitelende nicht erreicht: ${requirementLabel(key)}`,
        why: `Der Vertrag verlangt ${key} am Ende, aber kein Beat stellt es her.`,
        action: 'Einen Beat vor dem Ende ergänzen, oder den Ausgang im Vertrag streichen.',
      });
      continue;
    }
    if (produced.has(key)) continue;
    inherited.push(key);
    findings.push({
      id: `contract-exit-inherited:${key}`,
      code: 'contract-exit-inherited',
      severity: 'hard',
      urgency: 4,
      weight: 90,
      subject: key,
      beats: [],
      pages: [],
      title: `Ausgang nicht erarbeitet: ${requirementLabel(key)}`,
      why: `Der Vertrag nennt ${key} als Ausgang, aber der Wert gilt schon vor B01 und kein Beat setzt ihn.`,
      action: 'Den Eintrag streichen, oder einen Beat zeigen, der den Ausgang herstellt.',
    });
  }

  const pageCount = new Set(beats.flatMap((beat) => beat.pages ?? [])).size;
  const axes = [
    { axis: 'beats', actual: beats.length, range: contract.budget?.beats, noun: 'Beats' },
    { axis: 'pages', actual: pageCount, range: contract.budget?.pages, noun: 'Seiten' },
  ];
  for (const { axis, actual, range, noun } of axes) {
    if (!Array.isArray(range) || range.length !== 2) continue;
    if (actual >= range[0] && actual <= range[1]) continue;
    findings.push({
      id: `contract-budget:${axis}`,
      code: 'contract-budget',
      severity: 'soft',
      urgency: 2,
      weight: 25,
      subject: axis,
      beats: [],
      pages: [],
      title: `Kapitelbudget verletzt: ${noun}`,
      why: `${actual} ${noun} liegen außerhalb von ${range[0]} bis ${range[1]}.`,
      action: 'Beats kürzen oder das Budget mit Grund anpassen.',
    });
  }

  return {
    findings,
    view: {
      format: contract.format,
      chapter: contract.chapter,
      premise: contract.premise,
      budget: contract.budget,
      counts: { promises: (contract.promises ?? []).length, ...counts },
      exit: { required: (contract.exit ?? []).length, unmet, inherited },
      promises: (contract.promises ?? []).map((promise) => ({
        thread: promise.thread,
        status: promise.status,
        by: promise.by ?? null,
        to: promise.to ?? null,
      })),
    },
  };
}
