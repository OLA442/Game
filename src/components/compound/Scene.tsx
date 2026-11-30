import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, useGLTF, useTexture } from "@react-three/drei";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import * as THREE from "three";
import { buildCompound } from "@/lib/compound/build";
import { islandHeight, pointOnCoast } from "@/lib/compound/shore";
import {
  makeMaterials,
  attachPbr,
  partsToGroup,
  disposeGroup,
  layerOf,
  damageOf,
} from "@/lib/compound/toThree";
import type { MatId } from "@/lib/compound/materials";
import { WalkRig } from "./WalkRig";
import { PRESETS, type CameraPreset } from "./presets";

export type ViewMode = "orbit" | "walk";
export type DamageState = "normal" | "damaged" | "destroyed";
export type LayerId =
  | "ground"
  | "outer"
  | "inner"
  | "roofs"
  | "floors"
  | "windows"
  | "doors"
  | "vehicles"
  | "destructibles"
  | "neighbors"
  | "props"
  | "other";

export type SkyMood = "sunset" | "storm";

type SceneProps = {
  mode: ViewMode;
  preset: CameraPreset;
  wireframe: boolean;
  refOpacity: number;
  isolate: MatId | "all";
  damage: DamageState;
  doorOpen: number;
  layers: Record<LayerId, boolean>;
  sky?: SkyMood;
};

function slerpDoor(group: THREE.Object3D, t: number) {
  const openAngle = group.userData.openAngle as number | undefined;
  if (openAngle === undefined) return;
  const axis = (group.userData.hingeAxis as string | undefined) ?? "y";
  if (axis !== "y") return;
  const rest = group.userData.restQuat as THREE.Quaternion | undefined;
  if (!rest) {
    group.userData.restQuat = group.quaternion.clone();
  }
  const base = (group.userData.restQuat as THREE.Quaternion).clone();
  const extra = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), openAngle * t);
  group.quaternion.copy(base).multiply(extra);
}

function CompoundMesh({
  wireframe,
  isolate,
  damage,
  doorOpen,
  layers,
}: {
  wireframe: boolean;
  isolate: MatId | "all";
  damage: DamageState;
  doorOpen: number;
  layers: Record<LayerId, boolean>;
}) {
  const group = useMemo(() => {
    const mats = makeMaterials();
    const scene = buildCompound();
    return { root: partsToGroup(scene, mats), mats };
  }, []);

  useEffect(() => {
    const dropTextures = attachPbr(group.mats);
    return () => {
      dropTextures();
      disposeGroup(group.root);
      for (const m of Object.values(group.mats)) m.dispose();
    };
  }, [group]);

  useEffect(() => {
    group.root.traverse((obj) => {
      const path = (obj.userData.path as string | undefined) ?? obj.name;
      if (obj.userData.openAngle !== undefined) slerpDoor(obj, doorOpen);
      const mesh = obj as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (!mat || !mesh.isMesh) return;
      mat.wireframe = wireframe;
      const id = mesh.userData.matId as MatId | undefined;
      const layer = layerOf(mesh.userData.path ?? path) as LayerId;
      const dmg = damageOf(mesh.userData.path ?? path);
      const layerOn = layers[layer] !== false;
      const dmgOn = dmg === "always" || dmg === damage;
      const marker = /Gameplay_Points|Interaction_Point|Explosion_Point|Smoke_Point|Fire_Point|Debris_Point/.test(
        path,
      );
      mesh.visible = !marker && layerOn && dmgOn && (isolate === "all" || id === isolate);
    });
  }, [group, wireframe, isolate, damage, doorOpen, layers]);

  return <primitive object={group.root} />;
}

