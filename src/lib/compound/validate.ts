import type { SceneBuild } from "./geom";
import { listNodes } from "./encodeGlb";

export function validateScene(scene: SceneBuild) {
  const nodes = listNodes(scene);
  const errors: string[] = [];
  const required = [
    "Mesh_Ground",
    "Mesh_Walls_Outer",
    "Mesh_Walls_Inner",
    "Mesh_Roofs",
    "Mesh_Floors_Interior",
    "Mesh_Windows",
    "Doors/Door_South_01",
    "Doors/Door_South_01/Door_Interaction_Point",
    "Doors/Door_Main_Gate_Left",
    "Doors/Door_Main_Gate_Right",
    "Vehicles/Vehicle_Sedan_01/Vehicle_Normal",
    "Vehicles/Vehicle_Sedan_01/Vehicle_Damaged",
    "Vehicles/Vehicle_Sedan_01/Vehicle_Destroyed",
    "Vehicles/Vehicle_Sedan_01/Vehicle_Normal/Vehicle_Hood",
    "Vehicles/Vehicle_SUV_01/Vehicle_Normal",
    "Vehicles/Vehicle_Tactical_01/Vehicle_Normal",
    "Vehicles/Vehicle_Pickup_01/Vehicle_Normal",
    "Vehicles/Vehicle_Armored_01/Vehicle_Normal",
    "Vehicles/Vehicle_Truck_01/Vehicle_Normal",
    "Props/Dock",
    "Destructibles/Sign_01/Sign_Intact",
    "Gameplay_Points/PlayerSpawn",
    "Gameplay_Points/Explosion_Point",
  ];
  for (const n of required) {
    if (!nodes.some((x) => x === n || x.startsWith(n + "/"))) errors.push(`missing ${n}`);
  }
  for (const n of nodes) {
    if (/tree|foliage|vegetation|bush|plant/i.test(n) && !n.startsWith("Props/Trees")) errors.push(`vegetation node ${n}`);
  }
  const doorXforms = [...scene.xforms.entries()].filter(([k, v]) => k.startsWith("Doors/") && v.translation);
  if (doorXforms.length < 8) errors.push(`expected hinge xforms on doors, got ${doorXforms.length}`);
  for (const [k, v] of doorXforms) {
    if (k.includes("Interaction")) continue;
    if (!v.rotation) errors.push(`door ${k} missing rotation (hinge yaw)`);
  }
  const hood = scene.xforms.get("Vehicles/Vehicle_Sedan_01/Vehicle_Normal/Vehicle_Hood");
  if (!hood?.translation) errors.push("sedan hood missing hinge translation");
  if (scene.animations.every((a) => a.name !== "Door_Open")) errors.push("missing Door_Open animation");
  if (scene.animations.every((a) => a.name !== "Door_Close")) errors.push("missing Door_Close animation");
  return { ok: errors.length === 0, errors, nodes };
}
