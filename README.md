![Release over the terminator](checks/round-10/1-orbit.png)

# Sun Mind

Pilot an inspection drone through a speculative solar-powered computing network. [Play the 60-second film](media/SunMind.mp4) or [see the film frames](checks/film.jpg).

## Last Light

The default mode is a four-leg adventure. Pick up the recorder, collect a shield on the Moon, recover the relay memory and transmit it from the outer beacon. Transfers between sites are cuts. The two solar legs share the same flight space. A strike can cost hull integrity. Wait too long near the Sun and the heat shield fails. A failed solar return restarts at the inbound solar checkpoint. Progress lasts for the current session. The linked film predates the adventure and the revised Sun.

Use **F** to toggle optional guidance. Manual thrust overrides it. **X** operates the highlighted device once the drone is close and slow enough. At the damaged relay press **I** for infrared, then press **X** in the green window on two successive sweeps. Misses add eight heat points. **Enter** accepts transfers and retries. **R** retries the sector. **M** leaves the adventure for free flight or starts a new run. Open `/?free` for the original site selector.

The solar sphere is rendered with a ray intersection in the sky pass and masked against the same geometry in the collector pass. Its scale and the heat model are compressed for play. Surface detail, magnetic loops and rotation are procedural. The HUD reports distance to the interaction position, offset from the body.

## Fly

Use Node 24 and npm. Run `npm ci` and `npm run dev`, then open the local URL that Vite prints. WebGL 2 is required. Click or press a key to start cockpit audio.

| Input | Action |
|---|---|
| WASD or arrows | Accelerate along the local forward and lateral axes |
| Space / Ctrl | Accelerate up / down |
| Drag | Aim |
| Q / E | Roll |
| B | Hold for counterthrust until stopped |
| G | Toggle lunar gravity compensation. HOVER cancels gravity, LUNAR G enables 1.62 m/s² downward acceleration. |
| T in free flight | Begin a steerable impact approach at this site |
| R | Return to the current site and stop |
| 1 / 2 / 3 in free flight | Earth orbit / lunar factory / inner swarm |
| C / I | Toggle nose camera / infrared |
| L | Toggle the optical link overlay in Earth orbit |
| U | Hide or restore the instruments |
| H | Toggle the flight guide |

Release thrust to coast. Apply opposing thrust to slow down. The drone rebounds or slides when it contacts hardware and ground. The cockpit reports relative normal speed at impact. The chase camera shortens its boom near a wall. Press T to try a collision with the stage, rover or passing collector on sites 1, 2 or 3. Direct approaches also work with `/?contact=stage`, `wing`, `rover`, `ground` or `transit`. Look away from illuminated objects in nose view to let the camera adapt.

## Contact model

`contacts.js` sweeps spheres attached to the drone against oriented boxes in the obstacle’s translating frame. It samples the regolith height field along each path. The response applies restitution, friction and a damped attitude kick. The next collision uses the remaining portion of the frame. External bodies stay on prescribed paths. They do not deform or receive impulses. Thin antennae, fine pipework and small stones can lack contact shapes. Rotation is sampled per frame. Terrain contacts approximate the rendered mesh. The Sun and planetary backgrounds are sky layers.

Run `node --test scripts/contacts.test.js` for contact tests independently of the image checks.

## Design

- `src/main.js` controls flight, site selection, capture and the separate sky and foreground rendering passes. The renderer uses a paced timer fallback when display callbacks are delayed in a docked webview.
- `src/kit.js` supplies material and geometry helpers. `orbit.js`, `moon.js` and `swarm.js` construct each location. `sky.js` shades Earth, the stellar background and the Sun. `drone.js` integrates translation and drives the gas jets. `sound.js` supplies interior Web Audio and original phrases recorded with the Microsoft Zira synthetic voice through `scripts/radio.ps1`.
- `fabrication.js` and `hull.js` build rigid spacecraft subassemblies. `regolith.js` defines terrain and ground contact. `plant.js` builds connected industrial structures. `director.js` contains the ten takes used for playback and capture.
- `src/physics.js` drives a 2,000 m rail with 201 coils and a 2,420 m/s exit velocity. The free trajectory uses constant local lunar gravity. Three tilted orbital shells have distinct radii with time compressed for the camera.
- The planetary backgrounds and orbital sightlines use artistic scale compression. Earth lights and surface geography share spherical coordinates. The nearby stage, unfolding sequence, rover and launches loop. The solar corona is a screen-space approximation. Exposure and thermal colors are illustrative. The terrain, hulls and machinery are procedural, with cleaner surfaces and more regular shapes than the photographs.