function ReferenceDecal({ opacity }: { opacity: number }) {
  const tex = useTexture("/reference.jpg");
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  if (opacity <= 0.01) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.1, 0.12, 2.0]} receiveShadow={false}>
      <planeGeometry args={[92, 62]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

function OrbitRig({ preset, mode }: { preset: CameraPreset; mode: ViewMode }) {
  const { camera } = useThree();
  const p = PRESETS[preset];

  useLayoutEffect(() => {
    camera.position.set(p.position[0], p.position[1], p.position[2]);
    camera.lookAt(p.target[0], p.target[1], p.target[2]);
    camera.updateProjectionMatrix();
  }, [camera, p, preset]);

  if (mode !== "orbit") return null;
  return (
    <OrbitControls
      key={preset}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI / 2 - 0.04}
      minPolarAngle={0.04}
      minDistance={6}
      maxDistance={980}
      target={p.target}
    />
  );
}

const SUN_DIR = new THREE.Vector3(-0.72, 0.16, -0.55).normalize();
const HORIZON = new THREE.Color("#e7b48a");

function Lights() {
  const dir = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    const light = dir.current;
    if (!light) return;
    const cam = light.shadow.camera as THREE.OrthographicCamera;
    cam.left = -460;
    cam.right = 460;
    cam.top = 460;
    cam.bottom = -460;
    cam.near = 10;
    cam.far = 1400;
    cam.updateProjectionMatrix();
  }, []);
  return (
    <>
      <hemisphereLight args={["#f2d2b0", "#6e8f86", 0.95]} />
      <ambientLight intensity={0.18} color="#fff4e4" />
      <directionalLight
        ref={dir}
        position={[SUN_DIR.x * 640, SUN_DIR.y * 640, SUN_DIR.z * 640]}
        intensity={2.6}
        color="#ffb15a"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.00025}
        shadow-normalBias={0.08}
      />
    </>
  );
}

