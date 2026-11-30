import { MATERIALS, MAT_IDS, type MatId } from "./materials";

export const GLB_NAME = "Godot4_FPS_Environment.glb";

export type MaterialLegend = {
  id: MatId;
  name: string;
  label: string;
  hint: string;
  hex: string;
};

function toHex(c: [number, number, number, number]) {
  const ch = (v: number) =>
    Math.round(Math.min(1, Math.max(0, v)) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${ch(c[0])}${ch(c[1])}${ch(c[2])}`;
}

export const MATERIAL_LEGEND: MaterialLegend[] = MAT_IDS.map((id) => {
  const m = MATERIALS[id];
  return {
    id,
    name: m.name,
    label: m.label,
    hint: m.hint,
    hex: toHex(m.baseColor),
  };
});

export const GODOT_NOTES = [
  "Import Godot4_FPS_Environment.glb (or the .tscn pack). Textures are embedded: albedo, OpenGL normal, and ORM (R = AO, G = roughness, B = metallic).",
  "Y-up, 1 unit = 1 metre. North is −Z, east is +X. Mesh UVs stay 1 unit = 1 m. KHR_texture_transform sets each material's tile size.",
  "Vertex colours are unique dirt, sun bleach and wall-base grime. Props/Surface_Wear holds one-off stains, tracks and chips — not a tiled photo.",
  "Instance the .tscn so compound_setup.gd can apply anti_tile.gdshader. That hash-blends repeats without changing stored UVs. Corrugated ridges stay aligned on purpose.",
  "Doors/gates: origin is the hinge. Keep the imported rest pose, then rotate local Y (see door.gd). Each door has Door_Interaction_Point.",
  "6 vehicles, each with Vehicle_Normal / Vehicle_Damaged / Vehicle_Destroyed plus hood, trunk, doors, wheels, glass, FX points. HP 100.",
  "No vegetation. Collision: trimesh on Mesh_Ground, Mesh_Walls_Outer, Mesh_Walls_Inner, Mesh_Roofs, Mesh_Floors_Interior.",
] as const;
