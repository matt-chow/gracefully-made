# v3 rooms: iso interior art contract (library, game night, lounge, gym, florist)

These rooms draw in iso with the café's renderer (`roomIso()` in `src/zones.ts`, shell in `src/town/room.ts`). Every
rule in `docs/v3/PILOT_CAFE.md` applies here too: anchors, projection, light from the upper left, `finish()` outlines,
palettes, crisp pixels and a deterministic build. Read that file first. A missing sprite falls back to a shaded block,
so pieces can land one at a time.

Match each room's approved concept in `docs/v3/concepts/<room>.png` (the SVG next to it holds the exact colours).

## Shell per room (`in/<zone>/floor`, `wallN`, `wallW`, `sillS`, `sillE`)

The anchors work as in the café: the floor and walls anchor at (1, 1, 0), `sillS` at (1, Y1, 0) and `sillE` at (X1, 1, 0).
Here X1 = room width − 1 and Y1 = room height − 1 (each table below gives the floor extent). Walls are 64 px tall,
except the gym's at **150 px**. Sills are 10 px tall, with a gap where the front door is. These rooms have no east
door and no stairs.

- **library** (`#5a3a26` floor): dark-academia herringbone oak; walls of deep green panelling (`#2f4a3a`) with brass picture lights; two tall arched windows on wallN at x 8–10 and x 15–17.
- **boardgame**: warm honey floor (`#c99a62`); terracotta walls (`#d9824f`) with pennant bunting along the top.
- **lounge**: daylight study lounge. Pale oak floor (`#b49a7a`), soft blue-grey walls (`#8aa3b5`), a long band of windows across wallN.
- **gym**: polished concrete floor (`#8c8f93`). The walls are 150 px tall, plywood climbing panels (`#c9c2b6`) covered in coloured holds (red, yellow, teal, purple, orange), with a clerestory window over the lockers at wallN x 20–24, z 70–110. The renderer already draws five rope lines on wallN at x 3.4, 6.4, 9.4, 12.4 and 15.4, so **leave the ropes out of the art**.
- **florist**: flagstone floor (`#c4b59a`); cream walls (`#e9dcc4`). wallN is mostly greenhouse glass (`#bcd8c8`, white mullions); wallW is glass at y 1–4.4 with leafy green planting below.

## Pieces already drawn for the café: reuse, don't redraw

`armchair`, `coffeeTable`, `plant`, `lamp`, `floorLamp`, `sofa`, `rugRound`, `chair`. Some rooms place these on slightly
different footprints. That's fine.

## New pieces, room by room (`in/f/<kind>`, anchored at the footprint's back corner, z 0)

A `/r` kind is the piece turned a quarter, with its footprint swapped (w × h as listed). Heights are the target
silhouette top. A "flat" piece is a rug or mat drawn on the floor with no outline. Draw each kind once; the "placed at"
column is only there so you can see it in context.

## library

Shell: floor x 1–27, y 1–19. Front sill gap (door) at x 16.6–18.6. No east door.

