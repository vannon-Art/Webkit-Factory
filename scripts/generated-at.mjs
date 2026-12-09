// A build timestamp must come from the input, not from the wall clock.
// Without SOURCE_DATE_EPOCH the chapter has one fixed release timestamp, so a
// rebuild of unchanged sources gives the same report and proof bytes.
import { CHAPTER } from '../chapter.config.mjs';

export function generatedAt(env = process.env.SOURCE_DATE_EPOCH) {
  if (env === undefined || env === null || env === '') return CHAPTER.generatedAt;
  const text = String(env).trim();
  if (!/^\d+$/.test(text)) {
    throw new Error(`SOURCE_DATE_EPOCH muss eine ganze Zahl in Sekunden sein: ${text}`);
  }
  const date = new Date(Number(text) * 1000);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`SOURCE_DATE_EPOCH liegt außerhalb des gültigen Bereichs: ${text}`);
  }
  return date.toISOString();
}
