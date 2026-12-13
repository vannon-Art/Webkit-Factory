// Storyboard for ZERO — v0.01 (new story, NOT the frozen acceptance cut).
// Built by scripts/build-zero.mjs into out/zero/. The Abnahme 01 contracts,
// proof, golden fixture and budgets are untouched: ZERO is additive, like
// Beispiel 02, and reuses only the frozen 4×3 cast matrix and plates.
//
//   Vorstellung: Shinon, Controllerin im Forum. Ihr Gegenüber, die
//   unmarkierte Kopie ("Evil Twin"), hat dieselbe Silhouette und keine
//   Identität. Vannon stolpert zufällig in das Forum und wird Zeuge — und
//   plötzlich adressiert. Harte Cuts (Riss-Layouts, keine Überblendung),
//   offenes Ende: wer hier wen kopiert hat, entscheidet die nächste Seite
//   nicht. Diese hier endet mit einer offenen Session.
//
// Bauen:  node scripts/build-zero.mjs

import { pageLayout, pageLayoutSpec } from './page-layouts.mjs';
import { CHAPTER } from '../../chapter.config.mjs';
import { cutoutSource } from './cast.mjs';

// A cutout or plate is named by its source, not by a path in this repo: the
// store id when the store holds the bytes, the repo file only for the few
// exceptions the store lacks (CHAPTER.store.localCutouts / plates).
const C = cutoutSource;
const BG = (name) => CHAPTER.store.plates[name] || ({'workshop-wide':'proto/proto-bg-workshop-wide.jpg','workshop-vertical':'proto/proto-bg-workshop-vertical.jpg','door':'proto/proto-bg-door.jpg','robot-rain':'proto/proto-bg-robot-rain.jpg','vannon-desk-2':'proto/proto-bg-vannon-desk-2.jpg'})[name] || `assets/chapter01/${name}.jpg`;

const bg = (name, { focus = [0.5, 0.5], zoom = 1.05 } = {}) => ({
  id: 'bg', type: 'image', src: BG(name), rect: { x: 0, y: 0, w: 1, h: 1 }, focus, zoom, z: -100,
});
const cam = (color = '#38bdf8', strength = 0.42) => ({
  id: 'camera', type: 'camera', mode: 'low', strength, band: 0.12, color: '#02070d', lineColor: color, z: -80,
});
const speed = (seed, { color = '#7dd3fc', count = 28, alpha = 0.18, center = [0.5, 0.4] } = {}) => ({
  id: 'pressure', type: 'effect', effect: 'speedlines', seed, center, count, inner: 0.08, outer: 1, color, alpha, width: 2, z: -20,
});
const glow = (x, y, radius, color, alpha = 0.2) => ({ id: 'glow', type: 'glow', x, y, radius, color, alpha, z: -60 });
const plate = (name, rect, extra = {}) => ({
  id: extra.id || name, type: 'cutout', src: C(name), rect, anchor: extra.anchor || 'bottom',
  z: extra.z ?? 10, edgeBlend: { mode: 'soft-light', strength: extra.edge ?? 0.68 }, ...extra,
});
const rim = (name, rect, { side = 'left', color = '#e879f9', strength = 0.5, anchor = 'bottom' } = {}) => ({
  id: `${name}-rim`, type: 'effect', effect: 'rim', character: name.split('-')[0], variant: name,
  rect, anchor, side, color, strength, opacity: 0.6, blend: 'screen', z: 14,
});
const terminal = (rect, lines, title = 'FORUM / ZERO') => ({
  id: 'terminal', type: 'terminal', rect, title, lines, color: '#38bdf8', z: -50,
});
const scan = () => ({ id: 'scanlines', type: 'scanlines', step: 7, alpha: 0.04, color: '#38bdf8', z: 30 });
const vig = (strength = 0.3) => ({ id: 'vignette', type: 'vignette', strength, z: 40 });
const grain = (seed, strength = 0.12) => ({ id: 'grain', type: 'grain', strength, seed, z: 50 });

