# SDA Market in 3D

A walkable 3D model of SDA Market, the market across the road from IIT Delhi. You start at the IIT main gate, take the pedestrian subway under the road and come up beside the shops. It runs in the browser with no install.

Made by [Vedant Somwanshi](https://github.com/vedantsomwanshi2712-stack), who directed the project and checked it against the real place. Claude wrote the code.

**Live: [vedant-sdaworld.pages.dev](https://vedant-sdaworld.pages.dev)** (laptop or desktop, with a mouse and keyboard)

![The main court of the market, rendered by this project](docs/media/court.jpg)

![Walking through the market in third person](docs/media/walk.webp)

| | |
|---|---|
| ![Cafe Sandoz court](docs/media/sandoz.jpg) | ![North side of the main court](docs/media/north-row.jpg) |
| ![Pedestrian subway](docs/media/subway.jpg) | ![Inside Helter Skelter](docs/media/helter-skelter.jpg) |

## What it is made with

| Part | What was used |
|---|---|
| Engine | [three.js](https://threejs.org), TypeScript and [Vite](https://vite.dev). No game engine |
| Code | Written by Claude, in Claude Code |
| Shops, signs, gate, subway, street pieces | Modelled in code |
| Surfaces and skies | [Poly Haven](https://polyhaven.com) photo textures (CC0), plus tiles drawn in code |
| People | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars and animations (MIT), re-dressed in code |
| Main character's walk and run | [Stride](https://patch.gg/jakey/stride) by jakey, with Motion Lab by blendi (MIT) |
| Cars, bus, auto, bikes | Modelled in Python with [Blender](https://www.blender.org)'s `bpy` package |
| Trees and plants | Grown in code, with leaves and bark from Poly Haven photos |
| Traffic, engines, horns | Six [Freesound](https://freesound.org) recordings (CC0) |
| Footsteps, birds, breeze, echo | Generated in code |
| Sign lettering | Open typefaces, mostly SIL OFL |
| Map | [OpenStreetMap](https://www.openstreetmap.org/copyright) building outlines and roads |
| Mesh simplifying and light bake | [meshoptimizer](https://github.com/zeux/meshoptimizer) and [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) |

**[Every asset, with pictures and links to the originals →](docs/ASSETS.md)**

![Crowd characters](docs/media/people.jpg)

## What is in it

- The main gate, the subway, the market's courts and back lane, and the shopfronts with their real names, at measured positions.
- One interior you can walk up to: Helter Skelter, a first-floor bar and restaurant.
- 21 character models for the crowd, most in several colour sets, plus traffic that keeps left, parked vehicles and positional sound.
- First and third person, late morning and golden evening, a small map and an arrow that leads to the market.

| Key | Action |
|---|---|
| W A S D or arrows | Walk |
| Mouse | Look around |
| Shift | Run |
| V | First or third person |
| T | Morning or evening |
| M / N | Map / mute |
| R | Go back to a safe spot |

### How accurate it is

Building outlines come from OpenStreetMap. Shop positions and signs were measured from photographs and public video, mostly to within about a metre. Some parts could not be seen and are guesses, including the inside of the subway, most shop interiors and how the rooms of Helter Skelter join up. The café Neem & Kettle is invented: it stands where there is really a closed shutter.

## Run it

You need Node.js 22 and git.

```sh
git clone https://github.com/vedantsomwanshi2712-stack/sda-market-3d.git
cd sda-market-3d
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts a local server and opens the world |
| `npm run build` | Type check, then the website in `dist/` |
| `npm run build:single` | The whole world as one HTML file, which opens with a double click |
| `npm run check` | Type check, unit tests and the robot walker |
| `npm run weigh` | Triangles and draw calls in every fixed view |
| `npm run shots` | Saves the fixed views as pictures in `shots/` |
| `npm run walk` | Builds the one-file version and walks the route in a real browser |
| `npm run bake` | Recomputes the baked light of shops that changed |

`weigh`, `shots` and `walk` need Playwright's browser once: `npx playwright install chromium`.

Useful address options: `?shot=10-sandoz-court` (fixed view), `?bench` (60-second speed test), `?light` and `?full` (pick the lighter or the full look).

## How it is built

It is a static website with no backend.

- **Layout and looks are separate.** `data/layout.real.json` says where things stand. The code says what they look like. A second, invented layout (`layout.standin.json`) keeps the engine honest in the tests.
- **Geometry is written in code.** Shops, ground, gate, subway, trees and vehicles are generated. Each detailed shopfront is a `Design` in `src/market/shops`; [docs/adding-a-shop.md](docs/adding-a-shop.md) explains how to add one.
- **Graphics and collision share their shapes**, so what you see is what you bump into.
- **Light is partly baked.** `tools/bake.ts` traces sky light, bounced sunlight and lamps for every shopfront offline. The sun's shadows are live.
- **A robot tests the walking.** It drives the real movement code over every one-metre cell, in 8 directions, and fails if it gets stuck, falls or escapes: 5,204 cells in the real layout.

```
data/     layouts: where everything stands
src/
  core/     settings, downloads, geometry, speed control
  world/    turns a layout into shapes and collision
  market/   shopfront kit, the shops, baked light
  route/    gate, ground, subway
  rooms/    Helter Skelter's inside
  props/    trees and street pieces
  life/     crowd and traffic behaviour
  player/   walking and cameras
  render/   three.js scene, materials, shaders, level of detail
  audio/    recordings and generated sound
tools/    light bake, asset preparation, test robot, measuring
tests/    unit tests
```

The scripts that produced the two real layout files are not here, because they read private survey notes. The layout files themselves are complete.

## Speed

Measured on a MacBook Air (M4) in Chrome, window 1470 × 797 at pixel ratio 1.5, with the built-in 60-second speed test on 24 December 2026:

| | Typical | Slowest 1% |
|---|---|---|
| First full version | 20 fps | 12 fps |
| After the work below, with all later detail added | 60 fps | 55 fps |

The live site also ran at 60 fps typical, with 25 fps for the slowest 1% because of a single pause just after Start. This code draws that first picture before Start is enabled; it has not been re-measured since. No Windows laptop has been timed.

`npm run weigh` counts at most 1.31 million triangles and 134 draw calls across 58 fixed views. The limits are 1.5 million and 300.

What keeps it there:

- Shadows of things that stand still are kept between frames. Only people and vehicles are redrawn into the shadow map each time.
- Shops, ground and steps have four levels of detail, picked by distance.
- Everything of one surface is merged into one draw call, and buildings hidden behind others are skipped.
- Leaves draw their depth first, so each pixel of a tree is lit once.
- If frames take longer than about 22 ms, the look eases off one level at a time (`src/core/pace.ts`).

## Loading

On the same MacBook, fresh visits to the live site were ready in 7.7 to 9.7 s and a repeat visit in 4.6 s. An earlier build took 28 s.

- About 19 MB arrives before you can walk. Half-size textures come first and the sharp ones follow while you play.
- Files download 8 at a time, with up to 5 tries each. Asking for all 234 at once made some requests fail on the live host.
- An optional file that never arrives is left out, so it cannot stop the start.
- Shop geometry is prepared in web workers.
- Built-in Intel and AMD graphics start with a lighter version.

## Credits and rights

Made by Vedant Somwanshi ([GitHub](https://github.com/vedantsomwanshi2712-stack), [LinkedIn](https://www.linkedin.com/in/vedant-somwanshi)).

Models, textures, sounds and typefaces come from others under free licences. [docs/ASSETS.md](docs/ASSETS.md) shows them with links, [CREDITS.md](CREDITS.md) lists every licence, and the licence texts are in [public/licences](public/licences). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.

Shop names, logos and signs belong to their owners. They appear only to show the real place. This project is not affiliated with or endorsed by any of the shops, by IIT Delhi or by the market.

No licence has been chosen for this project's own code. You are welcome to read it, but please ask before reusing it.
