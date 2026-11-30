import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls, PerspectiveCamera, useGLTF, useTexture } from "@react-three/drei";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import * as THREE from "three";
import { buildCompound } from "@/lib/compound/build";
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
  sky: SkyMood;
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
      mesh.visible = layerOn && dmgOn && (isolate === "all" || id === isolate);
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

const SUN_DIR = new THREE.Vector3(0.92, 0.11, -0.18).normalize();
const HORIZON = new THREE.Color("#fc9e56");

function Lights() {
  const dir = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    const light = dir.current;
    if (!light) return;
    const cam = light.shadow.camera as THREE.OrthographicCamera;
    cam.left = -90;
    cam.right = 90;
    cam.top = 80;
    cam.bottom = -80;
    cam.near = 1;
    cam.far = 280;
    cam.updateProjectionMatrix();
  }, []);
  return (
    <>
      <hemisphereLight args={["#ffd2a2", "#3d6e78", 0.38]} />
      <ambientLight intensity={0.18} color="#ffc49a" />
      <directionalLight
        ref={dir}
        position={[SUN_DIR.x * 480, SUN_DIR.y * 480, SUN_DIR.z * 480]}
        intensity={2.6}
        color="#ffb15a"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.00035}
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
          uHdr: { value: new THREE.Texture() },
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
            vec3 top = vec3(0.20, 0.38, 0.72);
            vec3 mid = vec3(0.55, 0.62, 0.82);
            vec3 horizon = vec3(0.99, 0.62, 0.34);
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
              float photo = smoothstep(0.07, 0.2, dir.y);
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

const LIBRARY_PROPS: { url: string; pos: [number, number, number]; rot: number; scale: number; tall?: number }[] = [
  { url: "/props/mountainside.gltf", pos: [-150, -0.3, 96], rot: 0.7, scale: 3.4 },
  { url: "/props/rockface.gltf", pos: [198, -0.4, -36], rot: 1.2, scale: 5.5 },
  { url: "/props/boulder.gltf", pos: [156, -0.45, 128], rot: 0.4, scale: 8 },
  { url: "/props/boulder.gltf", pos: [-162, -0.45, 118], rot: 1.1, scale: 7 },
  { url: "/props/boulder.gltf", pos: [172, -0.4, -112], rot: 0.2, scale: 6.5 },
  { url: "/props/boulder.gltf", pos: [-158, -0.4, -96], rot: 2.1, scale: 7.5 },
  { url: "/props/boulder.gltf", pos: [48, -0.35, 198], rot: 0.8, scale: 6 },
  { url: "/props/rock09.gltf", pos: [188, -0.35, 48], rot: 0.5, scale: 28, tall: 2.2 },
  { url: "/props/rock09.gltf", pos: [-186, -0.35, 8], rot: 1.4, scale: 32, tall: 2.4 },
  { url: "/props/rock09.gltf", pos: [88, -0.35, -186], rot: 0.9, scale: 26, tall: 2.1 },
  { url: "/props/quiver.gltf", pos: [-96, 0, 58], rot: 0.6, scale: 3.6 },
  { url: "/props/quiver.gltf", pos: [78, 0, -88], rot: 1.8, scale: 3.2 },
  { url: "/props/quiver.gltf", pos: [-36, 0, -102], rot: 2.4, scale: 3.8 },
  { url: "/props/pachira.gltf", pos: [58, 0, 102], rot: 0.3, scale: 3.4 },
  { url: "/props/pachira.gltf", pos: [-124, 0, -16], rot: 1.5, scale: 3.1 },
];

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
  const obj = useMemo(() => gltf.scene.clone(true), [gltf]);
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
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
      style={{ touchAction: "none" }}
      onCreated={({ gl, scene, camera }) => {
        gl.setClearColor(HORIZON, 1);
        scene.fog = new THREE.Fog(HORIZON, 700, 2300);
        camera.position.set(p.position[0], p.position[1], p.position[2]);
        camera.lookAt(p.target[0], p.target[1], p.target[2]);
        (window as unknown as { __cam?: THREE.Camera }).__cam = camera;
      }}
    >
      <PerspectiveCamera makeDefault fov={52} near={0.2} far={6000} position={p.position} />
      <SunsetSky />
      <Ocean />
      <Lights />
      <LibraryDressing />
      <CompoundMesh
        wireframe={wireframe}
        isolate={isolate}
        damage={damage}
        doorOpen={doorOpen}
        layers={layers}
      />
      <ReferenceDecal opacity={refOpacity} />
      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.28}
        scale={120}
        blur={2.4}
        far={18}
        color="#3a2e22"
      />
      <OrbitRig preset={preset} mode={mode} />
      <WalkRig enabled={mode === "walk"} />
    </Canvas>
  );
}
