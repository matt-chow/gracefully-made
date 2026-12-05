// Cosmetic, client-local traffic on main street: cars drive both lanes, brake for anyone on a crossing or in the lane
// ahead, queue behind each other, and a different car comes round each time one leaves the block.
import { CROSSINGS, LANES, ROAD, STREET_W, T } from '../../shared/townMap.ts';
import { env } from '../sprites.ts';
import { pool, sky, type Actor } from './render.ts';

interface Car { x: number; y: number; v: number; dir: 1 | -1; skin: number; brake: number }
const VARIANTS = 10, W = STREET_W * T, CRUISE = 75;
const cars: Car[] = [[200, 1, 1], [760, 0, 8], [1300, 1, 5], [1900, 0, 7], [2300, 1, 2], [1100, 0, 4]]
  .map(([x, l, skin]) => ({ x, y: LANES[l].y, dir: LANES[l].dir, v: 70, skin, brake: 0 }));

/** `people`: foot points in px. */
export function stepCars(dt: number, people: { x: number; y: number }[]) {
  for (const c of cars) {
    const ahead = (x: number) => (x - c.x) * c.dir;
    const crossing = CROSSINGS.some((col) => {
      const stop = ahead(T * col + (c.dir > 0 ? -10 : T * 3 + 10));
      return stop > 40 && stop < 110 && people.some((p) => p.x > T * col - 8 && p.x < T * (col + 3) + 8 && p.y > T * (ROAD.y0 - 1.5) && p.y < T * (ROAD.y1 + 0.5));
    });
    const inLane = people.some((p) => Math.abs(p.y - c.y) < 28 && ahead(p.x) > 30 && ahead(p.x) < 100);
    const queue = cars.some((o) => o !== c && o.y === c.y && ahead(o.x) > 0 && ahead(o.x) < 120);
    const want = crossing || inLane || queue ? 0 : CRUISE;
    c.brake = want < c.v ? 1 : 0;
    c.v += Math.max(-220 * dt, Math.min(60 * dt, want - c.v));
    c.x += c.v * c.dir * dt;
    if (c.x > W + 80 || c.x < -80) c.x = c.dir > 0 ? -80 : W + 80, c.skin = (c.skin + 3) % VARIANTS;
  }
}

/** Is (x, y) px inside a car's body? */
export const carAt = (x: number, y: number) => cars.some((c) => Math.abs(x - c.x) < 46 && y > c.y - 22 && y < c.y + 2);

export const carActors = (): Actor[] => cars.map((car) => ({
  x: car.x, y: car.y,
  draw: (c) => {
    env(c, `carE/${car.skin}`, Math.round(car.x), car.y, car.dir < 0);
    // headlights & brake lights only light up once it's dark enough to need them
    if (sky.dark > 0.2 || car.brake) {
      c.save();
      c.globalAlpha = car.brake ? 1 : Math.min(1, sky.dark * 1.3);
      env(c, `carE/${car.skin}@glow`, Math.round(car.x), car.y, car.dir < 0);
      c.restore();
    }
  },
  lights: (l, dark) => {
    if (dark < 0.2) return;
    pool(l, car.x + car.dir * 70, car.y - 8, 60, '#ffe3a0', dark);
    if (car.brake) pool(l, car.x - car.dir * 52, car.y - 10, 26, '#ff5040', 0.8);
  },
}));
