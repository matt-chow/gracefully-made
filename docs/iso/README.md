# v2.1 iso town

The outdoor street is a 2:1 isometric neighbourhood drawn from the deterministic `iso` and `ichars` atlases
(`scripts/iso/*.mjs`, built by `npm run assets`). Names and anchors follow [ART_CONTRACT.md](ART_CONTRACT.md). Anything
without art falls back to the gate-1 blockout primitives in `src/town/iso.ts`.

| File | What |
|---|---|
| `zoning.png` / `.svg` | Overhead zoning plan, generated from `shared/townMap.ts` (`node scripts/zoning.mts plan`) |
| `routes.png` / `.svg` | Walker paths (campus edges) and car routes (`node scripts/zoning.mts routes`) |
| `default.png` | Default camera, 1920×1080, summer 11:00, at the café patio |
| `wide.png` | Zoomed out (`zoom -1`), most of the district in frame |
| `occlusion.png` | Player behind the library: the building fades, the player shows as a silhouette |
| `gate2-day.png` / `gate2-night.png` / `gate2-winter.png` | Gate 2: café corner, patio and plaza at 11:00 summer, 22:00 autumn and in settled snow |
| `chars-sheet.png` / `../contact/ichars.png` | Street characters: 4 diagonal directions, walk, sit, craft, clean, sip |
| `gate2-sheet.png` / `gate3-sheet.png` / `../contact/iso.png` | Generator previews and the atlas contact sheet |
| `gate3-golden.png` | Gate 3: the whole district at 17:30 autumn |
| `gate3-backdrop.png` | The `bg/<n>` backdrop blocks along the north and west edges |
| `ASSET_REUSE.md` | What's kept, re-projected, retired and needed |
| baseline | The old top-down street is in `docs/pilot/*.png` and `docs/contact/street.png` |

Re-shoot any view with `sh scripts/shoot-street.sh <out.png> <x> <y> <hour> <season> <weather> [zoom] [w] [h]`.
You'll need `npm run dev` running.

## Layout

- **Roads:** Church St (north), Front St (main, south), Maple Ave (west) and Mill Lane (east) ring the inner block. Each road runs off the map, which implies the city beyond.
- **Inner block:** Game Night, then **Gracefully Made** on the signature corner, with a wraparound patio on both the street side and the plaza side. Then the library, the study lounge and the florist, all set round a paved plaza. The plaza has a fountain, flanking beds, chess tables and benches.
- **Cut-throughs:** lantern alley (Maple to the plaza), a courtyard between Game Night and the library, and a passage to Church St.
- **East of Mill Lane:** the climbing gym (sawtooth roof, outdoor hangboard) with a forecourt.
- **South of Front St:** a parking lot and a pocket garden with hidden benches.
- **Crossings:** 7 zebra crossings. Cars stop for anyone on or stepping onto them.

## Engine notes

- Logical tile coordinates stay authoritative (server, collision, saves). Only `src/town/iso.ts` projects them.
- Depth sort: topological sort over items whose screen boxes overlap. Tall items fade when they cover you, and you get a silhouette.
- The camera is wide by default. Mouse wheel / Settings zoom move in whole-pixel steps only, so the image stays crisp. Click-to-move projects back through `unIso`.
- Art lookups: buildings `bld/<id>` (+ café paint/awning, `@shut`), props `<kind>` or `<kind>/<season>`, cars `car/<E|W|S|N>/<skin>`, ground `tile/<code>/<v>`. `@lit` overlays fade in with darkness and are also added into the light map so windows glow; `@snow` fades in with snow cover.
- Backdrop slots pick the biggest `bg/<n>` that fits (footprints in `scripts/iso/backdrop.json`), pushed to the map-facing side.
- Street characters use `ichars` (the original design turned to the diagonals, cell 32×40, feet at 16,37; compare `chars-sheet.png` with `chars-original.png`); `isoFacing()` in `shared/townMap.ts` turns movement into the 4 diagonal facings with hysteresis. Interiors and Barista VS keep `chars`.
- Silhouettes are masked to the pixels of whatever is really drawn over you.
