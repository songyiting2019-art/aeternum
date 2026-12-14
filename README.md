<div align="center">

# AETERNUM · 永恒之境

**A miniature alpine town inside a glass snow globe on your desk — built to be stepped into.**

<p>
  <a href="https://aeternum-world.pages.dev/"><strong>▶ Live Demo</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="./README.zh-CN.md"><strong>简体中文</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="#reusable-globe-platform"><strong>Globe Platform</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="#quick-start"><strong>Quick Start</strong></a>
</p>

<p>
  <a href="https://aeternum-world.pages.dev/"><img src="https://img.shields.io/badge/Live%20Demo-Play%20Now-e6b973?style=flat-square&labelColor=0d1b2a" alt="Live Demo"></a>
  <img src="https://img.shields.io/badge/Build-2.21%20MiB%20(~1.35%20MiB%20gzip)-9cd7d6?style=flat-square&labelColor=0d1b2a" alt="Build Size">
  <img src="https://img.shields.io/badge/Interiors-37%20Buildings%20%C2%B7%2073%20Floors-aabfff?style=flat-square&labelColor=0d1b2a" alt="Interiors">
  <img src="https://img.shields.io/badge/3D%20Models-0%20External%20Files-ffc27b?style=flat-square&labelColor=0d1b2a" alt="Procedural">
  <a href="https://github.com/songyiting2019-art/aeternum/actions/workflows/check.yml"><img src="https://github.com/songyiting2019-art/aeternum/actions/workflows/check.yml/badge.svg" alt="Check Aeternum"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-e8d5b7?style=flat-square&labelColor=0d1b2a" alt="MIT License"></a>
</p>

<a href="https://aeternum-world.pages.dev/">
  <img src="./docs/media/globe-desk.webp" alt="Aeternum — an interactive miniature alpine town inside a snow globe on a candlelit desk" width="900" />
</a>

<sub>Built by <strong>syt</strong> · Vanilla JavaScript · WebGL 2 · Three.js · Zero runtime dependencies</sub>

</div>

---

## Step Inside the Glass

At first glance, **Aeternum** is a glass snow globe resting on a candlelit study desk. Turn the upper brass ring on its base to shift daylight into twilight and night; turn the lower ring for rain or snow, or shake the globe to watch snow settle across every roof.

**Double-click the glass, and you land on the lakeside pier inside.**

- **Not a single hollow facade.** All **37 named hillside houses** — plus the castle keep, clocktower belfry, and both railway stations — open their doors. Climb oak-and-brass spiral stairs across **73 furnished floors**, from a lakeside café and clockmaker's shop to a violin atelier, printing press, glassworks, bakery, and pinewood observatory.
- **One living, persistent world.** Switch on the café string lights, and they stay lit when you step back outside the globe. Stop the brass gear train inside the clockmaker's workshop, and the red alpine express crossing the stone viaduct halts with it. Wait for dusk, and watch the lamplighter walk his rounds as windows and streetlamps bloom across the lake.
- **A secret waiting in the castle study.** Follow the cobbled climb across the stone bridge to the keep — what rests on the study desk closes the circle without ever reloading the page.

> *Timber and brass arrive at the harbour; woodworkers turn the base, glassblowers form the dome, and clockmakers assemble the movement. The entire town is quietly crafting itself.*

---

## Gallery

<table>
  <tr>
    <td width="50%">
      <img src="./docs/media/globe-desk.webp" alt="Snow globe on candlelit desk" />
      <br /><sub><strong>Outside the Globe</strong> — Brass time &amp; weather rings, refracted water edge, and candlelit study desk.</sub>
    </td>
    <td width="50%">
      <img src="./docs/media/viaduct-train.webp" alt="Alpine express crossing the stone viaduct" />
      <br /><sub><strong>620 m Alpine Railway</strong> — Board at either station and ride across viaducts and mountain tunnels.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/media/dusk-street.webp" alt="Cobblestone lane and lakeside cafe at dusk" />
      <br /><sub><strong>Cobblestone Lanes</strong> — Push open any shop or residence door and climb to the upper floors.</sub>
    </td>
    <td width="50%">
      <img src="./docs/media/dusk-panorama.webp" alt="Dusk harbor panorama with valley lights" />
      <br /><sub><strong>Dusk Over the Valley</strong> — Lamplighter patrols, pre-baked occlusion, and live water reflections.</sub>
    </td>
  </tr>
</table>

---

## By the Numbers

Every mountain ridge, house, spiral staircase, brass gear, carriage, and window box is built procedurally in code — **zero `.glb`, `.gltf`, or `.obj` model files**.

| Metric | Production Build (`dist/`) | Source Tree (`npm start`) |
| --- | --- | --- |
| Total size (uncompressed) | **2.21 MiB** (`2.32 MB`, 46 files) | ~5.5 MiB (zero-dependency dev run) |
| Network transfer (gzip) | **~1.35 MiB** (`1.42 MB`) | — |
| Surface & baked light textures | **~888 KiB** (AVIF / WebP) | WebP authoring maps (`finish/`) |
| External 3D model files | **0** | **0** |
| Enterable buildings / floors / stairs | **37 buildings · 73 floors · 80 stairs** | Same |
| Automated verification suites | **16 zero-dependency test files** (`npm test`) | Same |

---

## Controls

