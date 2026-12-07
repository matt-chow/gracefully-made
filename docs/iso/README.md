# v2.1 iso town — gate 1 (map blockout)

Everything here is a **blockout**: primitives in the right places, at the right sizes, at the right 2:1 projection.
There's no detailed art yet. That waits for map approval.

| File | What |
|---|---|
| `zoning.png` / `.svg` | Overhead zoning plan, generated from `shared/townMap.ts` (`node scripts/zoning.mts plan`) |
| `routes.png` / `.svg` | Walker paths (campus edges) and car routes (`node scripts/zoning.mts routes`) |
| `default.png` | Default camera, 1920×1080, summer 11:00, at the café patio |
| `wide.png` | Zoomed out (`zoom -1`), most of the district in frame |
| `occlusion.png` | Player behind the library: the building fades, the player shows as a silhouette |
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
