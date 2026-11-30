# Project Phoenix

Third-person tactical prototype for **Godot 4.3 or newer** (tested layout against 4.3 feature tags). Open `project.godot` and press **F5**.

The compound layout is the existing map. It was not rebuilt. Ground sand, dirt paths, and yard grass use the same texture sets as before. Building walls, roofs, interior floors, timber doors, and wooden fences were reassigned.

## Play

| Input | Action |
| --- | --- |
| WASD | Move |
| Shift | Run |
| Space | Jump |
| Ctrl | Crouch (capsule and camera only, no crouch clip) |
| Mouse | Look |
| Right mouse | Aim / shoulder zoom |
| Left mouse | Fire |
| R | Reload |
| E | Open or close a door |
| G | Play the grenade toss clip (no thrown projectile) |
| Esc | Pause, quality, restart |

You spawn inside the south gate. Two enemy soldiers patrol the south yard.

## What is in the project

- `assets/environment/Godot4_FPS_Environment.glb` — updated compound. Separate meshes kept (`Mesh_Ground`, `Mesh_Walls_Outer`, `Mesh_Walls_Inner`, `Mesh_Roofs`, `Mesh_Floors_Interior`). Doors stay individual hinge pivots.
- `assets/characters/xbot.glb` — Mixamo X Bot, skeleton kept, scaled to about 1.81 m.
- `assets/weapons/rifle.glb` — original low-poly rifle, attached at runtime with `BoneAttachment3D` on the right hand.
- Scenes under `scenes/` are already instanced. `scripts/world/compound_setup.gd` assigns the anti-tile shader, door and vehicle scripts, and trimesh collision when the level loads.

## Materials from `apply to scene.zip`

Full sets (albedo, OpenGL normal, roughness packed into an ORM map: AO white, roughness in green, metal 0):

- Clay block walls on residential exteriors
- Sandstone on the perimeter wall and tower
- Peeling paint on interior room dividers
- Mossy brick on the older northwest block and the outside neighbours
- Cracked concrete on the unfinished courtyard and the blue shed
- Clay roof tiles and roof tiles on residential roofs
- Blue corrugated metal left on the metal sheds
- Wood floor on interior floors
- Weathered timber on wooden fences, gates, and timber doors
- Worn planks on crates

Ground was not switched to `forest_ground_04` or `rocky_trail_02`.

These four images are albedo only, so they were not used as PBR sets: `004-concrete-texture.jpg`, `broken_concrete_020073.JPG`, `building_rubble_2568.JPG`, `wood_rotten_0003_01_preview.jpg`.

Large walls use the existing stochastic shader (`shaders/anti_tile.gdshader`). Tile roofs and corrugated metal do not, because their repeat is the material. Low quality turns the stochastic blend off after a restart.

## Animations

Imported from the Mixamo pack: aim idle, rifle run, walk back, run back, strafe left, strafe right, strafe (2) as `strafe_alt`, reload, rifle jump, toss grenade, hit reaction, turn right.

Could not be parsed by the available FBX loader (binary property the parser does not understand, then a broken array):

- `walking.fbx`
- `strafe.fbx`
- `firing rifle.fbx`
- `turn left.fbx`

Walk is the rifle-run clip renamed `walk` and blended at a lower speed. There is no firing-rifle pose. The rifle kicks a muzzle flash and a hitscan shot while the body stays in aim or locomotion. Turn-left is handled by the movement yaw, not a clip.

## Not a full playtest

Godot 4.4.1 was run headless in the build environment. The project imported, scripts parsed, and the main scene stayed up for about 60 frames with no script errors after the navigation cell size was matched to Godot's default (0.25). That does **not** prove the rifle sits in the hand, that every animation looks right, or that combat feels good. Check those on your machine.

- Rifle orientation in the hand. Adjust the rifle transform in `weapon_controller.gd` (`_attach_rifle`) if the grip is off.
- Character facing. If X Bot faces backward, rotate `Model` 180 degrees on Y in the player and enemy scenes.
- Navigation bake. Enemies also steer toward waypoints if the navmesh is empty.
- Upper-body aim filter paths. If the aim pose does not layer, the bone filter paths did not match the imported skeleton and the aim blend still runs as a full-body mix.

