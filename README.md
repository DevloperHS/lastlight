![Release over the terminator](checks/round-15/1-orbit.png)

# Sun Mind

Pilot an inspection drone through a speculative solar-powered computing network. [Play the 60-second film](media/SunMind.mp4) or [see the film frames](checks/film.jpg).

## Last Light

The shelters have one night of power left. Launch Collector 07 and recover the wheel in Earth orbit, the shield at the lunar foundry and the inverter at the solar relay. Fly the completed collector to the last square berth. Watch 64 streams rise to the array, follow the blue-white link home and reconnect the Earth receiver. The film above predates the playable campaign.

**Play mission** or **Enter** starts the required launch and deployment sequence. The camera settles behind Collector 07 as control passes to you. Recover the three parts in any order. The first two pickups trigger short radio updates. Fitting the last part, locking the berth and reconnecting Earth each trigger a required cutscene. Fly between these milestones yourself or engage guidance. You can continue flying after completion or press **R** for the menu. The chart pauses flight. Selecting a destination changes the bearing and leaves the position and velocity intact. **M** reviews the map during the campaign. Use **1**, **2** or **3** to explore Earth, Moon or Sun, and **0** to resume your mission. **P** exits to free flight or returns to the title. **V** toggles synthetic narration. Captions remain available.

Drag to steer and use **W** to burn. **Hold to fly** aligns and thrusts while pressed. **T** enables bearing hold with player-controlled burns. Hold **W** through deceleration, release to coast and hold **B** to stop. **F** toggles optional automatic guidance. Dragging, applying thrust, rolling or braking releases guidance. **Shift** with thrust engages full power, even near hardware. Coasting preserves velocity. **X** interacts at low speed. At the relay use **I** for infrared and release both catches with two timed presses in the green band. The final berth requires one timed lock. **R** restarts at a checkpoint. Closing or reloading clears the run.

For optional science missions, aim the camera toward the center of a nearby world and press **N**. Hold the sightline for two seconds. Earth unlocks overdrive, the Moon improves cooling and the Sun repairs the hull. Each survey earns 250 XP on top of the 1,250 XP for completing the mission.

### Continuous flight and performance

`universe.js` defines fixed world positions, changing local origins for nearby hardware without changing the inertial state. The two ports beyond Earth are about 15 and 63 game kilometres away. The scale, engine thrust, thermal model and animated power flows are fictional. Local lunar gravity is optional. The planets do not move along real ephemerides. The route diagram is schematic. Guidance uses approach waypoints and braking, with no general obstacle avoidance. The launch dissolves into orbit at T+9 minutes. The four in-engine scenes hold flight physics and return the camera to the ship with its position and velocity preserved.

`sky.js` resolves visible bodies by ray distance. Detailed hardware loads near each port. Distant terrain shares vertices with the close mesh and uses a coarser index buffer. Live textures are compressed copies. High-resolution source textures remain available for captures. The title reports the browser adapter. Open `/?profile` for render size, FPS and GPU draw timing if available. The 30 FPS cap can drop to 24 FPS with adaptive resolution. The 66% threshold is a draw-time budget, independent of system-wide GPU utilization or fan speed.

