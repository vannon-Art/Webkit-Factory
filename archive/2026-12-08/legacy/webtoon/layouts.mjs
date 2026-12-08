// Layout-Bibliothek. Alle Koordinaten sind auf 1080 px Breite designt und
// werden mit der Contract-Breite skaliert. Neue Layouts: Funktion ergänzen,
// in buildLayout registrieren, im Shuffler eine Variante zuweisen.
const BASE_W = 1080;

const round = (n) => Math.round(n);

export const LAYOUT_IDS = [
  'cover',
  'cast:lineup',
  'establish:wide',
  'establish:inset',
  'dialogue:stacked',
  'dialogue:offset',
  'reveal:full',
  'reveal:framed',
  'action:strike',
  'action:split',
  'impact:shock',
  'impact:glitch',
  'aftermath:quiet',
  'aftermath:wide',
  'end',
];

export function buildLayout({ meta, beat, variant }) {
  const W = meta.width;
  const S = W / BASE_W;
  const q = (n) => round(n * S);
  const p = (x, y, w, h, art, focus, extra = {}) => ({
    x: q(x), y: q(y), w: q(w), h: q(h),
    art,
    focus: focus || beat.focus,
    clip: extra.clip || 'round',
    r: q(extra.r ?? 0),
    zoom: extra.zoom ?? 1,
    tone: extra.tone || 'normal',
    label: extra.label || null,
  });
  const bubble = (x, y, w, anchorX, anchorY, side) => ({
    x: q(x), y: q(y), w: q(w),
    anchor: { x: q(anchorX), y: q(anchorY) },
    side,
  });
  const zone = (x, y, w = null) => ({ x: q(x), y: q(y), w: w === null ? null : q(w) });

  // ---------------------------------------------------------------- cover
  if (beat.kind === 'cover') {
    return {
      layout: 'cover',
      variant: 'poster',
      height: q(1600),
      panels: [p(0, 0, 1080, 1600, beat.art, beat.focus, { zoom: 1.03, tone: 'poster' })],
      bubbleSlots: [],
      caption: null,
      zones: {
        kicker: zone(54, 58, 600),
        corner: zone(760, 58, 270),
        title: zone(50, 1120, 980),
        chapter: zone(54, 1446, 700),
        tagline: zone(54, 1492, 800),
        credits: zone(54, 1550, 900),
      },
      baseEffects: ['lightleak', 'aura', 'particles', 'vignette', 'grain'],
    };
  }

  // ----------------------------------------------------------------- cast
  if (beat.kind === 'cast') {
    const xs = [36, 292, 548, 804];
    return {
      layout: 'cast',
      variant: 'lineup',
      height: q(1120),
      panels: [p(0, 0, 1080, 1120, beat.art, [0.5, 0.4], { tone: 'dark', zoom: 1.16 })],
      bubbleSlots: [],
      caption: zone(36, 1040, 500),
      cutoutSlots: xs.map((x, i) => ({
        x: q(x), y: q(290), w: q(240), h: q(340),
        labelY: q(690), index: i + 1,
      })),
      zones: {
        kicker: zone(54, 82, 800),
        title: zone(50, 112, 980),
        subtitle: zone(54, 232, 900),
        rule: zone(54, 258, 300),
      },
      baseEffects: ['aura', 'dust', 'vignette', 'grain'],
    };
  }

  // ------------------------------------------------------------ establish
  if (beat.kind === 'establish') {
    if (variant === 'inset') {
      return {
        layout: 'establish',
        variant,
        height: q(1180),
        panels: [
          p(0, 0, 1080, 820, beat.art, beat.focus),
          p(700, 610, 320, 300, beat.art2 || beat.art, beat.art2 ? beat.focus : [0.7, 0.6], { r: 16, zoom: 1.12 }),
        ],
        bubbleSlots: [],
        caption: zone(36, 846, 520),
        baseEffects: ['dust', 'vignette', 'grain'],
      };
    }
    return {
      layout: 'establish',
      variant: 'wide',
      height: q(1080),
      panels: [p(0, 0, 1080, 1080, beat.art, beat.focus, { zoom: 1.02 })],
      bubbleSlots: [],
      caption: zone(36, 900, 520),
      baseEffects: ['dust', 'vignette', 'grain'],
    };
  }

  // ------------------------------------------------------------- dialogue
  if (beat.kind === 'dialogue') {
    const offset = variant === 'offset';
    return {
      layout: 'dialogue',
      variant,
      height: q(1180),
      panels: offset
        ? [
            p(0, 0, 820, 620, beat.art, [0.4, 0.3]),
            p(260, 640, 820, 500, beat.art2 || beat.art, [0.68, 0.45], { r: 16 }),
          ]
        : [
            p(0, 0, 760, 650, beat.art, [0.46, 0.3]),
            p(320, 660, 760, 500, beat.art2 || beat.art, [0.7, 0.44], { r: 16 }),
          ],
      bubbleSlots: [
        bubble(40, 440, 420, 280, 600, 'left'),
        bubble(600, 960, 420, 850, 880, 'right'),
      ],
      caption: zone(800, 40, 240),
      baseEffects: ['dust', 'vignette', 'grain'],
    };
  }

  // --------------------------------------------------------------- reveal
  if (beat.kind === 'reveal') {
    if (variant === 'framed') {
      return {
        layout: 'reveal',
        variant,
        height: q(1500),
        panels: [p(54, 54, 972, 980, beat.art, beat.focus, { r: 18, zoom: 1.06 })],
        bubbleSlots: [bubble(110, 760, 450, 360, 620, 'left')],
        caption: null,
        zones: {
          kicker: zone(70, 1070, 700),
          title: zone(68, 1110, 950),
          subtitle: zone(70, 1200, 900),
        },
        baseEffects: ['aura', 'particles', 'lightleak', 'vignette', 'grain'],
      };
    }
    return {
      layout: 'reveal',
      variant,
      height: q(1500),
      panels: [p(0, 0, 1080, 1040, beat.art, beat.focus, { clip: 'slant-b', zoom: 1.04 })],
      bubbleSlots: [bubble(60, 750, 460, 360, 700, 'left')],
      caption: null,
      zones: {
        kicker: zone(60, 1050, 800),
        title: zone(56, 1090, 960),
        subtitle: zone(60, 1210, 900),
      },
      baseEffects: ['aura', 'particles', 'lightleak', 'vignette', 'grain'],
    };
  }

  // --------------------------------------------------------------- action
  if (beat.kind === 'action') {
    if (variant === 'split') {
      return {
        layout: 'action',
        variant,
        height: q(1500),
        panels: [
          p(0, 0, 700, 860, beat.art, [0.4, 0.35]),
          p(710, 0, 370, 860, beat.art2 || beat.art, [0.5, 0.4], { r: 0 }),
          p(0, 872, 1080, 628, beat.art2 || beat.art, [0.5, 0.5], { clip: 'slant-tl', zoom: 1.04 }),
        ],
        bubbleSlots: [bubble(60, 620, 430, 330, 700, 'right')],
        caption: zone(600, 40, 440),
        baseEffects: ['speedlines', 'aura', 'particles', 'glitch', 'vignette', 'grain'],
      };
    }
    return {
      layout: 'action',
      variant,
      height: q(1500),
      panels: [
        p(0, 0, 1080, 820, beat.art, beat.focus, { zoom: 1.03 }),
        p(0, 832, 520, 420, beat.art2 || beat.art, [0.5, 0.45], { clip: 'slant-tr', r: 0 }),
        p(548, 832, 532, 420, beat.art, [0.4, 0.35], { clip: 'slant-tl', r: 0 }),
        p(0, 1264, 1080, 236, beat.art2 || beat.art, [0.5, 0.9], { tone: 'dark', zoom: 1.5 }),
      ],
      bubbleSlots: [bubble(60, 600, 430, 300, 760, 'right')],
      caption: zone(600, 40, 440),
      baseEffects: ['speedlines', 'aura', 'particles', 'glitch', 'vignette', 'grain'],
    };
  }

  // --------------------------------------------------------------- impact
  if (beat.kind === 'impact') {
    return {
      layout: 'impact',
      variant,
      height: q(1280),
      panels: [p(0, 0, 1080, 1280, beat.art, beat.focus, { zoom: 1.06, tone: 'impact' })],
      bubbleSlots: [],
      caption: zone(36, 40, 430),
      zones: {
        kicker: zone(54, 930, 900),
        title: zone(50, 960, 980),
        subtitle: zone(54, 1120, 900),
      },
      baseEffects: ['aura', 'speedlines', 'particles', 'glitch', 'vignette', 'grain'],
    };
  }

  // ------------------------------------------------------------ aftermath
  if (beat.kind === 'aftermath') {
    const wide = variant === 'wide';
    return {
      layout: 'aftermath',
      variant,
      height: q(wide ? 1160 : 1100),
      panels: [
        p(0, 0, 1080, wide ? 720 : 760, beat.art, beat.focus, { zoom: 1.02 }),
        p(0, wide ? 730 : 770, 1080, wide ? 430 : 330, beat.art, [0.5, 0.62], { tone: 'dark', zoom: 1.1 }),
      ],
      bubbleSlots: [bubble(610, 790, 420, 850, 900, 'right')],
      caption: zone(36, wide ? 772 : 800, 500),
      baseEffects: ['dust', 'vignette', 'grain'],
    };
  }

  // ------------------------------------------------------------------ end
  return {
    layout: 'end',
    variant: 'card',
    height: q(1000),
    panels: [p(0, 0, 1080, 1000, beat.art, beat.focus, { tone: 'end', zoom: 1.04 })],
    bubbleSlots: [],
    caption: null,
    zones: {
      kicker: zone(70, 240, 760),
      title: zone(64, 292, 960),
      subtitle: zone(70, 430, 900),
      text: zone(70, 500, 780),
      next: zone(70, 720, 900),
    },
    baseEffects: ['vignette', 'grain'],
  };
}

