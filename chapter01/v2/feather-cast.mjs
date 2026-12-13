// Feather the alpha edge of every cast cutout before it enters the compositor.
// RGB stays untouched; only the mask gets a short opaque-to-transparent ramp.
// This is the seam-prevention step, not a post-hoc blur over the finished panel.
import sharp from 'sharp';
import { loadCast } from './cast.mjs';
import { ROOT } from '../../chapter.config.mjs';

const cast = loadCast();
let changed = 0;
for (const character of cast.characters) {
  for (const variant of character.variants) {
    // Store cutouts are not touched from here: their bytes are the store's,
    // and this tool rewrites in place. Only the repo's local cutouts are
    // feathered; the store variant is skipped and named.
    if (!variant.file) {
      console.log(`skipped ${variant.id} (store asset ${variant.store})`);
      continue;
    }
    const file = `${ROOT}/${variant.file}`;
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const alpha = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
      .extractChannel(3)
      .blur(1.1)
      .raw()
      .toBuffer();
    for (let i = 0; i < alpha.length; i += 1) data[i * 4 + 3] = alpha[i];
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toFile(file);
    changed += 1;
    console.log(`feathered ${variant.id} ${info.width}x${info.height}`);
  }
}
console.log(`cast alpha feather: ${changed}/${cast.characters.flatMap((character) => character.variants).length} cutouts`);