## Status

IMPLEMENTED AND BOOTED HEADLESS (no keyboard or visual check):

- Existing map kept and re-exported with the uploaded building materials
- Anti-tile shader on large surfaces, ground textures unchanged
- X Bot skeleton and 12 source clips plus an adapted walk
- CharacterBody movement with acceleration, jump, crouch capsule, aim zoom, SpringArm collision
- Rifle hitscan, magazine, reserve, reload timer, muzzle flash, impact damage
- Door hinge scripts, vehicle intact / damaged / critical / destroyed, fence and prop damage
- Two enemy soldiers with sight rays, patrol, chase, and shooting
- HUD, pause, quality toggle, restart
- Original rifle mesh

PARTIALLY IMPLEMENTED:

- Fire, walk, one strafe, and turn-left clips (source FBX failed)
- Grenade is only the animation, not a projectile
- Crouch has no animation
- Foot IK, head look, and a true left-hand IK grip are not in
- Vehicle explosion is a light, a short sound, smoke, and splash damage, not debris fragments
- Enemy cover is a simple step-back, not a cover search
- Sounds are short generated noises, not recorded weapons

NOT IMPLEMENTED:

- A full fire-mode selector
- Dedicated internet matchmaking (LAN host/join only)

## Weather

Players do not pick the sky. The match host picks once, 50/50, when the match starts. Everyone in that match gets the same profile. A new match rolls again. Pause, then **Host match** or **Join localhost**. The HUD shows the profile the server sent.

Profiles:

- `weather/profiles/Weather_Sunset.tres` — low sun, warm sky, wind, dust, paper, light smoke. No rain.
- `weather/profiles/Weather_Thunderstorm.tres` — dark sky, rain, wet materials, puddles, lightning, thunder, stronger wind.

`weather/MultiplayerWeatherManager.gd` is the autoload. `weather/WeatherManager.gd` on the main scene applies that profile to the existing map. Ground photos are not replaced. Wetness is a shader parameter (`weather_wetness`) on the existing anti-tile material, so sunset stays dry and rain darkens the same textures.

Weights live on the autoload: `sunset_weight` and `thunderstorm_weight`. Set the environment variable `PHOENIX_WEATHER` to `sunset` or `thunderstorm` before launching a host if you need a fixed profile for a test.

Quality in the pause menu only changes particle counts and shadows. It does not change which weather the server chose.

Audio under `weather/audio/` is generated noise (rain, wind, three thunder variants), not recorded storms.

The project stays on the GL Compatibility renderer. Screen-space reflections are not enabled. Wet surfaces use darker albedo, lower roughness, and specular. Puddles are small meshes in the yard, not a map-wide water plane.

## Weather test

Godot 4.4.1 headless imported the project and ran the main scene for 120 frames with `PHOENIX_WEATHER=thunderstorm` and no script errors. That does not include a visual check of rain, puddles, or lightning brightness.

A two-process host/client probe is `weather/net_probe.gd`. See the report in the chat for the result of that run.

## Island

The compound is unchanged and sits in the middle of one island. New land, the river, and the first new buildings are built by `scripts/world/island.gd` at runtime. They are not a replacement GLB.

- Shore is irregular. The nearest water is about 83 m from the island center. The compound ground stays inside that.
- The river mesh is 760 m across, animated, and lit by the active weather profile. Fog hides the disc edge. It is not an infinite ocean.
- Swim off any shore. Crouch dives. Jump rises. Surface swimming has no timer. Underwater air lasts about 16 seconds, then you are pushed toward the surface. Past 280 m a current pushes back. It does not teleport.
- East barracks has two floors, window gaps, a door (E), and ramps you can walk. There is also a brick house, an open workshop, a warehouse, a checkpoint, a pier, and a low hill.
- Host moves to the south-gate spawn. Join moves to the workshop on the north shore. Solo play stays where the scene starts.

Godot 4.4.1 headless booted this scene with `PHOENIX_WEATHER=sunset`, printed `ISLAND_READY`, and reported no script errors. That does not include a visual check, a swim playtest, or an Android FPS measurement. There is no swim animation in the Mixamo pack, so the body uses idle and a lean.
