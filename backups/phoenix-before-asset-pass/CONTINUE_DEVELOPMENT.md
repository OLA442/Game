# Continue development

The existing compound GLB is still the center of the map. Do not rebuild it.

The island, river, and new buildings are created by [scripts/world/island.gd](scripts/world/island.gd) when the main scene loads. Water material is [weather/shaders/river.gdshader](weather/shaders/river.gdshader). Swimming is in [scripts/player/player.gd](scripts/player/player.gd).

## What to do next

1. Open the project in Godot 4.3+ and press F5.
2. Walk south off the compound, onto the dirt apron, and out the pier.
3. Enter the water. Surface swim has no timer. Hold crouch to dive. Jump rises.
4. Swim back. Past about 280 m from the island center a current pushes inward. It does not teleport.
5. The two-storey barracks is east of the compound, around x 58–74. The door is on the south wall. E opens it. Ramps stand in for stair collision.
6. Team A spawn stays at the south gate. Host snap-moves there. Join snap-moves to the north workshop.

## Do not claim

Android FPS was not measured. The Mixamo pack has no swim clip, so the body holds idle and leans. The river is a 760 m disc, not an infinite mesh. Fog is what hides the edge.