function SunsetSky() {
  const mesh = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uSun: { value: SUN_DIR },
          uHdr: { value: new THREE.DataTexture(new Uint8Array([180, 200, 220, 255]), 1, 1) },
          uHas: { value: 0 },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uSun;
          uniform sampler2D uHdr;
          uniform float uHas;
          varying vec3 vDir;
          void main() {
            vec3 dir = normalize(vDir);
            float h = dir.y;
            vec3 top = vec3(0.13, 0.28, 0.58);
            vec3 mid = vec3(0.93, 0.46, 0.22);
            vec3 horizon = vec3(1.0, 0.62, 0.22);
            vec3 below = vec3(0.08, 0.16, 0.2);
            vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
            col = mix(col, top, smoothstep(0.16, 0.72, h));
            col = mix(col, below, smoothstep(0.0, -0.12, h));
            float sun = pow(max(dot(dir, normalize(uSun)), 0.0), 900.0);
            float glow = pow(max(dot(dir, normalize(uSun)), 0.0), 12.0);
            col += vec3(1.0, 0.86, 0.55) * sun;
            col += vec3(1.0, 0.45, 0.16) * glow * 0.55;
            if (uHas > 0.5) {
              vec2 uv = vec2(atan(dir.z, dir.x) * 0.159154943 + 0.5, asin(clamp(dir.y, -1.0, 1.0)) * 0.318309886 + 0.5);
              vec3 hdr = texture2D(uHdr, uv).rgb;
              float photo = smoothstep(0.42, 0.58, dir.y);
              col = mix(col, hdr * 0.9, photo);
            }
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  );
  useEffect(() => {
    let dead = false;
    const loader = new HDRLoader();
    loader.load("/hdri/the_sky_is_on_fire_2k.hdr", (tex) => {
      if (dead) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.LinearSRGBColorSpace;
      material.uniforms.uHdr.value = tex;
      material.uniforms.uHas.value = 1;
    });
    return () => {
      dead = true;
    };
  }, [material]);
  useFrame(({ camera }) => {
    if (mesh.current) mesh.current.position.copy(camera.position);
  });
  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[2400, 24, 16]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

const WAVE_VERT = `
  uniform float uTime;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vCrest;
  float wave(vec2 p, vec2 dir, float freq, float amp, float speed, out vec2 grad) {
    float phase = dot(p, dir) * freq + uTime * speed;
    float s = sin(phase);
    float c = cos(phase);
    grad += dir * freq * c * amp;
    return s * amp;
  }
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec2 p = world.xz;
    float dist = length(p);
    float ampK = mix(0.28, 1.0, smoothstep(50.0, 280.0, dist));
    vec2 g = vec2(0.0);
    float h = 0.0;
    h += wave(p, normalize(vec2(-0.86, 0.22)), 0.02, 0.16 * ampK, 0.85, g);
    h += wave(p, normalize(vec2(-0.35, -0.9)), 0.041, 0.08 * ampK, 1.15, g);
    h += wave(p, normalize(vec2(0.55, -0.4)), 0.09, 0.12 * ampK, 1.7, g);
    world.y += h;
    vWorld = world.xyz;
    vN = normalize(vec3(-g.x, 1.0, -g.y));
    vCrest = smoothstep(0.15, 0.62, h / max(ampK, 0.2));
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const WAVE_FRAG = `
  uniform vec3 uSun;
  uniform vec3 uCam;
  uniform float uTime;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vCrest;
  void main() {
    vec3 viewDir = normalize(uCam - vWorld);
    vec3 n = normalize(vN);
    float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
    vec3 deep = vec3(0.012, 0.09, 0.15);
    vec3 mid = vec3(0.05, 0.32, 0.36);
    float dist = length(vWorld.xz);
    vec3 col = mix(mid, deep, smoothstep(24.0, 240.0, dist));
    vec3 halfV = normalize(normalize(uSun) + viewDir);
    float far = smoothstep(480.0, 2000.0, length(vWorld - uCam));
    float spec = pow(max(dot(n, halfV), 0.0), 140.0);
    float path = pow(max(dot(normalize(vWorld.xz + vec2(0.001)), normalize(uSun.xz)), 0.0), 22.0);
    path *= smoothstep(30.0, 160.0, dist) * (1.0 - far);
    col += vec3(1.0, 0.84, 0.5) * spec * 1.25;
    col += vec3(1.0, 0.58, 0.26) * path * 0.32;
    float foam = vCrest * (0.65 + 0.35 * sin(vWorld.x * 0.35 - uTime * 1.4));
    foam *= smoothstep(8.0, 40.0, dist);
    col = mix(col, vec3(0.82, 0.86, 0.84), clamp(foam, 0.0, 0.72));
    col = mix(col, vec3(0.07, 0.2, 0.26), fres * 0.28);
    col = mix(col, vec3(0.99, 0.62, 0.34), far);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function Ocean() {
  const farMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSun: { value: SUN_DIR },
          uCam: { value: new THREE.Vector3() },
        },
        vertexShader: WAVE_VERT,
        fragmentShader: WAVE_FRAG,
      }),
    [],
  );
  const nearMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uSun: { value: SUN_DIR },
          uCam: { value: new THREE.Vector3() },
        },
        vertexShader: `
          uniform float uTime;
          varying vec3 vWorld;
          varying vec3 vN;
          varying float vCrest;
          varying float vFade;
          float wave(vec2 p, vec2 dir, float freq, float amp, float speed, out vec2 grad) {
            float phase = dot(p, dir) * freq + uTime * speed;
            grad += dir * freq * cos(phase) * amp;
            return sin(phase) * amp;
          }
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vec2 p = world.xz;
            float dist = length(p);
            float ampK = mix(0.45, 1.0, smoothstep(30.0, 160.0, dist));
            vec2 g = vec2(0.0);
            float h = 0.0;
            h += wave(p, normalize(vec2(-0.86, 0.22)), 0.02, 0.72 * ampK, 0.85, g);
            h += wave(p, normalize(vec2(-0.35, -0.9)), 0.041, 0.34 * ampK, 1.15, g);
            h += wave(p, normalize(vec2(0.72, 0.18)), 0.16, 0.16 * ampK, 2.1, g);
            h += wave(p, normalize(vec2(-0.2, 0.95)), 0.27, 0.07 * ampK, 2.6, g);
            world.y += h;
            vWorld = world.xyz;
            vN = normalize(vec3(-g.x, 1.0, -g.y));
            vCrest = smoothstep(0.08, 0.42, h);
            vFade = smoothstep(0.62, 0.96, length(position.xz) / 140.0);
            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `,
        fragmentShader: `
          uniform vec3 uSun;
          uniform vec3 uCam;
          uniform float uTime;
          varying vec3 vWorld;
          varying vec3 vN;
          varying float vCrest;
          varying float vFade;
          void main() {
            vec3 viewDir = normalize(uCam - vWorld);
            vec3 n = normalize(vN);
            float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 2.6);
            vec3 deep = vec3(0.012, 0.09, 0.15);
            vec3 mid = vec3(0.06, 0.34, 0.38);
            vec3 col = mix(mid, deep, smoothstep(12.0, 140.0, length(vWorld.xz)));
            vec3 halfV = normalize(normalize(uSun) + viewDir);
            float spec = pow(max(dot(n, halfV), 0.0), 90.0);
            col += vec3(1.0, 0.86, 0.52) * spec * 0.9;
            float foam = vCrest * (0.55 + 0.45 * sin(dot(vWorld.xz, vec2(0.22, -0.08)) - uTime * 1.6));
            col = mix(col, vec3(0.86, 0.9, 0.88), clamp(foam, 0.0, 0.8));
            col = mix(col, vec3(0.08, 0.22, 0.28), fres * 0.22);
            gl_FragColor = vec4(col, 1.0 - vFade);
          }
        `,
      }),
    [],
  );
  const near = useRef<THREE.Mesh>(null);
  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    farMat.uniforms.uTime.value = t;
    farMat.uniforms.uCam.value.copy(camera.position);
    nearMat.uniforms.uTime.value = t;
    nearMat.uniforms.uCam.value.copy(camera.position);
    const mesh = near.current;
    if (!mesh) return;
    const step = 280 / 32;
    mesh.position.set(
      Math.round(camera.position.x / step) * step,
      -0.5,
      Math.round(camera.position.z / step) * step,
    );
  });
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, 0]} frustumCulled={false}>
        <planeGeometry args={[4800, 4800, 32, 32]} />
        <primitive object={farMat} attach="material" />
      </mesh>
      <mesh ref={near} rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false} renderOrder={2}>
        <planeGeometry args={[280, 280, 32, 32]} />
        <primitive object={nearMat} attach="material" />
      </mesh>
    </>
  );
}

