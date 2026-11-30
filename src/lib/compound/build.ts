import { World, quatY, type Opening } from "./geom";
import type { MatId } from "./materials";
import { hingedDoor, hingedGate, DOOR_H, DOOR_W, type DoorWall } from "./doors";
import { addVehicles } from "./vehicles";
import { addDestructibles } from "./destructibles";
import { addNature } from "./nature";
import { varyArchitecture } from "./vary";
import { coastFactor, islandHeight, pointOnCoast, shoreNormal, terrainNoise } from "./shore";

const WT = 0.34;
const STORY = 3.05;

const GROUND = "Mesh_Ground";
const OUTER = "Mesh_Walls_Outer";
const INNER = "Mesh_Walls_Inner";
const ROOFS = "Mesh_Roofs";
const FLOORS = "Mesh_Floors_Interior";
const WINDOWS = "Mesh_Windows";

type RoofKind = "flat" | "gable-x" | "gable-z" | "none";

type HouseOpt = {
  stories?: 1 | 2;
  roof?: RoofKind;
  roofMat?: MatId;
  wallMat?: MatId;
  rise?: number;
  t?: number;
  doors?: { wall: DoorWall; along: number; width?: number; height?: number }[];
  windows?: boolean;
  glass?: boolean;
  rooms?: boolean;
  walls?: string;
  roofs?: string;
  floors?: string;
};

function doorsOn(
  wall: DoorWall,
  doors: HouseOpt["doors"],
  fallback?: Opening[],
): Opening[] {
  const list = (doors ?? []).filter((d) => d.wall === wall);
  if (list.length === 0) return fallback ?? [];
  return list.map((d) => ({
    along: d.along,
    width: d.width ?? DOOR_W,
    height: d.height ?? DOOR_H,
    sill: 0
  }));
}

function wallOpenings(
  wall: DoorWall,
  xa: number,
  xb: number,
  za: number,
  zb: number,
  doors: HouseOpt["doors"],
  stories: number,
  wantWindows: boolean,
): Opening[] {
  const doorOps = doorsOn(wall, doors);
  if (!wantWindows) return doorOps;
  const isX = wall === "n" || wall === "s";
  const lo = isX ? xa : za;
  const hi = isX ? xb : zb;
  const ww = 0.78;
  const wh = 0.95;
  const spacing = 3.15;
  const margin = 1.7;
  const blocked = (along: number) =>
    doorOps.some((d) => Math.abs(d.along - along) < d.width / 2 + 0.75);
  const extra: Opening[] = [];
  for (let s = 0; s < stories; s++) {
    const sill = 0.95 + s * STORY;
    for (let a = lo + margin; a <= hi - margin + 0.01; a += spacing) {
      if (!blocked(a) && a - lo > 0.8 && hi - a > 0.8) {
        extra.push({ along: a, width: ww, height: wh, sill });
      }
    }
  }
  return [...doorOps, ...extra];
}

let windowSerial = 0;

function addGlass(w: World, wall: DoorWall, along: number, plane: number, o: Opening) {
  if ((o.sill ?? 0) < 0.2) return;
  const t = 0.03;
  const sill = o.sill ?? 0.95;
  windowSerial += 1;
  const node = `Mesh_Windows/Window_${String(windowSerial).padStart(3, "0")}`;
  if (wall === "n" || wall === "s") {
    w.box(node, "window", along - o.width / 2, sill, plane - t / 2, along + o.width / 2, sill + o.height, plane + t / 2);
  } else {
    w.box(node, "window", plane - t / 2, sill, along - o.width / 2, plane + t / 2, sill + o.height, along + o.width / 2);
  }
}

function houseRect(w: World, x0: number, z0: number, x1: number, z1: number, opt: HouseOpt = {}) {
  const t = opt.t ?? WT;
  const stories = opt.stories ?? 1;
  const wallH = STORY * stories;
  const wallMat = opt.wallMat ?? "clay_block";
  const roof = opt.roof ?? "flat";
  const roofMat = opt.roofMat ?? "clay_roof";
  const doors = opt.doors;
  const walls = opt.walls ?? INNER;
  const roofs = opt.roofs ?? ROOFS;
  const floors = opt.floors ?? FLOORS;
  const xa = Math.min(x0, x1);
  const xb = Math.max(x0, x1);
  const za = Math.min(z0, z1);
  const zb = Math.max(z0, z1);
  const wantWin = opt.windows !== false;

  w.box(walls, wallMat, xa - 0.06, -0.12, za - 0.06, xb + 0.06, 0.06, zb + 0.06);

  const nOpen = wallOpenings("n", xa, xb, za, zb, doors, stories, wantWin);
  const sOpen = wallOpenings("s", xa, xb, za, zb, doors, stories, wantWin);
  const wOpen = wallOpenings("w", xa, xb, za, zb, doors, stories, wantWin);
  const eOpen = wallOpenings("e", xa, xb, za, zb, doors, stories, wantWin);

  w.wallX(walls, wallMat, za, xa, xb, 0, wallH, t, nOpen);
  w.wallX(walls, wallMat, zb, xa, xb, 0, wallH, t, sOpen);
  w.wallZ(walls, wallMat, xa, za, zb, 0, wallH, t, wOpen);
  w.wallZ(walls, wallMat, xb, za, zb, 0, wallH, t, eOpen);

  if (opt.glass !== false && wantWin) {
    for (const o of nOpen) addGlass(w, "n", o.along, za, o);
    for (const o of sOpen) addGlass(w, "s", o.along, zb, o);
    for (const o of wOpen) addGlass(w, "w", o.along, xa, o);
    for (const o of eOpen) addGlass(w, "e", o.along, xb, o);
  }

  w.floor(floors, "wood_floor", xa + t * 0.4, za + t * 0.4, xb - t * 0.4, zb - t * 0.4, 0, 0.07);
  if (stories === 2) {
    w.floor(floors, "wood_floor", xa + t * 0.5, za + t * 0.5, xb - t * 0.5, zb - t * 0.5, STORY, 0.12);
  }

  if (roof === "flat") {
    w.floor(roofs, roofMat, xa - 0.12, za - 0.12, xb + 0.12, zb + 0.12, wallH, 0.2);
    w.parapet(roofs, wallMat, xa - 0.08, za - 0.08, xb + 0.08, zb + 0.08, wallH + 0.2, 0.46, 0.15);
  } else if (roof === "gable-x") {
    w.gableRoof(roofs, walls, roofMat, wallMat, xa, xb, za, zb, wallH, opt.rise ?? 1.55, "x");
  } else if (roof === "gable-z") {
    w.gableRoof(roofs, walls, roofMat, wallMat, xa, xb, za, zb, wallH, opt.rise ?? 1.7, "z");
  }

  if (opt.rooms !== false && xb - xa > 7.2 && zb - za > 6.2) {
    const mx = (xa + xb) / 2;
    const mz = (za + zb) / 2;
    innerWallZ(w, mx, za + t, zb - t, wallH, [{ along: mz, width: 1.05, height: 2.1 }], 0.28, walls);
    if (zb - za > 10 || xb - xa > 11) {
      innerWallX(w, mz, xa + t, xb - t, wallH, [{ along: mx, width: 1.05, height: 2.1 }], 0.28, walls);
    }
  }
}

