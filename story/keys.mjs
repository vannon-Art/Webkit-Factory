// One owner for the requirement and thread key grammar, and for the label a
// finding shows. The schema, the engine and the contract all read from here,
// so the text of a finding cannot drift between them.

export const FACT = /^fact:[a-z0-9][a-z0-9-]*$/;
export const KNOWS = /^knows:[a-z]+:[a-z0-9][a-z0-9-]*$/;
export const THREAD = /^thread:[a-z0-9][a-z0-9-]*$/;

export const isRequirement = (value) => typeof value === 'string' && (FACT.test(value) || KNOWS.test(value));
export const isThreadId = (value) => typeof value === 'string' && THREAD.test(value);

export const whoLabel = (who) => who.charAt(0).toUpperCase() + who.slice(1);

export function requirementLabel(requirement) {
  if (typeof requirement !== 'string') return String(requirement);
  if (requirement.startsWith('knows:')) {
    const [, who, ...rest] = requirement.split(':');
    return `Wissen: ${whoLabel(who)} kennt „${rest.join(':')}“`;
  }
  return `Fakt „${requirement.slice(5)}“`;
}