const PLACED: { url: string; x: number; z: number; rot: number; scale: number; tall?: number }[] = [
  { url: "/props/mountainside.gltf", x: -168, z: -36, rot: 0.4, scale: 7.5 },
  { url: "/props/rockface.gltf", x: -158, z: 8, rot: 1.2, scale: 16 },
  { url: "/props/rockface.gltf", x: 172, z: -28, rot: 2.4, scale: 14 },
  { url: "/props/rockface.gltf", x: 70, z: 158, rot: 0.3, scale: 13 },
  { url: "/props/rockface.gltf", x: -40, z: -162, rot: 0.8, scale: 12 },
  { url: "/props/boulder.gltf", x: -150, z: -18, rot: 0.4, scale: 16 },
  { url: "/props/boulder.gltf", x: -128, z: 36, rot: 1.1, scale: 13 },
  { url: "/props/boulder.gltf", x: 158, z: 22, rot: 0.7, scale: 15 },
  { url: "/props/boulder.gltf", x: 36, z: 172, rot: 1.6, scale: 14 },
  { url: "/props/boulder.gltf", x: -24, z: -152, rot: 0.2, scale: 12 },
  { url: "/props/boulder.gltf", x: 96, z: -120, rot: 0.9, scale: 11 },
  { url: "/props/rock09.gltf", x: -118, z: 52, rot: 0.5, scale: 70, tall: 2.6 },
  { url: "/props/rock09.gltf", x: 142, z: -6, rot: 1.3, scale: 80, tall: 2.4 },
  { url: "/props/rock09.gltf", x: 18, z: 162, rot: 0.8, scale: 64, tall: 2.8 },
  { url: "/props/rock09.gltf", x: -90, z: -118, rot: 2.1, scale: 72, tall: 2.5 },
];

