import type { MatId } from "./materials";
import type { World } from "./geom";

/** Broad shade trees, loose dirt, and puddles. Layout of the compound is unchanged. */

type V3 = [number, number, number];

const HOUSES: [number, number, number, number][] = [
  [-21.2, 8.3, -8.4, 20.4],
  [-20.6, -6.4, -9.0, -0.6],
  [-3.2, -3.2, 16.4, 17.2],
  [18.15, -5.4, 25.55, 14.2],
  [5.6, 22.15, 22.3, 28.15],
  [24.7, 19.1, 32.55, 28.05],
  [-5.15, -22.15, 7.7, -10.55],
  [10.4, -22.4, 22.2, -12.2],
  [-26.6, -22.3, -18.2, -14.4],
  [-17.4, -21.6, -10.2, -14.2],
  [-26.8, -13.2, -21.4, -6.6],
  [-26.6, 1.6, -22.8, 6.4],
  [-26.9, 12.6, -22.6, 18.8],
  [-27.6, 21.2, -23.8, 25.4],
  [-14.7, 4.1, -8.6, 8.15],
  [-40, -8, -32.5, 2],
  [-38, 10, -32.2, 18],
  [35.2, -16, 42, -8],
  [35.5, 4, 43, 12.5],
  [6, -36, 16, -29.5],
  [-18, -36, -8, -29.8],
  [22, 34.5, 31, 41],
];