export const variantChoices = {
  cast: () => 'lineup',
  establish: (beat) => (beat.intensity >= 0.45 ? 'inset' : 'wide'),
  dialogue: (beat) => (beat.intensity >= 0.55 ? 'offset' : 'stacked'),
  reveal: (beat) => (beat.intensity >= 0.75 ? 'framed' : 'full'),
  action: (beat) => (beat.intensity >= 0.8 ? 'strike' : 'split'),
  impact: (beat) => (beat.intensity >= 0.9 ? 'glitch' : 'shock'),
  aftermath: (beat) => (beat.intensity >= 0.6 ? 'wide' : 'quiet'),
  cover: () => 'poster',
  end: () => 'card',
};

export const variantReasons = {
  cast: () => 'kind cast → lineup (freigestellte Figuren, Akzentlicht pro Rolle)',
  establish: (beat, v) => (v === 'inset'
    ? `intensity ${beat.intensity.toFixed(2)} ≥ 0.45 → inset (zweite Blickachse)`
    : `intensity ${beat.intensity.toFixed(2)} < 0.45 → wide (ruhender Einstieg)`),
  dialogue: (beat, v) => (v === 'offset'
    ? `intensity ${beat.intensity.toFixed(2)} ≥ 0.55 → offset (Übergabe unter Spannung)`
    : `intensity ${beat.intensity.toFixed(2)} < 0.55 → stacked (lesbarer Dialog)`),
  reveal: (beat, v) => (v === 'framed'
    ? `intensity ${beat.intensity.toFixed(2)} ≥ 0.75 → framed (Dossier-Rahmen im Panel)`
    : `intensity ${beat.intensity.toFixed(2)} < 0.75 → full (Reveal ohne Rahmen)`),
  action: (beat, v) => (v === 'strike'
    ? `intensity ${beat.intensity.toFixed(2)} ≥ 0.80 → strike (Vollbreite + zwei Trefferachsen)`
    : `intensity ${beat.intensity.toFixed(2)} < 0.80 → split (vertikale Kollision)`),
  impact: (beat, v) => (v === 'glitch'
    ? `intensity ${beat.intensity.toFixed(2)} ≥ 0.90 → glitch (Bildbruch als Einschlag)`
    : `intensity ${beat.intensity.toFixed(2)} < 0.90 → shock (ein Schlag, ein Frame)`),
  aftermath: (beat, v) => (v === 'wide'
    ? `intensity ${beat.intensity.toFixed(2)} ≥ 0.60 → wide (Nachhall)`
    : `intensity ${beat.intensity.toFixed(2)} < 0.60 → quiet (leiser Auslauf)`),
  cover: () => 'kind cover → poster (Titel unten, Figur frei)',
  end: () => 'kind end → card (abschließende Regel)',
};