| Name | Footprint w × h | Height | Placed at (x, y) |
|---|---|---|---|
| `in/f/libraryRug` | 6 × 2.4 | flat | 10.7, 8.4 |
| `in/f/wallShelf` | 3 × 0.6 | 80 px | 1.6, 1.05; 4.6, 1.05; 7.6, 1.05; 14, 1.05; 17, 1.05 |
| `in/f/spiralStair` | 0.8 × 0.8 | 50 px | 10.7, 1.8 |
| `in/f/wallShelf/r` | 0.6 × 3 | 80 px | 1.05, 1.8; 1.05, 7 |
| `in/f/stack` | 5.6 × 0.8 | 46 px | 2.6, 4; 2.6, 6.4; 2.6, 8.8 |
| `in/f/fireplace` | 2 × 0.7 | 40 px | 11.9, 1.1 |
| `in/f/chesterfield` | 2.8 × 0.9 | 16 px | 12, 5.1 |
| `in/f/studyTable` | 3.8 × 1.2 | 14 px | 9.6, 9.1; 13.8, 9.1 |
| `in/f/partition/r` | 0.25 × 5.8 | 46 px | 20.2, 1 |
| `in/f/partition` | 2.4 × 0.25 | 46 px | 20.2, 6.6; 24.4, 6.6 |
| `in/f/mapCabinet` | 1.6 × 0.6 | 52 px | 20.6, 1.2; 24.6, 1.2 |
| `in/f/docTable` | 2.8 × 1.2 | 16 px | 21, 3.4 |
| `in/f/planChest` | 1.2 × 2.4 | 22 px | 25.4, 2.8 |
| `in/f/alcoveWall` | 2.6 × 0.3 | 26 px | 24.4, 8; 24.4, 11.2; 24.4, 14.4; 24.4, 17.6 |
| `in/f/circDesk` | 3.8 × 1 | 20 px | 19.4, 13.6 |
| `in/f/circDesk/r` | 1 × 2 | 20 px | 19.4, 14.6 |
| `in/f/bookDrop` | 0.9 × 0.7 | 18 px | 15.2, 14.4 |
| `in/f/bookCart` | 1.2 × 0.6 | 20 px | 15.2, 16.4 |
| `in/f/lowShelf/r` | 0.6 × 5.2 | 24 px | 1.05, 13.2 |
| `in/f/readingTent` | 1.6 × 1.4 | 24 px | 2.6, 13.6 |
| `in/f/beanbag` | 0.9 × 0.8 | 12 px | 4.8, 14.2; 2.6, 16.4; 5.2, 16.2 |
| `in/f/cardCatalog` | 1.2 × 0.6 | 22 px | 8.6, 13.4 |
| `in/f/globe` | 0.7 × 0.6 | 24 px | 11.2, 13.6 |
| `in/f/mapTable` | 2.6 × 1.4 | 16 px | 9.2, 15.6 |

## boardgame

Shell: floor x 1–17, y 1–11. Front sill gap (door) at x 8.4–10.4. No east door.

| Name | Footprint w × h | Height | Placed at (x, y) |
|---|---|---|---|
| `in/f/rugGame` | 5.2 × 2.8 | flat | 5.2, 3.6; 5.2, 7 |
| `in/f/rugPit` | 4.4 × 2.2 | flat | 12.2, 8.6 |
| `in/f/gameWall` | 5.6 × 0.6 | 16 px | 4.6, 1.05 |
| `in/f/arcade` | 0.9 × 0.7 | 44 px | 12.7, 1.4; 14, 1.4; 15.3, 1.4 |
| `in/f/gameBench` | 2.8 × 0.6 | 18 px | 1.4, 1.4; 1.4, 3.5; 1.4, 4.4; 1.4, 6.5; 1.4, 7.4; 1.4, 9.5 |
| `in/f/boothTableLong` | 2.4 × 1.1 | 14 px | 1.6, 2.2; 1.6, 5.2; 1.6, 8.2 |
| `in/f/boothDivider` | 3.3 × 0.15 | 30 px | 1.1, 4.3; 1.1, 7.3 |
| `in/f/longTable` | 4.4 × 1.2 | 14 px | 5.6, 4.4; 5.6, 7.8 |
| `in/f/rentalCounter` | 4.6 × 0.9 | 18 px | 12, 6.8 |
| `in/f/drinkFridge` | 0.8 × 0.9 | 40 px | 16.1, 4.6 |
| `in/f/beanbag` | 0.9 × 0.8 | 12 px | 12.6, 9; 14, 9.6; 15.4, 9 |

## lounge

Shell: floor x 1–17, y 1–11. Front sill gap (door) at x 4.4–6.4. No east door.

