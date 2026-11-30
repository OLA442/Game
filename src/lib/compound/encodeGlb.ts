import { MATERIALS, MAT_IDS, albedoTint, ormFactors, textureFiles, type MatId } from "./materials";
import type { BuiltPart, SceneBuild } from "./geom";

const MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

function pad4(n: number) {
  return (4 - (n % 4)) % 4;
}

function align(n: number, a = 4) {
  return Math.ceil(n / a) * a;
}

type Accessor = {
  bufferView: number;
  componentType: number;
  count: number;
  type: string;
  min?: number[];
  max?: number[];
};

const ROOT = "Environment";

export type ImageBlobs = Map<string, Uint8Array>;

const imageCache: { current: ImageBlobs | null } = { current: null };

export async function loadPbrImages(): Promise<ImageBlobs> {
  if (imageCache.current) return imageCache.current;
  const out: ImageBlobs = new Map();
  await Promise.all(
    textureFiles().map(async (file) => {
      const res = await fetch(`/textures/pbr/${file}`);
      if (!res.ok) throw new Error(`Missing PBR texture ${file}`);
      out.set(file, new Uint8Array(await res.arrayBuffer()));
    }),
  );
  imageCache.current = out;
  return out;
}

export function encodeGlb(scene: SceneBuild, images?: ImageBlobs): ArrayBuffer {
  const { parts, xforms, animations } = scene;
  const json: Record<string, unknown> = {
    asset: {
      version: "2.0",
      generator: "Compound Yard — Godot 4 FPS greybox",
      extras: {
        uvUnits: "meters",
        uvScale: 1,
        upAxis: "Y",
        north: "-Z",
        east: "+X",
        targetEngine: "Godot 4",
        noVegetation: true,
        doorPivots: "Each door/gate origin is the hinge. Rotate local Y to open.",
        vehicleHealth: "100. Switch Vehicle_Normal / Vehicle_Damaged / Vehicle_Destroyed.",
        notes:
          "PBR albedo, normal and ORM are embedded. 1 UV unit = 1 meter; KHR_texture_transform sets the tile. Vertex colours are unique grime, not a tiled image. anti_tile.gdshader hash-blends repeats in Godot.",
      },
    },
    scene: 0,
    scenes: [{ name: "Environment", nodes: [0] }],
    nodes: [] as unknown[],
    meshes: [] as unknown[],
    materials: [] as unknown[],
    accessors: [] as Accessor[],
    bufferViews: [] as unknown[],
    buffers: [{ byteLength: 0 }],
    textures: [] as unknown[],
    images: [] as unknown[],
    samplers: [
      {
        magFilter: 9729,
        minFilter: 9987,
        wrapS: 10497,
        wrapT: 10497,
      },
    ],
  };

  const texIndex = new Map<string, number>();
  const extensionsUsed = new Set<string>();

  const matIndex = new Map<MatId, number>();
  MAT_IDS.forEach((id, i) => matIndex.set(id, i));

  const grouped = new Map<string, BuiltPart[]>();
  for (const p of parts) {
    const list = grouped.get(p.node) ?? [];
    list.push(p);
    grouped.set(p.node, list);
  }

  const nodeIndex = new Map<string, number>();
  const glNodes = json.nodes as {
    name: string;
    children?: number[];
    mesh?: number;
    translation?: [number, number, number];
    rotation?: [number, number, number, number];
    extras?: Record<string, unknown>;
  }[];

  function applyXform(fullPath: string, idx: number) {
    const rel = fullPath === ROOT ? "" : fullPath.slice(ROOT.length + 1);
    const xf = xforms.get(rel);
    if (!xf) return;
    if (xf.translation) glNodes[idx]!.translation = xf.translation;
    if (xf.rotation) glNodes[idx]!.rotation = xf.rotation;
    if (xf.extras) glNodes[idx]!.extras = xf.extras;
  }

  function ensureNode(path: string): number {
    const existing = nodeIndex.get(path);
    if (existing !== undefined) return existing;
    const segs = path.split("/").filter(Boolean);
    let acc = "";
    let parent = -1;
    for (const seg of segs) {
      acc = acc ? acc + "/" + seg : seg;
      if (!nodeIndex.has(acc)) {
        const idx = glNodes.length;
        nodeIndex.set(acc, idx);
        glNodes.push({ name: seg, children: [] });
        if (parent >= 0) {
          const ch = glNodes[parent]!.children ?? [];
          ch.push(idx);
          glNodes[parent]!.children = ch;
        }
        applyXform(acc, idx);
      }
      parent = nodeIndex.get(acc)!;
    }
    return parent;
  }

  glNodes.push({
    name: ROOT,
    children: [],
    extras: {
      class: "environment",
      uvScaleMeters: 1,
    },
  });
  nodeIndex.set(ROOT, 0);

  const binChunks: Uint8Array[] = [];
  let binOffset = 0;

  function pushView(bytes: Uint8Array, target?: number): number {
    const aligned = align(binOffset, 4);
    if (aligned > binOffset) {
      binChunks.push(new Uint8Array(aligned - binOffset));
      binOffset = aligned;
    }
    const viewIndex = (json.bufferViews as unknown[]).length;
    const view: Record<string, unknown> = {
      buffer: 0,
      byteOffset: binOffset,
      byteLength: bytes.byteLength,
    };
    if (target) view.target = target;
    (json.bufferViews as unknown[]).push(view);
    binChunks.push(bytes);
    binOffset += bytes.byteLength;
    return viewIndex;
  }

  function minMax3(arr: Float32Array): { min: number[]; max: number[] } {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < arr.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const v = arr[i + k]!;
        if (v < min[k]!) min[k] = v;
        if (v > max[k]!) max[k] = v;
      }
    }
    return { min, max };
  }

  function textureInfo(file: string, uvScale: number, extra?: Record<string, unknown>) {
    let index = texIndex.get(file);
    if (index === undefined) {
      const bytes = images?.get(file);
      if (!bytes) return undefined;
      const view = pushView(bytes);
      const imageIndex = (json.images as unknown[]).length;
      (json.images as unknown[]).push({
        mimeType: file.endsWith(".png") ? "image/png" : "image/jpeg",
        bufferView: view,
        name: file,
      });
      index = (json.textures as unknown[]).length;
      (json.textures as unknown[]).push({ sampler: 0, source: imageIndex, name: file });
      texIndex.set(file, index);
    }
    const info: Record<string, unknown> = { index };
    if (extra) Object.assign(info, extra);
    if (Math.abs(uvScale - 1) > 1e-4) {
      extensionsUsed.add("KHR_texture_transform");
      info.extensions = { KHR_texture_transform: { scale: [uvScale, uvScale] } };
    }
    return info;
  }

  const materials = json.materials as Record<string, unknown>[];
  for (const id of MAT_IDS) {
    const m = MATERIALS[id];
    const tint = albedoTint(m);
    const orm = ormFactors(m);
    const def: Record<string, unknown> = {
      name: m.name,
      extras: {
        sketchId: id,
        godotHint: m.hint,
        tileMeters: m.maps?.tileMeters ?? 1,
        stochastic: Boolean(m.maps?.stochastic),
        normalScale: m.maps?.normalScale ?? 1,
      },
      pbrMetallicRoughness: {
        baseColorFactor: tint,
        metallicFactor: orm.metallic,
        roughnessFactor: orm.roughness,
      },
      doubleSided: Boolean(m.doubleSided),
    };
    if (id === "foliage") {
      def.alphaMode = "MASK";
      def.alphaCutoff = 0.35;
    } else if (tint[3] < 0.99 || id === "surface_wear") def.alphaMode = "BLEND";
    if (m.maps && images && images.has(m.maps.albedo)) {
      const uvScale = 1 / m.maps.tileMeters;
      const pbr = def.pbrMetallicRoughness as Record<string, unknown>;
      const albedo = textureInfo(m.maps.albedo, uvScale);
      const normal = textureInfo(m.maps.normal, uvScale, { scale: m.maps.normalScale ?? 1 });
      const arm = textureInfo(m.maps.orm, uvScale);
      if (albedo) pbr.baseColorTexture = albedo;
      if (arm) {
        pbr.metallicRoughnessTexture = arm;
        def.occlusionTexture = textureInfo(m.maps.orm, uvScale);
      }
      if (normal) def.normalTexture = normal;
    }
    materials.push(def);
  }
  if (extensionsUsed.size > 0) json.extensionsUsed = [...extensionsUsed];
  if ((json.images as unknown[]).length === 0) {
    delete json.textures;
    delete json.images;
    delete json.samplers;
  }

  const accessors = json.accessors as Accessor[];
  const meshes = json.meshes as { name: string; primitives: unknown[] }[];

  const paths = [...grouped.keys()].sort();
  for (const path of paths) {
    const nodeParts = grouped.get(path)!;
    const meshIndex = meshes.length;
    const primitives: unknown[] = [];
    for (const part of nodeParts) {
      const pos = new Float32Array(part.positions);
      const nrm = new Float32Array(part.normals);
      const uv = new Float32Array(part.uvs);
      const tan = new Float32Array(part.tangents);
      const col = new Float32Array(part.colors);
      const idx = part.indices;
      const mm = minMax3(pos);
      const posView = pushView(new Uint8Array(pos.buffer, pos.byteOffset, pos.byteLength), 34962);
      const nrmView = pushView(new Uint8Array(nrm.buffer, nrm.byteOffset, nrm.byteLength), 34962);
      const uvView = pushView(new Uint8Array(uv.buffer, uv.byteOffset, uv.byteLength), 34962);
      const tanView = pushView(new Uint8Array(tan.buffer, tan.byteOffset, tan.byteLength), 34962);
      const colView = pushView(new Uint8Array(col.buffer, col.byteOffset, col.byteLength), 34962);
      const idxBytes = new Uint8Array(idx.buffer, idx.byteOffset, idx.byteLength);
      const idxView = pushView(idxBytes, 34963);

      const aPos = accessors.length;
      accessors.push({
        bufferView: posView,
        componentType: 5126,
        count: pos.length / 3,
        type: "VEC3",
        min: mm.min,
        max: mm.max,
      });
      const aNrm = accessors.length;
      accessors.push({
        bufferView: nrmView,
        componentType: 5126,
        count: nrm.length / 3,
        type: "VEC3",
      });
      const aUv = accessors.length;
      accessors.push({
        bufferView: uvView,
        componentType: 5126,
        count: uv.length / 2,
        type: "VEC2",
      });
      const aTan = accessors.length;
      accessors.push({
        bufferView: tanView,
        componentType: 5126,
        count: tan.length / 4,
        type: "VEC4",
      });
      const aCol = accessors.length;
      accessors.push({
        bufferView: colView,
        componentType: 5126,
        count: col.length / 3,
        type: "VEC3",
      });
      const aIdx = accessors.length;
      accessors.push({
        bufferView: idxView,
        componentType: 5125,
        count: idx.length,
        type: "SCALAR",
      });

      primitives.push({
        attributes: {
          POSITION: aPos,
          NORMAL: aNrm,
          TEXCOORD_0: aUv,
          TANGENT: aTan,
          COLOR_0: aCol,
        },
        indices: aIdx,
        material: matIndex.get(part.material),
      });
    }
    meshes.push({ name: path.split("/").pop() ?? path, primitives });
    const ni = ensureNode(ROOT + "/" + path);
    glNodes[ni]!.mesh = meshIndex;
  }

  for (const path of xforms.keys()) {
    ensureNode(ROOT + "/" + path);
  }

  if (animations.length) {
    json.animations = animations.map((anim) => {
      const samplers: unknown[] = [];
      const channels: unknown[] = [];
      for (const ch of anim.channels) {
        const nodeIdx = nodeIndex.get(ROOT + "/" + ch.node);
        if (nodeIdx === undefined) continue;
        const times = new Float32Array(ch.times);
        const tView = pushView(new Uint8Array(times.buffer, times.byteOffset, times.byteLength));
        const tAcc = accessors.length;
        accessors.push({
          bufferView: tView,
          componentType: 5126,
          count: times.length,
          type: "SCALAR",
          min: [times[0]!],
          max: [times[times.length - 1]!],
        });
        const vals = new Float32Array(ch.values);
        const vView = pushView(new Uint8Array(vals.buffer, vals.byteOffset, vals.byteLength));
        const vAcc = accessors.length;
        const comp = ch.path === "rotation" ? 4 : 3;
        accessors.push({
          bufferView: vView,
          componentType: 5126,
          count: vals.length / comp,
          type: ch.path === "rotation" ? "VEC4" : "VEC3",
        });
        const s = samplers.length;
        samplers.push({
          input: tAcc,
          output: vAcc,
          interpolation: ch.interpolation ?? "LINEAR",
        });
        channels.push({ sampler: s, target: { node: nodeIdx, path: ch.path } });
      }
      return { name: anim.name, samplers, channels };
    });
  }

  for (const n of glNodes) {
    if (n.children && n.children.length === 0) delete n.children;
  }

  const binPad = pad4(binOffset);
  const binLength = binOffset + binPad;
  (json.buffers as { byteLength: number }[])[0]!.byteLength = binLength;

  const jsonStr = JSON.stringify(json);
  const jsonBytesRaw = new TextEncoder().encode(jsonStr);
  const jsonPad = pad4(jsonBytesRaw.length);
  const jsonLength = jsonBytesRaw.length + jsonPad;

  const total = 12 + 8 + jsonLength + 8 + binLength;
  const out = new ArrayBuffer(total);
  const view = new DataView(out);
  const u8 = new Uint8Array(out);

  view.setUint32(0, MAGIC, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, jsonLength, true);
  view.setUint32(16, JSON_CHUNK, true);
  u8.set(jsonBytesRaw, 20);
  for (let i = 0; i < jsonPad; i++) u8[20 + jsonBytesRaw.length + i] = 0x20;

  const binHeader = 20 + jsonLength;
  view.setUint32(binHeader, binLength, true);
  view.setUint32(binHeader + 4, BIN_CHUNK, true);
  let o = binHeader + 8;
  for (const chunk of binChunks) {
    u8.set(chunk, o);
    o += chunk.length;
  }
  return out;
}

export function meshStats(scene: SceneBuild) {
  let tris = 0;
  let verts = 0;
  const nodes = new Set<string>();
  const mats = new Set<string>();
  for (const p of scene.parts) {
    tris += p.indices.length / 3;
    verts += p.positions.length / 3;
    nodes.add(p.node);
    mats.add(p.material);
  }
  for (const k of scene.xforms.keys()) nodes.add(k);
  return {
    triangles: tris,
    vertices: verts,
    nodes: nodes.size,
    materials: mats.size,
    animations: scene.animations.length,
    doors: scene.animations[0]?.channels.length ?? 0,
  };
}

export function listNodes(scene: SceneBuild): string[] {
  const s = new Set<string>();
  for (const p of scene.parts) s.add(p.node);
  for (const k of scene.xforms.keys()) s.add(k);
  return [...s].sort();
}
