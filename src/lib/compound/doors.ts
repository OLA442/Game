import { quatY, type World } from "./geom";
import type { MatId } from "./materials";

export type DoorWall = "n" | "s" | "e" | "w";

export const DOOR_H = 2.15;
export const DOOR_W = 1.1;

/**
 * Movable door panel. Origin is the hinge. Local +X is the door leaf.
 * Godot: keep the imported rest pose, then `rotate_object_local(Vector3.UP, angle)`.
 */
export function hingedDoor(
  w: World,
  node: string,
  wall: DoorWall,
  along: number,
  plane: number,
  mat: MatId = "timber",
  width = DOOR_W,
  height = DOOR_H,
  thickness = 0.06,
  hinge: "min" | "max" = "min",
) {
  let hx: number;
  let hz: number;
  let yaw: number;
  let openAngle: number;

  if (wall === "s" || wall === "n") {
    hx = hinge === "min" ? along - width / 2 : along + width / 2;
    hz = plane;
    yaw = hinge === "min" ? 0 : Math.PI;
    openAngle = (wall === "s" ? 1 : -1) * (hinge === "min" ? 1 : -1) * (Math.PI / 2);
  } else {
    hz = hinge === "min" ? along - width / 2 : along + width / 2;
    hx = plane;
    yaw = hinge === "min" ? -Math.PI / 2 : Math.PI / 2;
    openAngle = (wall === "e" ? 1 : -1) * (hinge === "min" ? 1 : -1) * (Math.PI / 2);
  }

  w.setXform(node, {
    translation: [hx, 0, hz],
    rotation: quatY(yaw),
    extras: {
      class: "door",
      hinge: true,
      hingeAxis: "y",
      openAngle,
      interaction: "rotate_y",
    },
  });
  w.registerDoor(node, yaw, openAngle);
  w.box(node, mat, 0.01, 0.02, -thickness / 2, width - 0.02, height, thickness / 2);
  w.box(node, "trim", width - 0.14, 0.98, thickness / 2, width - 0.04, 1.14, thickness / 2 + 0.03);
  w.helper(`${node}/Door_Interaction_Point`, width * 0.55, 1.1, 0.42, "interact");
}

/** Double gate leaf. hingeSide -1 = west/left, +1 = east/right. */
export function hingedGate(
  w: World,
  node: string,
  hingeX: number,
  hingeZ: number,
  width: number,
  height: number,
  thickness: number,
  hingeSide: -1 | 1,
  mat: MatId,
) {
  const yaw = hingeSide < 0 ? 0 : Math.PI;
  const openAngle = hingeSide < 0 ? Math.PI / 2 : -Math.PI / 2;
  w.setXform(node, {
    translation: [hingeX, 0, hingeZ],
    rotation: quatY(yaw),
    extras: {
      class: "gate",
      hinge: true,
      hingeAxis: "y",
      openAngle,
      interaction: "rotate_y",
    },
  });
  w.registerDoor(node, yaw, openAngle);
  w.box(node, mat, 0.02, 0.05, -thickness / 2, width - 0.02, height, thickness / 2);
  w.box(node, mat, 0.02, height - 0.08, -thickness / 2 - 0.01, width - 0.02, height, thickness / 2 + 0.01);
  w.box(node, "trim", width * 0.45, 1.1, thickness / 2, width * 0.55, 1.3, thickness / 2 + 0.04);
  w.helper(`${node}/Door_Interaction_Point`, width * 0.5, 1.25, 0.45, "interact");
}
