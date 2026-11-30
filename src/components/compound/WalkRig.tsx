import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { onIsland } from "@/lib/compound/shore";

export type WalkApi = {
  getYaw: () => number;
  getSpeed: () => number;
  setKeys: (codes: string[]) => void;
  getPosition: () => { x: number; y: number; z: number };
};

type Props = {
  enabled: boolean;
  eyeHeight?: number;
  speed?: number;
};

/**
 * Ghost walk: FPS mouse-look, WASD strafe on XZ, Q/E up-down.
 * A = −right, D = +right (controls skill §2a).
 * Simple wall collision against Mesh_Walls_* so doorways can be verified.
 */
export function WalkRig({ enabled, eyeHeight = 1.7, speed = 8 }: Props) {
  const { camera, gl, scene } = useThree();
  const yaw = useRef(0);
  const pitch = useRef(-0.12);
  const pos = useRef(new THREE.Vector3(1.6, eyeHeight, 24.5));
  const vel = useRef(0);
  const keys = useRef(new Set<string>());
  const inject = useRef<string[] | null>(null);
  const locked = useRef(false);
  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const forward = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());
  const ray = useRef(new THREE.Raycaster());
  const walls = useRef<THREE.Object3D[]>([]);

  useEffect(() => {
    const probe: WalkApi = {
      getYaw: () => yaw.current,
      getSpeed: () => vel.current,
      setKeys: (codes) => {
        inject.current = codes;
      },
      getPosition: () => ({ x: pos.current.x, y: pos.current.y, z: pos.current.z }),
    };
    window.__controlsTest = probe;
    return () => {
      if (window.__controlsTest === probe) delete window.__controlsTest;
    };
  }, []);

  useEffect(() => {
    const list: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const p = String(mesh.userData.path ?? mesh.name);
      if (
        p.startsWith("Mesh_Walls_") ||
        p.startsWith("Doors/") ||
        p.includes("Vehicle_Normal/Vehicle_Body")
      ) {
        list.push(mesh);
      }
    });
    walls.current = list;
  });

  useEffect(() => {
    if (!enabled) return;
    const el = gl.domElement;
    const onKeyDown = (e: KeyboardEvent) => {
      keys.current.add(e.code);
      if (["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "Space"].includes(e.code)) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.code);
    const clear = () => keys.current.clear();

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      dragging.current = true;
      last.current = { x: e.clientX, y: e.clientY };
      el.requestPointerLock?.().catch(() => {
        /* iframe preview may block pointer lock — drag-to-look still works */
      });
    };
    const onMouseUp = () => {
      dragging.current = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      const useLock = document.pointerLockElement === el;
      if (!useLock && !dragging.current) return;
      const dx = useLock ? e.movementX : e.clientX - last.current.x;
      const dy = useLock ? e.movementY : e.clientY - last.current.y;
      last.current = { x: e.clientX, y: e.clientY };
      yaw.current -= dx * 0.0022;
      pitch.current -= dy * 0.0022;
      pitch.current = Math.max(-1.45, Math.min(1.45, pitch.current));
    };
    const onLock = () => {
      locked.current = true;
    };
    const onUnlock = () => {
      locked.current = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    el.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);
    document.addEventListener("pointerlockchange", onLock);
    document.addEventListener("pointerlockchange", onUnlock);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
      el.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("pointerlockchange", onLock);
      document.removeEventListener("pointerlockchange", onUnlock);
      if (document.pointerLockElement === el) document.exitPointerLock();
    };
  }, [enabled, gl]);

  useFrame((_, delta) => {
    if (!enabled) return;
    const dt = Math.min(delta, 0.1);
    const held = new Set(keys.current);
    if (inject.current) {
      held.clear();
      for (const c of inject.current) held.add(c);
    }

    const fx = -Math.sin(yaw.current);
    const fz = -Math.cos(yaw.current);
    forward.current.set(fx, 0, fz);
    right.current.set(Math.cos(yaw.current), 0, -Math.sin(yaw.current));

    let mx = 0;
    let mz = 0;
    let my = 0;
    if (held.has("KeyW") || held.has("ArrowUp")) mz += 1;
    if (held.has("KeyS") || held.has("ArrowDown")) mz -= 1;
    if (held.has("KeyD") || held.has("ArrowRight")) mx += 1;
    if (held.has("KeyA") || held.has("ArrowLeft")) mx -= 1;
    if (held.has("KeyE") || held.has("Space")) my += 1;
    if (held.has("KeyQ") || held.has("ControlLeft")) my -= 1;
    const sprint = held.has("ShiftLeft") || held.has("ShiftRight") ? 1.7 : 1;
    const len = Math.hypot(mx, mz) || 1;
    mx /= len;
    mz /= len;
    const step = speed * sprint * dt;
    let dx = (right.current.x * mx + forward.current.x * mz) * step;
    let dz = (right.current.z * mx + forward.current.z * mz) * step;

    const blocked = (ox: number, oz: number) => {
      if (walls.current.length === 0) return false;
      const dist = Math.hypot(ox, oz);
      if (dist < 1e-4) return false;
      const origin = new THREE.Vector3(pos.current.x, 0.9, pos.current.z);
      ray.current.far = dist + 0.32;
      ray.current.set(origin, new THREE.Vector3(ox, 0, oz).normalize());
      const hits = ray.current.intersectObjects(walls.current, false);
      return hits.length > 0 && hits[0]!.distance < dist + 0.28;
    };
    if (blocked(dx, dz)) {
      if (!blocked(dx, 0)) dz = 0;
      else if (!blocked(0, dz)) dx = 0;
      else {
        dx = 0;
        dz = 0;
      }
    }

    pos.current.x += dx;
    pos.current.z += dz;
    const dock = Math.abs(pos.current.x) < 12 && pos.current.z > 140 && pos.current.z < 255;
    const bridge = Math.abs(pos.current.z) < 8 && pos.current.x > 140 && pos.current.x < 260;
    const land = dock || bridge || onIsland(pos.current.x, pos.current.z);
    if (land) {
      pos.current.y += my * speed * 0.7 * dt;
      pos.current.y = Math.max(eyeHeight, Math.min(28, pos.current.y));
    } else {
      const rise = held.has("Space") ? 0.35 : held.has("ControlLeft") || held.has("KeyQ") ? -0.35 : 0;
      pos.current.y = THREE.MathUtils.damp(pos.current.y, 0.22 + rise, 6, dt);
    }
    const limit = 480;
    const ox = pos.current.x - 1;
    const oz = pos.current.z - 7;
    const dist = Math.hypot(ox, oz);
    if (dist > limit) {
      pos.current.x = 1 + (ox / dist) * limit;
      pos.current.z = 7 + (oz / dist) * limit;
    }
    vel.current = Math.hypot(mx, mz, my) * speed * sprint;

    camera.position.copy(pos.current);
    const look = new THREE.Vector3(
      pos.current.x - Math.sin(yaw.current) * Math.cos(pitch.current),
      pos.current.y + Math.sin(pitch.current),
      pos.current.z - Math.cos(yaw.current) * Math.cos(pitch.current),
    );
    camera.lookAt(look);
  });

  return null;
}

declare global {
  interface Window {
    __controlsTest?: WalkApi;
  }
}
