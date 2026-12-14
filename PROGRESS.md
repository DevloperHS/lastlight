# Sun Mind log

## Round 1
Six images and numbers saved. Critic flagged blocked frame and hidden deployment, grey steel, bare coils and silos, hidden benches, terrain obstructing rail and Earth, and 375 star candidates on off-axis Sun. Minor coarse corona and faint outer rings. Next pass separates control frames, opens sightlines and details structures.
## Round 2
All numeric tests pass with matched star-free frames. Critic flagged merging train, missing light clusters, simple bay and hidden crescent. Improve coils and vary transit scale.
## Round 3
Numbers passed. Earth and bay, rail and mine improved. Critic flagged wing glare, vanishing point behind stage and no identifiable foreground transit. 60-frame encoding test completed.
## Round 4
0 MAJOR. Minor findings remain in arc compression, surface wear, mining bench regularity, glints and corona symmetry. All checks passed. Browser on AMD 780M. Recording in progress.

## Delivery
The browser completed 3,600 supersampled frames. FFprobe reports 1920x1080, 60 fps, 60.000 seconds, 45,070,949 bps video and AAC audio. The in-app Radeon 780M render loop sampled 69.5, 68.5 and 69.3 fps after warmup. The RTX 4060 and sustained presentation rate remain unverified. No browser console errors observed. See README for reproduction.

## Round 5 — realism revision
Compared live footage of Storm Run and Jeep Pass via Codex. Rebuilt flight hardware, deployment, terrain and sky. All measurements passed. Critic flagged faint city lights, partial mine coverage and low transit contrast. Next pass changes ground track, mine camera and glints.

## Round 6
Six revised frames captured in Codex. Numerical checks passed with limb brightness 0.329, no star-layer pixels in either control and coil timing at most 0.993 frames late. The separate critic found no major issues in the six stills. Remaining concerns include regular spacing in the mine and glints, limited wear and foil texture, and a stylized corona. Recorded new filtered calls with the Microsoft Zira synthetic voice. Recheck motion and video metadata after encoding.

## Revised film and verification
Moved the rover track and camera out of deep rail shadow and refreshed the six stills. Production build passed with a Vite chunk-size advisory. All numeric checks passed. The live final tab showed no console errors and the short warmed render-loop samples were 70.2, 73.7 and 67 fps on AMD Radeon 780M at 1080p. Initial loads and transitions were slower. RTX 4060 performance is unverified. Confirmed 3600 H.264 frames, 1920x1080 at 60 fps for 60 seconds, video bitrate 45,077,785 bps and 60 seconds of AAC audio. Reviewed the exported contact sheet in Codex.

## Round 7 — hardware and lighting

Three parallel specialists per group rebuilt the craft, hull and folding satellite, then the terrain, rover and plant, then the rail, Sun and swarm. Added linear HDR compositing, depth-based contact darkening, local reflection probes and separate drone shadows. Measured all 13 checks successfully. Live inspection showed a missing-ground frame while surface maps loaded and an overly bright train behind the payload bay.

## Round 8 — movement and composition

Waited for texture readiness, changed the array orientation and orbital tangent, offset the chase view and added far-side solar occultation. All checks passed. Three single-subject reviewers flagged two major issues. The boulders were smooth and pale against the Apollo reference and the off-disc swarm glints had become too faint. The stage reviewer flagged a minor uniform highlight along the steel courses. The 1080p chase render loop on Radeon 780M sampled 91.5 fps over Earth, 52.8 over the Moon and 63 at the Sun. These are short samples during development. Neither sustained display rate nor RTX 4060 performance was measured.

## Round 9 — surface detail

Subdivided and textured larger rock fragments, clustered rubble and darkened rock bases. Added broader steel ripples and small projected reflections to the distant swarm. All checks passed. Inspection of the rover view revealed a green cast in the rock texture. Glints still faded too far at small sizes.

## Round 10 — final comparisons

Converted rock reflectance to grayscale and increased the angular footprint of the glints. Fixed capture routing and numeric round ordering for two-digit rounds. All 13 checks passed including an edge-to-centre ratio of 0.325 and zero differing pixels in both star controls. Build passed with a bundle-size advisory. Reviewed the six-view layout and the lunar recording in the Codex browser. Distant mountains remain soft, assembly surfaces look unusually clean in close-up and light probes are static.

