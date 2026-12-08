// Beweist die Austauschbarkeit: alle drei Formate müssen kanonisch gleich sein
// und denselben Art-Shuffler-Plan erzeugen.
import assert from 'node:assert/strict';
import { loadContract, canonicalJson } from './load.mjs';
import { planChapter } from './shuffle.mjs';

const files = ['webtoon/story.json', 'webtoon/story.yaml', 'webtoon/story.xml'];
const loaded = files.map((f) => loadContract(f));
const base = canonicalJson(loaded[0].contract);

for (let i = 1; i < loaded.length; i++) {
  assert.equal(canonicalJson(loaded[i].contract), base, `${files[i]} weicht vom JSON-Contract ab`);
}

const plans = loaded.map((l) => planChapter(l.contract));
const basePlan = canonicalJson(plans[0]);
for (let i = 1; i < plans.length; i++) {
  assert.equal(canonicalJson(plans[i]), basePlan, `${files[i]} erzeugt einen anderen Plan`);
}

console.log(`contract ok: ${files.join(' = ')}`);
console.log(`bytes canonical: ${base.length}`);
console.log(`plan ok: ${plans[0].pages.length} pages, ${plans[0].totalHeight}px, ${plans[0].pages.map((p) => p.layoutId).join(' | ')}`);
