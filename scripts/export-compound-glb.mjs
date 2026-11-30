import { createJiti } from "jiti";
import { writeFileSync } from "node:fs";

const jiti = createJiti(import.meta.url);
const { writeDeliverables } = await jiti.import("../src/lib/compound/writeGlb.ts");
const { listNodes } = await jiti.import("../src/lib/compound/encodeGlb.ts");
const { buildCompound } = await jiti.import("../src/lib/compound/build.ts");
const { validateScene } = await jiti.import("../src/lib/compound/validate.ts");

const scene = buildCompound();
const check = validateScene(scene);
const result = writeDeliverables("public");
const nodes = listNodes(scene);

const required = [
  "Mesh_Ground",
  "Mesh_Walls_Outer",
  "Mesh_Walls_Inner",
  "Mesh_Roofs",
  "Mesh_Floors_Interior",
  "Doors/Door_South_01",
  "Doors/Door_Main_Gate_Left",
  "Doors/Door_Main_Gate_Right",
  "Vehicles/Vehicle_Sedan_01",
  "Vehicles/Vehicle_Pickup_01",
  "Vehicles/Vehicle_SUV_01",
  "Vehicles/Vehicle_Armored_01",
  "Vehicles/Vehicle_Truck_01",
  "Vehicles/Vehicle_Tactical_01",
  "Gameplay_Points/PlayerSpawn",
  "Destructibles/Sign_01",
];
const missing = required.filter((n) => !nodes.some((x) => x === n || x.startsWith(n + "/")));
const veg = nodes.filter((n) => /tree|foliage|vegetation|bush|plant/i.test(n));

const report = {
  ...result,
  missing,
  vegetationNodes: veg,
  validateErrors: check.errors,
  doorNodes: nodes.filter((n) => n.startsWith("Doors/") && !n.includes("Interaction")),
  vehicleRoots: nodes.filter((n) => /^Vehicles\/Vehicle_[^/]+$/.test(n)),
};
writeFileSync("public/compound-sketch.stats.json", JSON.stringify(report, null, 2));

if (missing.length) {
  console.error("MISSING required nodes:", missing.join(", "));
  process.exitCode = 1;
}
if (veg.length) {
  console.error("VEGETATION still present:", veg.join(", "));
  process.exitCode = 1;
}
if (!check.ok) {
  console.error("VALIDATE:", check.errors.join("; "));
  process.exitCode = 1;
}

console.log(
  `GLB ${result.path}  ${(result.bytes / 1024).toFixed(1)} KB  ${result.triangles} tris  ${result.nodes} nodes  ${result.materials} mats  ${result.animations} anims  ${result.doors} doors`,
);
console.log(
  `doors: ${report.doorNodes.length}  vehicles: ${report.vehicleRoots.length}  missing: ${missing.length}  veg: ${veg.length}  validate: ${check.ok ? "ok" : "FAIL"}`,
);
