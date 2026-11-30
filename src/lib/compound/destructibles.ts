import { quatY, type World } from "./geom";

function crateSet(w: World, root: string, x: number, z: number, s = 0.55) {
  w.setXform(root, {
    translation: [x, 0, z],
    extras: { class: "crate", health: 25, states: ["Crate_Intact", "Crate_Broken", "Crate_Debris"] },
  });
  w.boxC(`${root}/Crate_Intact`, "worn_planks", 0, s / 2, 0, s, s, s * 0.9);
  w.boxC(`${root}/Crate_Broken`, "worn_planks", 0, s * 0.28, 0, s * 1.05, s * 0.4, s * 0.95);
  w.boxC(`${root}/Crate_Broken`, "worn_planks", 0.12, s * 0.55, 0.08, s * 0.5, s * 0.18, s * 0.4);
  w.boxC(`${root}/Crate_Debris`, "debris", -0.2, 0.06, 0.1, s * 0.45, 0.08, s * 0.5);
  w.boxC(`${root}/Crate_Debris`, "debris", 0.22, 0.05, -0.15, s * 0.4, 0.07, s * 0.35);
  w.boxC(`${root}/Crate_Debris`, "worn_planks", 0.05, 0.08, 0.2, s * 0.3, 0.06, s * 0.28);
}

function barrelSet(w: World, root: string, x: number, z: number) {
  w.setXform(root, {
    translation: [x, 0, z],
    extras: { class: "barrel", health: 30, states: ["Barrel_Intact", "Barrel_Damaged", "Barrel_Destroyed"] },
  });
  w.cylinder(`${root}/Barrel_Intact`, "trim", 0, 0, 0, 0.28, 0.9, 10, true);
  w.cylinder(`${root}/Barrel_Damaged`, "trim", 0, 0, 0, 0.3, 0.62, 10, true);
  w.boxC(`${root}/Barrel_Damaged`, "debris", 0.2, 0.08, 0.1, 0.25, 0.08, 0.2);
  w.cylinder(`${root}/Barrel_Destroyed`, "debris", 0, 0, 0, 0.32, 0.18, 8, true);
  w.boxC(`${root}/Barrel_Destroyed`, "debris", 0.25, 0.06, 0.15, 0.3, 0.08, 0.22);
}

function barrier(w: World, root: string, x: number, z: number, yaw: number) {
  w.setXform(root, {
    translation: [x, 0, z],
    rotation: quatY(yaw),
    extras: { class: "barricade", health: 90, heavy: true, states: ["Barricade_Intact", "Barricade_Damaged", "Barricade_Destroyed"] },
  });
  const n = `${root}/Barricade_Intact`;
  w.boxC(n, "concrete_barrier", 0, 0.45, 0, 2.0, 0.9, 0.5);
  w.boxC(n, "concrete_barrier", 0, 0.18, 0, 2.15, 0.36, 0.62);
  const d = `${root}/Barricade_Damaged`;
  w.boxC(d, "concrete_barrier", 0, 0.32, 0.05, 1.7, 0.55, 0.48);
  w.boxC(d, "debris", 0.7, 0.1, 0.25, 0.5, 0.16, 0.35);
  const f = `${root}/Barricade_Destroyed`;
  w.boxC(f, "debris", -0.4, 0.12, 0.1, 0.9, 0.22, 0.5);
  w.boxC(f, "concrete_barrier", 0.5, 0.1, -0.15, 0.8, 0.18, 0.4);
}

function lightPole(w: World, root: string, x: number, z: number) {
  w.setXform(root, {
    translation: [x, 0, z],
    extras: { class: "light_pole", health: 35, states: ["Pole_Intact", "Pole_Damaged", "Pole_Fallen"] },
  });
  w.cylinder(`${root}/Pole_Intact`, "trim", 0, 0, 0, 0.07, 4.2, 8, true);
  w.boxC(`${root}/Pole_Intact`, "trim", 0.35, 4.15, 0, 0.8, 0.08, 0.12);
  w.boxC(`${root}/Pole_Intact`, "trim", 0.7, 4.0, 0, 0.28, 0.16, 0.2);
  w.cylinder(`${root}/Pole_Damaged`, "trim", 0, 0, 0, 0.07, 2.4, 8, true);
  w.boxC(`${root}/Pole_Damaged`, "debris", 0.2, 0.12, 0.3, 0.7, 0.1, 0.12);
  w.setXform(`${root}/Pole_Fallen`, { extras: { restRotationZ: 1.4 } });
  w.cylinderX(`${root}/Pole_Fallen`, "trim", 2.1, 0.07, 0, 0.07, 4.2, 8, true);
  w.boxC(`${root}/Pole_Fallen`, "trim", 4.15, 0.12, 0.35, 0.12, 0.08, 0.8);
}

