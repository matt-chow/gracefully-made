# v3.0 Cozy Neighbourhood: gate 1 (audit + concept layouts)

## Baseline (`baseline/`)

Shot at 11:00 summer from the running dev build: `<room>.png` at the default camera and `<room>-wide.png` at zoom −3.

- **Every interior is a 24×16 top-down room, while the street is a 2:1 iso diorama.** So walking through a door changes projection, scale and palette.
- **The rooms are too large for what they hold.** The café is about 60% bare plank. The lounge is a belt plus three pods.
- **The camera is close, and you never see the whole room.** That makes navigation harder to read.
- **Furniture is front-facing.** None of the pieces have the iso south/east faces or the light from the upper left that the street uses.

## Concept layouts (`concepts/`)

`node scripts/v3/concepts.mjs` writes an SVG for each room from `scripts/v3/rooms.mjs`. The PNGs are browser renders. Each sheet shows four things:

- the room as a 2:1 iso blockout, using the street's projection (32×16 tiles) and person scale (37 px)
- the back walls standing and the front walls cut down to a sill
- a top-down plan
- a numbered legend, the gameplay loop and a material palette

| Sheet | Size (was) | Core idea |
|---|---|---|
| `cafe` | 22×14 (24×16) | The bar keeps every station x, so recipes, hotkeys, staff and VS don't move. Queue lane, pastry case, 4 window booths, raised sofa nook, stairs up, 2 furnished player zones (bistro, window lounge) |
| `cafe-up` | 14×10 (staff room) | Upstairs lounge: window seat, long table, vinyl, reading corner. The staff rest corner sits behind a bookshelf |
| `library` | 26×18 (kept big) | Wall of shelves with a reading gallery, 3 freestanding stacks, fireside lounge, study hall, archive behind an arch, 3 alcoves, story corner, circulation desk |
| `gamenight` | 16×10 | Colour-sorted game wall, 3 private booths, 2 communal tables, rental/snack counter, arcade, beanbag pit |
| `lounge` | 16×10 | 4 glass/oak pods, snack conveyor, shared desk, Pomodoro wall timer, nap corner, front desk |
| `gym` | 26×18 (kept big) | Lead and belay routes up both tall side walls (5 + 3 rope lines), a freestanding bouldering block in the middle ringed by crash mats, route-setting table, lockers, reception, training corner, viewing lounge behind glass |
| `florist` | 14×10 (new) | Bucket tiers, display table, bouquet bench, register, glass greenhouse at the back |

## Proposed rules carried into the pilots

- The rooms are sized to what they hold: gym and library stay big, the café shrinks a little, the rest get smaller. You grow by adding rooms or floors.
- Every room opens furnished. Fixed pieces give it shape; dashed player zones come with a starter set the player can sell or swap for upgrades, plus one open slot to buy into.
- Logical tiles stay authoritative. Only the renderer projects them. Each `Zone` already carries its own `w`/`h`.
- Save migration: placed furniture that falls outside the new bounds, or onto a fixture, moves to storage. Nothing is deleted.
- Built-in fixtures (booths, nook, counters) give the layout its shape. Rugs and open floor are the player's furniture zones.