function hvac(w: World, node: string, x: number, y: number, z: number) {
  w.boxC(node, "trim", x, y + 0.22, z, 0.85, 0.44, 0.7);
  w.boxC(node, "trim", x, y + 0.48, z, 0.7, 0.12, 0.55);
}

function dish(w: World, node: string, x: number, y: number, z: number) {
  w.cylinder(node, "trim", x, y, z, 0.04, 0.55, 8, true);
  w.cylinder(node, "trim", x + 0.15, y + 0.45, z, 0.38, 0.05, 12, true);
}

function shed(
  w: World,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  roofMat: MatId,
  ridge: "x" | "z",
  door?: NonNullable<HouseOpt["doors"]>[number],
) {
  houseRect(w, x0, z0, x1, z1, {
    stories: 1,
    roof: ridge === "x" ? "gable-x" : "gable-z",
    roofMat,
    rise: 0.95,
    windows: false,
    rooms: false,
    doors: door ? [door] : [{ wall: "s", along: (x0 + x1) / 2 }],
    t: 0.28
  });
}

function innerWallX(
  w: World,
  z: number,
  x0: number,
  x1: number,
  h = 3.05,
  openings: Opening[] = [],
  t = 0.28,
  node = INNER,
) {
  w.wallX(node, "peeling_paint", z, x0, x1, 0, h, t, openings);
}
function innerWallZ(
  w: World,
  x: number,
  z0: number,
  z1: number,
  h = 3.05,
  openings: Opening[] = [],
  t = 0.28,
  node = INNER,
) {
  w.wallZ(node, "peeling_paint", x, z0, z1, 0, h, t, openings);
}

function grassPatch(w: World, x0: number, z0: number, x1: number, z1: number) {
  w.floor(GROUND, "grass", x0, z0, x1, z1, 0.04, 0.05);
}
function dirtPath(w: World, x0: number, z0: number, x1: number, z1: number) {
  w.floor(GROUND, "dirt", x0, z0, x1, z1, 0.03, 0.045);
}

