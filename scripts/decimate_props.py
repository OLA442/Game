#!/usr/bin/env python3
"""Cluster-decimate the supplied props to a mobile triangle budget and write glTF."""
import json
import struct
from pathlib import Path

import numpy as np

OUT = Path("/workspace/phoenix/assets/library/props")
SRC = Path("/tmp/px-assets")


def load_glb_or_gltf(path: Path):
    path = Path(path)
    if path.suffix == ".glb":
        data = path.read_bytes()
        off = 12
        doc = blob = None
        while off + 8 <= len(data):
            ln, typ = struct.unpack_from("<II", data, off)
            off += 8
            chunk = data[off : off + ln]
            off += ln
            if typ == 0x4E4F534A:
                doc = json.loads(chunk)
            elif typ == 0x004E4942:
                blob = chunk
        return doc, blob
    doc = json.loads(path.read_text())
    blob = None
    return doc, blob


def buffer_view_bytes(doc, blob, view_index, external_dir):
    view = doc["bufferViews"][view_index]
    buf = doc["buffers"][view["buffer"]]
    if blob is not None and "uri" not in buf:
        base = blob
    else:
        uri = buf.get("uri", "")
        base = (external_dir / uri).read_bytes()
    start = view.get("byteOffset", 0)
    return base[start : start + view["byteLength"]]


def accessor_array(doc, blob, acc_index, external_dir, count_override=None):
    acc = doc["accessors"][acc_index]
    view = doc["bufferViews"][acc["bufferView"]]
    raw = buffer_view_bytes(doc, blob, acc["bufferView"], external_dir)
    comp = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}[acc["componentType"]]
    ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
    stride = view.get("byteStride", np.dtype(comp).itemsize * ncomp)
    start = acc.get("byteOffset", 0)
    count = acc["count"]
    out = np.empty((count, ncomp), np.float32)
    size = np.dtype(comp).itemsize * ncomp
    for i in range(count):
        chunk = raw[start + i * stride : start + i * stride + size]
        vals = struct.unpack("<" + comp * ncomp, chunk)
        out[i] = vals
    return out


def primitives(path: Path):
    doc, blob = load_glb_or_gltf(path)
    directory = path.parent
    prims = []
    for mesh in doc["meshes"]:
        for prim in mesh["primitives"]:
            pos = accessor_array(doc, blob, prim["attributes"]["POSITION"], directory)
            idx = None
            if "indices" in prim:
                idx = accessor_array(doc, blob, prim["indices"], directory).astype(np.int64).reshape(-1)
            else:
                idx = np.arange(len(pos), dtype=np.int64)
            uv = None
            if "TEXCOORD_0" in prim["attributes"]:
                uv = accessor_array(doc, blob, prim["attributes"]["TEXCOORD_0"], directory)
            prims.append({"pos": pos, "idx": idx, "uv": uv, "mat": prim.get("material", 0)})
    return prims


def cluster(pos, idx, uv, cell):
    keys = np.round(pos / cell).astype(np.int32)
    # pack key
    mins = keys.min(axis=0)
    span = keys.max(axis=0) - mins + 1
    packed = (
        (keys[:, 0] - mins[0]).astype(np.int64) * int(span[1]) * int(span[2])
        + (keys[:, 1] - mins[1]).astype(np.int64) * int(span[2])
        + (keys[:, 2] - mins[2]).astype(np.int64)
    )
    uniq, inv = np.unique(packed, return_inverse=True)
    n = len(uniq)
    new_pos = np.zeros((n, 3), np.float32)
    new_uv = np.zeros((n, 2), np.float32) if uv is not None else None
    counts = np.zeros(n, np.float32)
    np.add.at(new_pos, inv, pos)
    counts += np.bincount(inv).astype(np.float32)
    new_pos /= counts[:, None]
    if new_uv is not None:
        np.add.at(new_uv, inv, uv)
        new_uv /= counts[:, None]
    tri = idx.reshape(-1, 3)
    mapped = inv[tri]
    keep = (mapped[:, 0] != mapped[:, 1]) & (mapped[:, 1] != mapped[:, 2]) & (mapped[:, 0] != mapped[:, 2])
    mapped = mapped[keep]
    return new_pos, mapped.reshape(-1), new_uv


