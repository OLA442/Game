import type { BuiltPart } from "./geom";
import type { MatId } from "./materials";

function region(cx: number, cz: number) {
  const ix = Math.floor(cx / 10);
  const iz = Math.floor(cz / 10);
  let n = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) % 3;
}

function wallMaterial(node: string, cx: number, cz: number): MatId {
  if (node.startsWith("Neighbors/")) return "mossy_brick";
  const bucket = region(cx, cz);
  if (node.startsWith("Mesh_Walls_Outer")) {
    return bucket === 2 ? "cracked_concrete" : "sandstone";
  }
  if (bucket === 1) return "peeling_paint";
  if (bucket === 2) return "cracked_concrete";
  return "clay_block";
}

function splitWall(part: BuiltPart): BuiltPart[] {
  const buckets = new Map<MatId, number[]>();
  const idx = part.indices;
  const pos = part.positions;
  for (let t = 0; t < idx.length; t += 3) {
    const i0 = idx[t]!;
    const i1 = idx[t + 1]!;
    const i2 = idx[t + 2]!;
    const cx = (pos[i0 * 3]! + pos[i1 * 3]! + pos[i2 * 3]!) / 3;
    const cz = (pos[i0 * 3 + 2]! + pos[i1 * 3 + 2]! + pos[i2 * 3 + 2]!) / 3;
    const mat = wallMaterial(part.node, cx, cz);
    const list = buckets.get(mat) ?? [];
    list.push(i0, i1, i2);
    buckets.set(mat, list);
  }
  const out: BuiltPart[] = [];
  for (const [material, tris] of buckets) {
    if (tris.length === 0) continue;
    out.push({
      ...part,
      material,
      indices: new Uint32Array(tris),
    });
  }
  return out;
}

/** Reassign building surfaces. Does not touch Mesh_Ground sand, dirt, or grass. */
export function varyArchitecture(parts: BuiltPart[]): BuiltPart[] {
  const out: BuiltPart[] = [];
  for (const part of parts) {
    const node = part.node;
    if (
      part.material === "concrete_block" &&
      (node.startsWith("Mesh_Walls") || node.startsWith("Neighbors/Mesh_Walls") || node === "Mesh_Roofs")
    ) {
      out.push(...splitWall(part));
      continue;
    }
    if (part.material === "concrete_roof") {
      out.push({ ...part, material: "clay_roof" });
      continue;
    }
    if (part.material === "corrugated_rust" && node.includes("Roof")) {
      out.push({ ...part, material: "roof_tiles" });
      continue;
    }
    if (part.material === "plaster" && node.includes("Floor")) {
      out.push({ ...part, material: "wood_floor" });
      continue;
    }
    if (part.material === "wood" && node.includes("Crate")) {
      out.push({ ...part, material: "worn_planks" });
      continue;
    }
    if (part.material === "wood" && (node.includes("Fence") || node.startsWith("Doors/"))) {
      out.push({ ...part, material: "timber" });
      continue;
    }
    out.push(part);
  }
  return out;
}
