// Print one page recipe as JSON. The argument is a beat ID (B01) or a page ID
// (ABN-ACT-01). A page with several beats merges them, because the recipe is
// a page, not a beat: the heaviest beat picks the layout.

import { compilePage } from './recipe.mjs';
import { loadStory, validateStory } from './schema.mjs';

const HELP = `npm run story:recipe -- <beat|page>

  B01            Rezept der Seite, auf der B01 liegt
  ABN-ACT-01     Rezept dieser Seite (mehrere Beats werden zusammengelegt)
  --help         Diese Hilfe

Gibt das Rezept als JSON aus. Kein Modell, keine Uhr, keine Datei.`;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(HELP);
  process.exit(0);
}

const target = args[0];
if (!target) {
  console.error(HELP);
  process.exit(2);
}

const story = loadStory();
const validation = validateStory(story);
if (!validation.ok) {
  console.error(`REZEPT FAIL: Story ungültig\n- ${validation.errors.join('\n- ')}`);
  process.exit(2);
}

const beat = story.beats.find((entry) => entry.id === target);
const page = beat ? (beat.pages ?? [])[0] : target;
if (!page) {
  console.error(`REZEPT FAIL: ${target} hat keine Seite`);
  process.exit(2);
}

const beats = story.beats.filter((entry) => (entry.pages ?? []).includes(page));
if (beats.length === 0) {
  console.error(`REZEPT FAIL: keine Seite „${target}“`);
  process.exit(2);
}

try {
  console.log(JSON.stringify(compilePage(page, beats), null, 2));
} catch (error) {
  console.error(`REZEPT FAIL: ${error.message}`);
  process.exit(2);
}