export function buildCompound() {
  const w = new World();
  const PROPS = "Props/RoofDetails";

  // ——— Ground ———
  w.floor(GROUND, "sand", -48, -42, 50, 46, -0.08, 0.08);
  dirtPath(w, -48, 32.5, 50, 44);
  dirtPath(w, -30, -30, 36, 32);
  dirtPath(w, -8.6, -10, -4.2, 22);
  dirtPath(w, -4, -10.2, 9, -3.6);
  dirtPath(w, 16.2, -6, 18.6, 22);
  dirtPath(w, -22, 20.2, 25, 22.2);
  dirtPath(w, -1, 16.8, 5.5, 29);
  dirtPath(w, 2.2, -25, 6.4, -10);

  grassPatch(w, 25.8, 8.4, 32.4, 18.2);
  grassPatch(w, 8.4, 8.6, 15.6, 16.4);
  grassPatch(w, 0.2, 4.2, 7.8, 8.2);
  grassPatch(w, -20.4, -0.2, -9.2, 3.4);
  grassPatch(w, 11.5, -21.5, 16.2, -16.8);
  grassPatch(w, -26, -24, -18.5, -20.5);
  grassPatch(w, 19, 1, 24.2, 6.5);

  // ——— Outer boundary ———
  const H = 3.38;
  const T = 0.4;
  const xW = -29.2;
  const xE = 33.4;
  const zN = -25.4;
  const zS = 29.2;

  w.wallX(OUTER, "sandstone", zS, xW, -0.2, 0, H, T);
  w.wallX(OUTER, "sandstone", zS, 3.4, xE, 0, H, T);
  w.box(OUTER, "sandstone", -0.55, 0, zS - 0.45, -0.05, 3.55, zS + 0.55);
  w.box(OUTER, "sandstone", 3.25, 0, zS - 0.45, 3.8, 3.55, zS + 0.55);
  hingedGate(w, "Doors/Door_Main_Gate_Left", -0.05, zS, 1.6, 2.7, 0.08, -1, "metal_gate");
  hingedGate(w, "Doors/Door_Main_Gate_Right", 3.3, zS, 1.6, 2.7, 0.08, 1, "metal_gate");

  w.wallX(OUTER, "sandstone", zN, xW, 2.2, 0, H, T);
  w.wallX(OUTER, "sandstone", zN, 5.6, 30.4, 0, H, T);
  w.box(OUTER, "sandstone", 1.9, 0, zN - 0.5, 2.35, 3.4, zN + 0.5);
  w.box(OUTER, "sandstone", 5.45, 0, zN - 0.5, 5.9, 3.4, zN + 0.5);
  hingedGate(w, "Doors/Door_North_Gate_Left", 2.35, zN, 1.5, 2.65, 0.08, -1, "timber");
  hingedGate(w, "Doors/Door_North_Gate_Right", 5.45, zN, 1.45, 2.65, 0.08, 1, "timber");

  w.wallZ(OUTER, "sandstone", xW, zN, -9.5, 0, H, T);
  w.wallX(OUTER, "sandstone", -9.5, xW, -27.4, 0, H, T);
  w.wallZ(OUTER, "sandstone", -27.4, -9.5, 8.6, 0, H, T);
  w.wallX(OUTER, "sandstone", 8.6, xW, -27.4, 0, H, T);
  w.wallZ(OUTER, "sandstone", xW, 8.6, zS, 0, H, T);

  w.wallZ(OUTER, "sandstone", xE, 18.4, zS, 0, H, T);
  w.wallX(OUTER, "sandstone", 18.4, 31.0, xE, 0, H, T);
  w.wallZ(OUTER, "sandstone", 31.0, -3.8, 18.4, 0, H, T);
  w.wallX(OUTER, "sandstone", -3.8, 31.0, xE, 0, H, T);
  w.wallZ(OUTER, "sandstone", xE, zN + 3.2, -3.8, 0, H, T);

  // NE tower — hollow, real openings
  w.wallX(
    OUTER,
    "sandstone",
    zN + 0.17,
    30.2,
    33.4,
    0,
    4.85,
    0.34,
    [{ along: 31.8, width: 0.72, height: 1.0, sill: 1.2 }]
  );
  w.wallX(
    OUTER,
    "sandstone",
    zN + 2.98,
    30.2,
    33.4,
    0,
    4.85,
    0.34,
    [{ along: 31.8, width: 0.95, height: 2.15, sill: 0 }]
  );
  w.wallZ(OUTER, "sandstone", 30.37, zN, zN + 3.15, 0, 4.85, 0.34);
  w.wallZ(
    OUTER,
    "sandstone",
    33.23,
    zN,
    zN + 3.15,
    0,
    4.85,
    0.34,
    [{ along: zN + 1.55, width: 0.72, height: 1.0, sill: 1.2 }]
  );
  w.floor(FLOORS, "wood_floor", 30.4, zN + 0.2, 33.2, zN + 2.95, 0, 0.07);
  w.floor(ROOFS, "clay_roof", 30.2, zN, 33.4, zN + 3.15, 4.85, 0.16);
  w.parapet(ROOFS, "sandstone", 30.25, zN + 0.05, 33.35, zN + 3.1, 5.01, 0.5, 0.16);
  addGlass(w, "n", 31.8, zN + 0.17, { along: 31.8, width: 0.72, height: 1.0, sill: 1.2 });
  addGlass(w, "e", zN + 1.55, 33.23, { along: zN + 1.55, width: 0.72, height: 1.0, sill: 1.2 });

  w.box(OUTER, "sandstone", xW - 0.05, H, zS - 0.5, xW + 0.85, H + 0.55, zS + 0.15);
  w.box(OUTER, "sandstone", xE - 0.85, H, zS - 0.5, xE + 0.05, H + 0.55, zS + 0.15);

  // ——— B01 SW two-storey flat roof ———
  houseRect(w, -21.2, 8.3, -8.4, 20.4, {
    stories: 2,
    roof: "flat",
    doors: [
    { wall: "e", along: 14.6 },
    { wall: "s", along: -12.2 }]

  });
  w.tank(PROPS, -19.6, 10.2, 6.5);
  hvac(w, PROPS, -14.4, 6.5, 12.6);
  hvac(w, PROPS, -11.2, 6.5, 16.8);
  dish(w, PROPS, -16.8, 6.5, 18.6);
  w.boxC(PROPS, "trim", -13.5, 6.72, 9.6, 0.7, 0.45, 0.55);
  hingedDoor(w, "Doors/Door_01", "e", 14.6, -8.4);
  hingedDoor(w, "Doors/Door_South_01", "s", -12.2, 20.4);

  // ——— B02 west unfinished courtyard ———
  const wcx0 = -21.2,
    wcx1 = -8.4,
    wcz0 = -0.6,
    wcz1 = 8.3;
  w.box(INNER, "clay_block", wcx0, -0.1, wcz0, wcx1, 0.06, wcz1);
  w.wallX(INNER, "clay_block", wcz0, wcx0, wcx1, 0, 3.05, 0.3, [
  { along: -14.8, width: 1.1, height: 2.1 }]
  );
  w.wallZ(INNER, "clay_block", wcx0, wcz0, wcz1, 0, 3.05, 0.3);
  w.wallZ(INNER, "clay_block", wcx1, wcz0, wcz1, 0, 3.05, 0.3, [
  { along: 3.8, width: 1.1, height: 2.1 }]
  );
  innerWallZ(w, -14.9, wcz0, wcz1, 3.0, [{ along: 3.6, width: 1.0, height: 2.05 }]);
  innerWallX(w, 3.9, wcx0, -14.9, 3.0, [{ along: -18.0, width: 1.0, height: 2.05 }]);
  w.floor(FLOORS, "wood_floor", wcx0 + 0.2, wcz0 + 0.2, wcx1 - 0.2, wcz1 - 0.2, 0, 0.06);
  w.gableRoof(ROOFS, INNER, "corrugated_blue", "cracked_concrete", -14.7, -8.6, 4.1, 8.15, 2.45, 0.7, "x", 0.12);
  hingedDoor(w, "Doors/Door_02", "e", 3.8, wcx1);

  houseRect(w, -20.6, -6.4, -9.0, -0.6, {
    stories: 1,
    roof: "none",
    wallMat: "cracked_concrete",
    windows: false,
    rooms: false,
    doors: [
    { wall: "n", along: -14.8 },
    { wall: "e", along: -3.4 }]

  });
  innerWallZ(w, -14.8, -6.4, -0.6, 2.9, [{ along: -3.5, width: 0.95, height: 2.0 }]);
  hingedDoor(w, "Doors/Door_03", "n", -14.8, -6.4);

  // ——— B03 center courtyard house ———
  const cx0 = -3.15,
    cx1 = 16.15,
    cz0 = -3.35,
    cz1 = 16.9;
  w.box(INNER, "clay_block", cx0, -0.12, cz0, cx1, 0.05, cz1);
  w.floor(FLOORS, "wood_floor", cx0 + 0.15, cz0 + 0.15, cx1 - 0.15, cz1 - 0.15, 0, 0.07);
  const CH = 3.12;
  const CT = 0.32;
  w.wallX(INNER, "clay_block", cz0, cx0, cx1, 0, CH, CT, [
  { along: 1.4, width: 1.1, height: 2.15 },
  { along: 9.6, width: 1.1, height: 2.15 },
  { along: 5.5, width: 0.78, height: 0.95, sill: 0.95 },
  { along: 13.2, width: 0.78, height: 0.95, sill: 0.95 }]
  );
  w.wallX(INNER, "clay_block", cz1, cx0, cx1, 0, CH, CT, [
  { along: 2.8, width: 1.2, height: 2.2 },
  { along: 8.4, width: 0.78, height: 0.95, sill: 0.95 },
  { along: 13.0, width: 0.78, height: 0.95, sill: 0.95 }]
  );
  w.wallZ(INNER, "clay_block", cx0, cz0, cz1, 0, CH, CT, [
  { along: 6.4, width: 1.1, height: 2.15 },
  { along: 2.2, width: 0.78, height: 0.95, sill: 0.95 },
  { along: 11.2, width: 0.78, height: 0.95, sill: 0.95 }]
  );
  w.wallZ(INNER, "clay_block", cx1, cz0, cz1, 0, CH, CT, [
  { along: 2.2, width: 1.05, height: 2.1 },
  { along: 11.8, width: 1.05, height: 2.1 },
  { along: 6.8, width: 0.78, height: 0.95, sill: 0.95 }]
  );
  innerWallZ(w, 3.35, cz0, 8.7, CH, [{ along: 2.4, width: 1.0, height: 2.05 }], 0.3);
  innerWallZ(
    w,
    8.15,
    4.15,
    cz1,
    CH,
    [
    { along: 7.2, width: 1.0, height: 2.05 },
    { along: 13.4, width: 1.0, height: 2.05 }],

    0.3
  );
  innerWallZ(w, 12.35, cz0, 9.2, CH, [{ along: 1.6, width: 1.0, height: 2.05 }], 0.3);
  innerWallX(
    w,
    4.15,
    cx0,
    8.15,
    CH,
    [
    { along: 0.4, width: 1.0, height: 2.05 },
    { along: 5.6, width: 1.0, height: 2.05 }],

    0.3
  );
  innerWallX(w, 8.7, 3.35, cx1, CH, [{ along: 10.4, width: 1.05, height: 2.05 }], 0.3);
  innerWallX(w, 12.55, cx0, 8.15, CH, [{ along: 1.1, width: 1.0, height: 2.05 }], 0.3);
  innerWallZ(w, 5.7, 12.55, cz1, CH, [{ along: 14.7, width: 0.95, height: 2.0 }], 0.28);
  innerWallX(w, 1.15, 12.35, cx1, CH, [{ along: 14.2, width: 0.95, height: 2.0 }], 0.28);
  innerWallZ(w, 10.4, 8.7, 12.4, 2.7, [], 0.26);

  w.gableRoof(ROOFS, INNER, "clay_roof", "clay_block", cx0 + 0.15, 3.2, 8.85, 12.4, 2.55, 0.85, "x", 0.08);
  w.floor(ROOFS, "roof_tiles", 3.5, 8.9, 8.0, 12.35, 2.62, 0.07);
  w.floor(ROOFS, "corrugated_blue", 8.3, 4.3, 12.2, 8.5, 2.5, 0.07);

  hingedDoor(w, "Doors/Door_04", "n", 1.4, cz0);
  hingedDoor(w, "Doors/Door_05", "s", 2.8, cz1);
  hingedDoor(w, "Doors/Door_06", "w", 6.4, cx0);

  grassPatch(w, 8.4, 8.9, 15.7, 16.4);
  grassPatch(w, -2.6, 4.4, 2.9, 8.3);

  // ——— B04 east long house ———
  houseRect(w, 18.15, -5.4, 25.55, 14.2, {
    stories: 2,
    roof: "gable-z",
    roofMat: "clay_roof",
    rise: 1.85,
    doors: [
    { wall: "w", along: 2.4 },
    { wall: "n", along: 21.8 }]

  });
  hingedDoor(w, "Doors/Door_07", "w", 2.4, 18.15);
  hingedDoor(w, "Doors/Door_08", "n", 21.8, -5.4);

  // ——— B05 east garden enclosure ———
  w.wallZ(INNER, "clay_block", 25.55, 8.2, 18.5, 0, 2.55, 0.28, [
  { along: 13.2, width: 1.0, height: 2.0 }]
  );
  w.wallZ(INNER, "clay_block", 32.5, 8.2, 18.5, 0, 2.55, 0.28);
  w.wallX(INNER, "clay_block", 8.2, 25.55, 32.5, 0, 2.55, 0.28);
  w.wallX(INNER, "clay_block", 18.5, 25.55, 32.5, 0, 2.55, 0.28, [
  { along: 28.8, width: 1.0, height: 2.0 }]
  );
  w.floor(GROUND, "sand", 25.7, 8.35, 32.35, 18.35, 0, 0.05);
  hingedDoor(w, "Doors/Door_09", "w", 13.2, 25.55, "timber", 1.0, 2.0);

  // ——— B06 south blue sheds ———
  w.wallX(INNER, "clay_block", 21.5, -9.4, 3.6, 0, 2.7, 0.28, [
  { along: -4.2, width: 1.05, height: 2.05 }]
  );
  w.wallZ(INNER, "clay_block", -9.4, 21.5, 28.7, 0, 2.7, 0.28);
  w.wallZ(INNER, "clay_block", 3.6, 21.5, 28.7, 0, 2.7, 0.28, [
  { along: 24.6, width: 1.0, height: 2.0 }]
  );
  w.floor(FLOORS, "wood_floor", -9.2, 21.7, 3.4, 28.5, 0, 0.06);
  shed(w, -8.9, 22.0, -3.6, 25.9, "corrugated_blue", "x", { wall: "s", along: -6.2 });
  shed(w, -2.6, 22.4, 2.8, 26.6, "corrugated_blue", "x", { wall: "n", along: 0.1 });
  hingedDoor(w, "Doors/Door_10", "s", -6.2, 25.9, "timber", 1.05, 2.05);
  hingedDoor(w, "Doors/Door_11", "n", 0.1, 22.4);

  // ——— B07 south rust hall ———
  houseRect(w, 5.6, 22.15, 22.3, 28.15, {
    stories: 1,
    roof: "gable-x",
    roofMat: "roof_tiles",
    rise: 1.45,
    doors: [
    { wall: "n", along: 10.4 },
    { wall: "n", along: 16.8 }]

  });
  hingedDoor(w, "Doors/Door_12", "n", 10.4, 22.15);
  hingedDoor(w, "Doors/Door_13", "n", 16.8, 22.15);

  // ——— B08 SE two-storey house ———
  houseRect(w, 24.7, 19.1, 32.55, 28.05, {
    stories: 2,
    roof: "gable-x",
    roofMat: "clay_roof",
    rise: 1.5,
    doors: [{ wall: "w", along: 24.4, width: 1.05 }]
  });
  hingedDoor(w, "Doors/Door_14", "w", 24.4, 24.7, "door_red");
  w.tank(PROPS, 30.9, 21.0, 7.7, 0.48, 0.95);
  w.tank(PROPS, 29.5, 21.0, 7.7, 0.42, 0.82);

  // ——— B09 north two-storey flat ———
  houseRect(w, -5.15, -22.15, 7.7, -10.55, {
    stories: 2,
    roof: "flat",
    doors: [{ wall: "s", along: 1.2 }]
  });
  w.tank(PROPS, -3.4, -20.6, 6.5);
  w.tank(PROPS, -2.1, -20.6, 6.5, 0.4, 0.7);
  hvac(w, PROPS, 1.4, 6.5, -16.2);
  hvac(w, PROPS, 4.6, 6.5, -12.8);
  w.boxC(PROPS, "trim", -0.4, 6.72, -13.4, 0.8, 0.4, 0.6);
  hingedDoor(w, "Doors/Door_15", "s", 1.2, -10.55);

  // ——— B10 NE rust house ———
  houseRect(w, 10.4, -22.4, 22.2, -12.2, {
    stories: 1,
    roof: "gable-x",
    roofMat: "roof_tiles",
    rise: 1.6,
    doors: [
    { wall: "s", along: 14.6 },
    { wall: "w", along: -17.4 }]

  });
  w.wallZ(INNER, "clay_block", 16.6, -12.2, -9.6, 0, 2.4, 0.26);
  w.wallX(INNER, "clay_block", -9.6, 10.4, 16.6, 0, 2.4, 0.26);
  hingedDoor(w, "Doors/Door_16", "s", 14.6, -12.2);

  // ——— B11 NW cluster ———
  houseRect(w, -26.6, -22.3, -18.2, -14.4, {
    stories: 1,
    roof: "gable-x",
    roofMat: "clay_roof",
    rise: 1.35,
    rooms: false,
    wallMat: "mossy_brick",
    doors: [{ wall: "s", along: -22.4 }]
  });
  hingedDoor(w, "Doors/Door_17", "s", -22.4, -14.4);
  houseRect(w, -17.4, -21.6, -10.2, -14.2, {
    stories: 1,
    roof: "gable-z",
    roofMat: "roof_tiles",
    rise: 1.4,
    rooms: false,
    doors: [{ wall: "s", along: -13.6 }]
  });
  hingedDoor(w, "Doors/Door_18", "s", -13.6, -14.2);
  w.wallZ(INNER, "clay_block", -17.8, -21.5, -14.3, 0, 3.05, 0.36);
  houseRect(w, -26.8, -13.2, -21.4, -6.6, {
    stories: 1,
    roof: "flat",
    windows: true,
    rooms: false,
    doors: [{ wall: "e", along: -9.8 }]
  });
  hingedDoor(w, "Doors/Door_19", "e", -9.8, -21.4);
  houseRect(w, -26.6, 1.6, -22.8, 6.4, {
    stories: 1,
    roof: "gable-x",
    roofMat: "clay_roof",
    rise: 0.85,
    windows: false,
    rooms: false,
    doors: [{ wall: "e", along: 4.0 }],
    t: 0.26
  });
  hingedDoor(w, "Doors/Door_20", "e", 4.0, -22.8, "timber", 1.05, 2.1);

  const wmWalls = INNER;
  houseRect(w, -26.9, 12.6, -22.6, 18.8, {
    stories: 1,
    roof: "gable-z",
    roofMat: "clay_roof",
    rise: 1.1,
    rooms: false,
    doors: [{ wall: "e", along: 15.6 }],
    walls: wmWalls
  });
  hingedDoor(w, "Doors/Door_21", "e", 15.6, -22.6);
  houseRect(w, -27.6, 21.2, -23.8, 25.4, {
    stories: 1,
    roof: "flat",
    windows: false,
    rooms: false,
    doors: [{ wall: "e", along: 23.2 }],
    t: 0.26
  });
  hingedDoor(w, "Doors/Door_22", "e", 23.2, -23.8);

  // ——— Neighbors (context) ———
  const nb = {
    walls: "Neighbors/Mesh_Walls",
    roofs: "Neighbors/Mesh_Roofs",
    floors: "Neighbors/Mesh_Floors",
    windows: false,
    rooms: false,
    wallMat: "mossy_brick",
  } as const;
  houseRect(w, -40, -8, -32.5, 2, { ...nb, stories: 1, roof: "gable-x", roofMat: "clay_roof", rise: 1.2 });
  houseRect(w, -38, 10, -32.2, 18, { ...nb, stories: 1, roof: "flat" });
  houseRect(w, 35.2, -16, 42, -8, { ...nb, stories: 1, roof: "gable-z", roofMat: "roof_tiles", rise: 1.1 });
  houseRect(w, 35.5, 4, 43, 12.5, { ...nb, stories: 1, roof: "flat" });
  houseRect(w, 6, -36, 16, -29.5, { ...nb, stories: 1, roof: "gable-x", roofMat: "clay_roof", rise: 1.2 });
  houseRect(w, -18, -36, -8, -29.8, { ...nb, stories: 1, roof: "flat" });
  houseRect(w, 22, 34.5, 31, 41, { ...nb, stories: 1, roof: "gable-x", roofMat: "clay_roof" });

  addIsland(w);

  addVehicles(w);
  addDestructibles(w);
  addNature(w);
  scatterWear(w);

  // Gameplay markers
  w.helper("Gameplay_Points/PlayerSpawn", 1.6, 0.05, 26.4, "player_spawn");
  w.helper("Gameplay_Points/NorthMarker", 0, 0.08, -24.4, "north");
  w.box("Gameplay_Points/NorthMarker", "trim", -0.08, 0.08, -0.2, 0.08, 0.14, 2.2);
  w.helper("Gameplay_Points/Explosion_Point", 8.1, 0.9, 19.55, "explosion");
  w.helper("Gameplay_Points/Smoke_Point", 8.25, 1.4, 19.9, "smoke");
  w.helper("Gameplay_Points/Fire_Point", 8.1, 0.85, 19.35, "fire");
  w.helper("Gameplay_Points/Debris_Point", 8.7, 0.2, 20.3, "debris");

  const scene = w.finalize();
  scene.parts = varyArchitecture(scene.parts);
  return scene;
}