const cellAt = (layout, index) => ({ rect: layout[index] });
const page = (id, height, meta, cells) => ({ id, height, ...meta, cells });
const withLayout = (definition, spec) => ({
  ...definition,
  layoutKind: spec.kind,
  ...(spec.break ? { break: spec.break } : {}),
  ...(spec.overlay ? { overlay: spec.overlay } : {}),
  ...(Number.isFinite(spec.shade) ? { shade: spec.shade } : {}),
  ...(spec.overlayVariant
    ? { overlayVariant: spec.overlayVariant, overlayRect: spec.overlayRect, overlayAnchor: spec.overlayAnchor }
    : {}),
});

const sceneMeta = (over) => ({
  purpose: 'ZERO: Forum, fremder Eintrag, zweite Shinon. Harte Cuts, kein Übergang.',
  rhythm: 'action',
  emotion: { from: 'calm', to: 'concerned', intensity: 0.6 },
  camera: { distance: 'medium', angle: 'direkt', lens: '35mm', perspective: 'Forum als Raum', focus: 'wer spricht, wer wartet' },
  composition: { anchor: 'Mitte leer, Ränder besetzt', negativeSpace: 'obere Kante für Titel/Caption', eyeline: 'zum Gegenüber', rule: 'Nichts wird weichgezeichnet — der Schnitt trägt die Szene' },
  continuity: { time: '03:00', location: 'Forum (Serverraum)', weather: 'kein Wetter, nur Licht' },
  ...over,
});