Design references include [NASA on trajectories](https://science.nasa.gov/learn/basics-of-space-flight/chapter4-1/), [Epic on camera-relative coordinates](https://dev.epicgames.com/documentation/en-us/unreal-engine/large-world-coordinates-rendering-in-unreal-engine-5) and [Three.js renderer options](https://threejs.org/docs/pages/WebGLRenderer). Windows controls the [per-application graphics preference](https://www.nvidia.com/content/Control-Panel-Help/vLatest/en-us/mergedProjects/3D%20Settings/Setting_the_Preferred_Graphics_Processor.htm).

## Fly

Use Node 24 and npm. Run `npm ci` and `npm run dev`, then open the local URL that Vite prints. WebGL 2 is required. Click or press a key to start cockpit audio.

| Input | Action |
|---|---|
| WASD or arrows | Accelerate along the local forward and lateral axes |
| Space / Ctrl | Accelerate up / down |
| Drag / right-drag | Steer / orbit the camera |
| Scroll / Home | Zoom / recenter |
| J / L and K / comma | Yaw and pitch |
| Z | Hold for precision control |
| Q / E | Roll |
| B | Hold for counterthrust until stopped |
| G | Toggle lunar gravity compensation. HOVER cancels gravity, LUNAR G enables 1.62 m/s² downward acceleration. |
| Shift + thrust | Full burn |
| R | Restart the current mission checkpoint |
| 1 / 2 / 3 set bearings | Earth orbit / lunar factory / inner swarm |
| C / I | Toggle nose camera / infrared |
| O | Toggle the optical link overlay in Earth orbit |
| U | Hide or restore the instruments |
| H | Toggle the flight guide |

Release thrust to coast. Apply opposing thrust to slow down. A brake warning flags nearby obstacles in your path. Impacts at or above 0.65 m/s normal speed break the craft apart. Three seconds later you restart at your flight checkpoint with recovered parts intact. Free flight restarts at the local port. Gentle contact can still slide or settle. The chase camera checks alternate angles near walls. Campaign traffic clears the receiver corridor and the launch stage leaves when extraction begins.  Direct approaches also work with `/?contact=stage`, `graze`, `wing`, `rover`, `ground` or `transit`. Look away from illuminated objects in nose view to let the camera adapt.

## Contact model

`contacts.js` sweeps spheres attached to the drone against oriented boxes in the obstacle’s translating frame. It samples the regolith height field along each path. The response applies restitution, friction and a damped attitude kick. The next collision uses the remaining portion of the frame. During breakup the camera follows the impact in the pre-impact frame of the struck object. Relative speed, angle, effective mass and friction determine the impulse, heating and local tearing. The model uses approximate masses and calibrated material thresholds. Ruptures cut the visible mesh. Free assemblies recoil and spin, and a broken spar can release the outer bays on articulated solar wings. Fixed infrastructure stays anchored. Regolith ejects chips without terrain deformation. Fragments do not cause secondary collisions. Checkpoint recovery restores the intact hardware. Thin antennae, fine pipework and small stones can lack contact shapes. Rotation is sampled per frame. Terrain contacts approximate the rendered mesh. The Sun and planetary backgrounds are sky layers.

Run `node --test scripts/contacts.test.js` for contact tests independently of the image checks.

## Design

- `src/main.js` controls flight, site selection, capture and the separate sky and foreground rendering passes. The renderer paces animation frames and pauses drawing on static screens.
- `src/kit.js` supplies material and geometry helpers. `orbit.js`, `moon.js` and `swarm.js` construct each location. `sky.js` shades Earth, the stellar background and the Sun. `drone.js` integrates translation and drives the gas jets. `sound.js` supplies interior Web Audio and original phrases recorded with the Microsoft Zira synthetic voice through `scripts/radio.ps1`. Mission lines live in `src/lines.json` and are rendered with `scripts/voice.ps1`.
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
| `/?round=16` | Save the six fixed views and two star-disabled controls in a fresh numbered folder. Reusing a number replaces that round. |
| `/board?round=15` | Show the reviewed stills and locally downloaded references |
| `/?record` | Render 3,600 frames at 3840×2160, downsample each to 1920×1080 and stream AVC to the local dev server. Requires WebCodecs with H.264 support. |

Run `npm run check` after capture. It reads the latest round, measures the solar limb, compares both solar shots with star-free controls and tests orbital radii, periods, rail kinematics, coil timing and free flight. See [round fifteen](checks/round-15/numbers.md), [the launch strip](checks/launch.jpg) and [the review log](PROGRESS.md). The checks do not assess photorealism or display presentation rate.

To re-encode after the recording page reports completion, run `npm run audio` with Python 3, then `npm run encode` with FFmpeg on PATH. Keep the existing movie under a different name if you want to retain it. The offline mix includes three filtered synthetic radio calls, reactor hum and radiation counter ticks. The supplied film has 20 seconds per site and a 45 Mbps H.264 video stream with AAC audio.

## Credits and references

- [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) by NASA/GSFC Scientific Visualization Studio, Ernie Wright. Gaia data from ESA/Gaia/DPAC. The 4K EXR is served locally.
- [Solar System Scope](https://www.solarsystemscope.com/textures/) by INOVE. 8K night and cloud textures, 2K Earth day map and original 2K maps under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Remapped and shaded in the scene.
- [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) from Poly Haven under CC0. The lunar shader samples its albedo at two scales with separate normal and roughness maps.
- Camera and materials studies included Prasenjit’s [Storm Run](https://x.com/prasenx/status/2131815679796052441) and [Jeep Pass](https://x.com/prasenx/status/2131745326801498354).
- Original procedural models and synthesized audio. Three.js and Vite under MIT. Visual review used [world-taste](https://github.com/starknightt/world-taste) with visible Codex browser captures.
- [Photo source links](refs/CREDITS.md) and [comparison targets](refs/ANALOGS.md) include NASA, SDO, SOHO and Wikimedia Commons. The study photographs stay local and outside the build and Git history. The original brief is preserved in [docs/prompt.md](docs/prompt.md) and [PROMPT.md](PROMPT.md).