function addIsland(w: World) {
  const angles = 192;
  const rings = 36;
  const yard = (x: number, z: number) => x > -46 && x < 48 && z > -40 && z < 44;
  const pos: [number, number, number][] = [];
  const nrm: [number, number, number][] = [];
  const at = (ia: number, ir: number) => ir * angles + (ia % angles);
  for (let ir = 0; ir <= rings; ir++) {
    const f = 0.06 + (ir / rings) * 1.16;
    for (let ia = 0; ia < angles; ia++) {
      const ang = (ia / angles) * Math.PI * 2;
      const [x, z] = pointOnCoast(ang, f);
      pos.push([x, islandHeight(x, z), z]);
      nrm.push(shoreNormal(x, z));
    }
  }
  for (let ir = 0; ir < rings; ir++) {
    const f = 0.06 + ((ir + 0.5) / rings) * 1.16;
    for (let ia = 0; ia < angles; ia++) {
      const ib = ia + 1;
      const a = at(ia, ir);
      const b = at(ib, ir);
      const c = at(ib, ir + 1);
      const d = at(ia, ir + 1);
      const A = pos[a]!;
      const B = pos[b]!;
      const C = pos[c]!;
      const D = pos[d]!;
      if (yard(A[0], A[2]) && yard(B[0], B[2]) && yard(C[0], C[2]) && yard(D[0], D[2])) continue;
      const cx = (A[0] + B[0] + C[0] + D[0]) * 0.25;
      const cz = (A[2] + B[2] + C[2] + D[2]) * 0.25;
      const n = terrainNoise(cx * 0.018, cz * 0.018);
      let mat: "sand" | "dirt" | "grass" = "dirt";
      if (f > 0.84) mat = "sand";
      else if (f > 0.7) mat = n > 0.55 ? "sand" : "dirt";
      else if (n > 0.46) mat = "grass";
      else mat = "dirt";
      w.addGroundTri(GROUND, mat, A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2], nrm[a]!, nrm[b]!, nrm[c]!);
      w.addGroundTri(GROUND, mat, A[0], A[1], A[2], C[0], C[1], C[2], D[0], D[1], D[2], nrm[a]!, nrm[c]!, nrm[d]!);
    }
  }

  const outer = {
    walls: "Neighbors/Mesh_Walls",
    roofs: "Neighbors/Mesh_Roofs",
    floors: "Neighbors/Mesh_Floors",
    windows: true,
    rooms: false,
  } as const;

  houseRect(w, -20, -78, -6, -58, { ...outer, stories: 1, roof: "gable-x", roofMat: "clay_roof", wallMat: "clay_block" });
  houseRect(w, -4, -76, 12, -60, { ...outer, stories: 2, roof: "flat", wallMat: "sandstone" });
  houseRect(w, 16, -74, 32, -58, { ...outer, stories: 1, roof: "gable-z", roofMat: "roof_tiles", wallMat: "mossy_brick" });
  houseRect(w, 62, -18, 78, -4, { ...outer, stories: 1, roof: "gable-x", roofMat: "clay_roof", wallMat: "cracked_concrete" });
  houseRect(w, 64, 6, 86, 22, { ...outer, stories: 2, roof: "flat", wallMat: "sandstone" });
  houseRect(w, 70, 70, 92, 88, { ...outer, stories: 1, roof: "gable-z", roofMat: "roof_tiles", wallMat: "clay_block" });
  houseRect(w, 40, 96, 62, 118, { ...outer, stories: 1, roof: "flat", wallMat: "mossy_brick" });
  houseRect(w, -70, 72, -48, 96, { ...outer, stories: 1, roof: "gable-x", roofMat: "clay_roof", wallMat: "clay_block" });
  houseRect(w, -110, -8, -88, 14, { ...outer, stories: 2, roof: "flat", wallMat: "sandstone" });
  houseRect(w, -96, 24, -74, 42, { ...outer, stories: 1, roof: "gable-x", roofMat: "roof_tiles", wallMat: "cracked_concrete" });

  // East bridge. Deck stays above the water; no step up into the houses.
  w.floor(GROUND, "concrete_block", 160, -3.2, 248, 3.2, 0.15, 0.18);
  for (let i = 0; i < 6; i++) {
    const x = 168 + i * 14;
    w.box(OUTER, "sandstone", x, -1.2, -2.4, x + 0.7, 0.2, -1.6);
    w.box(OUTER, "sandstone", x, -1.2, 1.6, x + 0.7, 0.2, 2.4);
  }
  w.box(OUTER, "sandstone", 162, 0.35, -3.2, 246, 1.15, -2.7);
  w.box(OUTER, "sandstone", 162, 0.35, 2.7, 246, 1.15, 3.2);

  addDock(w);
}

