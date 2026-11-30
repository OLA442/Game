import { quatY, type World } from "./geom";
import type { MatId } from "./materials";

type State = "normal" | "damaged" | "destroyed";

function paint(state: State, intact: MatId): MatId {
  if (state === "destroyed") return "vehicle_burnt";
  return intact;
}

function addWheels(
  w: World,
  base: string,
  xs: number,
  zs: number,
  y: number,
  r: number,
  width: number,
  state: State,
) {
  const mat: MatId = state === "destroyed" ? "vehicle_burnt" : "vehicle_rubber";
  const names = ["Vehicle_Wheel_FL", "Vehicle_Wheel_FR", "Vehicle_Wheel_RL", "Vehicle_Wheel_RR"] as const;
  const scatter = state === "destroyed" ? 0.55 : state === "damaged" ? 0.04 : 0;
  const rUse = state === "damaged" ? r * 0.92 : r;
  const pos: [number, number, number][] = [
    [-xs, y - (state === "destroyed" ? 0.12 : state === "damaged" ? 0.05 : 0), -zs],
    [xs + scatter, y, -zs + scatter * 0.4],
    [-xs - scatter * 0.3, state === "destroyed" ? rUse : y, zs],
    [xs, y - (state === "destroyed" ? 0.08 : 0), zs + scatter * 0.2],
  ];
  names.forEach((n, i) => {
    const p = pos[i]!;
    const node = `${base}/${n}`;
    w.setXform(node, { translation: [p[0], p[1], p[2]], extras: { class: "wheel" } });
    w.cylinderX(node, mat, 0, 0, 0, i === 0 && state === "damaged" ? rUse * 0.82 : rUse, width, 10, true);
  });
}

function carDoor(
  w: World,
  node: string,
  x: number,
  y: number,
  z: number,
  side: 1 | -1,
  mat: MatId,
  length = 1.15,
  height = 0.85,
  hang = 0,
) {
  const yaw = -Math.PI / 2 + hang * side;
  const openAngle = side < 0 ? -Math.PI / 2 : Math.PI / 2;
  w.setXform(node, {
    translation: [x, y, z],
    rotation: quatY(yaw),
    extras: { class: "vehicle_door", hinge: true, hingeAxis: "y", openAngle, side: side < 0 ? "L" : "R" },
  });
  w.box(node, mat, 0.02, 0, -0.05, length, height, 0.05);
  w.box(node, mat, 0.12, height * 0.55, side * 0.12, 0.28, height * 0.78, side * 0.22);
}

/** Hood origin = rear hinge. Local −Z is toward the nose. Godot: rotate local X. */
function hoodPanel(
  w: World,
  node: string,
  hx: number,
  hy: number,
  hz: number,
  mat: MatId,
  width: number,
  thick: number,
  length: number,
  openAngle = -0.7,
) {
  w.setXform(node, {
    translation: [hx, hy, hz],
    extras: { class: "hood", hinge: true, hingeAxis: "x", openAngle, interaction: "rotate_x" },
  });
  w.box(node, mat, -width / 2, 0, -length, width / 2, thick, 0.04);
}

/** Trunk origin = cabin-side hinge. Local +Z is toward the rear. */
function trunkPanel(
  w: World,
  node: string,
  hx: number,
  hy: number,
  hz: number,
  mat: MatId,
  width: number,
  thick: number,
  length: number,
  openAngle = 0.9,
) {
  w.setXform(node, {
    translation: [hx, hy, hz],
    extras: { class: "trunk", hinge: true, hingeAxis: "x", openAngle, interaction: "rotate_x" },
  });
  w.box(node, mat, -width / 2, 0, -0.04, width / 2, thick, length);
}

function fxPoints(w: World, root: string) {
  w.helper(`${root}/Explosion_Point`, 0, 0.9, 0, "explosion");
  w.helper(`${root}/Smoke_Point`, 0.15, 1.25, 0.4, "smoke");
  w.helper(`${root}/Fire_Point`, 0, 0.85, -0.2, "fire");
  w.helper(`${root}/Debris_Point`, 0.6, 0.2, 0.8, "debris");
  w.helper(`${root}/Vehicle_Interaction_Point`, 1.6, 1.0, 0, "interact");
}

