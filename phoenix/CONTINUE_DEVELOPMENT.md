# Continue development

The existing compound GLB is still the center of the map. Do not rebuild it.

The island, river, and extra buildings are created by [scripts/world/island.gd](scripts/world/island.gd) when the main scene loads. Water material is [weather/shaders/river.gdshader](weather/shaders/river.gdshader). Swimming is in [scripts/player/player.gd](scripts/player/player.gd).

## Play check

1. Open the project in Godot 4.4 and press F5. The browser Compound Yard preview does not use these HDRIs or prop meshes.
2. Walk south off the compound, onto the dirt apron, and out the pier.
3. Enter the water. Surface swim has no timer. Hold crouch to dive. Jump rises.
4. Swim back. Past the swim limit a current pushes inward. There is no wall.
5. The barracks door is on the south wall. E opens it.
6. Team A spawn stays at the south gate.

## 2026-11-10 audit fixes

Backup of the edited files: `/workspace/backups/phoenix-2026-11-10/`.

- Shore `rock_09` stones were pancakes (source mesh is about 6cm by 3cm, scaled the same on every axis). They are now scaled taller than they are wide so they sit as rocks.
- The ten cylinder-and-sphere trees in the compound are gone. Medium quality places six quiver and pachira instances. High quality places eight. Low quality places none. They use the wind shader. Island shoreline trees are unchanged.
- Sunset uses `the_sky_is_on_fire_2k.hdr` with the horizon cut lowered to 0.1 so the clouds stay visible. Dark foreground pixels are still faded out. Dawn still uses a high cut because `kiara_1_dawn_2k.hdr` is a photo standing on rock. Thunderstorm still uses the overcast HDRI.
- `ocean.glb` stays out. It is 379,202 triangles, two meshes (`Plane.003` and a cloud billboard), no textures, no animation.
- `stone_01_1k.blend` is not loaded at runtime. The decimated boulder, rock, cliff, and hillside meshes are the ones in the scene.
- Godot 4.4.1 headless boot printed `ISLAND_READY` and no script error. Android frame time was not measured. There is still no swim animation clip.

Do not instance the original high-poly zips. Keep the loaded scene under 60,000 triangles.
