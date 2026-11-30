# Godot 4 — Compound Yard FPS environment

This folder is the gameplay pack for the same map you preview in the browser.

## Files

| File | Role |
|------|------|
| `Godot4_FPS_Environment.glb` | Geometry, UVs, embedded PBR, hinges, Door_Open / Door_Close |
| `Godot4_FPS_Environment.tscn` | Instances the GLB and runs `compound_setup.gd` |
| `anti_tile.gdshader` | Breaks obvious texture repeats without changing stored UVs |
| `compound_setup.gd` | Applies that shader, hides inactive damage states, attaches scripts |
| `door.gd` | Hinge-safe open/close (`interact()`). Keeps the imported rest pose. |
| `vehicle_health.gd` | HP 100, Normal → Damaged → Destroyed |
| `destructible.gd` | Intact → Damaged → Fallen / Debris. `apply_impact(force)` for vehicles. |

Copy the **whole `godot/` folder** into your Godot 4 project (keep this relative layout, or fix the `res://godot/…` paths in the `.tscn`).

## Materials

Textures are **inside the GLB** (CC0 Poly Haven photos plus authored maps for paint, rubber, char and signs). Each `mat_*` slot has:

- albedo
- tangent-space normal (OpenGL)
- ORM packed as R = ambient occlusion, G = roughness, B = metallic

Mesh UVs are still **1 metre = 1 UV unit**. The repeat size lives on the material (`KHR_texture_transform` / `tileMeters`), not in the mesh. Vertex colours add unique grime, sun bleach and dirt at the base of walls. `Props/Surface_Wear` is a separate decal mesh (stains, tyre tracks, scorch, chips) so those marks do not repeat with the photo.

`anti_tile.gdshader` hash-blends the photo across neighbouring tiles. Corrugated metal is **not** blended — the ridges are supposed to repeat. Glass and the decal atlas are left on the imported material.

## Quick start

1. Instance `Godot4_FPS_Environment.tscn` (or instance the GLB and attach `compound_setup.gd` to `Environment`).
2. Collision: Mesh → Create Trimesh Static Body on `Mesh_Ground`, `Mesh_Walls_Outer`, `Mesh_Walls_Inner`, `Mesh_Roofs`, `Mesh_Floors_Interior`. Convex on vehicles/props if they should move.
3. Spawn the player at `Gameplay_Points/PlayerSpawn`.
4. Call `interact()` on a door, `apply_damage(amount)` on a vehicle, `apply_impact(force)` on a fence.

Y-up. North is **−Z**. East is **+X**. **No vegetation** is included.

## Vehicle HP

| HP | State |
|----|--------|
| 100–70 | `Vehicle_Normal` |
| 70–40 | `Vehicle_Damaged` |
| 40–1 | `Vehicle_Damaged` (heavily) |
| 0 | `Vehicle_Destroyed` + `exploded` signal |

Hoods/trunks have their origin on the hinge — rotate **local X**. Doors/gates rotate **local Y** from the imported rest pose. Do **not** set `rotation.y = 0` on an imported door; that wipes the hinge yaw.

## Vehicles in the file

`Vehicle_Sedan_01` · `Vehicle_Pickup_01` · `Vehicle_SUV_01` · `Vehicle_Armored_01` · `Vehicle_Truck_01` · `Vehicle_Tactical_01`

Each has `Vehicle_Body`, wheels, glass, `Vehicle_Door_L/R`, `Vehicle_Hood`, `Vehicle_Trunk`, and `Explosion_Point` / `Smoke_Point` / `Fire_Point` / `Debris_Point` / `Vehicle_Interaction_Point`.
