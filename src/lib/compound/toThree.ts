import * as THREE from "three";
import { MATERIALS, albedoTint, ormFactors, type MatId } from "./materials";
import type { NodeXform, SceneBuild } from "./geom";

const STOCHASTIC = /* glsl */ `
vec2 pbrHash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
vec4 pbrNoTile(sampler2D samp, vec2 uv) {
  vec2 iuv = floor(uv);
  vec2 fuv = fract(uv);
  vec2 ofa = pbrHash2(iuv);
  vec2 ofb = pbrHash2(iuv + vec2(1.0, 0.0));
  vec2 ofc = pbrHash2(iuv + vec2(0.0, 1.0));
  vec2 ofd = pbrHash2(iuv + vec2(1.0, 1.0));
  vec2 b = smoothstep(0.35, 0.65, fuv);
  vec4 ca = texture2D(samp, uv + ofa);
  vec4 cb = texture2D(samp, uv + ofb);
  vec4 cc = texture2D(samp, uv + ofc);
  vec4 cd = texture2D(samp, uv + ofd);
  return mix(mix(ca, cb, b.x), mix(cc, cd, b.x), b.y);
}
vec3 pbrNoTileN(sampler2D samp, vec2 uv) {
  vec2 iuv = floor(uv);
  vec2 fuv = fract(uv);
  vec2 ofa = pbrHash2(iuv);
  vec2 ofb = pbrHash2(iuv + vec2(1.0, 0.0));
  vec2 ofc = pbrHash2(iuv + vec2(0.0, 1.0));
  vec2 ofd = pbrHash2(iuv + vec2(1.0, 1.0));
  vec2 b = smoothstep(0.35, 0.65, fuv);
  vec3 na = texture2D(samp, uv + ofa).xyz * 2.0 - 1.0;
  vec3 nb = texture2D(samp, uv + ofb).xyz * 2.0 - 1.0;
  vec3 nc = texture2D(samp, uv + ofc).xyz * 2.0 - 1.0;
  vec3 nd = texture2D(samp, uv + ofd).xyz * 2.0 - 1.0;
  vec3 n = normalize(mix(mix(na, nb, b.x), mix(nc, nd, b.x), b.y));
  return n * 0.5 + 0.5;
}
`;

function enableStochastic(mat: THREE.MeshStandardMaterial) {
  mat.customProgramCacheKey = () => "pbr-notile";
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>\n${STOCHASTIC}`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "vec4 sampledDiffuseColor = texture2D( map, vMapUv );",
      "vec4 sampledDiffuseColor = pbrNoTile( map, vMapUv );",
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );",
      "vec4 texelRoughness = pbrNoTile( roughnessMap, vRoughnessMapUv );",
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );",
      "vec4 texelMetalness = pbrNoTile( metalnessMap, vMetalnessMapUv );",
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;",
      "float ambientOcclusion = ( pbrNoTile( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;",
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;",
      "vec3 mapN = pbrNoTileN( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;",
    );
  };
}

function enableWind(mat: THREE.MeshStandardMaterial, amp: number, mode: "height" | "ground" | "ripple" = "height") {
  mat.userData.windAmp = amp;
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => `${prevKey ? prevKey() : "std"}-wind-${mode}`;
  const displace =
    mode === "ripple"
      ? `transformed.y += sin(uTime * 2.2 + position.x * 1.7 + position.z * 1.4) * uAmp;`
      : mode === "ground"
        ? `float gust = sin(uTime * 1.2 + position.x * 0.45) + sin(uTime * 2.1 + position.z * 0.5);
           transformed.x += gust * uAmp;
           transformed.z += gust * 0.45 * uAmp;`
        : `float windH = clamp(transformed.y / 7.5, 0.0, 1.0);
           float windFlex = windH * windH;
           float gust = sin(uTime * 1.35 + position.x * 0.15) + sin(uTime * 2.55 + position.z * 0.19);
           transformed.x += gust * uAmp * windFlex;
           transformed.z += gust * 0.62 * uAmp * windFlex;`;
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.call(mat, shader, renderer);
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uAmp = { value: amp };
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
       uniform float uTime;
       uniform float uAmp;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       ${displace}`,
    );
    mat.userData.windShader = shader;
  };
  mat.onBeforeRender = () => {
    const shader = mat.userData.windShader as { uniforms: { uTime: { value: number } } } | undefined;
    if (shader) shader.uniforms.uTime.value = performance.now() * 0.001;
  };
}