const LIBRARY_PROPS = PLACED.map((prop) => ({
  url: prop.url,
  pos: [prop.x, islandHeight(prop.x, prop.z), prop.z] as [number, number, number],
  rot: prop.rot,
  scale: prop.scale,
  tall: prop.tall,
}));

function LibraryProp({
  url,
  pos,
  rot,
  scale,
  tall = 1,
}: {
  url: string;
  pos: [number, number, number];
  rot: number;
  scale: number;
  tall?: number;
}) {
  const gltf = useGLTF(url);
  const obj = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          const m = mat as THREE.MeshStandardMaterial;
          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
          m.metalness = 0;
          m.roughness = Math.max(m.roughness, 0.72);
          if (url.includes("pachira")) m.color.set("#d7e7a6");
          else if (url.includes("quiver")) m.color.set("#f0ddc2");
        }
      }
    });
    return clone;
  }, [gltf, url]);
  return (
    <primitive object={obj} position={pos} rotation={[0, rot, 0]} scale={[scale, scale * tall, scale]} />
  );
}

function LibraryDressing() {
  return (
    <Suspense fallback={null}>
      {LIBRARY_PROPS.map((prop, i) => (
        <LibraryProp key={`${prop.url}-${i}`} {...prop} />
      ))}
    </Suspense>
  );
}

function SuppliedOcean() {
  const gltf = useGLTF("/ocean/ocean-water.gltf");
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uSun: { value: SUN_DIR },
          uCam: { value: new THREE.Vector3() },
          uColor: { value: new THREE.Vector3(0.5593096, 0.8119494, 1) },
        },
        vertexShader: `
          varying vec3 vWorld;
          varying vec2 vUv;
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vWorld = world.xyz;
            vUv = uv;
            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uSun;
          uniform vec3 uCam;
          uniform vec3 uColor;
          varying vec3 vWorld;
          varying vec2 vUv;
          void main() {
            vec2 p = vWorld.xz;
            float r1 = sin(p.x * 0.07 + uTime * 0.7) * sin(p.y * 0.05 - uTime * 0.45);
            float r2 = sin(p.x * 0.15 - uTime * 1.1 + p.y * 0.11);
            vec3 n = normalize(vec3(r1 * 0.08, 1.0, r2 * 0.06));
            vec3 viewDir = normalize(uCam - vWorld);
            float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
            float dist = length(p);
            vec3 shallow = vec3(0.02, 0.48, 0.55);
            vec3 deep = vec3(0.01, 0.10, 0.26);
            vec3 col = mix(shallow, deep, smoothstep(50.0, 320.0, dist));
            vec3 halfV = normalize(normalize(uSun) + viewDir);
            float spec = pow(max(dot(n, halfV), 0.0), 90.0);
            float glitter = pow(max(dot(n, halfV), 0.0), 18.0);
            col += vec3(1.0, 0.72, 0.28) * spec * 1.35;
            col += vec3(1.0, 0.8, 0.4) * glitter * 0.22;
            col = mix(col, vec3(0.78, 0.88, 0.9), fres * 0.45);
            float far = smoothstep(1400.0, 3200.0, length(vWorld - uCam));
            col = mix(col, vec3(0.91, 0.62, 0.4), far * 0.72);
            gl_FragColor = vec4(col, 0.94);
          }
        `,
      }),
    [],
  );
  const mesh = useMemo(() => {
    const found = gltf.scene.getObjectByProperty("type", "Mesh") as THREE.Mesh | undefined;
    if (!found) return null;
    const clone = found.clone();
    clone.material = material;
    clone.frustumCulled = false;
    clone.receiveShadow = true;
    clone.castShadow = false;
    return clone;
  }, [gltf, material]);
  useFrame(({ clock, camera }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uCam.value.copy(camera.position);
  });
  if (!mesh) return null;
  return <primitive object={mesh} position={[4, -0.62, 8]} scale={[2600, 1, 2600]} />;
}