function sedanBody(w: World, base: string, state: State) {
  const body = paint(state, "vehicle_body");
  const yDrop = state === "destroyed" ? 0.28 : state === "damaged" ? 0.1 : 0;
  const crush = state === "destroyed" ? 0.55 : state === "damaged" ? 0.88 : 1;
  w.boxC(`${base}/Vehicle_Body`, body, 0, 0.55 - yDrop, 0.05, 1.72, 0.38 * crush, 4.15);
  w.boxC(`${base}/Vehicle_Body`, body, 0, 0.78 - yDrop, 0.1, 1.68, 0.28 * crush, 3.7);
  hoodPanel(
    w,
    `${base}/Vehicle_Hood`,
    0,
    0.64 - yDrop,
    -0.9,
    body,
    1.58,
    0.16 * crush,
    state === "destroyed" ? 0.7 : 1.15,
    -0.7,
  );
  trunkPanel(w, `${base}/Vehicle_Trunk`, 0, 0.64 - yDrop, 1.2, body, 1.58, 0.18 * crush, 0.9, 0.9);
  w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", state === "damaged" ? 0.18 : 0, 0.42 - yDrop, -2.12, 1.5, 0.16, 0.18);
  w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, 0.42 - yDrop, 2.12, 1.5, 0.16, 0.18);
  if (state === "normal") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.18, 0.05, 1.5, 0.48, 1.85);
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.12, -0.95, 1.42, 0.42, 0.08);
    carDoor(w, `${base}/Vehicle_Door_L`, -0.86, 0.55, -0.35, -1, body);
    carDoor(w, `${base}/Vehicle_Door_R`, 0.86, 0.55, -0.35, 1, body);
  } else if (state === "damaged") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0.15, 1.08 - yDrop, 0.2, 1.15, 0.28, 1.2);
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.55, 0.22, -1.1, 0.4, 0.1, 0.55);
    carDoor(w, `${base}/Vehicle_Door_L`, -0.86, 0.48, -0.35, -1, body, 1.15, 0.85, 0.55);
    carDoor(w, `${base}/Vehicle_Door_R`, 0.86, 0.5, -0.35, 1, body);
  } else {
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.4, 0.22, 0.6, 0.5, 0.12, 0.7);
    w.boxC(`${base}/Vehicle_Body`, "debris", -0.55, 0.18, -0.4, 0.45, 0.1, 0.55);
    w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0.1, 0.35, 0.1, 1.4, 0.22, 2.4);
    w.boxC(`${base}/Vehicle_Body`, "debris", -0.7, 0.12, 1.5, 0.35, 0.08, 0.8);
  }
  addWheels(w, base, 0.78, 1.35, 0.32, 0.32, 0.22, state);
}

function pickupBody(w: World, base: string, state: State) {
  const body = paint(state, "vehicle_civilian");
  const yDrop = state === "destroyed" ? 0.3 : state === "damaged" ? 0.08 : 0;
  const crush = state === "destroyed" ? 0.5 : state === "damaged" ? 0.9 : 1;
  w.boxC(`${base}/Vehicle_Body`, body, 0, 0.58 - yDrop, -0.55, 1.85, 0.42 * crush, 2.5);
  hoodPanel(w, `${base}/Vehicle_Hood`, 0, 0.7 - yDrop, -1.15, body, 1.7, 0.18 * crush, 1.15, -0.7);
  w.setXform(`${base}/Vehicle_Trunk`, {
    translation: [0, 0.42 - yDrop, 0.35],
    extras: { class: "trunk", hinge: true, hingeAxis: "x", openAngle: 0.5 },
  });
  w.box(`${base}/Vehicle_Trunk`, body, -0.89, 0, 0, 0.89, 0.12, 2.05);
  w.box(`${base}/Vehicle_Trunk`, body, -0.9, 0, 0, -0.78, 0.55 * crush, 2.0);
  w.box(`${base}/Vehicle_Trunk`, body, 0.78, 0, 0, 0.9, 0.55 * crush, 2.0);
  w.box(`${base}/Vehicle_Trunk`, body, -0.9, 0, 1.9, 0.9, 0.5 * crush, 2.05);
  w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", state === "damaged" ? 0.12 : 0, 0.4 - yDrop, -2.25, 1.6, 0.16, 0.16);
  if (state === "normal") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.22, -0.55, 1.62, 0.5, 1.15);
    carDoor(w, `${base}/Vehicle_Door_L`, -0.92, 0.55, -0.7, -1, body, 1.05, 0.9);
    carDoor(w, `${base}/Vehicle_Door_R`, 0.92, 0.55, -0.7, 1, body, 1.05, 0.9);
  } else if (state === "damaged") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0.1, 1.12 - yDrop, -0.4, 1.2, 0.32, 0.8);
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.7, 0.2, 1.2, 0.45, 0.1, 0.6);
    carDoor(w, `${base}/Vehicle_Door_L`, -0.92, 0.48, -0.7, -1, body, 1.05, 0.9, 0.4);
    carDoor(w, `${base}/Vehicle_Door_R`, 0.92, 0.5, -0.7, 1, body, 1.05, 0.9);
  } else {
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.5, 0.2, 1.4, 0.6, 0.14, 0.8);
    w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0, 0.32, 0.2, 1.5, 0.2, 3.2);
  }
  addWheels(w, base, 0.82, 1.45, 0.34, 0.34, 0.24, state);
}

