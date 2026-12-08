// Storyboard- und Kausalitäts-Generator für Kapitel 01.
// Quelle der Wahrheit ist chapter01/chapter.json. Bestehende semantische Kanten
// aus graph.json bleiben erhalten; neue Panels bekommen lineare continues-Kanten.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHAPTER = path.join(ROOT, 'chapter01/chapter.json');
const GRAPH = path.join(ROOT, 'chapter01/graph.json');
const CSV = path.join(ROOT, 'chapter01/storyboard.csv');
const MMD = path.join(ROOT, 'chapter01/connections.mmd');

const data = JSON.parse(fs.readFileSync(CHAPTER, 'utf8'));
const panels = data.panels;
const PLAN_DIR = path.join(ROOT, 'out/chapter01/layer-plans');
const planById = new Map(
  (fs.existsSync(PLAN_DIR) ? fs.readdirSync(PLAN_DIR).filter((f) => f.endsWith('.json')) : [])
    .map((f) => JSON.parse(fs.readFileSync(path.join(PLAN_DIR, f), 'utf8')))
    .map((p) => [p.panelId, p]),
);
const layerStats = (p) => {
  const layers = planById.get(p.id)?.layers || [];
  return {
    layers: layers.length,
    plate: layers.filter((l) => l.type === 'plate').length,
    text: layers.filter((l) => l.type === 'text').length,
    overlay: layers.filter((l) => l.type === 'overlay').length,
    baked: layers.filter((l) => l.render === false).length,
  };
};
const ids = new Set(panels.map((p) => p.id));
const old = fs.existsSync(GRAPH) ? JSON.parse(fs.readFileSync(GRAPH, 'utf8')) : { nodes: [], edges: [], scenes: [] };

const timeFor = (p) => p.sceneLabel?.time || data.meta.time;
const locationFor = (p) => p.sceneLabel?.location || (p.kind === 'cover' ? 'New Paradigm City' : '');
const labelFor = (p) => p.sceneLabel?.location || p.kicker || p.title || p.caption || p.kind;

const nodes = panels.map((p) => {
  const prior = old.nodes?.find((n) => n.id === p.id) || {};
  return {
    id: p.id,
    label: prior.label || `${p.id} · ${p.caption || p.title || p.kind}`,
    scene: String(p.scene ?? '00').padStart(2, '0'),
    time: timeFor(p),
    kind: p.kind,
    location: locationFor(p),
    layerPlan: planById.has(p.id) ? `out/chapter01/layer-plans/${p.id}.json` : null,
    layers: (planById.get(p.id)?.layers || []).map((l) => ({ id: l.id, type: l.type, subtype: l.subtype || null, render: l.render !== false, bakedIntoPlate: Boolean(l.bakedIntoPlate), intent: l.intent })),
    layerCount: layerStats(p).layers,
    plateLayers: layerStats(p).plate,
    textLayers: layerStats(p).text,
    overlayLayers: layerStats(p).overlay,
    bakedLayers: layerStats(p).baked,
  };
});

const edges = (old.edges || []).filter((e) => ids.has(e.from) && ids.has(e.to) && e.from !== e.to);
const hasEdge = (a, b) => edges.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
for (let i = 1; i < panels.length; i++) {
  const a = panels[i - 1].id, b = panels[i].id;
  if (!hasEdge(a, b)) {
    edges.push({ from: a, to: b, relation: 'continues', label: 'linearer Schnitt', evidence: 'Panel-Reihenfolge in chapter.json' });
  }
}

const sceneMap = new Map();
for (const n of nodes) {
  if (!sceneMap.has(n.scene)) sceneMap.set(n.scene, []);
  sceneMap.get(n.scene).push(n);
}
const priorScenes = new Map((old.scenes || []).map((s) => [String(s.id).padStart(2, '0'), s]));
const scenes = [...sceneMap.entries()].map(([id, ns]) => {
  const prior = priorScenes.get(id);
  return {
    id,
    time: ns[0].time,
    location: ns[0].location,
    panelIds: ns.map((n) => n.id),
    summary: prior?.summary || `${ns.length} Panels in Szene ${id}.`,
  };
});

const incoming = (id) => edges.filter((e) => e.to === id);
const outgoing = (id) => edges.filter((e) => e.from === id);
const rels = (arr, relation) => arr.filter((e) => e.relation === relation).map((e) => `${e.relation}: ${e.label}`).join('; ');

