![Release over the terminator](checks/round-4/1-orbit.png)

# Sun Mind

Pilot an inspection drone through a speculative solar-powered computing network. [Play the 60-second film](media/SunMind.mp4) or [see the film frames](checks/film.jpg).

## Fly

Use Node 24 and npm. Run `npm ci` and `npm run dev`, then open the local URL that Vite prints. WebGL 2 is required. Click or press a key to start cockpit audio.

| Input | Action |
|---|---|
| WASD or arrows | Accelerate along the local forward and lateral axes |
| Space / Ctrl | Accelerate up / down |
| Drag | Aim |
| Q / E | Roll |
| R | Return to the current site and stop |
| 1 / 2 / 3 | Earth orbit / lunar factory / inner swarm |
| C / I | Toggle nose camera / infrared |
| L | Toggle the optical link overlay in Earth orbit |
| H | Toggle the flight guide |

Release thrust to coast. Apply opposing thrust to slow down. The drone does not automatically avoid structures. Look away from illuminated objects in nose view to let the camera adapt.

## Design

- `src/main.js` controls flight, site selection, capture and the separate sky and foreground rendering passes. The renderer uses a paced timer fallback when display callbacks are delayed in a docked webview.
- `src/kit.js` supplies material and geometry helpers. `orbit.js`, `moon.js` and `swarm.js` construct each location. `sky.js` shades Earth, the stellar background and the Sun. `drone.js` integrates translation and drives the gas jets. `sound.js` supplies interior Web Audio and original phrases using browser speech synthesis when available.
- `src/physics.js` drives a 2,000 m rail with 201 coils and a 2,420 m/s exit velocity. The free trajectory uses constant local lunar gravity. Three tilted orbital shells have distinct radii with time compressed for the camera.
- The planetary backgrounds and orbital sightlines use artistic scale compression. Earth lights use a separately framed night map. The nearby stage, unfolding sequence, rover and launches loop. The solar corona is a screen-space approximation. Exposure and thermal colors are illustrative. The terrain, hulls and machinery are procedural, with cleaner surfaces and more regular shapes than the photographs.

## Verification

Run `npm run build` for the static site. For local development use the following paths on the Vite server.

| Path | Purpose |
|---|---|
| `/?benchmark` | 1920×1080 drawing buffer with a three-second render-loop counter. Hover over the rate for the GPU. |
| `/?hud=0` | Hide flight instruments |
| `/?round=5` | Save the six fixed views and two star-disabled controls in a fresh numbered folder. Reusing a number replaces that round. |
| `/board?round=4` | Show the reviewed stills and locally downloaded references |
| `/?record` | Render 3,600 frames at 3840×2160, downsample each to 1920×1080 and stream AVC to the local dev server. Requires WebCodecs with H.264 support. |

Run `npm run check` after capture. It reads the latest round, measures the solar limb, compares both solar shots with star-free controls and tests orbital radii, periods, rail kinematics, coil timing and free flight. See [round four](checks/round-4/numbers.md), [the launch strip](checks/launch.jpg) and [the review log](PROGRESS.md). The checks do not assess photorealism or display presentation rate.

To re-encode after the recording page reports completion, run `npm run audio` with Python 3, then `npm run encode` with FFmpeg on PATH. Keep the existing movie under a different name if you want to retain it. The offline mix synthesizes the drone interior and counter without browser speech. The supplied film has 20 seconds per site and a 45.07 Mbps H.264 video stream with AAC audio.

## Credits and references

- [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) by NASA/GSFC Scientific Visualization Studio, Ernie Wright. Gaia data from ESA/Gaia/DPAC. The 4K EXR is served locally.
- [Solar System Scope](https://www.solarsystemscope.com/textures/) by INOVE. Earth day, night, cloud and lunar maps at 2K under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Remapped and shaded in the scene.
- Original procedural models and synthesized audio. Three.js and Vite under MIT. Visual review used [world-taste](https://github.com/starknightt/world-taste) with visible Codex browser captures.
- [Photo source links](refs/CREDITS.md) and [comparison targets](refs/ANALOGS.md) include NASA, SDO, SOHO and Wikimedia Commons. The study photographs stay local and outside the build and Git history. The original brief is preserved in [docs/prompt.md](docs/prompt.md) and [PROMPT.md](PROMPT.md).
