// AP-4 Gate Null: Asset-Type vor Prompt, Materialprofil je Schichttyp.
// Daten, deterministisch, kein Zufall, keine Zeit. Falscher Typ in
// falscher Rolle wirft (fail-closed), statt still zu rendern.
export const ASSET_TYPES = Object.freeze([
  'scene-reference', 'plate-empty', 'plate-inhabited', 'cutout-bust',
  'cutout-full', 'extra', 'prop', 'window-outside', 'screen-content',
  'fx', 'bonus',
]);

// Welche Stack-Rolle welchen Asset-Type tragen darf.
export const TYPE_ROLES = Object.freeze({
  'scene-reference': Object.freeze([]), // Abnahme, nie fertige Seite
  'plate-empty': Object.freeze(['room', 'ext']),
  'plate-inhabited': Object.freeze(['room', 'ext']),
  'cutout-bust': Object.freeze(['figure']),
  'cutout-full': Object.freeze(['figure']),
  extra: Object.freeze(['extra', 'figure']),
  prop: Object.freeze(['prop']),
  'window-outside': Object.freeze(['ext', 'glass']),
  'screen-content': Object.freeze(['screen']),
  fx: Object.freeze(['fx', 'opening']),
  bonus: Object.freeze(['figure', 'room']),
});

// Feste Behandlung je Material, nicht Handparameter je Panel.
export const MATERIAL_PROFILES = Object.freeze({
  plate: Object.freeze({ grade: 'scene', depthBlur: 1.1, feather: 0 }),
  figur: Object.freeze({ matte: 'clean', feather: 2.2, lightWrap: 0.38, contactShadow: true }),
  extra: Object.freeze({ blur: 2.2, desaturate: 0.35, alpha: 0.92 }),
  prop: Object.freeze({ floorRequired: true, feather: 1.4 }),
  glass: Object.freeze({ reflection: 0.18, tint: 'scene' }),
  screen: Object.freeze({ emission: 0.85, spill: 0.25 }),
  fx: Object.freeze({ seeded: true, density: 'contract' }),
});

export function assertAssetType(type, role) {
  if (!ASSET_TYPES.includes(type))
    throw new Error(`asset-types: unbekannter Typ "${type}" (erlaubt: ${ASSET_TYPES.join(', ')})`);
  if (role && !TYPE_ROLES[type].includes(role))
    throw new Error(`asset-types: Typ ${type} darf nicht in Rolle ${role} (erlaubt: ${TYPE_ROLES[type].join(', ') || 'keine, nur Referenz'})`);
  return true;
}

export function materialProfile(name) {
  const p = MATERIAL_PROFILES[name];
  if (!p) throw new Error(`asset-types: unbekanntes Materialprofil "${name}"`);
  return p;
}
