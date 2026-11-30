import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { buildCompound } from "./build";
import { encodeGlb, meshStats, listNodes, type ImageBlobs } from "./encodeGlb";
import { textureFiles } from "./materials";
import { GLB_NAME } from "./legend";

export { GLB_NAME };

function readImages(): ImageBlobs {
  const images: ImageBlobs = new Map();
  for (const file of textureFiles()) {
    images.set(file, new Uint8Array(readFileSync(`public/textures/pbr/${file}`)));
  }
  return images;
}

export function writeGlb(outPath: string) {
  const scene = buildCompound();
  const stats = meshStats(scene);
  const buf = encodeGlb(scene, readImages());
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, Buffer.from(buf));
  const nodes = listNodes(scene);
  return { ...stats, bytes: buf.byteLength, path: outPath, nodeList: nodes };
}

export function writeDeliverables(publicDir = "public") {
  const primary = `${publicDir}/${GLB_NAME}`;
  const result = writeGlb(primary);
  copyFileSync(primary, `${publicDir}/compound-sketch.glb`);
  mkdirSync(`${publicDir}/godot`, { recursive: true });
  copyFileSync(primary, `${publicDir}/godot/${GLB_NAME}`);
  return result;
}