function suvBody(w: World, base: string, state: State) {
  const body = paint(state, "vehicle_suv");
  const yDrop = state === "destroyed" ? 0.26 : state === "damaged" ? 0.08 : 0;
  const crush = state === "destroyed" ? 0.58 : state === "damaged" ? 0.9 : 1;
  w.boxC(`${base}/Vehicle_Body`, body, 0, 0.62 - yDrop, 0.05, 1.92, 0.48 * crush, 4.45);
  w.boxC(`${base}/Vehicle_Body`, body, 0, 1.05 - yDrop, 0.25, 1.86, 0.55 * crush, 3.2);
  hoodPanel(w, `${base}/Vehicle_Hood`, 0, 0.78 - yDrop, -1.35, body, 1.78, 0.16 * crush, 1.05, -0.65);
  trunkPanel(w, `${base}/Vehicle_Trunk`, 0, 0.78 - yDrop, 1.55, body, 1.78, 0.16 * crush, 0.85, 0.85);
  w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, 0.48 - yDrop, -2.28, 1.7, 0.16, 0.16);
  w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, 0.48 - yDrop, 2.28, 1.7, 0.16, 0.16);
  w.boxC(`${base}/Vehicle_Body`, "trim", 0, 1.38 - yDrop, 0.2, 1.7, 0.05, 2.6);
  if (state === "normal") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.28, 0.15, 1.7, 0.52, 2.4);
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.22, -1.2, 1.55, 0.42, 0.08);
    carDoor(w, `${base}/Vehicle_Door_L`, -0.96, 0.55, -0.55, -1, body, 1.05, 0.95);
    carDoor(w, `${base}/Vehicle_Door_R`, 0.96, 0.55, -0.55, 1, body, 1.05, 0.95);
  } else if (state === "damaged") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0.12, 1.18 - yDrop, 0.35, 1.25, 0.32, 1.6);
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.6, 0.2, -1.4, 0.4, 0.1, 0.5);
    carDoor(w, `${base}/Vehicle_Door_L`, -0.96, 0.5, -0.55, -1, body, 1.05, 0.95, 0.5);
    carDoor(w, `${base}/Vehicle_Door_R`, 0.96, 0.52, -0.55, 1, body, 1.05, 0.95);
  } else {
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.55, 0.2, 0.8, 0.55, 0.12, 0.7);
    w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0, 0.38, 0.1, 1.6, 0.24, 3.0);
  }
  addWheels(w, base, 0.86, 1.45, 0.36, 0.36, 0.24, state);
}

