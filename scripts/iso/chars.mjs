import { mkdirSync, writeFileSync } from 'node:fs';
import { buildCharacters, characterNames, pose } from '../character-art.mjs';
import { contactSheet, png } from '../pixel.mjs';
import { characterPreview } from './preview-chars.mjs';

// Paint the left-facing pair, then reflect around the ground origin for SE and NE.
function diagonalPose(dir, frame) {
  const back = dir % 2 === 1;
  const state = pose(1, frame);
  const { body, stride, hands } = state;
  // Index 0 is the near arm. Keep both working hands on the visible front panel.
  const forward = back ? -stride : stride;
  let posedHands = [[24 + forward, 29 + body - forward], [10 - forward, 29 + body + forward]];
  if (frame >= 6 && frame <= 9) {
    const [far, near] = hands.toReversed();
    posedHands = [[near[0] + 8, near[1]], [far[0] + 2, far[1]]];
  }
  if (frame === 10) posedHands[1] = [12, 26];
  return { ...state, back, hands: posedHands, headX: 16, diagonal: true, mirror: dir >= 2 };
}

export const icharNames = characterNames;
export const ichars = buildCharacters('ichars', diagonalPose, ({ hands, mirror }) => {
  const [x, y] = hands[1];
  return [mirror ? 32 - x : x, y + 1];
});

export function writeIcharContactSheet(original = buildCharacters('chars')) {
  const sheets = new URL('../../docs/contact/', import.meta.url);
  const previews = new URL('../../docs/iso/', import.meta.url);
  mkdirSync(sheets, { recursive: true });
  mkdirSync(previews, { recursive: true });
  writeFileSync(new URL('ichars.png', sheets), png(contactSheet(ichars)));
  writeFileSync(new URL('chars-sheet.png', previews), png(characterPreview(ichars)));
  writeFileSync(new URL('chars-original.png', previews), png(characterPreview(original)));
}