/** Timber pier off the south shore, deck just above the water. */
function addDock(w: World) {
  const node = "Props/Dock";
  const x0 = -2.4;
  const x1 = 2.4;
  const z0 = 178;
  const z1 = 236;
  w.floor(node, "worn_planks", x0, z0, x1, z1, 0.16, 0.24);
  w.box(node, "timber", x0 - 0.16, -0.55, z0, x0 + 0.06, 0.1, z1);
  w.box(node, "timber", x1 - 0.06, -0.55, z0, x1 + 0.16, 0.1, z1);
  for (let z = z0 + 5; z < z1 - 2; z += 7) {
    w.box(node, "timber", x0 - 0.08, -1.7, z, x0 + 0.18, 0.1, z + 0.22);
    w.box(node, "timber", x1 - 0.18, -1.7, z, x1 + 0.08, 0.1, z + 0.22);
  }
  w.floor(node, "worn_planks", -9.2, z1 - 0.3, 9.2, z1 + 7.2, 0.16, 0.26);
  w.box(node, "timber", -9.4, -0.55, z1 + 6.7, 9.4, 0.1, z1 + 7.35);
  w.box(node, "timber", -9.05, -1.55, z1 + 6.2, -8.7, 1.45, z1 + 6.55);
  w.box(node, "timber", 8.7, -1.55, z1 + 6.2, 9.05, 1.45, z1 + 6.55);
  w.box(node, "timber", -8.9, -1.55, z1 + 0.4, -8.55, 1.35, z1 + 0.75);
  w.box(node, "timber", 8.55, -1.55, z1 + 0.4, 8.9, 1.35, z1 + 0.75);
  w.crate(node, -5.4, 0.26, z1 + 2.6, 0.7);
  w.crate(node, -4.5, 0.26, z1 + 3.3, 0.5);
  w.crate(node, 5.1, 0.26, z1 + 2.2, 0.62);
  w.barrel(node, 6.4, z1 + 4.4, 0.54);
  w.barrel(node, 5.7, z1 + 5.0, 0.54);
}

