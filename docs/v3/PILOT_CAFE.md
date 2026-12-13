# v3 café pilot: iso interior art contract

The café interior now draws in iso (`src/town/room.ts` and `cafeIso()` in `src/cafeView.ts`). The renderer looks each
sprite up by the names below. A missing name falls back to a shaded block, so art can land one piece at a time.

The approved concept to match is `docs/v3/concepts/cafe.png`, a cozy and dense café:
- espresso bar along the back wall
- chalk menu boards over the bar
- green wainscot with cream plaster
- oak floor, with a checker floor behind the bar
- a pastry case closing the counter run
- plants and warm brass lights

The rules from `docs/iso/ART_CONTRACT.md` all apply: projection, light from the upper left, selective outline (`finish()`), palettes from
`scripts/env/palette.mjs`, crisp pixels, a deterministic build and a person about 37 px tall.

## Coordinates

Every coordinate is in **café logical tiles**.
- The interior floor runs x 1–23 and y 1–15.
- The back wall stands on the line y = 1 (you see its south face). The west wall stands on x = 1 (you see its east face).
- The front (y = 15) and east (x = 23) walls are cut down to a 10 px sill.
- Walls are 64 px tall.
- Counter tops are at z = 18 px.

**Anchor:** the pixel of the logical point `(x0, y0, z)`, where `(x0, y0)` is the footprint's back corner (smallest x and y).
Build each sprite with `canvas(w, h, ox, oy)` from `scripts/iso/lib.mjs`, drawing so that logical `(x0, y0, z)` sits at
`(ox, oy)` (i.e. draw in coordinates relative to the anchor point), then `finish(name, c)`.

## Room shell

| Name | Footprint | Anchor point | Notes |
|---|---|---|---|
| `in/cafe/floor` | x 1–23, y 1–15 | (1, 1, 0) | No outline (`finish(name, c, false)`). Oak planks running along x. Black/white checker tile behind the bar (x 1–11.6, y 1–4.9) and under the wash-up (x 13.4–17.2, y 1–2.4). A door mat at x 2.6–4.4, y 14–15 (the front door opens onto the queue lane). Subtle wear in the queue lane (x 1.6–3.6, y 5–14). |
| `in/cafe/wallN` | x 1–23 along y = 1, cap y 0.7–1 | (1, 1, 0) | 64 px tall with a 0.3-tile top cap. Green wainscot (`SHOPFRONT_GREEN`) z 0–14 with a brass rail, cream plaster above. Chalk menu boards over the bar x 1.2–11.2, z 30–52. A window over the sink x 12.8–17, z 22–50. A **dark stair opening** x 19.1–21.3, z 0–56. Brass sconces near x 12 and 18.5. |
| `in/cafe/wallW` | y 1–15 along x = 1, cap x 0.7–1 | (1, 1, 0) | The same wall treatment. A window at y 1.8–3.8, z 26–52. A cork community board with flyers at y 9.8–12.4, z 22–48. |
| `in/cafe/sillS` | x 1–23.3 along y = 15–15.3 | (1, 15, 0) | The front wall cut down to a 10 px sill, with a **gap at x 2.6–4.4** for the front door (a threshold strip in the gap). A few tiny pots on the ledge. |
| `in/cafe/sillE` | y 0.7–15 along x = 23–23.3 | (23, 1, 0) | Sill with a **gap at y 7.6–9.2** for the side door. |
| `in/cafe/nook` | x 16.9–22.7, y 10.4–14.8 | (16.9, 10.4, 0) | The raised sofa corner: a 4 px oak platform with a darker edge strip and a rust rug (x 17.3–22.3, y 10.8–14.4) on top. |
| `in/cafe/stairs` | x 19.1–21.3, y 1–2.3 | (19.1, 1, 0) | Six oak steps rising towards the back wall up to z ≈ 54, with a handrail on the east side. |

## Bar and counter