function hash(i: number) {
  const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function blocked(x: number, z: number, pad: number) {
  for (const [x0, z0, x1, z1] of HOUSES) {
    const a = Math.min(x0, x1) - pad;
    const b = Math.max(x0, x1) + pad;
    const c = Math.min(z0, z1) - pad;
    const d = Math.max(z0, z1) + pad;
    if (x > a && x < b && z > c && z < d) return true;
  }
  return false;
}

function lerp(a: V3, b: V3, t: number): V3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function add(a: V3, b: V3): V3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale(a: V3, s: number): V3 {
  return [a[0] * s, a[1] * s, a[2] * s];
}

function norm(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function cross(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function tube(w: World, node: string, mat: MatId, a: V3, b: V3, r0: number, r1: number, sides = 7, steps = 5) {
  const axis = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const hint: V3 = Math.abs(axis[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const tng = norm(cross(axis, hint));
  const btg = norm(cross(axis, tng));
  const rings: V3[][] = [];
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const c = lerp(a, b, t);
    const bow = Math.sin(t * Math.PI) * 0.08;
    const center = add(c, scale(tng, bow));
    const r = r0 + (r1 - r0) * t;
    const ring: V3[] = [];
    for (let i = 0; i < sides; i++) {
      const ang = (i / sides) * Math.PI * 2;
      const wobble = 1 + 0.08 * Math.sin(ang * 3 + s);
      ring.push(
        add(center, add(scale(tng, Math.cos(ang) * r * wobble), scale(btg, Math.sin(ang) * r * wobble))),
      );
    }
    rings.push(ring);
  }
  for (let s = 0; s < steps; s++) {
    const ra = rings[s]!;
    const rb = rings[s + 1]!;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const u0 = i / sides;
      const u1 = (i + 1) / sides;
      const v0 = s / steps;
      const v1 = (s + 1) / steps;
      w.addTri(node, mat, ...ra[i]!, ...rb[i]!, ...rb[j]!, [
        [u0 * 2, v0 * 3],
        [u0 * 2, v1 * 3],
        [u1 * 2, v1 * 3],
      ]);
      w.addTri(node, mat, ...ra[i]!, ...rb[j]!, ...ra[j]!, [
        [u0 * 2, v0 * 3],
        [u1 * 2, v1 * 3],
        [u1 * 2, v0 * 3],
      ]);
    }
  }
}

function leafCard(w: World, node: string, c: V3, axis: V3, size: number, slot: number) {
  const n = norm(axis);
  const hint: V3 = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = norm(cross(n, hint));
  const v = norm(cross(n, u));
  const hu = scale(u, size * 0.5);
  const hv = scale(v, size * 0.72);
  const p00 = add(add(c, scale(hu, -1)), scale(hv, -1));
  const p10 = add(add(c, hu), scale(hv, -1));
  const p11 = add(add(c, hu), hv);
  const p01 = add(add(c, scale(hu, -1)), hv);
  const col = slot % 2;
  const row = Math.floor(slot / 2) % 2;
  const u0 = col * 0.5;
  const u1 = u0 + 0.5;
  const v0 = row * 0.5;
  const v1 = v0 + 0.5;
  w.addTri(node, "foliage", ...p00, ...p10, ...p11, [
    [u0, v0],
    [u1, v0],
    [u1, v1],
  ]);
  w.addTri(node, "foliage", ...p00, ...p11, ...p01, [
    [u0, v0],
    [u1, v1],
    [u0, v1],
  ]);
}

function canopy(w: World, node: string, origin: V3, rx: number, ry: number, rz: number, count: number, seed: number) {
  for (let i = 0; i < count; i++) {
    const u = hash(seed + i * 3.1);
    const v = hash(seed + i * 5.7 + 2);
    const th = u * Math.PI * 2;
    const ph = Math.acos(2 * v - 1);
    const rad = 0.55 + 0.45 * hash(seed + i * 9.2);
    const c: V3 = [
      origin[0] + Math.sin(ph) * Math.cos(th) * rx * rad,
      origin[1] + Math.cos(ph) * ry * (0.35 + 0.65 * rad),
      origin[2] + Math.sin(ph) * Math.sin(th) * rz * rad,
    ];
    const size = 0.42 + hash(seed + i) * 0.55;
    const ax: V3 = [hash(seed + i + 4) - 0.5, 0.15 + hash(seed + i + 6), hash(seed + i + 8) - 0.5];
    leafCard(w, node, c, ax, size, i);
    leafCard(w, node, c, [ax[2], ax[1], -ax[0]], size * 0.92, i + 1);
  }
}

function buildTree(w: World, node: string, height: number, seed: number, broad: boolean) {
  const lean: V3 = [(hash(seed) - 0.5) * 0.55, height, (hash(seed + 1) - 0.5) * 0.55];
  const base: V3 = [0, 0, 0];
  const top: V3 = [lean[0], height * (broad ? 0.58 : 0.72), lean[2]];
  tube(w, node, "bark", base, top, broad ? 0.38 : 0.24, 0.11, 6, 4);
  tube(w, node, "bark", base, [0, 0.55, 0], broad ? 0.62 : 0.4, broad ? 0.36 : 0.22, 6, 1);
  for (let r = 0; r < 3; r++) {
    const yaw = (r / 3) * Math.PI * 2 + hash(seed + r);
    const root: V3 = [Math.cos(yaw) * 0.85, 0.02, Math.sin(yaw) * 0.85];
    tube(w, node, "bark", [Math.cos(yaw) * 0.2, 0.15, Math.sin(yaw) * 0.2], root, 0.16, 0.05, 4, 1);
  }
  const branches = broad ? 4 : 3;
  for (let b = 0; b < branches; b++) {
    const t = 0.38 + (b / branches) * 0.5;
    const origin = lerp(base, top, t);
    const yaw = hash(seed + b * 4) * Math.PI * 2;
    const rise = broad ? 0.4 + hash(seed + b) * 1.1 : 1.2 + hash(seed + b) * 1.6;
    const reach = (broad ? 2.6 : 1.35) * (0.65 + hash(seed + b + 3));
    const tip: V3 = [origin[0] + Math.cos(yaw) * reach, origin[1] + rise, origin[2] + Math.sin(yaw) * reach];
    tube(w, node, "bark", origin, tip, 0.1, 0.028, 4, 2);
    const yaw2 = yaw + 0.7;
    const twig: V3 = [tip[0] + Math.cos(yaw2) * 0.95, tip[1] + 0.45, tip[2] + Math.sin(yaw2) * 0.95];
    tube(w, node, "bark", tip, twig, 0.04, 0.012, 4, 1);
    canopy(w, node, twig, broad ? 1.15 : 0.7, broad ? 0.7 : 0.9, broad ? 1.15 : 0.7, broad ? 4 : 3, seed + b * 20);
  }
  const crown: V3 = [top[0], top[1] + (broad ? 1.35 : 2.0), top[2]];
  if (broad) canopy(w, node, crown, 3.6, 2.3, 3.6, 14, seed);
  else canopy(w, node, [top[0], top[1] + 1.5, top[2]], 1.55, 3.3, 1.55, 10, seed + 20);
}

function disc(w: World, node: string, mat: MatId, x: number, z: number, rx: number, rz: number, y: number) {
  const segs = 10;
  const c: V3 = [x, y, z];
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const wob0 = 0.75 + hash(i + x * 2 + z) * 0.4;
    const wob1 = 0.75 + hash(i + 3 + x + z * 2) * 0.4;
    const p0: V3 = [x + Math.cos(a0) * rx * wob0, y, z + Math.sin(a0) * rz * wob0];
    const p1: V3 = [x + Math.cos(a1) * rx * wob1, y, z + Math.sin(a1) * rz * wob1];
    w.addTri(node, mat, ...c, ...p0, ...p1);
  }
}

export function addNature(w: World) {
  const trees: [number, number, number, number][] = [
    [-36.5, 6, 9.5, 1],
    [-37.2, 20, 11, 0],
    [-35.5, -16, 8.5, 1],
    [-12, 36.5, 10, 1],
    [6, 38, 12, 0],
    [27, 37.5, 9, 1],
    [40, 20, 11, 0],
    [41.5, 2, 8.8, 1],
    [39, -22, 10, 1],
    [16, -34, 9.2, 1],
    [-2, -35, 11.5, 0],
    [-24, -35.5, 8.4, 1],
    [-46, 8, 12, 0],
    [48, -4, 10, 1],
    [14, 44, 9, 1],
    [-6, -8.2, 7.2, 1],
    [29.2, 8.5, 7.6, 1],
    [1.2, -8.6, 6.8, 0],
  ];
  let n = 0;
  for (const [x, z, h, broad] of trees) {
    if (blocked(x, z, 2.4)) continue;
    n += 1;
    const node = `Props/Trees/Tree_${String(n).padStart(2, "0")}`;
    w.setXform(node, {
      translation: [x, 0, z],
      extras: { class: "tree", height: h, wind: broad > 0 ? "broadleaf" : "conifer" },
    });
    buildTree(w, node, h, n * 17.3, broad > 0);
  }

  const dirt: [number, number, number][] = [
    [2.2, 21.5, 2.4],
    [-4.5, 23.2, 1.8],
    [12.4, 18.6, 2.1],
    [-14.2, 4.2, 1.6],
    [28.4, 14.2, 1.9],
    [8.8, -8.4, 2.2],
    [-12.8, -8.8, 1.7],
    [16.2, 30.5, 1.5],
    [-2.4, 27.4, 2.6],
    [31.5, -2.2, 1.4],
    [-30.5, 28.2, 1.8],
    [4.6, -26.2, 2.0],
    [22.5, 24.2, 1.6],
    [-18.5, 16.4, 1.5],
    [33.2, 22.4, 1.7],
    [-1.2, 19.4, 1.3],
  ];
  dirt.forEach(([x, z, r], i) => {
    if (blocked(x, z, 0.4)) return;
    disc(w, "Props/Dirt/Loose", "dirt_blow", x, z, r, r * (0.7 + hash(i) * 0.5), 0.035 + (i % 3) * 0.008);
  });

  const puddles: [number, number, number][] = [
    [3.4, 24.6, 1.15],
    [-6.2, 22.4, 0.9],
    [11.2, 16.8, 1.3],
    [27.2, 16.4, 0.85],
    [-13.4, 2.8, 1.05],
    [6.4, -7.2, 1.2],
    [-8.6, -9.4, 0.75],
    [18.4, 31.2, 0.95],
    [0.6, 28.6, 1.4],
    [-28.8, 8.2, 0.7],
    [21.6, 23.4, 1.05],
    [-16.8, 14.6, 0.8],
    [32.4, 21.2, 0.9],
    [2.8, 18.2, 1.1],
  ];
  puddles.forEach(([x, z, r], i) => {
    if (blocked(x, z, 0.35)) return;
    disc(w, "Props/Puddles/Water", "puddle", x, z, r, r * 0.72, 0.028);
  });
}