/** Boulders along the beach, sitting on the slope. Skips the dock and the bridge. */
function addShoreRocks(w: World) {
  let n = 0;
  const rock = (x: number, z: number, s: number, h: number, yaw: number) => {
    const node = `Props/Rocks/Rock_${String(n).padStart(3, "0")}`;
    n += 1;
    const y = islandHeight(x, z);
    w.setXform(node, { translation: [x, y, z], rotation: quatY(yaw) });
    w.box(node, "sandstone", -s * 0.5, -0.35, -s * 0.28, s * 0.42, h * 0.55, s * 0.22);
    w.box(node, "cracked_concrete", -s * 0.18, -0.2, -s * 0.2, s * 0.36, h, s * 0.16);
  };
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2 + 0.2;
    let lo = 40;
    let hi = 280;
    for (let k = 0; k < 10; k++) {
      const mid = (lo + hi) * 0.5;
      const x = Math.cos(ang) * mid;
      const z = Math.sin(ang) * mid;
      if (coastFactor(x, z) > 0.9) hi = mid;
      else lo = mid;
    }
    const r = (lo + hi) * 0.5;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (z > 150 && Math.abs(x) < 28) continue;
    if (x > 155 && Math.abs(z) < 22) continue;
    const s = 3.2 + (i % 4) * 1.1;
    rock(x, z, s, 1.1 + (i % 3) * 0.45, ang + 0.4);
    if (i % 4 === 0) {
      rock(x - Math.sin(ang) * 5, z + Math.cos(ang) * 5, s * 0.7, 0.8, ang + 1.2);
    }
  }
}

