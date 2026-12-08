# Gracefully Made v2 — Art Bible

The rules every environment, prop and character sprite follows. If a sprite breaks one, fix the sprite.

## Projection & scale
- **Three-quarter top-down** ("front-facing oblique"): the ground plane is unscaled, **1 tile = 32 × 32 px**. Vertical surfaces
  that face south (towards the camera) are drawn at full height straight up the screen; roofs and table tops are drawn as
  their footprint shifted up by their height. North-facing faces are never visible. East/west faces are shown only as a
  thin 4–8 px return where it sells depth (pillars, door reveals, window recesses).
- **1 art px = 1 world px.** The camera only zooms by whole multiples (crisp, nearest-neighbour). No rotation, no sub-pixel
  sprite scaling, no smoothing.
- **Storey height 96 px** (3 tiles) for street buildings; ground-floor shopfront 96 px, upper floors 80 px, parapet/cornice 16–24 px.
- Characters are a **32 × 40** cell with feet at (16, 37). Doors are 40–48 px tall so a character fits under the lintel.

## Light
- One key light from the **upper left** (sun at ~10 o'clock, 45° up). Lit faces: top and left. Shade: bottom and right.
- **Cast shadows** fall down-and-right as flat `#141322` at ~30 % alpha (`SHADOW`), hugging the ground contact. Every object
  that touches the ground gets a contact shadow; tall objects get a short offset shadow (≈ height × 0.35 to the right).
- Specular glints (`#fff8e6`) are single pixels or 2-px strokes, upper-left edges of glass, chrome, wet paint.
- Emissive parts (lit windows, lamp heads, signs, screens) are exported as a separate **`<name>@glow`** sprite (same size and
  anchor, only the glowing pixels, full brightness). The renderer adds them at dusk/night and fades them by day.

## Outline
- **Selective outline (sel-out)**, 1 px. Shadow side (bottom/right) of a silhouette: ink `#141322`. Lit side (top/left):
  the darkest shade of the adjacent material, not ink. Interior edges use the material's darkest ramp step, never ink.
  `selout()` in `scripts/pixel.mjs` does this automatically from the clean colour art.
- Ground tiles and flat decals have **no** outline.

## Colour
- Every material is a **3–5 shade ramp**, dark → light, hue-shifted: shadows lean cool/violet, highlights lean warm/yellow.
  Ramps live in `scripts/env/palette.mjs`; do not invent one-off colours in sprite code.
- Saturation is moderate; the brightest saturated colours are reserved for things you can interact with (awnings, signs,
  the café door, drinks).
- No gradients, no noise fills. Texture is **deliberate clusters**: bricks are 2–3 px clusters with a mortar line, foliage is
  clumps of 3–6 px, cracks are 1 px lines that branch once. Random scatter is only ever seeded (`seeded()`), clustered and sparse.
- No pillow shading (lighting from the centre outwards). Shade according to the key light.

## Architecture — European / Canadian main street
- Two- to three-storey masonry fronts with **distinct silhouettes**: cornices, parapets, bay windows, dormers, mansards.
  No two neighbouring buildings share wall material, window rhythm and roofline.
- Materials: red/brown clay brick, limestone trim (sills, lintels, quoins, string courses), slate and copper (verdigris),
  painted timber shopfronts, cast-iron and steel. Shopfronts have a stall riser, large display glass with mullions,
  a transom, a fascia sign band and a recessed door.
- Buildings: brick café (warm red brick, forest-green shopfront, striped awning), Victorian library (sandstone,
  arched windows, slate mansard), boardgame café (painted clapboard + bay window, playful sign), study lounge
  (glass/steel, conveyor visible through glazing, cool light), climbing gym (corrugated industrial shed, roller door,
  holds visible), florist (narrow, plant-covered, flower buckets on the pavement).

## Street
- Asphalt is never flat grey: weathered tone variation in large soft clusters, patched rectangles, crack lines, oil stains
  near parking, faded paint. Road paint is slightly worn (missing pixels at the edges).
- Curbs are raised granite/concrete: a 2 px lit top edge plus a 6 px visible face where the sidewalk is north of the road.
- Sidewalks are poured concrete slabs (64 × 32 px) with expansion joints and the odd crack; patios use brick pavers.
- Foliage is layered: dark underside clumps → mid clumps → lit top-left clumps → a few highlight pixels. Trees are split
  into **trunk** and **canopy** sprites so the canopy can fade when someone walks behind it.

## Interiors
- **Cutaway**: the back (north) wall is full height and dressed (shelves, menu boards, art, lamps). Side walls show only a
  wall-top strip plus a thin inner face. The front wall is cut down to a 16–24 px sill so the room is visible.
- Each room has its own palette: café = warm oak, cream, forest green, brass; library = walnut, oxblood, brass;
  boardgame = teal, mustard, painted pine; lounge = graphite, cyan, white oak; gym = concrete, safety yellow, plywood.
- Equipment reads at a glance: the espresso machine is the most detailed object in the café (chrome, group heads,
  steam wand, cups on top).

## Characters
- Shared 32 × 40 rig, four directions × four walk frames (+ sit). Oversized rounded-square head (~16 px), dark 1 × 2 px eye
  slits, stubby limbs, 1 px sel-out. Clothing layers recolour from 3-step ramps.

## UI
- Unchanged: slate-blue panels, 32 × 32 item icons.

## Pipeline
- All art is code: `scripts/generate-pixel-assets.mjs` + `scripts/env/*.mjs`, deterministic (seeded), output to
  `public/assets/*.png|json`. Each atlas also writes a 2× contact sheet to `docs/contact/` for review.
- Sprites carry an **anchor** (the foot/ground contact point) in the atlas JSON; the renderer y-sorts by anchor.

## Outdoor street (v2.1 iso)

The street is a 2:1 isometric neighbourhood with its own atlases (`iso`, `ichars`). Projection, light direction, outline rule, scale and sprite names are in [iso/ART_CONTRACT.md](iso/ART_CONTRACT.md); the pipeline and runtime notes are in [iso/README.md](iso/README.md). Interiors and Barista VS follow the rest of this bible unchanged.