export function makeMaterials(): Record<MatId, THREE.MeshStandardMaterial> {
  const out = {} as Record<MatId, THREE.MeshStandardMaterial>;
  for (const [id, def] of Object.entries(MATERIALS) as [MatId, (typeof MATERIALS)[MatId]][]) {
    const mat = new THREE.MeshStandardMaterial({
      name: def.name,
      color: new THREE.Color(def.baseColor[0], def.baseColor[1], def.baseColor[2]),
      metalness: def.metallic,
      roughness: def.roughness,
      side: def.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
      transparent: def.baseColor[3] < 0.99 || id === "surface_wear",
      opacity: def.baseColor[3],
      vertexColors: true,
    });
    if (id === "surface_wear") {
      mat.depthWrite = false;
      mat.polygonOffset = true;
      mat.polygonOffsetFactor = -2;
      mat.polygonOffsetUnits = -2;
    }
    if (id === "foliage") {
      mat.alphaTest = 0.35;
      mat.transparent = false;
      mat.depthWrite = true;
      mat.side = THREE.DoubleSide;
    }
    if (id === "puddle") {
      mat.transparent = true;
      mat.depthWrite = false;
      mat.roughness = 0.06;
      mat.metalness = 0.02;
    }
    if (id === "foliage" || id === "bark") {
      enableWind(mat, id === "foliage" ? 0.62 : 0.14, "height");
    }
    if (id === "dirt_blow") enableWind(mat, 0.035, "ground");
    if (id === "puddle") enableWind(mat, 0.012, "ripple");
    if (id === "water") {
      mat.roughness = 0.16;
      mat.metalness = 0.12;
      enableWind(mat, 0.07, "ripple");
    }
    out[id] = mat;
  }
  return out;
}

function prep(tex: THREE.Texture, srgb: boolean, repeat: number, clamp: boolean) {
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
  tex.wrapS = tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.flipY = false;
  tex.anisotropy = 8;
}

