import type { MatId } from "./materials";

export type Opening = {
  along: number;
  width: number;
  sill?: number;
  height: number;
};

export type BuiltPart = {
  node: string;
  material: MatId;
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  tangents: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
};

export type NodeXform = {
  translation?: [number, number, number];
  rotation?: [number, number, number, number];
  extras?: Record<string, unknown>;
};

export type AnimChannel = {
  node: string;
  path: "rotation" | "translation";
  times: number[];
  values: number[];
  interpolation?: "LINEAR" | "STEP";
};

export type SceneAnim = {
  name: string;
  channels: AnimChannel[];
};

export type SceneBuild = {
  parts: BuiltPart[];
  xforms: Map<string, NodeXform>;
  animations: SceneAnim[];
};

type RawPart = {
  node: string;
  material: MatId;
  positions: number[];
  normals: number[];
  uvs: number[];
  tangents: number[];
  indices: number[];
};

type DoorAnim = { node: string; closedYaw: number; openAngle: number };
type TriUv = readonly [readonly [number, number], readonly [number, number], readonly [number, number]];

function keyOf(node: string, material: MatId) {
  return node + "\0" + material;
}

function cross(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): [number, number, number] {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

function norm(x: number, y: number, z: number): [number, number, number] {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}

/** Yaw quaternion, glTF xyzw. yaw=0 faces world +X in local +X. */
export function quatY(yaw: number): [number, number, number, number] {
  const h = yaw * 0.5;
  return [0, Math.sin(h), 0, Math.cos(h)];
}

function hash2(ix: number, iy: number) {
  let n = (ix * 374761393 + iy * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function noise2(x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0);
  const b = hash2(x0 + 1, y0);
  const c = hash2(x0, y0 + 1);
  const d = hash2(x0 + 1, y0 + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number) {
  return (
    noise2(x, y) * 0.58 +
    noise2(x * 2.13 + 4.2, y * 2.07 + 1.4) * 0.28 +
    noise2(x * 4.21 + 8.1, y * 3.97 + 2.2) * 0.14
  );
}

const WHITE = new Set<MatId>(["window", "vehicle_glass", "surface_wear", "puddle"]);

function paintColors(material: MatId, positions: number[], normals: number[]) {
  const n = positions.length / 3;
  const out = new Float32Array(n * 3);
  if (WHITE.has(material)) {
    out.fill(1);
    return out;
  }
  const metal =
    material.startsWith("vehicle_") ||
    material === "metal_gate" ||
    material === "fence_metal" ||
    material === "trim" ||
    material === "water_tank" ||
    material === "sign_face" ||
    material.startsWith("corrugated") ||
    material === "wood" ||
    material === "door_red";
  const ground = material === "sand" || material === "dirt" || material === "grass";
  for (let i = 0; i < n; i++) {
    const x = positions[i * 3]!;
    const y = positions[i * 3 + 1]!;
    const z = positions[i * 3 + 2]!;
    const nx = normals[i * 3]!;
    const ny = normals[i * 3 + 1]!;
    const nz = normals[i * 3 + 2]!;
    const horiz = Math.abs(nx) > Math.abs(nz) ? z : x;
    let shade: number;
    let warm: number;
    if (material === "foliage") {
      const n1 = noise2(x * 0.35, z * 0.33 + y);
      shade = 0.9 + 0.1 * n1;
      warm = n1;
    } else if (ground || Math.abs(ny) > 0.72) {
      const broad = fbm(x * 0.038, z * 0.036);
      const mid = fbm(x * 0.15 + 3.1, z * 0.14 + 1.7);
      const grit = noise2(x * 0.82, z * 0.77);
      shade = 0.72 + 0.28 * broad;
      shade *= 0.82 + 0.2 * mid;
      shade *= 0.93 + 0.07 * grit;
      if (material === "sand" && y < 0.02) {
        const wet = Math.min(1, (0.08 - y) / 0.85);
        shade *= 1 - wet * 0.42;
        warm *= 1 - wet * 0.6;
      } else if (material === "sand") {
        shade = Math.min(1, shade * 1.28);
      }
      if (material === "dirt") shade *= 0.9 + 0.06 * noise2(x * 0.4 + 2, z * 1.3);
      if (material === "grass") shade *= 0.95 + 0.12 * noise2(x * 0.22, z * 0.25);
      warm = mid;
    } else if (metal) {
      const n1 = fbm(horiz * 0.35, y * 0.4);
      const n2 = noise2(horiz * 1.6, y * 2.2);
      shade = 0.88 + 0.1 * n1 + 0.04 * n2;
      warm = n1;
    } else {
      const n1 = fbm(horiz * 0.11, y * 0.13);
      const n2 = fbm(horiz * 0.034 + 12.0, y * 0.045);
      shade = 0.78 + 0.22 * n1;
      shade *= 0.88 + 0.12 * n2;
      const splash = Math.min(1, Math.max(0, y) / 1.15);
      const splashN = noise2(horiz * 1.4, y * 2.4);
      shade *= 0.52 + 0.48 * splash + (1 - splash) * 0.2 * splashN;
      if (y > 2.55) shade = Math.min(1, shade * (1 + 0.07 * (y - 2.55)));
      warm = n2;
    }
    let r = Math.min(1, shade * (0.96 + 0.06 * warm));
    let g = Math.min(1, shade * (0.98 + 0.02 * (1 - warm)));
    let b = Math.min(1, shade * (0.9 + 0.08 * (1 - warm)));
    if (material === "grass") {
      r = Math.min(1, r * 0.62);
      g = Math.min(1, g * 1.35);
      b = Math.min(1, b * 0.55);
    }
    out[i * 3] = r;
    out[i * 3 + 1] = g;
    out[i * 3 + 2] = b;
  }
  return out;
}

/** World-space UVs: 1 UV unit = 1 meter. Per-face planar projection. */
export class World {
  private parts = new Map<string, RawPart>();
  private xforms = new Map<string, NodeXform>();
  private doorAnims: DoorAnim[] = [];

  private part(node: string, material: MatId): RawPart {
    const k = keyOf(node, material);
    let p = this.parts.get(k);
    if (!p) {
      p = {
        node,
        material,
        positions: [],
        normals: [],
        uvs: [],
        tangents: [],
        indices: [],
      };
      this.parts.set(k, p);
    }
    return p;
  }

  setXform(node: string, xf: NodeXform) {
    const prev = this.xforms.get(node);
    this.xforms.set(node, {
      translation: xf.translation ?? prev?.translation,
      rotation: xf.rotation ?? prev?.rotation,
      extras: { ...prev?.extras, ...xf.extras },
    });
  }

  registerDoor(node: string, closedYaw: number, openAngle: number) {
    this.doorAnims.push({ node, closedYaw, openAngle });
  }

  /** Tiny dummy mesh so importers keep the helper node. Geometry is local. */
  helper(node: string, x: number, y: number, z: number, kind: string) {
    this.setXform(node, {
      translation: [x, y, z],
      extras: { helper: kind, class: "gameplay_point" },
    });
    this.box(node, "trim", -0.05, -0.05, -0.05, 0.05, 0.05, 0.05);
  }

  addTri(
    node: string,
    material: MatId,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    uv?: TriUv,
  ) {
    const [nx, ny, nz] = norm(...cross(bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az));
    const [tx, ty, tz] = norm(bx - ax, by - ay, bz - az);
    const bit = cross(nx, ny, nz, tx, ty, tz);
    const handed =
      tx * (bit[1] * nz - bit[2] * ny) + ty * (bit[2] * nx - bit[0] * nz) + tz * (bit[0] * ny - bit[1] * nx);
    const tw = handed < 0 ? -1 : 1;
    const p = this.part(node, material);
    const i0 = p.positions.length / 3;
    const verts: [number, number, number][] = [
      [ax, ay, az],
      [bx, by, bz],
      [cx, cy, cz],
    ];
    verts.forEach(([x, y, z], vi) => {
      p.positions.push(x, y, z);
      p.normals.push(nx, ny, nz);
      if (uv) {
        p.uvs.push(uv[vi]![0], uv[vi]![1]);
      } else {
        const u = Math.abs(nx) > 0.5 ? z : x;
        const v = Math.abs(ny) > 0.5 ? -z : y;
        p.uvs.push(u, v);
      }
      p.tangents.push(tx, ty, tz, tw);
    });
    p.indices.push(i0, i0 + 1, i0 + 2);
  }

  /** Terrain triangle. Each corner keeps its own normal so the shore reads as ground, not facets. */
  addGroundTri(
    node: string,
    material: MatId,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    na: readonly [number, number, number],
    nb: readonly [number, number, number],
    nc: readonly [number, number, number],
  ) {
    const [tx, ty, tz] = norm(bx - ax, by - ay, bz - az);
    const [nx, ny, nz] = na;
    const bit = cross(nx, ny, nz, tx, ty, tz);
    const handed =
      tx * (bit[1] * nz - bit[2] * ny) + ty * (bit[2] * nx - bit[0] * nz) + tz * (bit[0] * ny - bit[1] * nx);
    const tw = handed < 0 ? -1 : 1;
    const p = this.part(node, material);
    const i0 = p.positions.length / 3;
    const verts = [
      [ax, ay, az, na],
      [bx, by, bz, nb],
      [cx, cy, cz, nc],
    ] as const;
    for (const [x, y, z, n] of verts) {
      p.positions.push(x, y, z);
      p.normals.push(n[0], n[1], n[2]);
      p.uvs.push(x, -z);
      p.tangents.push(tx, ty, tz, tw);
    }
    p.indices.push(i0, i0 + 1, i0 + 2);
  }

  addQuad(
    node: string,
    material: MatId,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    dx: number,
    dy: number,
    dz: number,
  ) {
    this.addTri(node, material, ax, ay, az, bx, by, bz, cx, cy, cz);
    this.addTri(node, material, ax, ay, az, cx, cy, cz, dx, dy, dz);
  }

  /**
   * Wear decal. UVs address a region of the atlas (not world metres).
   * Lifted a few centimetres along the normal so it doesn't z-fight.
   */
  decal(
    node: string,
    cx: number,
    cy: number,
    cz: number,
    nx: number,
    ny: number,
    nz: number,
    ux: number,
    uy: number,
    uz: number,
    w: number,
    h: number,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
  ) {
    const [nnx, nny, nnz] = norm(nx, ny, nz);
    const [tux, tuy, tuz] = norm(ux, uy, uz);
    let [bx, by, bz] = cross(nnx, nny, nnz, tux, tuy, tuz);
    const bl = Math.hypot(bx, by, bz) || 1;
    bx /= bl;
    by /= bl;
    bz /= bl;
    const lift = 0.03;
    const hw = w / 2;
    const hh = h / 2;
    const corner = (su: number, sv: number): [number, number, number] => [
      cx + nnx * lift + tux * hw * su + bx * hh * sv,
      cy + nny * lift + tuy * hw * su + by * hh * sv,
      cz + nnz * lift + tuz * hw * su + bz * hh * sv,
    ];
    const a = corner(-1, -1);
    const b = corner(1, -1);
    const c = corner(1, 1);
    const d = corner(-1, 1);
    const uvs: TriUv = [
      [u0, v0],
      [u1, v0],
      [u1, v1],
    ];
    const uvs2: TriUv = [
      [u0, v0],
      [u1, v1],
      [u0, v1],
    ];
    this.addTri(node, "surface_wear", a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], uvs);
    this.addTri(node, "surface_wear", a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2], uvs2);
  }

  /** Axis-aligned box from min corner to max corner. */
  box(
    node: string,
    material: MatId,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
  ) {
    let xa = x0,
      xb = x1,
      ya = y0,
      yb = y1,
      za = z0,
      zb = z1;
    if (xa > xb) [xa, xb] = [xb, xa];
    if (ya > yb) [ya, yb] = [yb, ya];
    if (za > zb) [za, zb] = [zb, za];
    if (xb - xa < 1e-5 || yb - ya < 1e-5 || zb - za < 1e-5) return;

    this.addQuad(node, material, xa, yb, za, xa, yb, zb, xb, yb, zb, xb, yb, za);
    this.addQuad(node, material, xa, ya, za, xb, ya, za, xb, ya, zb, xa, ya, zb);
    this.addQuad(node, material, xb, ya, za, xb, yb, za, xb, yb, zb, xb, ya, zb);
    this.addQuad(node, material, xa, ya, zb, xa, yb, zb, xa, yb, za, xa, ya, za);
    this.addQuad(node, material, xa, ya, zb, xb, ya, zb, xb, yb, zb, xa, yb, zb);
    this.addQuad(node, material, xb, ya, za, xa, ya, za, xa, yb, za, xb, yb, za);
  }
  boxC(
    node: string,
    material: MatId,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
  ) {
    this.box(
      node,
      material,
      cx - sx / 2,
      cy - sy / 2,
      cz - sz / 2,
      cx + sx / 2,
      cy + sy / 2,
      cz + sz / 2,
    );
  }

  floor(
    node: string,
    material: MatId,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y: number,
    thick: number,
  ) {
    this.box(node, material, x0, y, z0, x1, y + thick, z1);
  }

  wallX(
    node: string,
    material: MatId,
    z: number,
    x0: number,
    x1: number,
    y0: number,
    h: number,
    t: number,
    openings: Opening[] = [],
  ) {
    this.wallAlong(node, material, true, z, x0, x1, y0, h, t, openings);
  }

  wallZ(
    node: string,
    material: MatId,
    x: number,
    z0: number,
    z1: number,
    y0: number,
    h: number,
    t: number,
    openings: Opening[] = [],
  ) {
    this.wallAlong(node, material, false, x, z0, z1, y0, h, t, openings);
  }

  /** Solid wall with rectangular holes (doors and windows) cut through the full thickness. */
  private wallAlong(
    node: string,
    material: MatId,
    alongX: boolean,
    constPos: number,
    a0: number,
    a1: number,
    y0: number,
    h: number,
    t: number,
    openings: Opening[],
  ) {
    const overlap = Math.min(0.22, t * 0.65);
    const lo = Math.min(a0, a1) - overlap;
    const hi = Math.max(a0, a1) + overlap;
    const ht = t / 2;
    const yTop = y0 + h;
    const ops = openings
      .map((op) => {
        const half = op.width / 2;
        const a = Math.max(lo, op.along - half);
        const b = Math.min(hi, op.along + half);
        const sill = y0 + (op.sill ?? 0);
        const head = Math.min(yTop, sill + op.height);
        return { a, b, sill, head };
      })
      .filter((op) => op.b - op.a > 1e-4 && op.head > y0 && op.sill < yTop)
      .sort((p, q) => p.a - q.a);

    const spans: { a: number; b: number; ya: number; yb: number }[] = [];
    let cursor = lo;
    for (const op of ops) {
      if (op.a > cursor + 1e-4) spans.push({ a: cursor, b: op.a, ya: y0, yb: yTop });
      if (op.sill > y0 + 1e-4) spans.push({ a: op.a, b: op.b, ya: y0, yb: Math.min(op.sill, yTop) });
      if (op.head < yTop - 1e-4) spans.push({ a: op.a, b: op.b, ya: Math.max(op.head, y0), yb: yTop });
      cursor = Math.max(cursor, op.b);
    }
    if (hi > cursor + 1e-4) spans.push({ a: cursor, b: hi, ya: y0, yb: yTop });

    for (const s of spans) {
      if (s.b - s.a < 1e-4 || s.yb - s.ya < 1e-4) continue;
      if (alongX) this.box(node, material, s.a, s.ya, constPos - ht, s.b, s.yb, constPos + ht);
      else this.box(node, material, constPos - ht, s.ya, s.a, constPos + ht, s.yb, s.b);
    }
  }

  parapet(
    node: string,
    material: MatId,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y: number,
    h: number,
    t: number,
  ) {
    this.wallX(node, material, z0, x0, x1, y, h, t);
    this.wallX(node, material, z1, x0, x1, y, h, t);
    this.wallZ(node, material, x0, z0, z1, y, h, t);
    this.wallZ(node, material, x1, z0, z1, y, h, t);
  }

  gableRoof(
    roofNode: string,
    wallNode: string,
    roofMat: MatId,
    wallMat: MatId,
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    yEave: number,
    rise: number,
    ridge: "x" | "z",
    overhang = 0.28,
  ) {
    const xa = Math.min(x0, x1) - overhang;
    const xb = Math.max(x0, x1) + overhang;
    const za = Math.min(z0, z1) - overhang;
    const zb = Math.max(z0, z1) + overhang;
    const yR = yEave + rise;
    if (ridge === "x") {
      const zm = (za + zb) / 2;
      this.addQuad(roofNode, roofMat, xa, yEave, za, xb, yEave, za, xb, yR, zm, xa, yR, zm);
      this.addQuad(roofNode, roofMat, xb, yEave, zb, xa, yEave, zb, xa, yR, zm, xb, yR, zm);
      const xw0 = Math.min(x0, x1);
      const xw1 = Math.max(x0, x1);
      this.addTri(wallNode, wallMat, xw0, yEave, z0, xw0, yEave, z1, xw0, yR, (z0 + z1) / 2);
      this.addTri(wallNode, wallMat, xw1, yEave, z1, xw1, yEave, z0, xw1, yR, (z0 + z1) / 2);
      this.box(roofNode, roofMat, xa, yR - 0.05, zm - 0.06, xb, yR + 0.05, zm + 0.06);
    } else {
      const xm = (xa + xb) / 2;
      this.addQuad(roofNode, roofMat, xa, yEave, zb, xa, yEave, za, xm, yR, za, xm, yR, zb);
      this.addQuad(roofNode, roofMat, xb, yEave, za, xb, yEave, zb, xm, yR, zb, xm, yR, za);
      const zw0 = Math.min(z0, z1);
      const zw1 = Math.max(z0, z1);
      this.addTri(wallNode, wallMat, x0, yEave, zw0, x1, yEave, zw0, (x0 + x1) / 2, yR, zw0);
      this.addTri(wallNode, wallMat, x1, yEave, zw1, x0, yEave, zw1, (x0 + x1) / 2, yR, zw1);
      this.box(roofNode, roofMat, xm - 0.06, yR - 0.05, za, xm + 0.06, yR + 0.05, zb);
    }
  }

  cylinder(
    node: string,
    material: MatId,
    cx: number,
    y0: number,
    cz: number,
    r: number,
    h: number,
    segs = 12,
    caps = true,
  ) {
    const y1 = y0 + h;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const x0 = cx + Math.cos(a0) * r;
      const z0 = cz + Math.sin(a0) * r;
      const x1 = cx + Math.cos(a1) * r;
      const z1 = cz + Math.sin(a1) * r;
      this.addQuad(node, material, x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0);
      if (caps) {
        this.addTri(node, material, cx, y1, cz, x0, y1, z0, x1, y1, z1);
        this.addTri(node, material, cx, y0, cz, x1, y0, z1, x0, y0, z0);
      }
    }
  }

  /** Cylinder along local +X, centered at (cx,cy,cz). Used for wheels. */
  cylinderX(
    node: string,
    material: MatId,
    cx: number,
    cy: number,
    cz: number,
    r: number,
    length: number,
    segs = 10,
    caps = true,
  ) {
    const x0 = cx - length / 2;
    const x1 = cx + length / 2;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const y0 = cy + Math.cos(a0) * r;
      const z0 = cz + Math.sin(a0) * r;
      const y1 = cy + Math.cos(a1) * r;
      const z1 = cz + Math.sin(a1) * r;
      this.addQuad(node, material, x0, y0, z0, x1, y0, z0, x1, y1, z1, x0, y1, z1);
      if (caps) {
        this.addTri(node, material, x0, cy, cz, x0, y1, z1, x0, y0, z0);
        this.addTri(node, material, x1, cy, cz, x1, y0, z0, x1, y1, z1);
      }
    }
  }

  tank(node: string, x: number, z: number, y0: number, r = 0.52, h = 1.05) {
    this.cylinder(node, "water_tank", x, y0, z, r, h, 14, true);
    this.cylinder(node, "water_tank", x, y0 + h, z, r * 0.88, 0.06, 12, true);
  }

  stairs(
    node: string,
    material: MatId,
    x: number,
    z: number,
    dir: "n" | "s" | "e" | "w",
    steps = 6,
    stepH = 0.18,
    stepD = 0.28,
    width = 1.15,
  ) {
    for (let i = 0; i < steps; i++) {
      const y = i * stepH;
      const d = (i + 1) * stepD;
      if (dir === "s") this.box(node, material, x - width / 2, y, z, x + width / 2, y + stepH, z + d);
      else if (dir === "n") this.box(node, material, x - width / 2, y, z - d, x + width / 2, y + stepH, z);
      else if (dir === "e") this.box(node, material, x, y, z - width / 2, x + d, y + stepH, z + width / 2);
      else this.box(node, material, x - d, y, z - width / 2, x, y + stepH, z + width / 2);
    }
  }

  crate(node: string, x: number, y: number, z: number, s = 0.55) {
    this.boxC(node, "wood", x, y + s / 2, z, s, s, s * 0.9);
  }

  barrel(node: string, x: number, z: number, y = 0, h = 0.9, r = 0.28) {
    this.cylinder(node, "trim", x, y, z, r, h, 10, true);
  }

  finalize(): SceneBuild {
    const out: BuiltPart[] = [];
    for (const p of this.parts.values()) {
      if (p.indices.length === 0) continue;
      out.push({
        node: p.node,
        material: p.material,
        positions: new Float32Array(p.positions),
        normals: new Float32Array(p.normals),
        uvs: new Float32Array(p.uvs),
        tangents: new Float32Array(p.tangents),
        colors: paintColors(p.material, p.positions, p.normals),
        indices: new Uint32Array(p.indices),
      });
    }
    out.sort((a, b) => a.node.localeCompare(b.node) || a.material.localeCompare(b.material));

    const animations: SceneAnim[] = [];
    if (this.doorAnims.length) {
      const openCh: AnimChannel[] = [];
      const closeCh: AnimChannel[] = [];
      for (const d of this.doorAnims) {
        const closed = quatY(d.closedYaw);
        const open = quatY(d.closedYaw + d.openAngle);
        openCh.push({
          node: d.node,
          path: "rotation",
          times: [0, 1],
          values: [...closed, ...open],
        });
        closeCh.push({
          node: d.node,
          path: "rotation",
          times: [0, 1],
          values: [...open, ...closed],
        });
      }
      animations.push({ name: "Door_Open", channels: openCh });
      animations.push({ name: "Door_Close", channels: closeCh });
    }

    return { parts: out, xforms: this.xforms, animations };
  }
}
