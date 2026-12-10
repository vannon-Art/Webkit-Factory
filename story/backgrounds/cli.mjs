#!/usr/bin/env node
// Command line for the background kit.
//
//   render <scene> <view> [--out <dir>]   print one view as SVG, or write it
//   all [--out <dir>] [--png]             every scene x view, masks and index
//   check                                 validate, render, assert; exit 0 only if all holds
//
// No clock and no random number: two runs write byte-identical files.

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

import { DIR, VIEW_IDS, checkScenes, loadRig, loadLocations } from './scene.schema.mjs';
import { renderView } from './render.mjs';

const INDEX_FORMAT = 'agent-factory.background-index/1';
const DEFAULT_OUT = path.join(DIR, 'out');

const HELP = `npm run bg:render -- <scene> <view> [--out <dir>]
npm run bg:masks -- [--out <dir>] [--png]
npm run bg:check

  scene   backstreet | city-street | workshop (later: all ten)
  view    front | left | back | right

bg:render prints one SVG on stdout. With --out it writes <dir>/<scene>/<view>.svg.
bg:masks writes <dir>/<scene>/<view>.svg, <view>.reflection.svg,
<view>.masks/{glass,frame,opening,silhouette}.svg and index.json. --png also
writes PNG copies with sharp, which the repo already uses for raster output.
bg:check validates every scene, renders all scenes x 4 views and asserts the
masks and the view hashes. It writes nothing.`;

const [command = 'help', ...rawArgs] = process.argv.slice(2);
const args = [...rawArgs];
const flag = (name) => {
  const index = args.indexOf(name);
  if (index < 0) return null;
  const value = args[index + 1];
  if (value === undefined || value.startsWith('--')) {
    console.error(`${name} needs a directory.`);
    process.exit(2);
  }
  args.splice(index, 2);
  return value;
};
const outArg = flag('--out');
const png = args.includes('--png');
const positional = args.filter((arg) => arg !== '--png');

const sha256 = (text) => createHash('sha256').update(text).digest('hex');

function fail(message) {
  console.error(`BG FAIL: ${message}`);
  process.exit(2);
}

function sceneMap() {
  let result;
  try {
    result = checkScenes();
  } catch (error) {
    fail(`cannot load scenes: ${error.message}`);
  }
  if (!result.ok) {
    console.error('BG FAIL: scenes are not valid');
    for (const error of result.errors) console.error(`- ${error}`);
    process.exit(2);
  }
  return { ...result, byId: new Map(result.entries.map((entry) => [entry.scene.id, entry.scene])) };
}

function writeFile(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
}

async function writePng(svg, file) {
  const { default: sharp } = await import('sharp');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await sharp(Buffer.from(svg)).png().toFile(file);
}

function renderScene(scene, view) {
  try {
    return renderView(scene, view);
  } catch (error) {
    fail(error.message);
  }
}

const sceneViewFiles = (result) => [
  { name: `${result.view}.svg`, kind: 'view', svg: result.svg },
  { name: `${result.view}.reflection.svg`, kind: 'reflection', svg: result.reflection.svg },
  ...['glass', 'frame', 'opening', 'silhouette'].map((mask) => ({
    name: `${result.view}.masks/${mask}.svg`, kind: 'mask', mask, svg: result.masks[mask],
  })),
];

async function commandRender() {
  const [sceneId, viewId] = positional;
  if (!sceneId || !viewId) fail('render needs a scene id and a view id');
  if (!VIEW_IDS.includes(viewId)) fail(`unknown view “${viewId}”, expect ${VIEW_IDS.join(', ')}`);
  const scenes = sceneMap();
  const scene = scenes.byId.get(sceneId);
  if (!scene) fail(`unknown scene “${sceneId}”, found ${[...scenes.byId.keys()].join(', ')}`);
  const result = renderScene(scene, viewId);
  if (!outArg) {
    process.stdout.write(`${result.svg}\n`);
    return;
  }
  const file = path.join(outArg, sceneId, `${viewId}.svg`);
  writeFile(file, `${result.svg}\n`);
  if (png) await writePng(result.svg, path.join(outArg, sceneId, `${viewId}.png`));
  console.log(file);
}