### Hardware and optics

- `satellite.js` articulates sixteen photovoltaic bays and their supports. `orbit.js` uses instancing for the receding array. `hull.js` generates welded steel courses and the tiled side. The inspection craft has a separate shadow pass to resolve the small antenna and cable shadows.
- `rover.js` samples ground height at the wheels and emits ballistic dust. `factory.js` builds the fabrication halls. `rail.js` separates nearby structural detail from repeated distant supports.
- `solar.js` shades the visible solar surface. `swarm.js` masks the far side of the rings behind the disc and renders reflected points on the sky.
- `optics.js` builds static reflection probes, computes contact shading from depth and diffuses bright highlights before display. The probes cannot reflect nearby moving objects. The depth effect also cannot see objects outside the frame.

## Verification

Run `npm run build` for the static site. For local development use the following paths on the Vite server.

| Path | Purpose |
|---|---|
| `/?study=rover` | Hold a 1600×900 inspection shot. Other views include `drone`, `hero`, `stage`, `satellite`, `factory`, `mine`, `rail`, `approach`, `sun` and `transit`. Use a 16∶9 window to see the entire image. |
| `/?benchmark` | 1920×1080 drawing buffer with a three-second render-loop counter. Hover over the rate for the GPU. |
| `/?reel` | Preview the film’s camera moves without audio. |
| `/?hud=0` | Hide flight instruments |
| `/?round=12` | Save the six fixed views and two star-disabled controls in a fresh numbered folder. Reusing a number replaces that round. |
| `/board?round=11` | Show the reviewed stills and locally downloaded references |
| `/?record` | Render 3,600 frames at 3840×2160, downsample each to 1920×1080 and stream AVC to the local dev server. Requires WebCodecs with H.264 support. |

Run `npm run check` after capture. It reads the latest round, measures the solar limb, compares both solar shots with star-free controls and tests orbital radii, periods, rail kinematics, coil timing and free flight. See [round eleven](checks/round-11/numbers.md), [the launch strip](checks/launch.jpg) and [the review log](PROGRESS.md). The checks do not assess photorealism or display presentation rate.

To re-encode after the recording page reports completion, run `npm run audio` with Python 3, then `npm run encode` with FFmpeg on PATH. Keep the existing movie under a different name if you want to retain it. The offline mix includes three filtered synthetic radio calls, reactor hum and radiation counter ticks. The supplied film has 20 seconds per site and a 45 Mbps H.264 video stream with AAC audio.

## Credits and references

- [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) by NASA/GSFC Scientific Visualization Studio, Ernie Wright. Gaia data from ESA/Gaia/DPAC. The 4K EXR is served locally.
- [Solar System Scope](https://www.solarsystemscope.com/textures/) by INOVE. 8K night and cloud textures, 2K Earth day map and original 2K maps under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Remapped and shaded in the scene.
- [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) from Poly Haven under CC0. The lunar shader samples its albedo at two scales with separate normal and roughness maps.
- Camera and materials studies included Prasenjit’s [Storm Run](https://x.com/prasenx/status/2131815679796052441) and [Jeep Pass](https://x.com/prasenx/status/2131745326801498354).
- Original procedural models and synthesized audio. Three.js and Vite under MIT. Visual review used [world-taste](https://github.com/starknightt/world-taste) with visible Codex browser captures.
- [Photo source links](refs/CREDITS.md) and [comparison targets](refs/ANALOGS.md) include NASA, SDO, SOHO and Wikimedia Commons. The study photographs stay local and outside the build and Git history. The original brief is preserved in [docs/prompt.md](docs/prompt.md) and [PROMPT.md](PROMPT.md).