function signPost(w: World, root: string, x: number, z: number, yaw: number) {
  w.setXform(root, {
    translation: [x, 0, z],
    rotation: quatY(yaw),
    extras: { class: "sign", health: 20, states: ["Sign_Intact", "Sign_Damaged", "Sign_Fallen"] },
  });
  w.boxC(`${root}/Sign_Intact`, "trim", 0, 1.05, 0, 0.06, 2.1, 0.06);
  w.boxC(`${root}/Sign_Intact`, "sign_face", 0, 1.85, 0.04, 0.7, 0.55, 0.04);
  w.boxC(`${root}/Sign_Damaged`, "trim", 0, 0.7, 0, 0.06, 1.4, 0.06);
  w.boxC(`${root}/Sign_Damaged`, "sign_face", 0.12, 1.15, 0.08, 0.55, 0.4, 0.04);
  w.boxC(`${root}/Sign_Damaged`, "debris", -0.2, 0.08, 0.15, 0.3, 0.06, 0.22);
  w.boxC(`${root}/Sign_Fallen`, "trim", 0.9, 0.06, 0, 2.1, 0.06, 0.06);
  w.boxC(`${root}/Sign_Fallen`, "sign_face", 1.55, 0.08, 0.04, 0.7, 0.04, 0.55);
}

export function addDestructibles(w: World) {
  barrier(w, "Destructibles/Barricade_01", -2.4, 31.6, 0.15);
  barrier(w, "Destructibles/Barricade_02", 5.1, 31.4, -0.12);
  barrier(w, "Destructibles/Barricade_03", 16.9, 20.6, Math.PI / 2);

  crateSet(w, "Destructibles/Crate_01", -17.4, 1.4);
  crateSet(w, "Destructibles/Crate_02", 10.8, 10.6);
  crateSet(w, "Destructibles/Crate_03", 11.5, 11.2, 0.42);
  crateSet(w, "Destructibles/Crate_04", -1.2, 27.4, 0.48);
  crateSet(w, "Destructibles/Crate_05", 3.2, 20.6, 0.5);
  crateSet(w, "Destructibles/Crate_06", 16.8, 18.2);
  crateSet(w, "Destructibles/Crate_07", -20.6, 34.8, 0.5);
  crateSet(w, "Destructibles/Crate_08", 15.8, 34.4, 0.48);

  barrelSet(w, "Destructibles/Barrel_01", -12.2, 6.6);
  barrelSet(w, "Destructibles/Barrel_02", 4.8, 10.2);
  barrelSet(w, "Destructibles/Barrel_03", 13.6, 6.4);
  barrelSet(w, "Destructibles/Barrel_04", -7.4, 26.8);
  barrelSet(w, "Destructibles/Barrel_05", 0.6, 27.8);
  barrelSet(w, "Destructibles/Barrel_06", 4.4, 21.4);
  barrelSet(w, "Destructibles/Barrel_07", -6.6, 21.0);

  lightPole(w, "Destructibles/LightPole_01", -18.2, 36.4);
  lightPole(w, "Destructibles/LightPole_02", 1.6, 40.2);
  lightPole(w, "Destructibles/LightPole_03", 18.5, 36.1);
  lightPole(w, "Destructibles/LightPole_04", -6.4, 21.8);

  signPost(w, "Destructibles/Sign_01", 6.6, 32.6, 0.08);
  signPost(w, "Destructibles/Sign_02", -16.2, 32.8, -0.1);
  signPost(w, "Destructibles/Sign_03", 7.8, -27.8, Math.PI);
}