/** Load embedded-equivalent PBR maps. Resolves when the first paint of every map has arrived. */
export function attachPbr(mats: Record<MatId, THREE.MeshStandardMaterial>): () => void {
  const loader = new THREE.TextureLoader();
  const loaded: THREE.Texture[] = [];
  const cache = new Map<string, THREE.Texture>();

  const take = (file: string, srgb: boolean, repeat: number, clamp: boolean) => {
    const key = `${file}|${repeat}|${clamp ? 1 : 0}|${srgb ? 1 : 0}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const tex = loader.load(`/textures/pbr/${file}`);
    prep(tex, srgb, repeat, clamp);
    cache.set(key, tex);
    loaded.push(tex);
    return tex;
  };

  for (const [id, def] of Object.entries(MATERIALS) as [MatId, (typeof MATERIALS)[MatId]][]) {
    if (!def.maps) continue;
    const mat = mats[id];
    const repeat = 1 / def.maps.tileMeters;
    const clamp = id === "surface_wear";
    const tint = albedoTint(def);
    const orm = ormFactors(def);
    mat.map = take(def.maps.albedo, true, repeat, clamp);
    mat.normalMap = take(def.maps.normal, false, repeat, clamp);
    mat.normalScale.set(def.maps.normalScale ?? 1, def.maps.normalScale ?? 1);
    const arm = take(def.maps.orm, false, repeat, clamp);
    mat.roughnessMap = arm;
    mat.metalnessMap = arm;
    mat.aoMap = arm;
    mat.aoMapIntensity = 1;
    mat.color.setRGB(tint[0], tint[1], tint[2]);
    mat.metalness = orm.metallic;
    mat.roughness = orm.roughness;
    mat.needsUpdate = true;
  }

  return () => {
    for (const tex of loaded) tex.dispose();
  };
}

function applyXform(g: THREE.Group, xf?: NodeXform) {
  if (!xf) return;
  if (xf.translation) g.position.set(xf.translation[0], xf.translation[1], xf.translation[2]);
  if (xf.rotation) g.quaternion.set(xf.rotation[0], xf.rotation[1], xf.rotation[2], xf.rotation[3]);
  if (xf.extras) Object.assign(g.userData, xf.extras);
}

export function partsToGroup(
  scene: SceneBuild,
  mats: Record<MatId, THREE.MeshStandardMaterial>,
): THREE.Group {
  const root = new THREE.Group();
  root.name = "Environment";
  const { parts, xforms } = scene;

  const byNode = new Map<string, typeof parts>();
  for (const p of parts) {
    const list = byNode.get(p.node) ?? [];
    list.push(p);
    byNode.set(p.node, list);
  }

  const folders = new Map<string, THREE.Group>();
  folders.set("", root);

  function folder(path: string): THREE.Group {
    const hit = folders.get(path);
    if (hit) return hit;
    if (!path) return root;
    const segs = path.split("/");
    const parentPath = segs.slice(0, -1).join("/");
    const parent = folder(parentPath);
    const g = new THREE.Group();
    g.name = segs[segs.length - 1] ?? path;
    applyXform(g, xforms.get(path));
    g.userData.path = path;
    parent.add(g);
    folders.set(path, g);
    return g;
  }

  const leafs = [...byNode.keys()].sort();
  for (const path of leafs) {
    const nodeParts = byNode.get(path)!;
    const segs = path.split("/");
    const parent = folder(segs.slice(0, -1).join("/"));
    const g = new THREE.Group();
    g.name = segs[segs.length - 1] ?? path;
    applyXform(g, xforms.get(path));
    g.userData.path = path;
    for (const part of nodeParts) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(part.positions, 3));
      geo.setAttribute("normal", new THREE.BufferAttribute(part.normals, 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(part.uvs, 2));
      geo.setAttribute("uv2", new THREE.BufferAttribute(part.uvs, 2));
      geo.setAttribute("tangent", new THREE.BufferAttribute(part.tangents, 4));
      geo.setAttribute("color", new THREE.BufferAttribute(part.colors, 3));
      geo.setIndex(new THREE.BufferAttribute(part.indices, 1));
      const mesh = new THREE.Mesh(geo, mats[part.material]);
      mesh.name = `${g.name}_${part.material}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.matId = part.material;
      mesh.userData.path = path;
      g.add(mesh);
    }
    parent.add(g);
    folders.set(path, g);
  }

  for (const path of xforms.keys()) {
    if (!folders.has(path)) folder(path);
  }

  return root;
}

export function disposeGroup(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
  });
}

export function layerOf(path: string): string {
  if (path.startsWith("Mesh_Ground")) return "ground";
  if (path.startsWith("Mesh_Walls_Outer")) return "outer";
  if (path.startsWith("Mesh_Walls_Inner")) return "inner";
  if (path.startsWith("Mesh_Roofs")) return "roofs";
  if (path.startsWith("Mesh_Floors")) return "floors";
  if (path.startsWith("Mesh_Windows")) return "windows";
  if (path.startsWith("Doors")) return "doors";
  if (path.startsWith("Vehicles")) return "vehicles";
  if (path.startsWith("Destructibles")) return "destructibles";
  if (path.startsWith("Neighbors")) return "neighbors";
  if (path.startsWith("Gameplay") || path.startsWith("Props")) return "props";
  return "other";
}

export function damageOf(path: string): "normal" | "damaged" | "destroyed" | "always" {
  if (/Vehicle_Destroyed|_Destroyed|_Fallen|Crate_Debris/.test(path)) return "destroyed";
  if (/Vehicle_Damaged|_Damaged|Crate_Broken/.test(path)) return "damaged";
  if (/Vehicle_Normal|_Normal|_Intact/.test(path)) return "normal";
  return "always";
}
