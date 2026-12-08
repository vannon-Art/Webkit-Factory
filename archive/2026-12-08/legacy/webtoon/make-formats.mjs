// Schreibt story.yaml und story.xml aus story.json.
// Die drei Dateien sind danach gleichwertige Contracts; verify-contracts prüft das.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const here = import.meta.dirname;
const story = JSON.parse(fs.readFileSync(path.join(here, 'story.json'), 'utf8'));

fs.writeFileSync(path.join(here, 'story.yaml'), YAML.stringify(story, { lineWidth: 0 }));

const esc = (s) => String(s)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const attr = (key, value) => {
  if (value === undefined || value === null || value === '') return '';
  const v = Array.isArray(value) ? value.join(',') : value;
  return ` ${key}="${esc(v)}"`;
};

const beatXml = (beat) => {
  const attrs = [
    ['id', beat.id], ['kind', beat.kind], ['emotion', beat.emotion],
    ['intensity', beat.intensity], ['art', beat.art], ['art2', beat.art2],
    ['focus', beat.focus], ['kicker', beat.kicker], ['subtitle', beat.subtitle],
    ['chapter', beat.chapter], ['tagline', beat.tagline], ['caption', beat.caption],
    ['credits', beat.credits], ['next', beat.next], ['cast', beat.cast],
  ].map(([k, v]) => attr(k, v)).join('');

  const children = [];
  const beatTitle = Array.isArray(beat.title) ? beat.title : beat.title ? [beat.title] : [];
  if (beatTitle.length) children.push(`    <title>${esc(beatTitle.join('|'))}</title>`);
  if (beat.text) children.push(`    <text>${esc(beat.text)}</text>`);
  for (const n of beat.narration || []) {
    children.push(`    <narration${attr('style', n.style)}${attr('x', n.x)}${attr('y', n.y)}${attr('w', n.w)}>${esc(n.text)}</narration>`);
  }
  for (const d of beat.dialogue || []) {
    children.push(`    <dialogue${attr('speaker', d.speaker)}${attr('side', d.side)}${attr('style', d.style)}>${esc(d.text)}</dialogue>`);
  }
  for (const s of beat.sfx || []) {
    const sa = ['text', 'x', 'y', 'size', 'rotate', 'color'].map((k) => attr(k, s[k])).join('');
    children.push(`    <sfx${sa}/>`);
  }
  return `  <beat${attrs}>\n${children.join('\n')}\n  </beat>`;
};

const palette = story.meta.palette || {};
const metaAttrs = ['series', 'chapter', 'title', 'tagline', 'location', 'width', 'seed', 'credits']
  .map((k) => attr(k, story.meta[k])).join('');
const paletteAttrs = Object.entries(palette).map(([k, v]) => attr(k, v)).join('');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<webtoon${attr('format', story.format)}>
  <meta${metaAttrs}>
    <palette${paletteAttrs}/>
  </meta>
  <cast>
${Object.entries(story.cast).map(([id, a]) => `    <agent${attr('id', id)}${attr('name', a.name)}${attr('role', a.role)}${attr('color', a.color)}${attr('cutout', a.cutout)}/>`).join('\n')}
  </cast>
  <beats>
${story.beats.map(beatXml).join('\n')}
  </beats>
</webtoon>
`;
fs.writeFileSync(path.join(here, 'story.xml'), xml);
console.log('geschrieben: webtoon/story.yaml, webtoon/story.xml');