| Name | Footprint | Anchor point | Notes |
|---|---|---|---|
| `in/cafe/backBar` | x 1–11.6, y 1–1.9 | (1, 1, 0) | Counter 18 px tall: marble or light-stone top, oak or green panelled front. Nothing on top: the machines are separate sprites. |
| `in/cafe/washBar` | x 13.4–17.2, y 1–1.9 | (13.4, 1, 0) | Same style. |
| `in/cafe/counter` | x 1–11.6, y 4–4.9 | (1, 4, 0) | The front counter, 18 px tall, with green panelled front and stone top. Baked on top: register at x 2–3.2; green pickup mat along the front edge x 4.8–8.6; open recipe book x 8.9–9.8; tablet on a stand x 10.3–11.2. The stretch x 8.6–11.6 is a **glass pastry case** front (pastries showing). |
| `in/cafe/st/<kind>` | the station's rect (below) | (x, y, **18**): the counter top | Only the machine standing on the counter, not the counter itself. |
| `in/cafe/st/trash` | its rect | (x, y, **0**) | A floor bin, about 16 px tall. |
| `in/cafe/crate` | 0.6 × 0.6 | back corner, z 0 | A delivery crate, about 14 px tall. |

Station rects (x, y, w, h):
- `cups` 1.3, 1, 0.9, 0.9 (stacked cups)
- `grinder` 2.6, 1, 1, 0.9
- `espresso` 4, 1, 1.6, 0.9 (a chrome two-group machine, the hero piece)
- `steamer` 6, 1, 1, 0.9
- `kettle` 7.4, 1, 0.8, 0.9
- `fridge` 8.4, 1, 1.1, 0.9 (a small under-counter fridge sitting on top is fine)
- `syrup` 9.7, 1, 1, 0.9 (a rack of bottles)
- `sink` 13.6, 1, 1.6, 0.9 (a basin set into the counter, with a tap)
- `dishReturn` 15.6, 1, 1.4, 0.9 (a rack with trays)
- `trash` 13.8, 13.6, 0.7, 0.7

## Furniture (`in/f/<kind>`), anchor at the footprint's back corner, z 0

Footprints are w × h in tiles. A `/r` variant is the piece turned a quarter, with its footprint swapped (h × w).

- `table` 1 × 1: round café table, top at about 14 px.
- `chair` 0.5 × 0.5: bistro chair.
- `plant` 0.8 × 0.8.
- `lamp` 0.6 × 0.6.
- `floorLamp` 0.6 × 0.6: brass, warm shade, about 44 px.
- `sofa` 2 × 0.9: velvet plum, back on the −y side, seat facing +y. `sofa/r` 0.9 × 2: seat facing −x.
- `coffeeTable` 1.4 × 0.7, plus `coffeeTable/r`.
- `monstera` 0.8 × 0.8.
- `fiddleFig` 1 × 0.9: about 40 px.
- `plantStand` 1.2 × 0.6: tiered, with pots.
- `shelf` 1.4 × 0.6: bookshelf about 40 px, plus `shelf/r`.
- `rug` 2.2 × 1.4: flat, no outline needed, plus `rug/r`.
- `rugRound` 2 × 1.2: flat.
- `rugRunner` 3 × 0.8: flat, plus `rugRunner/r`.

## v3 relayout built-ins (`in/f/<kind>`, anchor at the footprint's back corner, z 0)

- `boothL` 0.6 × 1.9: a window booth bench, oxblood leather (`LEATHER`) on an oak frame. Its high back (about 24 px) is on the **west (−x)** side and the seat faces **+x**.
- `boothR` 0.6 × 1.9: the mirror image, back on the **east (+x)** side and seat facing −x. The camera sees the back of its backrest.
- `boothTable` 0.9 × 1.2: an oak booth table about 14 px tall, with a small sugar caddy and a bud vase.
- `planter` 0.5 × 4: a long oak planter box about 14 px tall, packed with leafy foliage and trailing pothos up to about 26 px. It divides the queue from the seating.
- `retailShelf` 0.55 × 3: against the west wall, about 46 px. Shelves of coffee-bean bags, stacked mugs and a little "BEANS" tag.
- `coatRack` 0.6 × 0.6: an iron coat stand about 44 px, with a coat, a scarf and an umbrella in a stand at its foot.
- `armchair` 0.9 × 0.8: a teal (`FABRIC_TEAL`) wingback armchair facing +y, about 18 px.

## Delivery

- Put the art in `scripts/iso/interior.mjs` (export `art`) and add it to `ISO` in `scripts/iso/index.mjs`.
- `npm run assets` must pass.
- Don't touch `src/`.