async function commandAll() {
  const scenes = sceneMap();
  const out = outArg ?? DEFAULT_OUT;
  const files = [];
  for (const { scene } of scenes.entries) {
    for (const view of VIEW_IDS) {
      const result = renderScene(scene, view);
      for (const item of sceneViewFiles(result)) {
        const relative = path.posix.join(scene.id, item.name);
        const file = path.join(out, scene.id, item.name);
        writeFile(file, `${item.svg}\n`);
        files.push({
          path: relative,
          scene: scene.id,
          view,
          kind: item.kind,
          ...(item.mask ? { mask: item.mask } : {}),
          width: result.width,
          height: result.height,
          sha256: sha256(`${item.svg}\n`),
        });
        if (png) {
          const pngFile = file.replace(/\.svg$/, '.png');
          await writePng(item.svg, pngFile);
          files.push({
            path: path.posix.join(scene.id, item.name.replace(/\.svg$/, '.png')),
            scene: scene.id,
            view,
            kind: item.kind,
            ...(item.mask ? { mask: item.mask } : {}),
            width: result.width,
            height: result.height,
            sha256: createHash('sha256').update(fs.readFileSync(pngFile)).digest('hex'),
          });
        }
      }
    }
  }
  files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const rig = loadRig();
  const locations = loadLocations();
  const index = {
    format: INDEX_FORMAT,
    rig: { eyeHeight: rig.eyeHeight, fovDeg: rig.fovDeg, horizon: rig.horizon, views: rig.views },
    locations,
    scenes: scenes.entries.map(({ scene }) => ({
      id: scene.id,
      label: scene.label,
      location: scene.location,
      views: [...VIEW_IDS],
    })),
    files,
  };
  writeFile(path.join(out, 'index.json'), `${JSON.stringify(index, null, 2)}\n`);
  console.log(`bg:masks: ${scenes.entries.length} scenes x ${VIEW_IDS.length} views, ${files.length} files -> ${out}`);
}

function commandCheck() {
  const scenes = sceneMap();
  const problems = [];
  let views = 0;
  let masks = 0;
  for (const { scene } of scenes.entries) {
    const hashes = new Map();
    const cutoutIds = [
      ...scene.cutouts.openings.map((opening) => opening.id),
      ...scene.cutouts.reflective.map((entry) => entry.id),
    ];
    for (const view of VIEW_IDS) {
      const result = renderScene(scene, view);
      views += 1;
      if (!result.svg.startsWith('<svg') || !result.svg.endsWith('</svg>')) problems.push(`${scene.id}/${view}: view is not one SVG document`);
      if (result.width !== scene.size.width || result.height !== scene.size.height) problems.push(`${scene.id}/${view}: view size differs from the scene`);
      if (result.view !== view) problems.push(`${scene.id}/${view}: result names “${result.view}”`);
      for (const id of cutoutIds) {
        if (!result.svg.includes(`data-cutout="${id}"`)) problems.push(`${scene.id}/${view}: cutout “${id}” is missing from the view`);
      }
      for (const mask of ['glass', 'frame', 'opening', 'silhouette']) {
        const svg = result.masks[mask];
        masks += 1;
        if (typeof svg !== 'string' || !svg.startsWith('<svg') || !svg.endsWith('</svg>')) problems.push(`${scene.id}/${view}: mask “${mask}” is not one SVG document`);
        if (!svg.includes(`width="${scene.size.width}"`) || !svg.includes(`height="${scene.size.height}"`)) problems.push(`${scene.id}/${view}: mask “${mask}” has the wrong size`);
        if (/Gradient/.test(svg)) problems.push(`${scene.id}/${view}: mask “${mask}” contains a gradient`);
      }
      if (!result.masks.silhouette.includes('fill="#fff"')) problems.push(`${scene.id}/${view}: silhouette is empty`);
      if (!result.masks.glass.includes('fill="#fff"')) problems.push(`${scene.id}/${view}: glass mask is empty`);
      if (!result.reflection.svg.startsWith('<svg')) problems.push(`${scene.id}/${view}: reflection is not SVG`);
      const hash = sha256(result.svg);
      if (hashes.has(hash)) problems.push(`${scene.id}: “${view}” and “${hashes.get(hash)}” are the same image`);
      hashes.set(hash, view);
    }
  }
  if (masks !== views * 4) problems.push(`mask count ${masks} != ${views * 4}`);
  if (views !== scenes.entries.length * VIEW_IDS.length) problems.push(`view count ${views} != ${scenes.entries.length * VIEW_IDS.length}`);
  if (problems.length) {
    console.error('BG CHECK FAIL');
    for (const problem of problems) console.error(`- ${problem}`);
    process.exit(1);
  }
  console.log(`BG CHECK PASS: ${scenes.entries.length} scenes x ${VIEW_IDS.length} views, ${masks} masks, all views differ.`);
}

if (command === 'help' || command === '--help' || command === '-h') {
  console.log(HELP);
} else if (command === 'render') {
  await commandRender();
} else if (command === 'all') {
  await commandAll();
} else if (command === 'check') {
  commandCheck();
} else {
  console.error(HELP);
  process.exit(2);
}