| Action | How |
| --- | --- |
| **Inspect the globe** | Drag to orbit · Scroll / pinch (or `+`/`-`, `0` to reset) to zoom · Shake or press `Space` for snow |
| **Shift time & weather** | Drag the upper brass ring for **day / dusk / night** (`T`) and lower ring for **clear / rain / snow** (`R`) |
| **Enter the town** | Double-click the glass or press `Enter` · Drag to look · `WASD` / arrow keys / tap ground / touch joystick to walk |
| **Enter rooms & climb floors** | Tap doors or shop signs to step inside · Tap spiral stairs (or on-screen buttons) to move between floors |
| **Ride the train or sailboat** | Click **Guide (带路)** for an automated lakeside + rail tour, or board directly at the pier and stations |
| **Return to the desk** | Click **回到球外** (Exit Globe) anytime — your time, weather, lights, and train state stay intact |

---

## Quick Start

Requires **Node.js 22.14+** and a **WebGL 2** browser. Running locally and executing all 16 test suites require **zero npm packages**.

```bash
# 1. Start the local HTTP server (no npm install needed)
npm start
# → Open http://127.0.0.1:8127/

# 2. Run all 16 automated checks (layout, stairs, train seams, gear clearance, platform isolation)
npm test
```

> Please serve over HTTP rather than double-clicking `index.html`, as ES modules and Web Workers require an HTTP origin.<br>
> Handy preview flags: append `?view=base` to inspect raw terrain & railway, or `?compare=1` to toggle base vs. finished materials from the same camera angle.

### Build the ~2.2 MiB Production Bundle

The production bundler uses a single devDependency (`esbuild`) to statically tree-shake `Three.js` down to the exact symbols referenced by the scene, compact procedural geometry tables, and swap in pre-encoded AVIF/WebP maps:

```bash
npm ci
npm run build
# → Outputs self-contained static assets to dist/ (~2.21 MiB raw / ~1.35 MiB gzip)
```

---

## Reusable Globe Platform

Aeternum's snow-globe shell and lightweight WebGL runtime are decoupled from the alpine town itself. The **39-file platform** (`src/runtime/`, sky & glass dome, walnut-and-brass base, dual rings with chimes, daylight/rain/snow, gesture controls, and a minimal isolated scene) knows nothing about the valley — the town simply plugs into it:

```js
globe(scene, world, { cover, evening });
```

```bash
# Verify strict boundary isolation (no platform file imports valley-specific code)
npm run check:platform

# Export a clean, standalone snow-globe starter into an empty directory
npm run export:platform ./my-globe
```

See [docs/platform.md](./docs/platform.md) for the module map, integration hooks, and export rules.

---

## How It's Built

- **Terrain, Roads & Railway** — Shoreline, sloped lanes, and the 620 m rail loop are solved first; 37 houses adapt their foundations and thresholds to the slope while pedestrians and trains share station coordinates. [`valley-plan.js`](./src/valley-plan.js) · [`rail-line.js`](./src/rail-line.js) · [`guide.js`](./src/guide.js)
- **Dusk, Lamplight & Wet Streets** — Eaves occlusion and indirect bounce are pre-baked into compact atlases (`finish/`); runtime shaders handle lamplighter ignition order, warm interiors, and rain-slick reflections. [`nightwatch.js`](./src/nightwatch.js) · [`lanterns.js`](./src/look/lanterns.js) · [`wet-street.js`](./src/look/wet-street.js)
- **Lightweight 3D Runtime (`src/runtime/`)** — Spatial area indexing, frustum visibility culling, static draw batching, shadow filtering, light grids, background Web Worker geometry packets, and progressive bitmap staging. [`runtime/`](./src/runtime/)
- **Inside & Outside the Glass** — Desk framing and in-town cameras share a continuous handoff through the glass dome. [`framing.js`](./src/framing.js) · [`desk-globe.js`](./src/look/desk-globe.js) · [`app.js`](./src/app.js)

<details>
<summary><strong>Optional Authoring & Baking Tools</strong> (not required to run or build)</summary>

All finished runtime assets are already committed. Use these scripts only when regenerating source materials or baked lighting:

| Tool | Purpose |
| --- | --- |
| [`tools/build_aeternum_crown.py`](./tools/build_aeternum_crown.py) | Run inside Blender (`--background --factory-startup`) to regenerate the octagonal copper belfry crown into `src/crown.js`. |
| [`tools/build-aeternum-materials.mjs`](./tools/build-aeternum-materials.mjs) | Downloads and converts the 8 Poly Haven CC0 texture sets into `finish/` via `curl` and `cwebp`. Example: `node tools/build-aeternum-materials.mjs slate`. |
| [`tools/aeternum-bake.cjs`](./tools/aeternum-bake.cjs) + [`tools/aeternum-light.cpp`](./tools/aeternum-light.cpp) | Ray-traced C++ light baker for the 5 occlusion/bounce atlases (`eaves`, `lanes`, `margins`, `return-land`, `return-walls`). Requires Playwright + Chromium, `clang++`, and `cwebp` with `npm start` running. |

</details>

---

## License & Credits

- Project source code and procedural scene data: **[MIT License](./LICENSE)** © 2026 **syt**.
- 3D rendering powered by **[Three.js r170](./vendor/three.LICENSE.txt)** (MIT).
- Eight surface material sets adapted from **[Poly Haven](https://polyhaven.com/license)** (CC0 1.0) — full per-texture attribution in **[NOTICE](./NOTICE)**.
