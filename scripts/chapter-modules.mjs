// Scripts load chapter code through this door. chapter.config.mjs owns every
// module path, so no script spells a chapter directory.
import { pathToFileURL } from 'node:url';
import { CHAPTER, abs } from '../chapter.config.mjs';

export function loadChapterModule(name) {
  const rel = name === 'story' ? CHAPTER.story : CHAPTER.modules[name];
  if (!rel) throw new Error(`chapter.config.mjs: unbekanntes Modul ${name}`);
  return import(pathToFileURL(abs(rel)).href);
}