export function zeroScenes() {
  /* --------------------------------------------------------------- Cover */
  // Peak rhythm is unmapped: no cast slot is judged on the cover. Vannon small
  // at the desk (0.86×), Shinon terminal-neutral opposite (kept ≤1.25× by the
  // rect below — measured, not assumed).
  const artwork = {
    format: 'agent-factory.scene/2',
    id: 'ZERO-ART',
    chapter: 'ZERO',
    scene: 'Z0',
    title: 'ZERO',
    time: '03:00',
    location: 'Forum',
    width: 1080,
    referenceLock: { shinon: 'Terminal, silberweißer Dutt, Cyan-Kanten', vannon: 'Braune Jacke, Kopfhörer um den Hals' },
    panels: [
      {
        id: 'ZERO-ART-01',
        height: 1486,
        purpose: 'Cover: Vorstellung. Zwei Figuren, ein Forum, keine Erklärung.',
        rhythm: 'peak',
        emotion: { from: 'calm', to: 'alert', intensity: 0.8 },
        camera: { distance: 'wide', angle: 'direkt', lens: '24mm', focus: 'Shinon und die leere Mitte' },
        composition: { anchor: 'Shinon rechts, Vannon unten links', negativeSpace: 'oberes Drittel für den Titel', rule: 'Die Mitte bleibt leer — dort sitzt die Kopie' },
        continuity: { time: '03:00', location: 'Forum', weather: 'drinnen' },
        kicker: 'ZERO · V0.01 · NEUE STORY',
        title: 'ZERO',
        subtitle: 'Shinon und Vannon / Forum, 03:00',
        credits: 'WEBKIT FACTORY · V0.01 · AGENT FACTORY',
        layers: [
          { id: 'bg', type: 'image', src: BG('server-room'), rect: { x: 0, y: 0, w: 1, h: 1 }, focus: [0.5, 0.5], zoom: 1.04, z: -100 },
          cam('#38bdf8', 0.28),
          glow(0.72, 0.3, 0.42, '#38bdf8', 0.22),
          speed('Z0-cover', { color: '#7dd3fc', count: 26, alpha: 0.1, center: [0.52, 0.34] }),
          plate('vannon-stand-wary', { x: 0.03, y: 0.42, w: 0.3, h: 0.5 }, { id: 'vannon' }),
          plate('shinon-terminal-neutral', { x: 0.44, y: 0.24, w: 0.32, h: 0.68 }, { id: 'shinon' }),
          rim('shinon-terminal-neutral', { x: 0.44, y: 0.24, w: 0.32, h: 0.68 }, { side: 'right', color: '#7dd3fc', strength: 0.4 }),
          scan(),
          vig(0.34),
          grain('Z0-cover'),
        ],
      },
    ],
  };

  /* ------------------------------------------------- Forum: die Begegnung */
  // Establishing rhythm: only establishing slots. Zufällige Begegnung —
  // Vannon (desk-guarded) öffnet das Forum, Shinon (terminal-neutral) steht
  // bereits drin. Harter Schnitt per Riss unten in der Seite (split-torn).
  const P2_SPEC = pageLayoutSpec('five-classic');
  const P2 = page('ZERO-FOR-01', 1600, sceneMeta({
    purpose: 'Zufällige Begegnung: Er kommt zufällig ins Forum. Sie war nie weg.',
    rhythm: 'establishing',
    emotion: { from: 'tired', to: 'alert', intensity: 0.55 },
    continuity: { time: '03:00', location: 'Forum (Serverraum)', weather: 'drinnen' },
  }), [
    {
      ...cellAt(P2_SPEC.cells, 0),
      caption: '03:00. Das Forum. Ein Thread, den niemand eröffnet hat.',
      captionPos: 'bottom',
      layers: [
        bg('server-room', { focus: [0.5, 0.42], zoom: 1.1 }),
        cam('#38bdf8', 0.3),
        glow(0.68, 0.3, 0.46, '#38bdf8', 0.2),
        // establishing slot, kept inside the 1.25× cap (rect measured: 0.52×)
        plate('vannon-desk-guarded', { x: 0.34, y: 0.08, w: 0.3, h: 0.9 }, { id: 'vannon', anchor: 'top' }),
        vig(0.3), grain('Z1-1'),
      ],
    },
    {
      ...cellAt(P2_SPEC.cells, 1),
      dialogue: [{ speaker: 'vannon', text: 'Ich wollte nur nachsehen, ob das Forum läuft.', side: 'left' }],
      layers: [
        bg('workshop-wide', { focus: [0.46, 0.42], zoom: 1.14 }),
        cam('#ff9d2e', 0.3),
        plate('vannon-desk-guarded', { x: 0.38, y: 0.1, w: 0.27, h: 0.86 }, { id: 'vannon', anchor: 'top' }),
        vig(0.3), grain('Z1-2'),
      ],
    },
    {
      ...cellAt(P2_SPEC.cells, 2),
      dialogue: [{ speaker: 'shinon', text: 'Das Forum läuft. Du bist der Eintrag, der fehlte.', side: 'right' }],
      layers: [
        bg('server-room', { focus: [0.62, 0.36], zoom: 1.18 }),
        cam('#38bdf8', 0.3),
        plate('shinon-terminal-neutral', { x: 0.52, y: 0.04, w: 0.26, h: 0.94 }, { id: 'shinon', anchor: 'top' }),
        rim('shinon-terminal-neutral', { x: 0.52, y: 0.04, w: 0.26, h: 0.94 }, { side: 'left', color: '#7dd3fc', strength: 0.4, anchor: 'top' }),
        vig(0.3), grain('Z1-3'),
      ],
    },
    {
      ...cellAt(P2_SPEC.cells, 3),
      layers: [
        bg('server-room', { focus: [0.5, 0.3], zoom: 1.22 }),
        terminal({ x: 0.08, y: 0.08, w: 0.84, h: 0.66 }, ['thread: zero / unread', 'participants: 2', 'participants: 3 ???'], 'FORUM / 03:00'),
        scan(),
        vig(0.32), grain('Z1-4'),
      ],
    },
    {
      ...cellAt(P2_SPEC.cells, 4),
      layers: [
        bg('door', { focus: [0.5, 0.5], zoom: 1.12 }),
        cam('#38bdf8', 0.28),
        plate('shinon-terminal-neutral', { x: 0.36, y: 0.06, w: 0.28, h: 0.9 }, { id: 'shinon', anchor: 'top' }),
        vig(0.3), grain('Z1-5'),
      ],
    },
  ]);

  /* ------------------------------------------------ Evil Twin: Vorstellung */
  // Harter Cut auf die gespiegelte Silhouette: dieselbe Shinon-Form, als
  // Schatten über dem Raum (splash-silhouette), gespiegelt und ohne Farbe.
  // Rhythm rest is unmapped — the twin owes no slot; that is the point.
  const P3_SPEC = pageLayoutSpec('splash-silhouette');
  const P3_BASE = page('ZERO-TWN-01', 1600, sceneMeta({
    purpose: 'Vorstellung des Evil Twin: Shinon, gespiegelt, ohne Namen. Mysteriös, nicht erklärt.',
    rhythm: 'rest',
    emotion: { from: 'concerned', to: 'frozen', intensity: 0.85 },
    continuity: { time: '03:01', location: 'Forum (Serverraum)', weather: 'drinnen' },
  }), [
    {
      ...cellAt(P3_SPEC.cells, 0),
      caption: '03:01. Derselbe Schritt. Rückwärts.',
      captionPos: 'top',
      dialogue: [{ speaker: 'shinon', text: 'Das bin nicht ich. Aber sie bewegt sich wie ich.', side: 'left' }],
      layers: [
        { id: 'bg', type: 'image', src: BG('server-room'), rect: { x: 0, y: 0, w: 1, h: 0.66 }, focus: [0.5, 0.42], zoom: 1, z: -100 },
        glow(0.7, 0.36, 0.46, '#38bdf8', 0.18),
        glow(0.42, 0.86, 0.5, '#0b1220', 0.5),
        // Two different bitmaps by design: the real Shinon is
        // shinon-command (action slot — rest is unmapped, so no slot is
        // judged), the copy is shinon-terminal-neutral as the layout
        // silhouette. Same file twice on one page is variant-share 2/2;
        // two files is the scene the guard can actually judge.
        plate('shinon-command', { x: 0.06, y: 0.38, w: 0.26, h: 0.56 }, { id: 'shinon', anchor: 'bottom' }),
        vig(0.36), grain('Z2-1'),
      ],
    },
  ]);
  // The layout itself owns the twin: splash-silhouette carries overlay +
  // shade + overlayRect. Drawing the twin as a cell plate as well puts the
  // same bitmap twice on one page and trips variant-share (2/2) — so the
  // copy is the layout silhouette (shinon-terminal-neutral) and the real
  // Shinon is the one plate (shinon-command). The layout silhouette
  // cannot mirror; the mirrored copy already lives below the tear on the
  // ending page.
  // Rect measured: overlay is its own placement only at w 0.3 / h 0.74 —
  // wider and it swallows the bottom caption band on the real Shinon.
  const P3 = withLayout(P3_BASE, {
    ...P3_SPEC,
    overlayVariant: 'shinon-terminal-neutral',
    overlayRect: { x: 0.57, y: 0.14, w: 0.3, h: 0.74 },
    overlayAnchor: 'top',
  });

  /* --------------------------------------------- Offenes Ende: harte Cuts */
  // split-torn: oben Shinon echt, Riss, unten dieselbe Shinon gespiegelt als
  // Frage. Dialogue rhythm -> dialogue-slot close-ups only.
  const P4_SPEC = pageLayoutSpec('split-torn');
  const P4 = withLayout(page('ZERO-END-01', 1600, sceneMeta({
    purpose: 'Offenes Ende: Zwei Shinons, ein Vannon, kein Urteil. Die Kopie antwortet zuerst.',
    rhythm: 'dialogue',
    emotion: { from: 'concerned', to: 'unresolved', intensity: 0.9 },
    continuity: { time: '03:02', location: 'Forum (Serverraum)', weather: 'drinnen' },
  }), [
    {
      ...cellAt(P4_SPEC.cells, 0),
      dialogue: [{ speaker: 'shinon', text: 'Ich habe das Forum nie betreten.', side: 'left' }],
      layers: [
        bg('server-room', { focus: [0.42, 0.36], zoom: 1.26 }),
        cam('#38bdf8', 0.34),
        speed('Z3-1', { color: '#7dd3fc', count: 24, alpha: 0.14 }),
        plate('shinon-close-concerned', { x: 0.4, y: 0.06, w: 0.4, h: 0.9 }, { id: 'shinon', anchor: 'top' }),
        vig(0.3), grain('Z3-1'),
      ],
    },
    {
      ...cellAt(P4_SPEC.cells, 1),
      dialogue: [{ speaker: 'vannon', text: 'Dann wer steht da drüben in deinem Anzug?', side: 'left' }],
      layers: [
        bg('server-room', { focus: [0.5, 0.34], zoom: 1.3 }),
        cam('#ff9d2e', 0.32),
        // Speech left, figure right: the bubble line sits at the bottom of
        // this short band, and a centred face falls into it. Medium shot
        // (Abnahme band convention): the head stays above the bubble line
        // and right at x >= 0.62, measured from the layout report — the
        // guard is the arbiter, not the eye. Face anchor [0.5, 0.33] of the
        // close variant, so a small box only helps if the face clears the
        // bubble box; report says it does at this rect.
        plate('vannon-close-defensive', { x: 0.62, y: 0.08, w: 0.3, h: 0.62 }, { id: 'vannon', anchor: 'top' }),
        vig(0.3), grain('Z3-2'),
      ],
    },
    {
      ...cellAt(P4_SPEC.cells, 2),
      sfx: [{ text: 'ANTWORT?', x: 0.5, y: 0.45, size: 44, rotate: -4, color: '#7dd3fc' }],
      layers: [
        bg('server-room', { focus: [0.5, 0.3], zoom: 1.35 }),
        terminal({ x: 0.14, y: 0.12, w: 0.72, h: 0.7 }, ['shinon: online', 'shinon: online', 'vannon: typing…'], 'FORUM / 03:02'),
        scan(),
        vig(0.34), grain('Z3-3'),
      ],
    },
    {
      ...cellAt(P4_SPEC.cells, 3),
      // No top caption here: the bottom cell is tall, so a top caption at +92
      // lands on both faces. The open-end line lives in the dialogue below
      // the tear instead of fighting the faces for the same band.
      dialogue: [
        { speaker: 'vannon', text: 'Der Thread bleibt offen.', side: 'left' },
        { speaker: 'shinon', text: 'Antworte nicht. Noch nicht.', side: 'right' },
      ],
      layers: [
        bg('server-room', { focus: [0.58, 0.4], zoom: 1.16 }),
        cam('#38bdf8', 0.3),
        // the twin, below the tear: same close-up, mirrored — the hard cut
        // is the reveal, the mirror is the question. Guard reports it
        // explicitly instead of a second drawing path hiding it.
        // Small medium shot, heads above the bubble line (the Abnahme band
        // convention): w 0.18 keeps both faces clear of the bottom bubbles.
        {
          id: 'evil-twin-close', type: 'cutout', src: C('shinon-close-concerned'),
          rect: { x: 0.74, y: 0.04, w: 0.18, h: 0.86 }, anchor: 'top', z: 11,
          mirror: true, edgeBlend: { mode: 'soft-light', strength: 0.5 },
        },
        plate('vannon-close-defensive', { x: 0.08, y: 0.04, w: 0.18, h: 0.86 }, { id: 'vannon', anchor: 'top' }),
        vig(0.34), grain('Z3-4'),
      ],
    },
  ]), P4_SPEC);

  const forum = {
    format: 'agent-factory.scene/2', id: 'ZERO-FOR', chapter: 'ZERO', scene: 'Z1',
    title: 'Zufällige Begegnung', time: '03:00', location: 'Forum (Serverraum)', width: 1080,
    referenceLock: { shinon: 'Terminal (establishing) / Close (dialogue)', vannon: 'Desk (establishing) / Close (dialogue)' },
    panels: [P2],
  };
  const twin = {
    format: 'agent-factory.scene/2', id: 'ZERO-TWN', chapter: 'ZERO', scene: 'Z2',
    title: 'Vorstellung: die Kopie', time: '03:01', location: 'Forum (Serverraum)', width: 1080,
    referenceLock: { shinon: 'shinon-command (action) als echte Figur', 'evil-twin': 'shinon-terminal-neutral, als Layout-Silhouette (splash-silhouette)' },
    panels: [P3],
  };
  const ending = {
    format: 'agent-factory.scene/2', id: 'ZERO-END', chapter: 'ZERO', scene: 'Z3',
    title: 'Offene Session', time: '03:02', location: 'Forum (Serverraum)', width: 1080,
    referenceLock: { shinon: 'Close concerned (echt) / gespiegelt (Kopie)', vannon: 'Close defensive' },
    panels: [P4],
  };

  return { artwork, forum, twin, ending };
}
