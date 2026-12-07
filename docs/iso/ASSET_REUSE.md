# v2.1 iso town — asset reuse inventory (gate 1)

What the isometric outdoors keeps, what it re-projects, and what needs new art at gate 2.
Interiors and Barista VS are untouched by v2.1, so everything they draw stays as is.

## Kept as is (no change)

| Asset | Where | Why it survives |
|---|---|---|
| `public/assets/env.png` interior sprites (`interior`, `library`, `boardgame`, `lounge`, `gym`, `florist`, `rooms`, `cafe` modules) | `src/zones.ts`, `src/cafeView.ts` | Interiors stay top-down; the iso renderer is outdoor-only |
| `props.png`, `icons.png`, `ui.png`, `panel*.png`, `tiles.png` | HUD, menus, interiors, VS | Not projected |
| `chars.png` (4-direction character sheet) | `src/sprites.ts` `CharacterSpriteRenderer` | Used on the street unchanged for now (facing follows the screen, so 4 directions read as the 4 diagonals). Replaced at gate 2 |
| `strayMug` prop | street stray mugs | Drawn at the projected foot point, lifted by the surface height |
| Palette (`scripts/env/palette.mjs`) | pipeline | Shared ramps (BRICK, LIMESTONE, AWNING_RED, IRON, FOLIAGE…) are the source for every iso sprite |
| Pixel pipeline (`scripts/pixel.mjs`, `generate-pixel-assets.mjs`) | build | Same deterministic generator; iso modules plug in as new `art` arrays |
| Sky, grade, rain, drift, lamp pools (`src/town/render.ts`) | outdoor post-pass | Screen-space, so they work on the iso frame unchanged |
| Ambient audio (`src/audio.ts`) | street | Only the listener position math changed (2D distance from the café door) |

## Re-projected (same data, new drawing)

| Was | Now | Notes |
|---|---|---|
| Top-down street map (`src/town/map.ts`, deleted) | `shared/townMap.ts` | One logical tile grid shared by client collision, server spawns and stray spots |
| Front-on facades (`street.mjs` storefronts, `library/florist` facades) | `src/town/iso.ts` `buildingSprite()` blockouts | Building identities (colour, trim, roof type, shopfront, awning, gym holds) carried into the blockout; final pixel art at gate 2 |
| Side-on cars (`vehicles.mjs`, `car()`) | `carBody()` in iso.ts, `carX` / `carY` | Boxy body, small wheels (house rule); 10 paint skins from `CAR_PAINT` |
| Ground tiles (`ground.mjs`) | `ground()` in iso.ts | Same materials (asphalt, pavers, cobble, grass, soil, water) as 2:1 diamonds; zebras, stall lines and centrelines drawn per tile |
| Street props (bench, lamp, planter, bin, hydrant, post box, bike rack, chess table, umbrella table, flower buckets, kiosk, shelter, statue) | `propSprite()` in iso.ts | All re-drawn as iso blockouts with the same colours; the list is the gate-2 art shopping list |

## Retired from the street (still in the atlas, now unused outdoors)

- `street.mjs` front-on storefront sprites, `vehicles.mjs` side-on cars, the old pilot renderer (`src/town/pilot.ts`, `pilot.html`, deleted).
- These stay in `env.png` until gate 3, then the street-only ones are pruned from the generator (interiors share some of them, so pruning is done name by name).

## New art needed at gate 2 (Codex, deterministic pipeline)

1. Café corner: mansard building, wraparound patio (umbrellas, tables, planters, A-frame sign), awning in the six player-picked facade colours.
2. Plaza / Front St segment: pavers, fountain, chess tables, benches, lamps, trees ×4 seasons, crossings, curbs.
3. Characters: original non-chibi design in the spirit of Image A (kept private in `docs/ref/`, git-ignored), 4 diagonal directions, walk / sit / craft / clean / carry / emote; same customisation slots as `chars.png`.
4. Cars: 2 headings × 10 skins, lights.
5. Day / golden / night and the four seasons for (1) and (2).
