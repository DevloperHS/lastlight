<div align="center">

**[▶ Play Last Light in your browser](https://lastlight-alpha.vercel.app/)**

<a href="docs/gameplay/last-light.mp4"><img src="docs/gameplay/preview.webp" alt="Gameplay montage of an Earth orbit pickup, the lunar foundry, a wing collision and Dyson activation" width="736"></a>

# Sun Mind · Last Light

**Earth’s shelters have one night of power left. You’re flying the last collector.**

Recover three missing parts, dock with the Dyson swarm and bring power back to Earth.<br>
A short spaceflight adventure built with Three.js that runs in your browser.

[Screenshots](#-screenshots) · [Features](#-features) · [How it works](#-how-it-works) · [Getting started](#-getting-started) · [Controls](#-controls) · [Project structure](#-project-structure) · [Credits](#-credits)

**[Watch the gameplay demo · 50 seconds · MP4 · 14 MB](docs/gameplay/last-light.mp4)**

</div>

> [!IMPORTANT]
> **This is a playable preview.** You’ll need a desktop browser with WebGL 2, a keyboard and a mouse. Checkpoints last until you close or reload the tab.

## ✨ Features

| Feature | What you can do |
| --- | --- |
| 🚀 Continuous flight | Pilot Collector 07 between Earth, the Moon and the Sun. Set a bearing, burn the engines and coast on your momentum. |
| 🧭 Open navigation | Choose the order of the three recoveries. Take a detour, resume the mission or explore in free flight. |
| 🛠️ Salvage and docking | Recover loose hardware, use infrared to release the inverter and time the final docking lock. |
| 💥 Two-sided damage | Tear through a solar wing or breach a hull. Relative speed, angle and the target material shape the damage and debris. |
| 🔭 Science surveys | Earn 250 XP per world. Earth unlocks overdrive, the Moon improves cooling and the Sun repairs your hull. |
| 🎬 Story and sound | Follow four in-engine cutscenes, captioned radio calls and cockpit audio. Toggle narration with `V`. |
| ☀️ Energy extraction | Watch 64 streams rise into the swarm, then follow the power beam home and reconnect the shelters. |

## 📸 Screenshots

These frames come from the current browser build. The [gameplay demo](docs/gameplay/last-light.mp4) follows a guided campaign run from the first recovery to grid restoration, then shows two separate collision runs. The silent edit shortens travel and keeps the mission HUD and in-game captions visible.

| Time | Gameplay |
| --- | --- |
| `0:00` | Recover the wheel, shield and inverter |
| `0:17` | Approach Berth 07 and time the docking lock |
| `0:24` | Activate the Dyson sphere and establish the Earth link |
| `0:33` | Return to the receiver and restore power |
| `0:41` | Hit a solar wing, then breach the launch stage |

### Recover the missing parts

| Earth orbit · Guidance wheel | Lunar foundry · Heat shield |
| --- | --- |
| [![Approaching the guidance wheel beside the launch stage](docs/gameplay/earth.jpg)](docs/gameplay/earth.jpg) | [![Retrieving the shield beside the lunar tanks](docs/gameplay/moon.jpg)](docs/gameplay/moon.jpg) |

| Solar relay · Power inverter | Berth 07 · Final lock |
| --- | --- |
| [![Flying toward the inverter with the Sun behind it](docs/gameplay/relay.jpg)](docs/gameplay/relay.jpg) | [![Lining up the collector with the open berth and timing gauge](docs/gameplay/dock.jpg)](docs/gameplay/dock.jpg) |

### Activate the Dyson sphere

[![Energy streams from the Sun into the collector array as the Earth link comes online](docs/gameplay/activation.jpg)](docs/gameplay/activation.jpg)

The final lock starts extraction. Follow the blue beam to the receiver, reconnect the grid and watch the lights return on Earth's night side.

[![Power reaches the Earth receiver as cities light up below](docs/gameplay/earth-link.jpg)](docs/gameplay/earth-link.jpg)

### Collision damage

| Solar wing · 15 m/s | Launch stage · 9 m/s |
| --- | --- |
| [![Photovoltaic panels break apart and tumble away](docs/gameplay/wing.jpg)](docs/gameplay/wing.jpg) | [![Metal fragments scatter from a breach in the launch stage](docs/gameplay/breach.jpg)](docs/gameplay/breach.jpg) |

Try these approaches on the local server with `/?contact=wing` and `/?contact=stage`. Brake or steer before contact to see how the impact changes.

## ⚙️ How it works

```mermaid
flowchart LR
    A["Launch"] --> B["Recover parts<br/>in any order"]
    B --> C["Earth orbit<br/>Guidance wheel"]
    B --> D["Lunar foundry<br/>Heat shield"]
    B --> E["Solar relay<br/>Power inverter"]
    C --> F["Fit all three"]
    D --> F
    E --> F
    F --> G["Dock at<br/>Berth 07"]
    G --> H["Fly home<br/>Restore power"]
```

1. **Find the parts.** Open the map with `M`. Choose a destination to change your bearing. You keep your position and velocity when you change course.
2. **Complete the collector.** Slow down near each marker and press `X`. At the solar relay, switch on infrared with `I` and press `X` once in each of two green timing windows.
3. **Close the gap.** Line up with the empty square in the swarm. Stop within 2 m and time the final lock to start extraction.
4. **Bring the grid online.** Follow the beam to Earth. Stop within 7 m of the receiver and press `X` to restore power and earn 1,250 XP. You can keep flying after the ending.

> [!NOTE]
> The launch, assembly, extraction and grid restoration scenes play automatically. You fly every leg between them. Distances and flight times are compressed for a short campaign.

## 🚀 Getting started

Use **Node.js 24**, **npm** and a **WebGL 2** browser. From the `dyson-swarm` directory, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Select **Play mission** or press `Enter` to launch. Choose **Free flight** to practice without objectives.

> [!TIP]
> **First flight?** Press `F` to engage guidance. Watch the closing speed as you approach the marker. Hold `B` to take over and brake. Guidance follows waypoints and can still hit obstacles.

<details>
<summary><strong>Tests and production build</strong></summary>

```sh
npm run check
npm run build
```

The checks cover flight, mission progression, collision damage and the latest saved render comparisons. The production build goes into `dist/`. Serve it over HTTP.

</details>

## 🎮 Controls

| Input | Action |
| --- | --- |
| Drag · `W` · `B` | Steer, thrust and brake. Release thrust to coast. |
| `T` · `F` | Hold your bearing with manual thrust or toggle automatic guidance. |
| `M` · `1` / `2` / `3` · `0` | Pause on the mission map, target Earth, Moon or Sun, or resume the mission route. |
| `X` · `I` | Interact with nearby hardware or switch to infrared. |
| `N` | Start a survey. Keep the nearby world centered for two seconds. |
| `R` · `P` | Retry the checkpoint or leave the mission for free flight. After completion, `R` returns to the menu. |
| `H` · `V` | Show the flight guide or toggle narration. |

<details>
<summary><strong>Full controls and collision practice</strong></summary>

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
| U | Hide or restore instruments in free flight |
| H | Toggle the flight guide |

Release thrust to coast. Apply opposing thrust to slow down. A brake warning flags nearby obstacles in your path. Impacts at or above 0.65 m/s normal speed break the craft apart. Three seconds later you restart at your flight checkpoint with recovered parts intact. Free flight restarts at the local port. Gentle contact can still slide or settle. The chase camera checks alternate angles near walls. Campaign traffic clears the receiver corridor and the launch stage leaves when extraction begins.

Practice a collision on the local server with `/?contact=stage`, `graze`, `wing`, `rover`, `ground` or `transit`. Look away from illuminated objects in nose view to let the camera adapt.

</details>

## 📁 Project structure

```text
dyson-swarm/
├── index.html       Title screen, instruments and mission overlays
├── src/             Three.js scenes, gameplay, physics and sound
├── public/          Textures, star maps and voice recordings
├── scripts/         Tests, render checks and audio tools
├── checks/          Saved views and comparison reports
├── refs/            Visual references and attribution
└── docs/            Gameplay captures and original project brief
```

| System | Start here |
| --- | --- |
| Flight and navigation | [Flight loop](src/main.js) · [Drone](src/drone.js) · [World coordinates](src/universe.js) |
| Mission and story | [Objectives](src/expedition.js) · [Cutscenes](src/sequence.js) · [Dialogue](src/lines.json) |
| Environments | [Earth](src/orbit.js) · [Moon](src/moon.js) · [Sun](src/solar.js) · [Dyson swarm](src/swarm.js) |
| Collisions | [Contact detection](src/contacts.js) · [Damage](src/damage.js) · [Fracture](src/fracture.js) · [Recoil](src/target.js) |
| Rendering and audio | [Optics](src/optics.js) · [Performance budget](src/budget.js) · [Sound](src/sound.js) |

<details>
<summary><strong>Flight model, performance and GPU selection</strong></summary>

`universe.js` defines fixed world positions, changing local origins for nearby hardware without changing the inertial state. The two ports beyond Earth are about 15 and 63 game kilometres away. The scale, engine thrust, thermal model and animated power flows are fictional. Local lunar gravity is optional. The planets do not move along real ephemerides. The route diagram is schematic. Guidance uses approach waypoints and braking, with no general obstacle avoidance. The launch dissolves into orbit at T+9 minutes. The four in-engine scenes hold flight physics and return the camera to the ship with its position and velocity preserved.

`sky.js` resolves visible bodies by ray distance. Detailed hardware loads near each port. Distant terrain shares vertices with the close mesh and uses a coarser index buffer. Live textures are compressed copies. High-resolution source textures remain available for captures. The title reports the browser adapter. Open `/?profile` for render size, FPS and GPU draw timing if available. The 30 FPS cap can drop to 24 FPS with adaptive resolution. The 66% threshold is a draw-time budget, independent of system-wide GPU utilization or fan speed.

Design references include [NASA on trajectories](https://science.nasa.gov/learn/basics-of-space-flight/chapter4-1/), [Epic on camera-relative coordinates](https://dev.epicgames.com/documentation/en-us/unreal-engine/large-world-coordinates-rendering-in-unreal-engine-5) and [Three.js renderer options](https://threejs.org/docs/pages/WebGLRenderer). Windows controls the [per-application graphics preference](https://www.nvidia.com/content/Control-Panel-Help/vLatest/en-us/mergedProjects/3D%20Settings/Setting_the_Preferred_Graphics_Processor.htm).

</details>

<details>
<summary><strong>Collision physics and limitations</strong></summary>

`contacts.js` sweeps spheres attached to the drone against oriented boxes in the obstacle’s translating frame. It samples the regolith height field along each path. The response applies restitution, friction and a damped attitude kick. The next collision uses the remaining portion of the frame. During breakup the camera follows the impact in the pre-impact frame of the struck object. Relative speed, angle, effective mass and friction determine the impulse, heating and local tearing. The model uses approximate masses and calibrated material thresholds. Ruptures cut the visible mesh. Free assemblies recoil and spin, and a broken spar can release the outer bays on articulated solar wings. Fixed infrastructure stays anchored. Regolith ejects chips without terrain deformation. Fragments do not cause secondary collisions. Checkpoint recovery restores the intact hardware. Thin antennae, fine pipework and small stones can lack contact shapes. Rotation is sampled per frame. Terrain contacts approximate the rendered mesh. The Sun and planetary backgrounds are sky layers.

Run `node --test scripts/contacts.test.js scripts/damage.test.js scripts/target.test.js` for contact tests independently of the image checks.

</details>

<details>
<summary><strong>Scene design, hardware and optics</strong></summary>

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

</details>

<details>
<summary><strong>Render checks</strong></summary>

Run `npm run build` for the static site. For local development use the following paths on the Vite server.

| Path | Purpose |
|---|---|
| `/?study=rover` | Hold a 1600×900 inspection shot. Other views include `drone`, `hero`, `stage`, `satellite`, `factory`, `mine`, `rail`, `approach`, `sun` and `transit`. Use a 16∶9 window to see the entire image. |
| `/?benchmark` | 1920×1080 drawing buffer with a three-second render-loop counter. Hover over the rate for the GPU. |
| `/?hud=0` | Hide flight instruments |
| `/?round=16` | Save the six fixed views and two star-disabled controls in a fresh numbered folder. Reusing a number replaces that round. |
| `/board?round=15` | Show the reviewed stills and locally downloaded references |

Run `npm run check` after capture. It reads the latest round, measures the solar limb, compares both solar shots with star-free controls and tests orbital radii, periods, rail kinematics, coil timing and free flight. See [the review log](PROGRESS.md). The checks do not assess photorealism or display presentation rate.

</details>

## 🙏 Credits

- [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) by NASA/GSFC Scientific Visualization Studio, Ernie Wright. Gaia data from ESA/Gaia/DPAC. The 4K EXR is served locally.
- [Solar System Scope](https://www.solarsystemscope.com/textures/) by INOVE. 8K night and cloud textures, 2K Earth day map and original 2K maps under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Remapped and shaded in the scene.
- [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) from Poly Haven under CC0. The lunar shader samples its albedo at two scales with separate normal and roughness maps.
- Camera and materials studies included Prasenjit’s [Storm Run](https://x.com/prasenx/status/2131815679796052441) and [Jeep Pass](https://x.com/prasenx/status/2131745326801498354).
- Original procedural models and synthesized audio. Three.js and Vite under MIT. Visual review used [world-taste](https://github.com/starknightt/world-taste) with visible Codex browser captures.
- [Photo source links](refs/CREDITS.md) and [comparison targets](refs/ANALOGS.md) include NASA, SDO, SOHO and Wikimedia Commons. The study photographs stay local and outside the build and Git history. The original brief is preserved in [docs/prompt.md](docs/prompt.md) and [PROMPT.md](PROMPT.md).

<p align="center"><a href="#sun-mind--last-light">Back to top ↑</a></p>