function armoredBody(w: World, base: string, state: State) {
  const body = paint(state, "vehicle_military");
  const yDrop = state === "destroyed" ? 0.22 : state === "damaged" ? 0.06 : 0;
  const crush = state === "destroyed" ? 0.62 : state === "damaged" ? 0.92 : 1;
  w.boxC(`${base}/Vehicle_Body`, body, 0, 0.85 - yDrop, 0.1, 2.2, 1.05 * crush, 5.1);
  w.boxC(`${base}/Vehicle_Body`, body, 0, 1.45 - yDrop, 0.2, 2.05, 0.55 * crush, 3.4);
  hoodPanel(w, `${base}/Vehicle_Hood`, 0, 0.7 - yDrop, -1.6, body, 2.0, 0.55 * crush, 1.1, -0.45);
  trunkPanel(w, `${base}/Vehicle_Trunk`, 0, 0.7 - yDrop, 1.75, body, 2.05, 0.7 * crush, 0.85, 0.6);
  w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, 0.55 - yDrop, -2.65, 1.7, 0.18, 0.2);
  if (state === "normal") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.55, -1.15, 1.6, 0.32, 0.08);
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", -1.05, 1.45, 0.1, 0.06, 0.28, 0.7);
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 1.05, 1.45, 0.1, 0.06, 0.28, 0.7);
    carDoor(w, `${base}/Vehicle_Door_L`, -1.1, 0.55, -0.4, -1, body, 1.2, 1.05);
    carDoor(w, `${base}/Vehicle_Door_R`, 1.1, 0.55, -0.4, 1, body, 1.2, 1.05);
  } else if (state === "damaged") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0.2, 1.42 - yDrop, -1.1, 1.1, 0.22, 0.06);
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.9, 0.28, 1.4, 0.5, 0.12, 0.7);
    carDoor(w, `${base}/Vehicle_Door_L`, -1.1, 0.5, -0.4, -1, body, 1.2, 1.05, 0.35);
    carDoor(w, `${base}/Vehicle_Door_R`, 1.1, 0.52, -0.4, 1, body, 1.2, 1.05);
  } else {
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.8, 0.25, 1.1, 0.7, 0.16, 0.9);
    w.boxC(`${base}/Vehicle_Body`, "debris", -0.7, 0.22, -1.2, 0.55, 0.14, 0.7);
    w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0, 0.45, 0, 1.9, 0.35, 3.6);
  }
  addWheels(w, base, 0.95, 1.55, 0.42, 0.42, 0.32, state);
}

function truckBody(w: World, base: string, state: State) {
  const body = paint(state, "vehicle_cargo");
  const yDrop = state === "destroyed" ? 0.25 : state === "damaged" ? 0.07 : 0;
  const crush = state === "destroyed" ? 0.55 : state === "damaged" ? 0.9 : 1;
  w.boxC(`${base}/Vehicle_Body`, body, 0, 0.85 - yDrop, -2.35, 2.15, 0.85 * crush, 1.8);
  w.boxC(`${base}/Vehicle_Body`, body, 0, 1.55 - yDrop, -2.2, 2.05, 0.7 * crush, 1.5);
  hoodPanel(w, `${base}/Vehicle_Hood`, 0, 0.75 - yDrop, -2.8, body, 2.0, 0.4 * crush, 0.7, -0.55);
  w.setXform(`${base}/Vehicle_Trunk`, {
    translation: [0, 0.42 - yDrop, -1.35],
    extras: { class: "trunk", hinge: true, hingeAxis: "x", openAngle: 0.4 },
  });
  w.box(`${base}/Vehicle_Trunk`, body, -1.12, 0, 0, 1.12, 1.85 * crush, 4.4);
  w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, 0.5 - yDrop, -3.5, 1.8, 0.18, 0.2);
  if (state === "normal") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.55, -2.95, 1.7, 0.5, 0.08);
    carDoor(w, `${base}/Vehicle_Door_L`, -1.08, 0.55, -2.4, -1, body, 1.0, 1.15);
    carDoor(w, `${base}/Vehicle_Door_R`, 1.08, 0.55, -2.4, 1, body, 1.0, 1.15);
  } else if (state === "damaged") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0.15, 1.42 - yDrop, -2.9, 1.2, 0.32, 0.06);
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.85, 0.24, 0.6, 0.55, 0.12, 0.8);
    carDoor(w, `${base}/Vehicle_Door_L`, -1.08, 0.5, -2.4, -1, body, 1.0, 1.15, 0.45);
    carDoor(w, `${base}/Vehicle_Door_R`, 1.08, 0.52, -2.4, 1, body, 1.0, 1.15);
  } else {
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.9, 0.28, 1.4, 0.8, 0.18, 1.1);
    w.boxC(`${base}/Vehicle_Body`, "debris", -0.6, 0.22, -1.8, 0.7, 0.14, 0.8);
    w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0, 0.5, 0.6, 2.0, 0.4, 4.0);
  }
  addWheels(w, base, 0.92, 2.35, 0.4, 0.4, 0.3, state);
}