function Landmarks() {
  const west = islandHeight(-172, 18);
  const hill = islandHeight(-78, -58);
  const steel = { color: "#9aa0a6", metalness: 0.65, roughness: 0.38 };
  return (
    <group>
      <group position={[-172, west, 18]}>
        <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[3.4, 3.8, 2.2, 12]} />
          <meshStandardMaterial color="#d9d3c6" roughness={0.84} />
        </mesh>
        <mesh position={[0, 7.6, 0]} castShadow>
          <cylinderGeometry args={[1.65, 2.05, 11, 12]} />
          <meshStandardMaterial color="#f3f0e8" roughness={0.72} />
        </mesh>
        <mesh position={[0, 10.4, 0]} castShadow>
          <cylinderGeometry args={[1.82, 1.82, 2.1, 12]} />
          <meshStandardMaterial color="#b42318" roughness={0.58} />
        </mesh>
        <mesh position={[0, 13.6, 0]} castShadow>
          <cylinderGeometry args={[1.5, 1.65, 2.2, 10]} />
          <meshStandardMaterial color="#1b2430" roughness={0.35} metalness={0.25} />
        </mesh>
        <mesh position={[0, 15.4, 0]} castShadow>
          <coneGeometry args={[1.85, 2.1, 10]} />
          <meshStandardMaterial color="#9e1d16" roughness={0.5} />
        </mesh>
      </group>
      <group position={[-78, hill, -58]}>
        <mesh position={[0, 9, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.26, 18, 6]} />
          <meshStandardMaterial {...steel} />
        </mesh>
        <mesh position={[0, 16.4, 0]}>
          <boxGeometry args={[4.4, 0.1, 0.1]} />
          <meshStandardMaterial {...steel} />
        </mesh>
        <mesh position={[0, 14.2, 0]}>
          <boxGeometry args={[2.4, 0.08, 0.08]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      </group>
    </group>
  );
}

const TOWN: { url: string; x: number; z: number; rot: number; scale: number; y?: number; shadow?: boolean }[] = [
  { url: "/town/block.glb", x: -96, z: 18, rot: 0.4, scale: 0.62 },
  { url: "/town/shop.glb", x: 68, z: 108, rot: -0.5, scale: 4.2 },
  { url: "/town/jeep.glb", x: 58, z: 22, rot: 1.2, scale: 0.85 },
];

function TownProp({
  url,
  x,
  z,
  rot,
  scale,
  y,
  shadow = true,
}: {
  url: string;
  x: number;
  z: number;
  rot: number;
  scale: number;
  y?: number;
  shadow?: boolean;
}) {
  const gltf = useGLTF(url);
  const obj = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    if (Number.isFinite(box.min.x)) {
      clone.position.x -= (box.min.x + box.max.x) * 0.5;
      clone.position.z -= (box.min.z + box.max.z) * 0.5;
      clone.position.y -= box.min.y;
    }
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    });
    return clone;
  }, [gltf, shadow]);
  const ground = y ?? islandHeight(x, z);
  return (
    <group position={[x, ground, z]} rotation={[0, rot, 0]} scale={scale}>
      <primitive object={obj} />
    </group>
  );
}

function TownDressing() {
  return (
    <Suspense fallback={null}>
      {TOWN.map((item, i) => (
        <TownProp key={`${item.url}-${i}`} {...item} />
      ))}
    </Suspense>
  );
}

