/** Organic island used by the preview mesh. Building pads stay flat and inland. */

const PADS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-50, -44, 52, 48],
  [-24, -82, 36, -54],
  [56, -22, 98, 26],
  [34, 64, 98, 124],
  [-76, 66, -42, 102],
  [-116, -14, -68, 48],
  [-16, 148, 16, 250],
  [148, -14, 258, 14],
];

function hash2(ix: number, iy: number) {
  let n = (ix * 374761393 + iy * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function terrainNoise(x: number, z: number) {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const fx = x - x0;
  const fz = z - z0;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(x0, z0);
  const b = hash2(x0 + 1, z0);
  const c = hash2(x0, z0 + 1);
  const d = hash2(x0 + 1, z0 + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function angDelta(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function lobe(ang: number, center: number, width: number) {
  const d = angDelta(ang, center);
  return Math.exp(-(d * d) / (2 * width * width));
}

/** Waterline radius in metres. Coves and headlands, plus the dock and bridge spits. */
export function shoreRadius(ang: number) {
  let r = 168;
  r += 18 * Math.sin(ang * 2 + 0.4);
  r += 9 * Math.sin(ang * 3.4 - 0.9);
  r += 5 * Math.sin(ang * 7.0 + 1.1);
  r += 78 * lobe(ang, 0.02, 0.13);
  r += 42 * lobe(ang, 0.95, 0.36);
  r += 86 * lobe(ang, 1.57, 0.13);
  r += 34 * lobe(ang, 2.45, 0.34);
  r += 26 * lobe(ang, -2.6, 0.42);
  r += 36 * lobe(ang, -1.2, 0.4);
  r += 16 * lobe(ang, -0.45, 0.24);
  r -= 34 * lobe(ang, 0.48, 0.14);
  r -= 28 * lobe(ang, 2.05, 0.13);
  r -= 22 * lobe(ang, -1.9, 0.15);
  r -= 14 * lobe(ang, 2.95, 0.12);
  return Math.max(148, r);
}

/** 0 in the middle, about 1 on the waterline. Above 1 is the underwater shelf. */
export function coastFactor(x: number, z: number) {
  const ang = Math.atan2(z, x);
  return Math.hypot(x, z) / shoreRadius(ang);
}

/** A point at a given coast factor. 1 sits on the waterline. */
export function pointOnCoast(ang: number, factor: number): [number, number] {
  const r = shoreRadius(ang) * factor;
  return [Math.cos(ang) * r, Math.sin(ang) * r];
}

/** 0 on a building pad, 1 once the ground is clear to roll. */
export function padMask(x: number, z: number) {
  let mask = 1;
  for (const [x0, z0, x1, z1] of PADS) {
    const dx = Math.max(x0 - x, x - x1, 0);
    const dz = Math.max(z0 - z, z - z1, 0);
    const t = Math.min(1, Math.hypot(dx, dz) / 16);
    mask = Math.min(mask, t);
  }
  return mask;
}

export function onIsland(x: number, z: number) {
  return coastFactor(x, z) <= 1.05;
}

export function islandHeight(x: number, z: number) {
  const f = coastFactor(x, z);
  const flat = 1 - padMask(x, z);
  const roll = Math.max(-0.28, (terrainNoise(x * 0.01, z * 0.01) - 0.42) * 1.7);
  const duneN = terrainNoise(x * 0.031 + 6, z * 0.027 - 2);
  const duneBand = Math.exp(-((f - 0.8) * (f - 0.8)) / (0.07 * 0.07));
  const dx = x + 78;
  const dz = z + 58;
  const hill = Math.exp(-(dx * dx + dz * dz) / (2 * 24 * 24)) * 9.2;
  const mound = Math.exp(-((x - 110) * (x - 110) + (z - 48) * (z - 48)) / (2 * 20 * 20)) * 2.2;
  const shape = 1 - flat;
  let y = 0.08 + (roll + hill + mound + Math.max(0, duneN - 0.35) * 1.15 * duneBand) * shape;
  if (f > 0.74) {
    const t = Math.min(1, (f - 0.74) / 0.34);
    const s = t * t * (3 - 2 * t);
    const sink = s * shape;
    const shelf = f > 1 ? Math.min(2.2, (f - 1) * 4.5) : 0;
    y = y * (1 - sink) - 0.72 * sink - shelf;
  }
  return y;
}

export function shoreNormal(x: number, z: number): [number, number, number] {
  const e = 2.4;
  const dx = islandHeight(x + e, z) - islandHeight(x - e, z);
  const dz = islandHeight(x, z + e) - islandHeight(x, z - e);
  const nx = -dx;
  const ny = e * 2;
  const nz = -dz;
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}