| Name | Footprint w × h | Height | Placed at (x, y) |
|---|---|---|---|
| `in/f/rugNap` | 4 × 3 | flat | 12.6, 7.6 |
| `in/f/belt` | 14.8 × 0.5 | 10 px | 1.8, 4 (a snack conveyor: steel rollers on short legs; the renderer draws the plates riding it) |
| `in/f/podDesk` | 2.8 × 0.8 | 14 px | 2, 1.3; 5.6, 1.3; 10, 1.3; 13.6, 1.3 |
| `in/f/podWall/r` | 0.15 × 2.4 | 44 px | 1.8, 1.2; 4.85, 1.2; 5.4, 1.2; 8.45, 1.2; 9.8, 1.2; 12.85, 1.2; 13.4, 1.2; 16.45, 1.2 |
| `in/f/kitchenette/r` | 0.8 × 3 | 40 px | 1.05, 5 |
| `in/f/sharedDesk` | 6.4 × 1.2 | 14 px | 5.6, 6 |
| `in/f/lowSofa` | 2.4 × 0.9 | 12 px | 13, 9.8 |
| `in/f/beanbag` | 0.9 × 0.8 | 12 px | 13.4, 8; 15.4, 8.2 |
| `in/f/frontDesk` | 2.6 × 0.9 | 18 px | 2.6, 8.4 |

## gym

Shell: floor x 1–27, y 1–19. Front sill gap (door) at x 20.4–22.4. No east door.

| Name | Footprint w × h | Height | Placed at (x, y) |
|---|---|---|---|
| `in/f/belayFloor` | 17.6 × 1.8 | flat | 1.4, 1.3; 1.3, 3.1 |
| `in/f/crashMat` | 11 × 7.8 | flat | 7.2, 5.2 |
| `in/f/trainMat` | 4.6 × 5 | flat | 1.4, 13.6 |
| `in/f/loungeRug` | 10 × 3.6 | flat | 8, 15 |
| `in/f/slabWing` | 1.6 × 3.2 | 40 px | 8.4, 7.6 |
| `in/f/boulderBlock` | 6.5 × 4.9 | 64 px | 10, 6.6 |
| `in/f/lockers` | 6.8 × 0.8 | 44 px | 19.8, 1.1 |
| `in/f/chalkStation` | 1.2 × 0.7 | 24 px | 20, 3.2 |
| `in/f/routeTable` | 2.6 × 1.2 | 16 px | 20, 6.4 |
| `in/f/reception` | 4 × 1 | 18 px | 22.6, 13.4 |
| `in/f/receptionSide` | 1 × 2.4 | 18 px | 22.6, 14.4 |
| `in/f/gymBench` | 2.4 × 0.7 | 10 px | 2.6, 14.4 |
| `in/f/pullBench` | 2.6 × 0.6 | 10 px | 2.6, 16.6 |
| `in/f/glassRail` | 10 × 0.15 | 16 px | 8, 14.6 |
| `in/f/juiceCart` | 0.8 × 0.6 | 18 px | 17.4, 17.6 |

## florist

Shell: floor x 1–15, y 1–11. Front sill gap (door) at x 8.2–10.2. No east door.

| Name | Footprint w × h | Height | Placed at (x, y) |
|---|---|---|---|
| `in/f/growBed` | 5.4 × 1.3 | 10 px | 1.6, 1.5; 8.6, 1.5 |
| `in/f/pottingBench` | 5.4 × 0.8 | 16 px | 1.6, 3.2 |
| `in/f/glassWall` | 5.8 × 0.15 | 44 px | 1, 4.4; 8.6, 4.4 |
| `in/f/bucketTiers/r` | 1.8 × 5.4 | 24 px | 1.1, 5 |
| `in/f/displayTable` | 2.2 × 2.2 | 14 px | 5.4, 6.2 |
| `in/f/bouquetBench` | 4 × 0.9 | 18 px | 9.4, 5 |
| `in/f/floristCounter` | 3 × 0.9 | 18 px | 10.6, 8.4 |
| `in/f/potShelf/r` | 1 × 1.8 | 36 px | 13.9, 6.4 |

## Delivery