function IslandFence() {
  const geom = useMemo(() => {
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    const addBox = (
      cx: number,
      cy: number,
      cz: number,
      hx: number,
      hy: number,
      hz: number,
      yaw: number,
    ) => {
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      const corners: [number, number, number][] = [
        [-hx, -hy, -hz],
        [hx, -hy, -hz],
        [hx, hy, -hz],
        [-hx, hy, -hz],
        [-hx, -hy, hz],
        [hx, -hy, hz],
        [hx, hy, hz],
        [-hx, hy, hz],
      ].map(([x, y, z]) => [cx + x * c - z * s, cy + y, cz + x * s + z * c]);
      const faces = [
        [0, 1, 2, 3],
        [5, 4, 7, 6],
        [4, 0, 3, 7],
        [1, 5, 6, 2],
        [3, 2, 6, 7],
        [4, 5, 1, 0],
      ];
      const faceN: [number, number, number][] = [
        [0, 0, -1],
        [0, 0, 1],
        [-1, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
      ];
      for (let f = 0; f < 6; f++) {
        const base = positions.length / 3;
        const [nx, ny, nz] = faceN[f];
        for (const idx of faces[f]) {
          const p = corners[idx];
          positions.push(p[0], p[1], p[2]);
          normals.push(nx * c - nz * s, ny, nx * s + nz * c);
        }
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    };
    const turn = (a: number, b: number) => {
      let d = a - b;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return Math.abs(d);
    };
    const count = 120;
    const ring: ({ x: number; z: number; y: number } | null)[] = [];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      if (turn(ang, Math.PI / 2) < 0.22 || turn(ang, 0) < 0.2) {
        ring.push(null);
        continue;
      }
      const [x, z] = pointOnCoast(ang, 0.9);
      ring.push({ x, z, y: islandHeight(x, z) });
    }
    for (let i = 0; i < count; i++) {
      const a = ring[i];
      if (!a) continue;
      addBox(a.x, a.y + 0.85, a.z, 0.07, 0.85, 0.07, 0);
      const b = ring[(i + 1) % count];
      if (!b) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.2 || len > 16) continue;
      const yaw = Math.atan2(dz, dx);
      const mx = (a.x + b.x) * 0.5;
      const mz = (a.z + b.z) * 0.5;
      const my = (a.y + b.y) * 0.5;
      addBox(mx, my + 0.45, mz, len * 0.5, 0.03, 0.03, yaw);
      addBox(mx, my + 0.9, mz, len * 0.5, 0.035, 0.035, yaw);
      addBox(mx, my + 1.28, mz, len * 0.5, 0.03, 0.03, yaw);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    g.setIndex(indices);
    return g;
  }, []);
  return (
    <mesh
      geometry={geom}
      name="Mesh_Walls_Fence"
      userData={{ path: "Mesh_Walls_Fence" }}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial color="#c5c9cc" metalness={0.7} roughness={0.34} />
    </mesh>
  );
}

export function CompoundCanvas({
  mode,
  preset,
  wireframe,
  refOpacity,
  isolate,
  damage,
  doorOpen,
  layers,
}: SceneProps) {
  const p = PRESETS[preset];
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
      style={{ touchAction: "none" }}
      onCreated={({ gl, scene, camera }) => {
        gl.setClearColor(HORIZON, 1);
        scene.fog = new THREE.Fog(HORIZON, 1600, 4600);
        camera.position.set(p.position[0], p.position[1], p.position[2]);
        camera.lookAt(p.target[0], p.target[1], p.target[2]);
        (window as unknown as { __cam?: THREE.Camera }).__cam = camera;
      }}
    >
      <PerspectiveCamera makeDefault fov={52} near={0.2} far={6000} position={p.position} />
      <SunsetSky />
      <SuppliedOcean />
      <Lights />
      <LibraryDressing />
      <Landmarks />
      <TownDressing />
      <IslandFence />
      <CompoundMesh
        wireframe={wireframe}
        isolate={isolate}
        damage={damage}
        doorOpen={doorOpen}
        layers={layers}
      />
      <ReferenceDecal opacity={refOpacity} />
      <OrbitRig preset={preset} mode={mode} />
      <WalkRig enabled={mode === "walk"} />
    </Canvas>
  );
}
