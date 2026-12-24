# Credits

| What | Source | Licence | Used in the app |
|---|---|---|---|
| three.js | https://threejs.org | MIT | Yes |
| Building outlines, roads and paths in `data/*.real.json` | https://www.openstreetmap.org | ODbL 1.0, © OpenStreetMap contributors | Yes. The credit is on the start screen |
| Some plot numbers: Overture Maps Foundation places, release 2026-12-16.0 | https://docs.overturemaps.org/guides/places/ | CDLA Permissive 2.0 | Plot numbers only |
| People: bodies, faces, clothes, skeleton and joint weights for the main character and the crowd, from the Microsoft Rocketbox avatar library | https://github.com/microsoft/Microsoft-Rocketbox | MIT, © 2020 Microsoft Corporation. Full notice in `public/licences/microsoft-rocketbox.txt` | Yes, in `src/assets/person.glb` and `src/assets/people`, recoloured, thinned and partly re-dressed. The scarves, long skirts, bags, helmets and glasses are made in code |
| Crowd movement: standing, talking, listening, phone, sitting and walking recordings, from the Microsoft Rocketbox animation library | https://github.com/microsoft/Microsoft-Rocketbox | MIT, © 2020 Microsoft Corporation | Yes, in `src/assets/people` |
| Walk, run and standing movement, baked from Stride by jakey, which uses blendi's Motion Lab | https://patch.gg/jakey/stride (commit 26beb5d) | MIT, © 2026 jakey; MIT, © 2026 blendi. Full notices in `public/licences/stride.txt` and `public/licences/motion-lab.txt`, and inside `person.glb` | Yes, in `src/assets/person.glb`. Its authors made the movement from AI-generated video (Kling AI and Seedance; which one made each clip is not stated), and say the video service's own terms should be checked before reuse |
| Photo textures, from Poly Haven | https://polyhaven.com/a/concrete_pavement_02, https://polyhaven.com/a/granite_tile, https://polyhaven.com/a/asphalt_04, https://polyhaven.com/a/plaster_grey_04, https://polyhaven.com/a/painted_plaster_wall, https://polyhaven.com/a/brick_wall_006, https://polyhaven.com/a/wood_plank_wall, https://polyhaven.com/a/painted_metal_shutter, https://polyhaven.com/a/oak_veneer_01, https://polyhaven.com/a/forest_leaves_03, https://polyhaven.com/a/denim_fabric_04, https://polyhaven.com/a/wood_planks_grey | CC0 | Yes, in `src/assets/tex` |
| Ground and wall photos, from Poly Haven | https://polyhaven.com/a/scuffed_cement, https://polyhaven.com/a/dirt_floor, https://polyhaven.com/a/concrete_floor_worn_02, https://polyhaven.com/a/concrete_pavers, https://polyhaven.com/a/concrete_pavers_02, https://polyhaven.com/a/cobblestone_pavement, https://polyhaven.com/a/rustic_stone_wall | CC0 | Yes, in `src/assets/tex`, prepared by `tools/route/textures.py`. The tile, stone slab, chequered tile, shop floor tile and granite surfaces are drawn by that script, and the weathering picture by `tools/assets/weather.py` |
| Sky photographs, from Poly Haven | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky, https://polyhaven.com/a/table_mountain_2_puresky | CC0 | Yes, in `src/assets/sky` |
| Café tables, from Poly Haven | https://polyhaven.com/a/outdoor_table_chair_set_01 | CC0 | Yes, in `src/assets/models` |
| Lettering: Arimo, Cinzel, Playfair Display, Kaushan Script, Mukta, Yatra One, Kalam (Fontsource copies, some cut down to the letters used) | https://fontsource.org/fonts/arimo, https://fontsource.org/fonts/cinzel, https://fontsource.org/fonts/playfair-display, https://fontsource.org/fonts/kaushan-script, https://fontsource.org/fonts/mukta, https://fontsource.org/fonts/yatra-one, https://fontsource.org/fonts/kalam | SIL OFL 1.1 | Yes, in `src/assets/fonts` |
| Leaves and bark for every tree and plant, from Poly Haven | https://polyhaven.com/a/island_tree_01, https://polyhaven.com/a/jacaranda_tree, https://polyhaven.com/a/periwinkle_plant, https://polyhaven.com/a/bark_willow_02 | CC0 | Yes, in `src/assets/props`. Leaves are cut out and rearranged by `tools/props/atlas.py` |
| jSquash WebP decoder (from Google's libwebp and Squoosh) | https://github.com/jamsinclair/jSquash | Apache 2.0 | Yes, unpacks people and vehicle colours in browsers that lose them |
| meshoptimizer | https://github.com/zeux/meshoptimizer | MIT | Yes, makes the simpler shapes for distant things |
| three-mesh-bvh | https://github.com/gkjohnson/three-mesh-bvh | MIT | No, only in the light bake tool |
| Street sound: Mumbai traffic, by seventhsamurai on Freesound | https://freesound.org/s/585731/ | CC0 | Yes, in `src/assets/sounds`, as `street-1` and `street-2` |
| Street sound: Indian street, by Athul_PR on Freesound | https://freesound.org/s/585570/ | CC0 | Yes, in `src/assets/sounds`, as `street-3` |
| Auto-rickshaw engine, by Kriaa on Freesound | https://freesound.org/s/353664/ | CC0 | Yes, in `src/assets/sounds`, as `engine-auto` |
| Horns, from a recording of a CNG auto-rickshaw, by Balaram_Mahalder on Freesound | https://freesound.org/s/723808/ | CC0 | Yes, in `src/assets/sounds`, as `horn-1` to `horn-5` |
| Motorcycle engine, by Singular_Estudio on Freesound | https://freesound.org/s/510231/ | CC0 | Yes, in `src/assets/sounds`, as `engine-bike` |
| Bus engine, by bikesnbassboi on Freesound | https://freesound.org/s/540398/ | CC0 | Yes, in `src/assets/sounds`, as `engine-bus` |
| Sign lettering: Poppins | https://fonts.google.com/specimen/Poppins (npm `@fontsource/poppins`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Oswald | https://fonts.google.com/specimen/Oswald (npm `@fontsource/oswald`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Pacifico | https://fonts.google.com/specimen/Pacifico (npm `@fontsource/pacifico`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Hind | https://fonts.google.com/specimen/Hind (npm `@fontsource/hind`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Playfair Display | https://fonts.google.com/specimen/Playfair+Display (npm `@fontsource/playfair-display`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Caprasimo | https://fonts.google.com/specimen/Caprasimo (npm `@fontsource/caprasimo`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Alfa Slab One | https://fonts.google.com/specimen/Alfa+Slab+One (npm `@fontsource/alfa-slab-one`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Berkshire Swash | https://fonts.google.com/specimen/Berkshire+Swash (npm `@fontsource/berkshire-swash`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Cinzel | https://fonts.google.com/specimen/Cinzel (npm `@fontsource/cinzel`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Fredoka | https://fonts.google.com/specimen/Fredoka (npm `@fontsource/fredoka`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Quicksand | https://fonts.google.com/specimen/Quicksand (npm `@fontsource/quicksand`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Grenze Gotisch | https://fonts.google.com/specimen/Grenze+Gotisch (npm `@fontsource/grenze-gotisch`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: League Spartan | https://fonts.google.com/specimen/League+Spartan (npm `@fontsource/league-spartan`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Josefin Sans | https://fonts.google.com/specimen/Josefin+Sans (npm `@fontsource/josefin-sans`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Dancing Script | https://fonts.google.com/specimen/Dancing+Script (npm `@fontsource/dancing-script`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Caveat Brush | https://fonts.google.com/specimen/Caveat+Brush (npm `@fontsource/caveat-brush`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Marck Script | https://fonts.google.com/specimen/Marck+Script (npm `@fontsource/marck-script`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Young Serif | https://fonts.google.com/specimen/Young+Serif (npm `@fontsource/young-serif`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Passion One | https://fonts.google.com/specimen/Passion+One (npm `@fontsource/passion-one`) | SIL OFL 1.1 | Yes, on the signs |
| Sign lettering: Roboto Slab | https://fonts.google.com/specimen/Roboto+Slab (npm `@fontsource/roboto-slab`) | Apache 2.0 | Yes, on the signs |
| Raised sign letters: Comfortaa | https://fonts.google.com/specimen/Comfortaa | SIL OFL 1.1 | Yes, on the north side signs |
| Raised sign letters: League Spartan | https://fonts.google.com/specimen/League+Spartan | SIL OFL 1.1 | Yes, on the north side signs |
| Raised sign letters: Bebas Neue | https://fonts.google.com/specimen/Bebas+Neue | SIL OFL 1.1 | Yes, on the north side signs |
| Raised sign letters: Poppins | https://fonts.google.com/specimen/Poppins | SIL OFL 1.1 | Yes, on the north side signs |
| Raised sign letters: Jost | https://fonts.google.com/specimen/Jost | SIL OFL 1.1 | Yes, on the north side signs |
| Raised sign letters: Damion | https://fonts.google.com/specimen/Damion | SIL OFL 1.1 | Yes, on the north side signs |

The licence text of every typeface is in `public/licences/fonts`. Raised sign letters are outlines converted by `tools/assets/typeface.py`; the ones from Comfortaa are stored as `rounded-letters`, because its licence reserves the name.

Everything else, including the remaining sounds, is generated by this project's own code.

Shop names and logos on the signs belong to their owners. They are redrawn here to show the real market and are not covered by any licence above. Video and photographs were used only to look at and measure from; none is in this project. The project is not affiliated with any of the shops.
