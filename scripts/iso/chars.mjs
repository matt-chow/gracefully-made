import { mkdirSync, writeFileSync } from 'node:fs';
import { buildCharacters, characterNames } from '../character-art.mjs';
import { origin, streetHand, streetPainters, streetPose } from '../character-art-small.mjs';
import { contactSheet, png } from '../pixel.mjs';
import { characterPreview, detailsPreview, scalePreview } from './preview-chars.mjs';

export const icharNames = characterNames;
export const ichars = buildCharacters('ichars', streetPose, streetHand, {
  cell: [24, 32], origin, outlineWidth: 1, painters: streetPainters,
});

export function writeIcharContactSheet(original = buildCharacters('chars'), iso) {
  const sheets = new URL('../../docs/contact/', import.meta.url);
  const previews = new URL('../../docs/iso/', import.meta.url);
  mkdirSync(sheets, { recursive: true });
  mkdirSync(previews, { recursive: true });
  writeFileSync(new URL('ichars.png', sheets), png(contactSheet(ichars)));
  writeFileSync(new URL('chars-sheet.png', previews), png(characterPreview(ichars)));
  writeFileSync(new URL('chars-original.png', previews), png(characterPreview(original)));
  writeFileSync(new URL('chars-scale.png', previews), png(scalePreview(ichars, iso)));
  writeFileSync(new URL('details-sheet.png', previews), png(detailsPreview(ichars)));
}
