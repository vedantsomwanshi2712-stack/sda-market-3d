# Adding a detailed shopfront

Cafe Sandoz (`src/market/shops/sandoz.ts`) is the standard. Every other shop is made the same way and must hold up next to it.

## Where things go
| What | File |
| --- | --- |
| The shop | `src/market/shops/<name>.ts`, exporting one `Design` (see `src/market/shop.ts`) |
| Its line in the list | `south.ts` for blocks B, L, C17, C and E; `north.ts` for blocks A, X and D. |
| Boxes, tubes, cloth, raised letters | `Kit` in `src/market/kit.ts` |
| AC units, racks, awnings, pots, bushes | `src/market/parts.ts` |
| Painted boards, banners, menus, badges | `printer` in `src/market/print.ts`, fonts in `src/render/fonts.ts` |
| Close-up views | `views` in `data/layout.real.json` |

The key in the list is the id of the front in `data/layout.real.json`. The plain glass and sign with that id vanish and the wall behind opens by itself.

## Steps
1. **Collect the reference.** Work from photographs you may use, and measure from a known size (a door is about 2.1 m).
2. **List the parts with their sizes** before modelling. Note what you could not see, and say so in the file's first comment.
3. **Build it** in the shop's own frame: x right as you face it, y up from the shop floor, z out towards you. `line` says where the left end of the layout's sign line falls in that frame.
4. **Signs must match the real ones.** Flatten a sharp frame, read off the box each word fills, then use `fit(word, x0, y0, x1, y1)` with the nearest font. Redraw logos as shapes, as in `sandoz-logos.ts`. Don't paste picture pixels. If a sign can't be read, don't invent words.
   Raised letters: `kit.letters` uses Arimo Bold. For another typeface, add it to `tools/assets/typeface.py`, run it, and pass the font in. Log the font in `CREDITS.md`.
5. **Light it:** `npm run bake` lights only what changed, about 1 to 2 minutes for a shop the size of Sandoz. `-- --draft` is quick and grainy, a shop id after `--` lights only that shop, and `-- --all` lights everything again (do this last if you used drafts, because drafts count as up to date). Light files are gzipped and hold 7 bytes a point; older ones are rewritten without lighting them again.
6. **Look at it:** `npx vite build && npx tsx tools/shots.ts <part of a view name>`. Put it next to the real frame and fix the largest difference first.
7. `npm run check`.

## Upper floors
A design can be only the upstairs part. Give it `at` (its own line on the map, left to right as you face it), `wall` (the heights it covers, such as `[4.3, 16.7]`) and any key that isn't a front's id. The ground-floor shop below then sets its own `wall`, such as `[0, 4.3]`, so the two meet and don't overlap. List plain signs it replaces in `signs`.

## Keep it fast
- About 30,000 corner points a shop, 50,000 for the big ones. Sandoz has 87,000 and is the ceiling.
- Print sheet: 1024 for most shops, 512 for a plain board, 2048 only for a front with several large banners.
- Use props for things that repeat (`palm`, `palm-loose`, `aircon`, `table-set`). A hundred cost about as many draw calls as one.
- Hidden faces: use `skip` on boxes. Large flat walls: raise `seg` to 0.6 or more.
- About 10,000 triangles for a normal front, 15,000 for a big one, 6,000 for an upper floor. `npm run weigh -- 48` counts the views whose names contain 48; with no number it counts all of them. The limit is 1,500,000 triangles and 300 draw calls.
- Simpler copies for looking from further off are made by themselves when the world loads (`src/market/lean.ts`). Nothing to do for a new shop.
- What stands wholly behind a building is not drawn (`src/render/cover.ts`), but it still casts its shadow.
- All shops share one draw call per surface. Stick to the skins in `skins.ts`; a new one costs a draw call everywhere it is used.

## Shop floor height
Start from the `base` passed to `build`: the front's own `floor` from the layout. Don't draw plinths or steps the layout already has. Sandoz sets its own `base`, `floors` and `steps` because its timber deck is its own.