The recording finished in 96 seconds. FFprobe verified 3,600 H.264 frames at 1920×1080, 60 fps, 45,079,700 bps and 60 seconds each of video and AAC audio. Reviewed the exported frame sheet and launch strip in Codex and returned to live flight with no console errors.

## Interactive collision physics

Added moving and static contact volumes across three sites, swept drone contacts, terrain landing, braking, switchable lunar compensation, cockpit feedback, chase-camera retraction and repeatable approaches. In the Codex browser the stage, solar wing, moving rover, passing collector and ground all registered impacts. Seven automated tests cover thin surfaces, deflection, moving contacts, teleport resets, camera obstruction, coasting and landing. The earlier film is a scripted camera flight and does not demonstrate the interactive contact model.

## Round 11 — Last Light

The default flight is now a four-leg recovery mission with optional guidance, impact damage, thermal failure and retries. Three specialists handled surface shading, coronal structure and finite solar projection. Captured the six reference views in Codex. The solar edge ratio was 0.323 and neither solar control showed star leakage. Completed the full revised mission including two timed infrared pulses, transmission and restart in Codex. The guided run took 52 seconds. All 23 checks and the production build passed with the existing bundle-size advisory. The earlier movie remains as a separate showcase.

## Rounds 12 and 13 — Collector 07

Added the launch, separation, fault report, component recovery, route reveals, infrared catch timing, final berth and Earth grid restoration. Revised solar granulation and prominences, Earth atmosphere and city lighting, lunar surface geometry, captions, voice and flight sound. Reviewed two playthroughs and corrected interaction labels, launch exhaust and the docking camera. The initial interplanetary transitions were scripted. The next round replaced those transfers.

## Round 14 — Continuous routes

All three bodies now share a coordinate frame. Steering, coasting, braking and midflight diversions work between ports. The flight chart changes guidance targets. Added folded payload hardware, three optional survey rewards, terrain curvature, sustained extractor streams and a visible Earth downlink. Verified the full round trip twice in the Codex browser with guided flight and manual interventions. One run recorded 79 seconds of active flight and 1,500 XP, excluding maps and cutscenes. Verified a manual camera survey and reversed course during a separate free flight. Corrected a dithered lunar seam and reduced distant terrain work.

The 962 × 603 browser reported Radeon 780M, 749 ms to launch readiness on a warm navigation, 169 ms for the first draw after input and generally 30 FPS with dips at startup and on approach. Windows now has a high-performance preference for the current Codex executable. The existing process still used the Radeon. No RTX performance or fan noise result is claimed. The 19 automated tests include all directed port pairs at three frame rates with and without overdrive. The image checks measured a 0.328 solar edge ratio with zero changed pixels against the solar star controls.

## Round 15 — Terrain and controls

Reviewed the blended terrain in free flight, confirmed the lunar cooling reward with manual aiming and turned around during an Earth departure. Updated the bearing indicator, capped manual thrust near cruise speed, and split the renderer and Three.js core into cacheable build chunks. Repeated the six captures, both controls and all checks. The production build completed without warnings.

## Player-controlled campaign

Play mission now starts in orbit. The prologue is optional. All three salvage jobs are available immediately, with individual inventory state and an optional chart. Manual burns, braking, heading hold, precision input, camera orbit and zoom remain usable during flight. Extraction and grid restoration run alongside piloting. Added a fallback timer for delayed browser display callbacks.

Tested the shield first, coasting, collision damage and a lunar retry. The Earth-to-Sun course initially intersected an orbital bus. Raised the departure waypoint, cleared the array with full hull and finished in wheel, inverter, shield order. Tested camera zoom during extraction and thrust after restoring power. All 22 automated tests passed and the production build succeeded.

## Required mission scenes

Replaced the optional launch with a required launch and deployment. The last component fitted triggers commissioning in place, regardless of collection order. Docking starts the extraction sequence. Reconnecting the receiver shows Earth lighting up. The camera returns to the pilot after each sequence. Free flight remains separate.

Reset collision tracking across camera sequences so moving hardware cannot register a false impact from the elapsed shot. Verified the ending in the visible Codex browser with 1,250 XP and a stationary ship after control returned. All 22 tests and the production build passed.
