import { blit, ellipse, image, SHADOW } from '../pixel.mjs';
import { canvas, diff, finish } from './lib.mjs';

export const surface = () => canvas(320, 300, 160, 177);

/** Give all states the same crop, including any snow that extends the silhouette. */
export function states(name, paint, variants = {}, shadow, makeSurface = surface) {
  const render = (options) => {
    const c = makeSurface();
    paint(c, options);
    return finish(name, c);
  };
  const entries = [render({}), ...Object.values(variants).map(render)];
  const left = Math.min(...entries.map(({ anchor }) => -anchor[0]), shadow ? 4 - shadow[0] : Infinity);
  const top = Math.min(...entries.map(({ anchor }) => -anchor[1]), shadow ? 3 - shadow[1] : Infinity);
  const right = Math.max(...entries.map(({ img, anchor }) => img.w - anchor[0]), shadow ? 5 + shadow[0] : -Infinity);
  const bottom = Math.max(...entries.map(({ img, anchor }) => img.h - anchor[1]), shadow ? 4 + shadow[1] : -Infinity);
  const [base, ...layers] = entries.map((entry) => {
    const img = image(right - left, bottom - top);
    if (shadow) ellipse(img, 4 - left, 3 - top, ...shadow, SHADOW);
    blit(img, entry.img, -left - entry.anchor[0], -top - entry.anchor[1]);
    return { name, img, anchor: [-left, -top] };
  });
  return [base, ...layers.map((layer, i) => diff(name + Object.keys(variants)[i], base, layer))];
}

