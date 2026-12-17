# Solar Cargo Pilot VR · V0.1
เกมสื่อการเรียนรู้ 3D WebXR สำหรับ PC และ Meta Quest 3S. ใช้เมาส์หรือ controller trigger. สองเส้นทาง 7 นาที เก็บและแยกสัมภาระ 20 แคปซูล ส่งเมื่อถึงปลายทาง. ดวงอาทิตย์เป็นฉากสังเกต ไม่มีลงจอด. ดาวแก๊สใช้สถานีสมมติในวงโคจร ไม่ลงพื้นผิว. ระยะ เวลา สถานี และตัวอย่างสัมภาระเป็นการจำลอง.

Run: npm test; npm start; http://localhost:4177. WebXR requires HTTPS or localhost. Upload contents of web-preview to a dedicated FTPS directory. Quest Browser: Enter VR. No native APK yet.

Planet textures: Solar System Scope, CC BY 4.0 (https://www.solarsystemscope.com/textures/); star map NASA GSFC; Three.js MIT; Sarabun OFL; assets reused from local Space-Mission-VR. Institution logo from source project. No voice recording yet.
## V0.2 cockpit panorama
Five 2:1 cockpit texture slots, live window alpha cutout, fixed inside-facing shell, selectable on desktop and VR start menu. Desktop drag now supports full yaw and near-vertical pitch. A procedural 360 room is the fallback. Extract the separately supplied cockpit asset pack into this repository before publishing to load the five generated textures by default. This is a monoscopic panorama; it does not provide true 6DoF interior geometry.

## V0.3 — Flight & Cargo
- Quick mission: 3 minutes, 6 cargo capsules; full A/B: 7 minutes, 20 capsules, all 10 unique destinations. Return to Earth counts as the final visit.
- Flight starts with autopilot for accessibility. Move arrow keys or left VR thumbstick to disengage; W/S or right thumbstick change speed. Center the docking ring and keep speed at or below 80%. Click the assist panel (or press A) to recover. No forced camera rotation or translation in VR.
- C changes cabin, mouse drag looks around, click/trigger selects. Reset clears session. Optional quiet synthesized feedback, no external audio. `solar-cargo-voice` events expose start/collect/departure/arrival/timeout/reset for future prerecorded Thai VO.
- Only cockpit-01.png is presently bundled; slots 02–05 accept either PNG or WebP and use the 3D fallback when absent. Monoscopic panorama remains a visual approximation.
- Run `npm test` and `node --check web-preview/game.js` before deploying. FTPS workflow validates the project before upload; see V0.4. Physical Quest performance and comfort need onsite testing.

## V0.4 — Free flight and orbital stations
- Real rig translation: cockpit, UI and cargo move with the player; stars/planets/stations are world-fixed. WASD or arrows move in the viewing plane, Q/E or Shift/Space descend/ascend; left VR stick translates, right VR stick changes height. Use the speed slider (0.8–3.2 scene units/s). R or recenter returns to the origin. Free flight has no timer; change destinations using the in-world controls.
- During timed transit, steer with arrows or A/D and Q/E, adjust throttle with W/S; F toggles assistance. On VR, left stick aligns the ship, right stick adjusts throttle. The station is fixed and the ship approaches it with no forced camera rotation. Assistance preference persists between legs.
- Procedural 3D stations, radar, mandatory cargo scan, and 3D cabin fallback colors. Real orbital scale and the stations are fictionalized. Recorded Thai VO and physical headset checks remain pending. Four custom panoramic cabin textures are not bundled; their procedural fallback is usable.

- `ห้อง 3D` switches directly to geometric cockpit rather than a static panorama. Landing retains the final rig position. Desktop speed and cabin selectors release focus after changes. Deployment runs only for this game's web changes on main (manual dispatch retained), and still uses the existing approved FTPS destination and validation.

## V0.5 — Ship attitude
Mouse dragging rotates the whole ship rig (cockpit, panorama, HUD, camera and cargo) while the exterior world is fixed. Forward movement follows both yaw and pitch. Quest right stick steers the whole ship; left stick moves. In free/station mode head-guided steering is enabled while moving forward/backward, with a dead zone and capped speed; toggle it off in the UI to use natural head look only. During docking, left stick aligns position, right stick steers, A/B control throttle. Autopilot restores forward attitude; manual docking requires facing the station. No roll. Physical headset comfort still needs testing.

## V0.6 — Clear windshield
Compact ship-local controls moved below and to the sides of the central sightline. No large central panels during play; facts are available on demand. H / มุมมองโล่ง hides nonessential indicators but preserves required interactions. Desktop and VR share the dashboard. Visual comfort and readability still need physical Quest testing.

## V0.7 — Seven selectable cockpits
Six new RGBA 2:1 cockpit textures bundled as optimized WebP (02–07), with the original PNG retained as 01. Default 02 Orbital Explorer. Per-asset pitch correction centers the forward window. Panorama alpha reveals the live scene; the 3D room and manual image import remain supported. The generated images are monoscopic artwork, not verified seamless or stereoscopic full-sphere captures.

## V0.8 — Earth cargo flight
Main menu now offers Moon, Mars and Venus delivery missions. Fly to the launched capsule, fly through ordered rings, avoid moving rocks, collect star/shield/boost, then release within the gold ring (Enter/Space or dashboard/VR trigger). Forward follows ship orientation; F optionally steers toward the next target but does not move the ship. Three hull points, score, countdown, retry and free flight. Route distances, launch/delivery and hazards are fictional compressed gameplay; prerecorded VO can subscribe to solar-cargo-voice launch/pickup/gate/hit/release/complete events. No surface landing simulation; capsule travels toward the visible destination. Quest testing pending.

## V0.9 — Space-Mission-VR solar system
Reuses orbit-model.js, planetary-environment.js, solar-atmosphere.js and visual-quality.js directly from Space-Mission-VR commit 4983f1ec02ba682b1e5393474adbbf9c226a4015. All 14 existing astronomical textures have matching Git blob hashes. Shared elliptical orbits, relative periods, Moon orbit around Earth, axial tilt, planet spin, Earth clouds/night lights, Saturn ring/shadow and solar corona. Added decorative belts. Delivery missions use a uniformly scaled and rotated orbital frame aligned to the initial course, with all bodies and paths transformed together. Destination motion and checkpoints follow the source orbit displacement. Display-body radius ratios reuse the observatory values at a common scale (not true astronomical ratios); orbital time is slowed to keep flight playable. Not a real ephemeris or true astronomical scale. Free flight shows the full shared system. Quest performance requires physical testing.

## V1.0 — Exhibition arcade
Three clear level cards on desktop and three choices in XR. Easy Moon: 3 wide gates, no damaging obstacles, heading assist, automatic delivery. Normal Mars: 5 gates, slow hazards, manual release. Hard Saturn: 7 gates, more/faster hazards, orbital station instead of surface delivery. Only current ring highlighted; compact status, radar, score and 1–3 star results. Settings moved under gear. Existing solar system and cabins preserved. Time budgets are 120/180/240 seconds; actual play time depends on piloting.

## V1.1 — Two-delivery time trial
Original observatory orbit speed 1x; 3-second countdown, continuously launched drifting Earth cargo, dynamic full route after pickup, return to Earth for a second load, elapsed time including 2-second collision penalties. Shift / right controller grip or A accelerates; speed, warp and random items; warp stops short of next checkpoint. Saturn uses orbital station. Both loads target the chosen level's destination. Compressed distances, not real ephemerides. No recorded VO added.

## V1.2 — Dynamic celestial avoidance
Shared 3D sphere clearance for all ten bodies (including Saturn rings). Route segments, gate centers and warp are checked against live positions, with detours around blocked segments. Manual travel clips at safety boundaries; assist follows the same route. A blocked route is hidden rather than drawn through a planet. The safety radii are gameplay approximations.

## V1.3 — Contact pickup and crash
Capsule contact collects cargo without a button. Moving obstacle contact destroys the ship; swept relative collision checks apply during route and drop. Timer freezes, brief low-flash particle explosion, game-over and retry. Easy retains its obstacle-free training route. Random items now grant speed or warp only; shield removed so collisions are always fatal. Celestial boundary protection unchanged.

## V1.4 — Single cargo beacon
Exactly one persistent capsule per delivery round. First launch after countdown; second only after first delivery. No periodic spawning or expiry. Gold pulsing world-space beacon follows capsule, gold radar marker and launch cue; beacon disappears on pickup. Capsule continues drifting with collision-safe movement. All V1.3 crash rules retained.

## V1.5 — VR Comfort
Immersive VR automatically uses independent head look, manual ship movement, 30-degree yaw / 15-degree pitch snap turns with short black transitions, gradual acceleration capped at 36 scene units/s, no inertial drift on stick release, no automatic chase or orbital compensation, and no forced planet-boundary displacement. Orbit rate is 4% of the original exhibition animation during comfort mode (relative periods unchanged), not real time. Warp uses a brief fade. Desktop legacy controls preserved; append `&comfort=1` to preview the comfort profile. Physical Quest testing required.

## V1.6 — Result score
Centered, ship-local result card in desktop and immersive VR: total score, elapsed time, delivered count, retry and level selection. 1000 points per delivered capsule, 100 per ordered gate, up to 1000 completion time bonus (reference 120/180/240 seconds per difficulty; faster earns more). On crash, only earned progress counts; no completion bonus. Score resets on retry, no leaderboard. Comfort V1.5 unchanged.