- Put the shells in `scripts/iso/rooms.mjs` (export `art`) and the furniture in the same file or in `interior.mjs`; register them in `ISO` in `scripts/iso/index.mjs`.
- Regenerate `docs/v3/pilot/rooms-sprites.png` as a contact sheet (copy `scripts/v3/cafe-sprites.mjs`).
- `npm run assets` must pass.
- Don't touch `src/`, `shared/` or `test/`.

This file's tables are generated by `scripts/v3/rooms-contract.ts`.

## Upstairs: staff room and storage

These are the café's 2nd and 3rd floors. Draw them in the café's family (cream plaster over green wainscot, oak floors, brass
sconces) so climbing the stairs feels like the same building. Every rule above applies.

**Shell** (`in/staff/…`, `in/storage/…`): floor x 1–23, y 1–15, exactly the café's extent and anchors. Walls are 64 px tall.
Neither room has a front or side door, so `sillS` and `sillE` are unbroken 10 px sills.
- Each stairwell needs a **dark stair opening** in `wallN` (z 0–56), as on the café's `wallN`.
  - **staff:** two openings. x 19.1–21.3 leads down to the café; x 2.3–4.5 leads up to storage.
  - **storage:** one opening at x 2.3–4.5, leading down.
- `in/<zone>/stairs`: one stair sprite per room, in the style of `in/cafe/stairs`. The renderer draws it at every stairwell in that room.
  - Footprint: 2.2 wide along x, from y 1 to 2.3.
  - Anchor: the stairwell's (x, 1, 0).
- **staff** is the staff lounge: a warm walnut floor and a cozy, lived-in feel. Put framed photos and a rota/notice board on `wallN` away from the openings, and a window on `wallW`.
- **storage** is the stock room: plain oak boards with scuffs, and plaster walls that are a little more worn. Put a small high window on `wallW`. Keep it snug, not grim.

**New pieces** (`in/f/<kind>`, anchored at the footprint's back corner, z 0):

| Name | Footprint w × h | Height | Placed at (x, y) | Notes |
|---|---|---|---|---|
| `in/f/vending` | 1.2 × 0.7 | ~48 | staff 6.4, 1.5 | A snack vending machine against the back wall. Its glass front faces +y, showing rows of snacks. |
| `in/f/waterCooler` | 0.7 × 0.6 | ~34 | staff 8, 1.6 | A blue water jug on a white stand, with a cup dispenser. |
| `in/f/piano` | 1.8 × 0.9 | ~30 | staff 1.8, 11.6 | An upright piano against the west wall. The keyboard faces +x, which means drawing it turned toward the room. Walnut. |
| `in/f/catBed` | 0.9 × 0.7 | ~10 | staff 4.4, 13.6; storage 11.2, 6.6 | A round cushion bed with a curled-up ginger cat. |
| `in/f/crate` | 0.7 × 0.7 | ~16 | storage, about 26 placed | A cardboard stock box with tape, the same family as `in/cafe/crate` but cardboard. Two of them stack in rows along the back wall. |

Put this art in `scripts/iso/rooms.mjs` (or a new `scripts/iso/upstairs.mjs` added to `ISO`). Add it to the rooms contact
sheet. `npm run assets` must pass. Don't touch `src/` or `shared/`.

## Shop pieces

The catalogue pieces in `shared/cafe.ts` `FURNITURE` that no room fixture draws live in `scripts/iso/shop.mjs`. Each uses the catalogue footprint, and most reuse the room helpers (`table`, `books`, `studyDesk`, `climbingHolds`, `stems`).
- **Wall pieces** (`anchor: 'wall'`) are drawn on a 0.1-deep footprint facing +y. Their bottom sits at the anchor's z.
- **Table pieces** (`anchor: 'table'`) stand at the table's front edge, on a 0.02-deep footprint.
- **Turned pieces:** a `/r` with no art of its own is the unturned art mirrored (`artItem` in `src/town/iso.ts`). Only draw a `/r` when the mirror would read wrong, for example writing or a one-sided seat.