function wearHash(a: number, b: number) {
  let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function stamp(
  w: World,
  node: string,
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
  ux: number,
  uy: number,
  uz: number,
  width: number,
  height: number,
  col: number,
  row: number,
) {
  const u0 = col / 4;
  const u1 = (col + 1) / 4;
  const v0 = row / 4;
  const v1 = (row + 1) / 4;
  w.decal(node, x, y, z, nx, ny, nz, ux, uy, uz, width, height, u0, v0, u1, v1);
}

function wallWidthAxis(nx: number, nz: number): [number, number, number] {
  if (Math.abs(nz) > 0.5) return [Math.sign(nz) || 1, 0, 0];
  return [0, 0, -(Math.sign(nx) || 1)];
}

/** Unique stains, tracks and edge grime. Does not change architectural meshes. */
function scatterWear(w: World) {
  const node = "Props/Surface_Wear";
  const ground: [number, number][] = [
    [0, 0], [1, 0], [2, 0], [3, 0],
    [0, 1], [1, 1], [2, 1],
    [0, 2], [1, 2], [2, 2], [3, 2],
    [0, 3], [1, 3], [2, 3], [3, 3],
  ];
  for (let ix = -10; ix <= 11; ix++) {
    for (let iz = -9; iz <= 10; iz++) {
      if (wearHash(ix, iz) < 0.48) continue;
      const x = ix * 4.65 + (wearHash(ix + 19, iz) - 0.5) * 2.3;
      const z = iz * 4.45 + (wearHash(ix, iz + 23) - 0.5) * 2.2;
      if (x < -46 || x > 48 || z < -40 || z > 44) continue;
      const cell = ground[Math.floor(wearHash(ix + 4, iz + 7) * ground.length)]!;
      const width = 1.2 + wearHash(ix + 8, iz + 3) * 2.15;
      const height = width * (0.55 + wearHash(ix + 2, iz + 9) * 0.65);
      const alongX = wearHash(ix + 5, iz) > 0.5;
      stamp(
        w, node, x, 0.02, z, 0, 1, 0,
        alongX ? 1 : 0, 0, alongX ? 0 : 1,
        width, height, cell[0], cell[1],
      );
    }
  }

  const cars: [number, number][] = [
    [14.6, 35.6], [17.15, 18.4], [-6.2, 10.4],
    [8.1, 19.55], [-12.4, 35.2], [-22.5, 36],
  ];
  cars.forEach(([x, z], i) => {
    stamp(w, node, x, 0.03, z + 0.4, 0, 1, 0, 1, 0, 0, 2.4, 3.6, 1, 0);
    stamp(w, node, x + 0.7, 0.03, z - 0.2, 0, 1, 0, 0, 0, 1, 1.6, 1.3, 2, 0);
    if (i % 2 === 0) stamp(w, node, x - 1.1, 0.03, z + 1.4, 0, 1, 0, 1, 0, 0, 1.8, 1.5, 2, 1);
  });

  const half = 0.2;
  const wallCells: [number, number][] = [[3, 1], [3, 0], [1, 1], [2, 2], [0, 1]];
  const runs: { a0: number; a1: number; fixed: number; axis: "x" | "z"; out: number }[] = [
    { a0: -29.2, a1: -0.7, fixed: 29.2, axis: "x", out: 1 },
    { a0: 3.9, a1: 33.4, fixed: 29.2, axis: "x", out: 1 },
    { a0: -29.2, a1: -0.7, fixed: 29.2, axis: "x", out: -1 },
    { a0: 3.9, a1: 33.4, fixed: 29.2, axis: "x", out: -1 },
    { a0: -29.2, a1: 2.1, fixed: -25.4, axis: "x", out: -1 },
    { a0: 5.7, a1: 30.4, fixed: -25.4, axis: "x", out: -1 },
    { a0: -29.2, a1: 2.1, fixed: -25.4, axis: "x", out: 1 },
    { a0: -9.4, a1: 8.5, fixed: -29.2, axis: "z", out: -1 },
    { a0: 8.7, a1: 29.0, fixed: -29.2, axis: "z", out: -1 },
    { a0: -3.6, a1: 18.3, fixed: 33.4, axis: "z", out: 1 },
    { a0: 18.6, a1: 29.0, fixed: 33.4, axis: "z", out: 1 },
  ];
  for (const run of runs) {
    const [ux, uy, uz] = wallWidthAxis(run.axis === "z" ? run.out : 0, run.axis === "x" ? run.out : 0);
    const nx = run.axis === "z" ? run.out : 0;
    const nz = run.axis === "x" ? run.out : 0;
    const span = run.a1 - run.a0;
    const step = 3.35;
    for (let t = 0.9; t < span - 0.4; t += step) {
      const jitter = (wearHash(Math.round(run.fixed * 10), Math.round(t * 10)) - 0.5) * 0.8;
      const along = run.a0 + t + jitter;
      const cell = wallCells[Math.floor(wearHash(Math.round(along * 3), Math.round(run.fixed * 5) + run.out) * wallCells.length)]!;
      const width = 0.9 + wearHash(Math.round(along), run.out + 4) * 0.9;
      const height = 1.15 + wearHash(Math.round(along + 2), 9) * 1.05;
      const face = run.fixed + run.out * half;
      const x = run.axis === "x" ? along : face;
      const z = run.axis === "x" ? face : along;
      stamp(w, node, x, 0.15 + height * 0.5, z, nx, 0, nz, ux, uy, uz, width, height, cell[0], cell[1]);
    }
  }
}