def decimate(pos, idx, uv, target):
    extent = float(np.linalg.norm(pos.max(0) - pos.min(0))) or 1.0
    lo, hi = extent / 4000.0, extent / 4.0
    best = None
    for _ in range(18):
        mid = (lo + hi) * 0.5
        p, i, u = cluster(pos, idx, uv, mid)
        tris = len(i) // 3
        if tris > target:
            lo = mid
        else:
            hi = mid
            best = (p, i, u, tris)
    if best is None:
        p, i, u = cluster(pos, idx, uv, hi)
        best = (p, i, u, len(i) // 3)
    return best


def normals(pos, idx):
    n = np.zeros_like(pos)
    tri = idx.reshape(-1, 3)
    a = pos[tri[:, 0]]
    b = pos[tri[:, 1]]
    c = pos[tri[:, 2]]
    fn = np.cross(b - a, c - a)
    np.add.at(n, tri[:, 0], fn)
    np.add.at(n, tri[:, 1], fn)
    np.add.at(n, tri[:, 2], fn)
    ln = np.linalg.norm(n, axis=1)
    ln[ln < 1e-8] = 1.0
    return (n / ln[:, None]).astype(np.float32)


def write_gltf(path: Path, prims, texture_name: str | None):
    """prims: list of (pos, idx, uv, nrm). One material, optional shared diffuse."""
    path.parent.mkdir(parents=True, exist_ok=True)
    blob = bytearray()
    views = []
    accessors = []

    def pad():
        while len(blob) % 4:
            blob.append(0)

    def add(arr, ctype, typ, target):
        pad()
        off = len(blob)
        raw = arr.astype({5123: np.uint16, 5125: np.uint32, 5126: np.float32}[ctype]).tobytes()
        blob.extend(raw)
        views.append({"buffer": 0, "byteOffset": off, "byteLength": len(raw), "target": target})
        acc = {
            "bufferView": len(views) - 1,
            "componentType": ctype,
            "count": int(arr.shape[0]),
            "type": typ,
        }
        if typ != "SCALAR":
            acc["min"] = arr.min(0).astype(float).tolist()
            acc["max"] = arr.max(0).astype(float).tolist()
        accessors.append(acc)
        return len(accessors) - 1

    primitives = []
    for pos, idx, uv, nrm in prims:
        use32 = len(pos) > 65535
        ipos = add(pos, 5126, "VEC3", 34962)
        inrm = add(nrm, 5126, "VEC3", 34962)
        iuv = add(uv if uv is not None else np.zeros((len(pos), 2), np.float32), 5126, "VEC2", 34962)
        iidx = add(idx.reshape(-1, 1), 5125 if use32 else 5123, "SCALAR", 34963)
        primitives.append(
            {
                "attributes": {"POSITION": ipos, "NORMAL": inrm, "TEXCOORD_0": iuv},
                "indices": iidx,
                "material": 0,
            }
        )
    images = []
    textures = []
    if texture_name:
        images.append({"uri": texture_name})
        textures.append({"source": 0})
    mat = {
        "name": "prop",
        "pbrMetallicRoughness": {
            "baseColorFactor": [1, 1, 1, 1],
            "metallicFactor": 0.0,
            "roughnessFactor": 0.86,
        },
        "doubleSided": True,
    }
    if texture_name:
        mat["pbrMetallicRoughness"]["baseColorTexture"] = {"index": 0}
    doc = {
        "asset": {"version": "2.0", "generator": "phoenix-decimate"},
        "buffers": [{"uri": path.stem + ".bin", "byteLength": len(blob)}],
        "bufferViews": views,
        "accessors": accessors,
        "meshes": [{"name": path.stem, "primitives": primitives}],
        "nodes": [{"name": path.stem, "mesh": 0}],
        "scenes": [{"nodes": [0]}],
        "scene": 0,
        "materials": [mat],
    }
    if images:
        doc["images"] = images
        doc["textures"] = textures
        doc["samplers"] = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}]
    path.write_text(json.dumps(doc))
    (path.parent / (path.stem + ".bin")).write_bytes(blob)


JOBS = [
    ("boulder_01_1k.gltf/boulder_01_1k.gltf", "boulder", 280, "boulder_01_diff_1k.jpg"),
    ("rock_09_1k.gltf/rock_09_1k.gltf", "rock09", 240, "rock_09_diff_1k.jpg"),
    ("rock_face_02_1k.gltf/rock_face_02_1k.gltf", "rockface", 360, "rock_face_02_diff_1k.jpg"),
    ("mountainside_1k.gltf/mountainside_1k.gltf", "mountainside", 700, "mountainside_diff_1k.jpg"),
    ("quiver_tree_01_1k.gltf/quiver_tree_01_1k.gltf", "quiver", 480, "quiver_tree_01_leaf_diff_1k.jpg"),
    ("pachira_aquatica_01_1k.gltf/pachira_aquatica_01_1k.gltf", "pachira", 420, "pachira_aquatica_01_leaves_diff_1k.jpg"),
]


def main():
    import shutil

    OUT.mkdir(parents=True, exist_ok=True)
    for rel, name, target, tex in JOBS:
        src = SRC / rel
        prims_in = primitives(src)
        # Merge primitives. These props are one visual object.
        pos = np.concatenate([p["pos"] for p in prims_in], axis=0)
        uv_parts = []
        offset = 0
        idx_parts = []
        for p in prims_in:
            if p["uv"] is None:
                uv_parts.append(np.zeros((len(p["pos"]), 2), np.float32))
            else:
                uv_parts.append(p["uv"])
            idx_parts.append(p["idx"] + offset)
            offset += len(p["pos"])
        uv = np.concatenate(uv_parts, axis=0)
        idx = np.concatenate(idx_parts)
        before = len(idx) // 3
        p, i, u, tris = decimate(pos, idx, uv, target)
        n = normals(p, i)
        # Center on the ground: drop so min y is 0, center xz.
        p = p - np.array([p[:, 0].mean(), p[:, 1].min(), p[:, 2].mean()], np.float32)
        tex_src = src.parent / "textures" / tex
        shutil.copy(tex_src, OUT / tex)
        write_gltf(OUT / f"{name}.gltf", [(p, i.astype(np.uint32), u, n)], tex)
        size = np.linalg.norm(p.max(0) - p.min(0))
        dims = p.max(0) - p.min(0)
        print(f"{name}: {before} -> {tris} tris  size {dims[0]:.2f} x {dims[1]:.2f} x {dims[2]:.2f} m")


if __name__ == "__main__":
    main()