const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const compact = (v) => (v ? JSON.stringify(v) : '');
const csvRows = [
  ['panel_id', 'scene', 'time', 'location', 'kind', 'height', 'art', 'overlay', 'label', 'text', 'dialogue', 'terminal', 'game', 'ui', 'note', 'seven', 'layers', 'plate_layer', 'text_layers', 'overlay_layers', 'baked_layers', 'causes', 'payoffs', 'status'],
];
for (const p of panels) {
  const out = outgoing(p.id), inc = incoming(p.id);
  csvRows.push([
    p.id,
    String(p.scene ?? '00').padStart(2, '0'),
    timeFor(p),
    locationFor(p),
    p.kind,
    p.height,
    p.art || '',
    p.overlay || '',
    labelFor(p),
    p.caption || '',
    (p.dialogue || []).map((d) => `${d.speaker}: ${d.text}`).join(' | '),
    compact(p.terminal),
    compact(p.game),
    compact(p.ui),
    compact(p.note),
    compact(p.seven),
    layerStats(p).layers,
    layerStats(p).plate,
    layerStats(p).text,
    layerStats(p).overlay,
    layerStats(p).baked,
    [rels(out, 'causes'), rels(out, 'reveals'), rels(out, 'pays-off')].filter(Boolean).join('; '),
    [rels(inc, 'pays-off'), rels(inc, 'causes')].filter(Boolean).join('; '),
    'scripted',
  ]);
}
fs.writeFileSync(CSV, '\uFEFF' + csvRows.map((r) => r.map(q).join(',')).join('\n') + '\n');

const mid = (id) => id.replace(/[^A-Za-z0-9_]/g, '_');
const mmd = ['flowchart TD'];
for (const s of scenes) {
  const ns = nodes.filter((n) => n.scene === s.id);
  mmd.push(`  subgraph S${s.id}["${s.id} · ${s.time} · ${s.location || '—'}"]`);
  for (const n of ns) {
    const text = String(n.label).replace(/"/g, "'").slice(0, 95);
    mmd.push(`    ${mid(n.id)}["${n.id} · ${text}"]`);
  }
  mmd.push('  end');
}
for (const e of edges) {
  mmd.push(`  ${mid(e.from)} -->|${e.relation}: ${String(e.label).replace(/[|"]/g, '/')}| ${mid(e.to)}`);
}
fs.writeFileSync(MMD, mmd.join('\n') + '\n');

const version = old.version || '1.0.0';
const versionParts = version.split('.').map(Number);
if (old.nodes?.length !== nodes.length || old.scenes?.length !== scenes.length) versionParts[1] += 1;
versionParts[2] += 1;
const layerCoverage = {
  panels: panels.length,
  plans: panels.filter((p) => planById.has(p.id)).length,
  plateLayers: panels.reduce((n, p) => n + layerStats(p).plate, 0),
  textLayers: panels.reduce((n, p) => n + layerStats(p).text, 0),
  overlayLayers: panels.reduce((n, p) => n + layerStats(p).overlay, 0),
  bakedLayers: panels.reduce((n, p) => n + layerStats(p).baked, 0),
};
fs.writeFileSync(path.join(ROOT, 'out/chapter01/coverage.md'), `# V1-Regie- und Layerabdeckung\n\nSzene: ${data.meta.chapter} · ${panels.length} Seiten\n\n| Kriterium | Wert |\n| --- | --- |\n| Layer-Pläne | ${layerCoverage.plans}/${layerCoverage.panels} |\n| plate-Layer | ${layerCoverage.plateLayers} |\n| Text-Layer (baked) | ${layerCoverage.textLayers} |\n| Overlay-Layer (baked) | ${layerCoverage.overlayLayers} |\n| gebackene Layer | ${layerCoverage.bakedLayers} |\n\n## Ehrliche Grenze\n\nDie V1-Seiten sind flache Raster. Der \`plate\`-Layer ist die Rasterbasis, keine semantische Figur und kein semantischer Hintergrund. Text- und Overlay-Layer sind aus \`chapter.json\` abgeleitet, liegen aber bereits im Raster; sie sind als \`render: false\` / \`bakedIntoPlate: true\` markiert und werden nicht doppelt gezeichnet.\n`);
const graph = {
  ...old,
  version: versionParts.join('.'),
  chapter: data.meta.chapter,
  title: data.meta.title,
  source: 'chapter01/chapter.json',
  updatedAt: new Date().toISOString(),
  updatePolicy: {
    sourceOfTruth: 'chapter01/chapter.json',
    regenerate: 'node chapter01/build-graph.mjs',
    trigger: 'Nach jeder Contract-Änderung: neue Panels, Szenen, Dialoge oder Kausalbeziehungen.',
    procedure: [
      'chapter.json parsen und Panel-IDs validieren.',
      'Nodes aus panels erzeugen; bestehende semantische Metadaten erhalten.',
      'Bestehende Kanten behalten, wenn beide Endpunkte existieren.',
      'Für neue benachbarte Panels lineare continues-Kanten ergänzen.',
      'CSV, Mermaid und graph.json gemeinsam schreiben.',
    ],
    invariants: [
      'Jedes Panel hat genau einen Node.',
      'Jede Kante referenziert existierende Node-IDs.',
      'Keine Self-Loops.',
      'Die lineare Panel-Reihenfolge bleibt als continues-Kette erhalten.',
    ],
  },
  nodes,
  edges,
  scenes,
  layerCoverage,
};
fs.writeFileSync(GRAPH, JSON.stringify(graph, null, 2) + '\n');

console.log(`graph ${graph.version}: ${nodes.length} nodes, ${edges.length} edges, ${scenes.length} scenes`);
console.log(`csv -> ${path.relative(ROOT, CSV)}`);
console.log(`mmd -> ${path.relative(ROOT, MMD)}`);
console.log(`json -> ${path.relative(ROOT, GRAPH)}`);
