// Release identity: „Kapitel X Teil Y" — the public name of one built part.
//
// A release is the published, built chapter part. The repo keeps the inputs
// (contracts, story, cast, templates); the built pages/PDF/preview live in
// the GitHub Release assets. Scrolling the Releases list reads like
// scrolling a manga: newest part on top, older parts below.
//
// Numbering is explicit, never derived from git history or a wall clock:
//   chapter: number from chapter.config.mjs (CHAPTER.number, e.g. '01')
//   part:    RELEASE_PART env (default CHAPTER.releasePart, e.g. 1)
// Env overrides exist for CI/manual publishes:
//   RELEASE_CHAPTER=02 RELEASE_PART=3 node scripts/package-release.mjs
import { CHAPTER } from '../chapter.config.mjs';

const pad2 = (n) => String(n).padStart(2, '0');

export function releaseIdentity(env = process.env) {
  // Empty strings (CI inputs when unset) fall back to the chapter defaults.
  const pick = (v) => (v == null || String(v).trim() === '' ? null : String(v).trim());
  const chapterRaw = pick(env.RELEASE_CHAPTER) ?? String(CHAPTER.number ?? '01').trim();
  const chapterNum = Number(chapterRaw);
  if (!Number.isInteger(chapterNum) || chapterNum < 1) {
    throw new Error(`RELEASE_CHAPTER muss eine positive Zahl sein: ${chapterRaw}`);
  }
  const partRaw = pick(env.RELEASE_PART) ?? String(CHAPTER.releasePart ?? 1).trim();
  const partNum = Number(partRaw);
  if (!Number.isInteger(partNum) || partNum < 1) {
    throw new Error(`RELEASE_PART muss eine positive Zahl sein: ${partRaw}`);
  }
  const chapter = pad2(chapterNum);
  const part = pad2(partNum);
  return {
    chapter, part, chapterNum, partNum,
    title: `Kapitel ${chapter} Teil ${part}`,
    tag: `kapitel-${chapter}-teil-${part}`,
    slug: `kapitel-${chapter}-teil-${part}`,
  };
}