function tacticalBody(w: World, base: string, state: State) {
  const body = paint(state, "vehicle_tactical");
  const yDrop = state === "destroyed" ? 0.24 : state === "damaged" ? 0.07 : 0;
  const crush = state === "destroyed" ? 0.6 : state === "damaged" ? 0.9 : 1;
  w.boxC(`${base}/Vehicle_Body`, body, 0, 0.95 - yDrop, -0.15, 2.05, 0.95 * crush, 4.35);
  w.boxC(`${base}/Vehicle_Body`, body, 0, 1.55 - yDrop, -0.55, 1.95, 0.55 * crush, 2.4);
  hoodPanel(w, `${base}/Vehicle_Hood`, 0, 0.85 - yDrop, -1.35, body, 1.9, 0.35 * crush, 0.95, -0.5);
  trunkPanel(w, `${base}/Vehicle_Trunk`, 0, 0.85 - yDrop, 1.05, body, 1.95, 0.7 * crush, 1.15, 0.55);
  w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, 0.55 - yDrop, -2.35, 1.85, 0.22, 0.28);
  w.box(`${base}/Vehicle_Body`, "vehicle_chrome", -0.85, 0.35 - yDrop, -2.55, -0.72, 0.95 - yDrop, -2.15);
  w.box(`${base}/Vehicle_Body`, "vehicle_chrome", 0.72, 0.35 - yDrop, -2.55, 0.85, 0.95 - yDrop, -2.15);
  w.cylinder(`${base}/Vehicle_Body`, state === "destroyed" ? "vehicle_burnt" : "vehicle_rubber", 0, 0.7 - yDrop, 2.35, 0.38, 0.22, 10, true);
  if (state === "normal") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.55, -1.55, 1.55, 0.38, 0.08);
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", -0.98, 1.45, -0.4, 0.06, 0.32, 1.1);
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0.98, 1.45, -0.4, 0.06, 0.32, 1.1);
    carDoor(w, `${base}/Vehicle_Door_L`, -1.02, 0.6, -0.7, -1, body, 1.15, 1.05);
    carDoor(w, `${base}/Vehicle_Door_R`, 1.02, 0.6, -0.7, 1, body, 1.15, 1.05);
  } else if (state === "damaged") {
    w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0.18, 1.42 - yDrop, -1.5, 1.1, 0.24, 0.06);
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.75, 0.28, 1.3, 0.5, 0.12, 0.65);
    carDoor(w, `${base}/Vehicle_Door_L`, -1.02, 0.55, -0.7, -1, body, 1.15, 1.05, 0.4);
    carDoor(w, `${base}/Vehicle_Door_R`, 1.02, 0.58, -0.7, 1, body, 1.15, 1.05);
  } else {
    w.boxC(`${base}/Vehicle_Body`, "debris", 0.7, 0.24, 1.2, 0.65, 0.14, 0.85);
    w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0, 0.48, 0, 1.75, 0.32, 3.4);
  }
  addWheels(w, base, 0.92, 1.45, 0.44, 0.44, 0.3, state);
}

function placeVehicle(
  w: World,
  root: string,
  x: number,
  z: number,
  yaw: number,
  kind: string,
  hp: number,
  build: (w: World, base: string, state: State) => void,
) {
  w.setXform(root, {
    translation: [x, 0, z],
    rotation: quatY(yaw),
    extras: {
      class: "vehicle",
      kind,
      health: hp,
      healthMax: 100,
      thresholds: { damaged: 70, destroyed: 0 },
      states: ["Vehicle_Normal", "Vehicle_Damaged", "Vehicle_Destroyed"],
    },
  });
  build(w, `${root}/Vehicle_Normal`, "normal");
  build(w, `${root}/Vehicle_Damaged`, "damaged");
  build(w, `${root}/Vehicle_Destroyed`, "destroyed");
  fxPoints(w, root);
}

export function addVehicles(w: World) {
  placeVehicle(w, "Vehicles/Vehicle_Sedan_01", 14.6, 35.6, Math.PI / 2, "sedan", 100, sedanBody);
  placeVehicle(w, "Vehicles/Vehicle_Pickup_01", 17.15, 18.4, 0, "pickup", 100, pickupBody);
  placeVehicle(w, "Vehicles/Vehicle_SUV_01", -6.2, 10.4, Math.PI, "suv", 100, suvBody);
  placeVehicle(w, "Vehicles/Vehicle_Armored_01", 8.1, 19.55, Math.PI, "armored", 100, armoredBody);
  placeVehicle(w, "Vehicles/Vehicle_Truck_01", -12.4, 35.2, -Math.PI / 2, "truck", 100, truckBody);
  placeVehicle(w, "Vehicles/Vehicle_Tactical_01", -22.5, 36.0, -Math.PI / 2, "tactical", 100, tacticalBody);
}
