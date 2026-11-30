import { i as __toESM } from "../_runtime.mjs";
import { A as TextureLoader, C as MeshStandardMaterial, D as SRGBColorSpace, E as RepeatWrapping, N as require_jsx_runtime, O as ShaderMaterial, P as require_react, S as Mesh, T as Raycaster, _ as Group, a as useTexture, b as LinearSRGBColorSpace, c as useThree, d as ClampToEdgeWrapping, f as Color, g as Fog, i as useGLTF, j as Vector3, k as Texture, l as BufferAttribute, n as OrbitControls, o as Canvas, r as PerspectiveCamera, s as useFrame, t as ContactShadows, u as BufferGeometry, w as Quaternion, x as MathUtils } from "../_libs/@react-three/drei+[...].mjs";
import { a as Layers, c as Download, d as Box, i as Map$1, l as ChevronDown, o as Footprints, r as Rotate3d, s as Eye, t as X, u as Camera } from "../_libs/lucide-react.mjs";
import { t as HDRLoader } from "../_libs/three.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-RIjzVFR3.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function keyOf(node, material) {
	return node + "\0" + material;
}
function cross$1(ax, ay, az, bx, by, bz) {
	return [
		ay * bz - az * by,
		az * bx - ax * bz,
		ax * by - ay * bx
	];
}
function norm$1(x, y, z) {
	const l = Math.hypot(x, y, z) || 1;
	return [
		x / l,
		y / l,
		z / l
	];
}
/** Yaw quaternion, glTF xyzw. yaw=0 faces world +X in local +X. */
function quatY(yaw) {
	const h = yaw * .5;
	return [
		0,
		Math.sin(h),
		0,
		Math.cos(h)
	];
}
function hash2$1(ix, iy) {
	let n = ix * 374761393 + iy * 668265263 | 0;
	n = Math.imul(n ^ n >>> 13, 1274126177);
	return ((n ^ n >>> 16) >>> 0) / 4294967295;
}
function noise2(x, y) {
	const x0 = Math.floor(x);
	const y0 = Math.floor(y);
	const fx = x - x0;
	const fy = y - y0;
	const ux = fx * fx * (3 - 2 * fx);
	const uy = fy * fy * (3 - 2 * fy);
	const a = hash2$1(x0, y0);
	const b = hash2$1(x0 + 1, y0);
	const c = hash2$1(x0, y0 + 1);
	const d = hash2$1(x0 + 1, y0 + 1);
	return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x, y) {
	return noise2(x, y) * .58 + noise2(x * 2.13 + 4.2, y * 2.07 + 1.4) * .28 + noise2(x * 4.21 + 8.1, y * 3.97 + 2.2) * .14;
}
var WHITE$1 = /* @__PURE__ */ new Set([
	"window",
	"vehicle_glass",
	"surface_wear",
	"puddle"
]);
function paintColors(material, positions, normals) {
	const n = positions.length / 3;
	const out = new Float32Array(n * 3);
	if (WHITE$1.has(material)) {
		out.fill(1);
		return out;
	}
	const metal = material.startsWith("vehicle_") || material === "metal_gate" || material === "fence_metal" || material === "trim" || material === "water_tank" || material === "sign_face" || material.startsWith("corrugated") || material === "wood" || material === "door_red";
	const ground = material === "sand" || material === "dirt" || material === "grass";
	for (let i = 0; i < n; i++) {
		const x = positions[i * 3];
		const y = positions[i * 3 + 1];
		const z = positions[i * 3 + 2];
		const nx = normals[i * 3];
		const ny = normals[i * 3 + 1];
		const nz = normals[i * 3 + 2];
		const horiz = Math.abs(nx) > Math.abs(nz) ? z : x;
		let shade;
		let warm;
		if (material === "foliage") {
			const n1 = noise2(x * .35, z * .33 + y);
			shade = .9 + .1 * n1;
			warm = n1;
		} else if (ground || Math.abs(ny) > .72) {
			const broad = fbm(x * .038, z * .036);
			const mid = fbm(x * .15 + 3.1, z * .14 + 1.7);
			const grit = noise2(x * .82, z * .77);
			shade = .72 + .28 * broad;
			shade *= .82 + .2 * mid;
			shade *= .93 + .07 * grit;
			if (material === "dirt") shade *= .9 + .06 * noise2(x * .4 + 2, z * 1.3);
			if (material === "grass") shade *= .88 + .16 * noise2(x * .22, z * .25);
			warm = mid;
		} else if (metal) {
			const n1 = fbm(horiz * .35, y * .4);
			const n2 = noise2(horiz * 1.6, y * 2.2);
			shade = .88 + .1 * n1 + .04 * n2;
			warm = n1;
		} else {
			const n1 = fbm(horiz * .11, y * .13);
			const n2 = fbm(horiz * .034 + 12, y * .045);
			shade = .78 + .22 * n1;
			shade *= .88 + .12 * n2;
			const splash = Math.min(1, Math.max(0, y) / 1.15);
			const splashN = noise2(horiz * 1.4, y * 2.4);
			shade *= .52 + .48 * splash + (1 - splash) * .2 * splashN;
			if (y > 2.55) shade = Math.min(1, shade * (1 + .07 * (y - 2.55)));
			warm = n2;
		}
		const r = Math.min(1, shade * (.96 + .06 * warm));
		const g = Math.min(1, shade * (.98 + .02 * (1 - warm)));
		const b = Math.min(1, shade * (.9 + .08 * (1 - warm)));
		out[i * 3] = r;
		out[i * 3 + 1] = g;
		out[i * 3 + 2] = b;
	}
	return out;
}
/** World-space UVs: 1 UV unit = 1 meter. Per-face planar projection. */
var World = class {
	parts = /* @__PURE__ */ new Map();
	xforms = /* @__PURE__ */ new Map();
	doorAnims = [];
	part(node, material) {
		const k = keyOf(node, material);
		let p = this.parts.get(k);
		if (!p) {
			p = {
				node,
				material,
				positions: [],
				normals: [],
				uvs: [],
				tangents: [],
				indices: []
			};
			this.parts.set(k, p);
		}
		return p;
	}
	setXform(node, xf) {
		const prev = this.xforms.get(node);
		this.xforms.set(node, {
			translation: xf.translation ?? prev?.translation,
			rotation: xf.rotation ?? prev?.rotation,
			extras: {
				...prev?.extras,
				...xf.extras
			}
		});
	}
	registerDoor(node, closedYaw, openAngle) {
		this.doorAnims.push({
			node,
			closedYaw,
			openAngle
		});
	}
	/** Tiny dummy mesh so importers keep the helper node. Geometry is local. */
	helper(node, x, y, z, kind) {
		this.setXform(node, {
			translation: [
				x,
				y,
				z
			],
			extras: {
				helper: kind,
				class: "gameplay_point"
			}
		});
		this.box(node, "trim", -.05, -.05, -.05, .05, .05, .05);
	}
	addTri(node, material, ax, ay, az, bx, by, bz, cx, cy, cz, uv) {
		const [nx, ny, nz] = norm$1(...cross$1(bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az));
		const [tx, ty, tz] = norm$1(bx - ax, by - ay, bz - az);
		const bit = cross$1(nx, ny, nz, tx, ty, tz);
		const tw = tx * (bit[1] * nz - bit[2] * ny) + ty * (bit[2] * nx - bit[0] * nz) + tz * (bit[0] * ny - bit[1] * nx) < 0 ? -1 : 1;
		const p = this.part(node, material);
		const i0 = p.positions.length / 3;
		[
			[
				ax,
				ay,
				az
			],
			[
				bx,
				by,
				bz
			],
			[
				cx,
				cy,
				cz
			]
		].forEach(([x, y, z], vi) => {
			p.positions.push(x, y, z);
			p.normals.push(nx, ny, nz);
			if (uv) p.uvs.push(uv[vi][0], uv[vi][1]);
			else {
				const u = Math.abs(nx) > .5 ? z : x;
				const v = Math.abs(ny) > .5 ? -z : y;
				p.uvs.push(u, v);
			}
			p.tangents.push(tx, ty, tz, tw);
		});
		p.indices.push(i0, i0 + 1, i0 + 2);
	}
	/** Terrain triangle. Each corner keeps its own normal so the shore reads as ground, not facets. */
	addGroundTri(node, material, ax, ay, az, bx, by, bz, cx, cy, cz, na, nb, nc) {
		const [tx, ty, tz] = norm$1(bx - ax, by - ay, bz - az);
		const [nx, ny, nz] = na;
		const bit = cross$1(nx, ny, nz, tx, ty, tz);
		const tw = tx * (bit[1] * nz - bit[2] * ny) + ty * (bit[2] * nx - bit[0] * nz) + tz * (bit[0] * ny - bit[1] * nx) < 0 ? -1 : 1;
		const p = this.part(node, material);
		const i0 = p.positions.length / 3;
		const verts = [
			[
				ax,
				ay,
				az,
				na
			],
			[
				bx,
				by,
				bz,
				nb
			],
			[
				cx,
				cy,
				cz,
				nc
			]
		];
		for (const [x, y, z, n] of verts) {
			p.positions.push(x, y, z);
			p.normals.push(n[0], n[1], n[2]);
			p.uvs.push(x, -z);
			p.tangents.push(tx, ty, tz, tw);
		}
		p.indices.push(i0, i0 + 1, i0 + 2);
	}
	addQuad(node, material, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
		this.addTri(node, material, ax, ay, az, bx, by, bz, cx, cy, cz);
		this.addTri(node, material, ax, ay, az, cx, cy, cz, dx, dy, dz);
	}
	/**
	* Wear decal. UVs address a region of the atlas (not world metres).
	* Lifted a few centimetres along the normal so it doesn't z-fight.
	*/
	decal(node, cx, cy, cz, nx, ny, nz, ux, uy, uz, w, h, u0, v0, u1, v1) {
		const [nnx, nny, nnz] = norm$1(nx, ny, nz);
		const [tux, tuy, tuz] = norm$1(ux, uy, uz);
		let [bx, by, bz] = cross$1(nnx, nny, nnz, tux, tuy, tuz);
		const bl = Math.hypot(bx, by, bz) || 1;
		bx /= bl;
		by /= bl;
		bz /= bl;
		const lift = .03;
		const hw = w / 2;
		const hh = h / 2;
		const corner = (su, sv) => [
			cx + nnx * lift + tux * hw * su + bx * hh * sv,
			cy + nny * lift + tuy * hw * su + by * hh * sv,
			cz + nnz * lift + tuz * hw * su + bz * hh * sv
		];
		const a = corner(-1, -1);
		const b = corner(1, -1);
		const c = corner(1, 1);
		const d = corner(-1, 1);
		const uvs = [
			[u0, v0],
			[u1, v0],
			[u1, v1]
		];
		const uvs2 = [
			[u0, v0],
			[u1, v1],
			[u0, v1]
		];
		this.addTri(node, "surface_wear", a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], uvs);
		this.addTri(node, "surface_wear", a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2], uvs2);
	}
	/** Axis-aligned box from min corner to max corner. */
	box(node, material, x0, y0, z0, x1, y1, z1) {
		let xa = x0, xb = x1, ya = y0, yb = y1, za = z0, zb = z1;
		if (xa > xb) [xa, xb] = [xb, xa];
		if (ya > yb) [ya, yb] = [yb, ya];
		if (za > zb) [za, zb] = [zb, za];
		if (xb - xa < 1e-5 || yb - ya < 1e-5 || zb - za < 1e-5) return;
		this.addQuad(node, material, xa, yb, za, xa, yb, zb, xb, yb, zb, xb, yb, za);
		this.addQuad(node, material, xa, ya, za, xb, ya, za, xb, ya, zb, xa, ya, zb);
		this.addQuad(node, material, xb, ya, za, xb, yb, za, xb, yb, zb, xb, ya, zb);
		this.addQuad(node, material, xa, ya, zb, xa, yb, zb, xa, yb, za, xa, ya, za);
		this.addQuad(node, material, xa, ya, zb, xb, ya, zb, xb, yb, zb, xa, yb, zb);
		this.addQuad(node, material, xb, ya, za, xa, ya, za, xa, yb, za, xb, yb, za);
	}
	boxC(node, material, cx, cy, cz, sx, sy, sz) {
		this.box(node, material, cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2);
	}
	floor(node, material, x0, z0, x1, z1, y, thick) {
		this.box(node, material, x0, y, z0, x1, y + thick, z1);
	}
	wallX(node, material, z, x0, x1, y0, h, t, openings = []) {
		this.wallAlong(node, material, true, z, x0, x1, y0, h, t, openings);
	}
	wallZ(node, material, x, z0, z1, y0, h, t, openings = []) {
		this.wallAlong(node, material, false, x, z0, z1, y0, h, t, openings);
	}
	/** Solid wall with rectangular holes (doors and windows) cut through the full thickness. */
	wallAlong(node, material, alongX, constPos, a0, a1, y0, h, t, openings) {
		const overlap = Math.min(.22, t * .65);
		const lo = Math.min(a0, a1) - overlap;
		const hi = Math.max(a0, a1) + overlap;
		const ht = t / 2;
		const yTop = y0 + h;
		const ops = openings.map((op) => {
			const half = op.width / 2;
			const a = Math.max(lo, op.along - half);
			const b = Math.min(hi, op.along + half);
			const sill = y0 + (op.sill ?? 0);
			return {
				a,
				b,
				sill,
				head: Math.min(yTop, sill + op.height)
			};
		}).filter((op) => op.b - op.a > 1e-4 && op.head > y0 && op.sill < yTop).sort((p, q) => p.a - q.a);
		const spans = [];
		let cursor = lo;
		for (const op of ops) {
			if (op.a > cursor + 1e-4) spans.push({
				a: cursor,
				b: op.a,
				ya: y0,
				yb: yTop
			});
			if (op.sill > y0 + 1e-4) spans.push({
				a: op.a,
				b: op.b,
				ya: y0,
				yb: Math.min(op.sill, yTop)
			});
			if (op.head < yTop - 1e-4) spans.push({
				a: op.a,
				b: op.b,
				ya: Math.max(op.head, y0),
				yb: yTop
			});
			cursor = Math.max(cursor, op.b);
		}
		if (hi > cursor + 1e-4) spans.push({
			a: cursor,
			b: hi,
			ya: y0,
			yb: yTop
		});
		for (const s of spans) {
			if (s.b - s.a < 1e-4 || s.yb - s.ya < 1e-4) continue;
			if (alongX) this.box(node, material, s.a, s.ya, constPos - ht, s.b, s.yb, constPos + ht);
			else this.box(node, material, constPos - ht, s.ya, s.a, constPos + ht, s.yb, s.b);
		}
	}
	parapet(node, material, x0, z0, x1, z1, y, h, t) {
		this.wallX(node, material, z0, x0, x1, y, h, t);
		this.wallX(node, material, z1, x0, x1, y, h, t);
		this.wallZ(node, material, x0, z0, z1, y, h, t);
		this.wallZ(node, material, x1, z0, z1, y, h, t);
	}
	gableRoof(roofNode, wallNode, roofMat, wallMat, x0, x1, z0, z1, yEave, rise, ridge, overhang = .28) {
		const xa = Math.min(x0, x1) - overhang;
		const xb = Math.max(x0, x1) + overhang;
		const za = Math.min(z0, z1) - overhang;
		const zb = Math.max(z0, z1) + overhang;
		const yR = yEave + rise;
		if (ridge === "x") {
			const zm = (za + zb) / 2;
			this.addQuad(roofNode, roofMat, xa, yEave, za, xb, yEave, za, xb, yR, zm, xa, yR, zm);
			this.addQuad(roofNode, roofMat, xb, yEave, zb, xa, yEave, zb, xa, yR, zm, xb, yR, zm);
			const xw0 = Math.min(x0, x1);
			const xw1 = Math.max(x0, x1);
			this.addTri(wallNode, wallMat, xw0, yEave, z0, xw0, yEave, z1, xw0, yR, (z0 + z1) / 2);
			this.addTri(wallNode, wallMat, xw1, yEave, z1, xw1, yEave, z0, xw1, yR, (z0 + z1) / 2);
			this.box(roofNode, roofMat, xa, yR - .05, zm - .06, xb, yR + .05, zm + .06);
		} else {
			const xm = (xa + xb) / 2;
			this.addQuad(roofNode, roofMat, xa, yEave, zb, xa, yEave, za, xm, yR, za, xm, yR, zb);
			this.addQuad(roofNode, roofMat, xb, yEave, za, xb, yEave, zb, xm, yR, zb, xm, yR, za);
			const zw0 = Math.min(z0, z1);
			const zw1 = Math.max(z0, z1);
			this.addTri(wallNode, wallMat, x0, yEave, zw0, x1, yEave, zw0, (x0 + x1) / 2, yR, zw0);
			this.addTri(wallNode, wallMat, x1, yEave, zw1, x0, yEave, zw1, (x0 + x1) / 2, yR, zw1);
			this.box(roofNode, roofMat, xm - .06, yR - .05, za, xm + .06, yR + .05, zb);
		}
	}
	cylinder(node, material, cx, y0, cz, r, h, segs = 12, caps = true) {
		const y1 = y0 + h;
		for (let i = 0; i < segs; i++) {
			const a0 = i / segs * Math.PI * 2;
			const a1 = (i + 1) / segs * Math.PI * 2;
			const x0 = cx + Math.cos(a0) * r;
			const z0 = cz + Math.sin(a0) * r;
			const x1 = cx + Math.cos(a1) * r;
			const z1 = cz + Math.sin(a1) * r;
			this.addQuad(node, material, x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0);
			if (caps) {
				this.addTri(node, material, cx, y1, cz, x0, y1, z0, x1, y1, z1);
				this.addTri(node, material, cx, y0, cz, x1, y0, z1, x0, y0, z0);
			}
		}
	}
	/** Cylinder along local +X, centered at (cx,cy,cz). Used for wheels. */
	cylinderX(node, material, cx, cy, cz, r, length, segs = 10, caps = true) {
		const x0 = cx - length / 2;
		const x1 = cx + length / 2;
		for (let i = 0; i < segs; i++) {
			const a0 = i / segs * Math.PI * 2;
			const a1 = (i + 1) / segs * Math.PI * 2;
			const y0 = cy + Math.cos(a0) * r;
			const z0 = cz + Math.sin(a0) * r;
			const y1 = cy + Math.cos(a1) * r;
			const z1 = cz + Math.sin(a1) * r;
			this.addQuad(node, material, x0, y0, z0, x1, y0, z0, x1, y1, z1, x0, y1, z1);
			if (caps) {
				this.addTri(node, material, x0, cy, cz, x0, y1, z1, x0, y0, z0);
				this.addTri(node, material, x1, cy, cz, x1, y0, z0, x1, y1, z1);
			}
		}
	}
	tank(node, x, z, y0, r = .52, h = 1.05) {
		this.cylinder(node, "water_tank", x, y0, z, r, h, 14, true);
		this.cylinder(node, "water_tank", x, y0 + h, z, r * .88, .06, 12, true);
	}
	stairs(node, material, x, z, dir, steps = 6, stepH = .18, stepD = .28, width = 1.15) {
		for (let i = 0; i < steps; i++) {
			const y = i * stepH;
			const d = (i + 1) * stepD;
			if (dir === "s") this.box(node, material, x - width / 2, y, z, x + width / 2, y + stepH, z + d);
			else if (dir === "n") this.box(node, material, x - width / 2, y, z - d, x + width / 2, y + stepH, z);
			else if (dir === "e") this.box(node, material, x, y, z - width / 2, x + d, y + stepH, z + width / 2);
			else this.box(node, material, x - d, y, z - width / 2, x, y + stepH, z + width / 2);
		}
	}
	crate(node, x, y, z, s = .55) {
		this.boxC(node, "wood", x, y + s / 2, z, s, s, s * .9);
	}
	barrel(node, x, z, y = 0, h = .9, r = .28) {
		this.cylinder(node, "trim", x, y, z, r, h, 10, true);
	}
	finalize() {
		const out = [];
		for (const p of this.parts.values()) {
			if (p.indices.length === 0) continue;
			out.push({
				node: p.node,
				material: p.material,
				positions: new Float32Array(p.positions),
				normals: new Float32Array(p.normals),
				uvs: new Float32Array(p.uvs),
				tangents: new Float32Array(p.tangents),
				colors: paintColors(p.material, p.positions, p.normals),
				indices: new Uint32Array(p.indices)
			});
		}
		out.sort((a, b) => a.node.localeCompare(b.node) || a.material.localeCompare(b.material));
		const animations = [];
		if (this.doorAnims.length) {
			const openCh = [];
			const closeCh = [];
			for (const d of this.doorAnims) {
				const closed = quatY(d.closedYaw);
				const open = quatY(d.closedYaw + d.openAngle);
				openCh.push({
					node: d.node,
					path: "rotation",
					times: [0, 1],
					values: [...closed, ...open]
				});
				closeCh.push({
					node: d.node,
					path: "rotation",
					times: [0, 1],
					values: [...open, ...closed]
				});
			}
			animations.push({
				name: "Door_Open",
				channels: openCh
			});
			animations.push({
				name: "Door_Close",
				channels: closeCh
			});
		}
		return {
			parts: out,
			xforms: this.xforms,
			animations
		};
	}
};
var DOOR_H = 2.15;
var DOOR_W = 1.1;
/**
* Movable door panel. Origin is the hinge. Local +X is the door leaf.
* Godot: keep the imported rest pose, then `rotate_object_local(Vector3.UP, angle)`.
*/
function hingedDoor(w, node, wall, along, plane, mat = "timber", width = DOOR_W, height = DOOR_H, thickness = .06, hinge = "min") {
	let hx;
	let hz;
	let yaw;
	let openAngle;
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
		translation: [
			hx,
			0,
			hz
		],
		rotation: quatY(yaw),
		extras: {
			class: "door",
			hinge: true,
			hingeAxis: "y",
			openAngle,
			interaction: "rotate_y"
		}
	});
	w.registerDoor(node, yaw, openAngle);
	w.box(node, mat, .01, .02, -thickness / 2, width - .02, height, thickness / 2);
	w.box(node, "trim", width - .14, .98, thickness / 2, width - .04, 1.14, thickness / 2 + .03);
	w.helper(`${node}/Door_Interaction_Point`, width * .55, 1.1, .42, "interact");
}
/** Double gate leaf. hingeSide -1 = west/left, +1 = east/right. */
function hingedGate(w, node, hingeX, hingeZ, width, height, thickness, hingeSide, mat) {
	const yaw = hingeSide < 0 ? 0 : Math.PI;
	const openAngle = hingeSide < 0 ? Math.PI / 2 : -Math.PI / 2;
	w.setXform(node, {
		translation: [
			hingeX,
			0,
			hingeZ
		],
		rotation: quatY(yaw),
		extras: {
			class: "gate",
			hinge: true,
			hingeAxis: "y",
			openAngle,
			interaction: "rotate_y"
		}
	});
	w.registerDoor(node, yaw, openAngle);
	w.box(node, mat, .02, .05, -thickness / 2, width - .02, height, thickness / 2);
	w.box(node, mat, .02, height - .08, -thickness / 2 - .01, width - .02, height, thickness / 2 + .01);
	w.box(node, "trim", width * .45, 1.1, thickness / 2, width * .55, 1.3, thickness / 2 + .04);
	w.helper(`${node}/Door_Interaction_Point`, width * .5, 1.25, .45, "interact");
}
function paint(state, intact) {
	if (state === "destroyed") return "vehicle_burnt";
	return intact;
}
function addWheels(w, base, xs, zs, y, r, width, state) {
	const mat = state === "destroyed" ? "vehicle_burnt" : "vehicle_rubber";
	const names = [
		"Vehicle_Wheel_FL",
		"Vehicle_Wheel_FR",
		"Vehicle_Wheel_RL",
		"Vehicle_Wheel_RR"
	];
	const scatter = state === "destroyed" ? .55 : state === "damaged" ? .04 : 0;
	const rUse = state === "damaged" ? r * .92 : r;
	const pos = [
		[
			-xs,
			y - (state === "destroyed" ? .12 : state === "damaged" ? .05 : 0),
			-zs
		],
		[
			xs + scatter,
			y,
			-zs + scatter * .4
		],
		[
			-xs - scatter * .3,
			state === "destroyed" ? rUse : y,
			zs
		],
		[
			xs,
			y - (state === "destroyed" ? .08 : 0),
			zs + scatter * .2
		]
	];
	names.forEach((n, i) => {
		const p = pos[i];
		const node = `${base}/${n}`;
		w.setXform(node, {
			translation: [
				p[0],
				p[1],
				p[2]
			],
			extras: { class: "wheel" }
		});
		w.cylinderX(node, mat, 0, 0, 0, i === 0 && state === "damaged" ? rUse * .82 : rUse, width, 10, true);
	});
}
function carDoor(w, node, x, y, z, side, mat, length = 1.15, height = .85, hang = 0) {
	const yaw = -Math.PI / 2 + hang * side;
	const openAngle = side < 0 ? -Math.PI / 2 : Math.PI / 2;
	w.setXform(node, {
		translation: [
			x,
			y,
			z
		],
		rotation: quatY(yaw),
		extras: {
			class: "vehicle_door",
			hinge: true,
			hingeAxis: "y",
			openAngle,
			side: side < 0 ? "L" : "R"
		}
	});
	w.box(node, mat, .02, 0, -.05, length, height, .05);
	w.box(node, mat, .12, height * .55, side * .12, .28, height * .78, side * .22);
}
/** Hood origin = rear hinge. Local −Z is toward the nose. Godot: rotate local X. */
function hoodPanel(w, node, hx, hy, hz, mat, width, thick, length, openAngle = -.7) {
	w.setXform(node, {
		translation: [
			hx,
			hy,
			hz
		],
		extras: {
			class: "hood",
			hinge: true,
			hingeAxis: "x",
			openAngle,
			interaction: "rotate_x"
		}
	});
	w.box(node, mat, -width / 2, 0, -length, width / 2, thick, .04);
}
/** Trunk origin = cabin-side hinge. Local +Z is toward the rear. */
function trunkPanel(w, node, hx, hy, hz, mat, width, thick, length, openAngle = .9) {
	w.setXform(node, {
		translation: [
			hx,
			hy,
			hz
		],
		extras: {
			class: "trunk",
			hinge: true,
			hingeAxis: "x",
			openAngle,
			interaction: "rotate_x"
		}
	});
	w.box(node, mat, -width / 2, 0, -.04, width / 2, thick, length);
}
function fxPoints(w, root) {
	w.helper(`${root}/Explosion_Point`, 0, .9, 0, "explosion");
	w.helper(`${root}/Smoke_Point`, .15, 1.25, .4, "smoke");
	w.helper(`${root}/Fire_Point`, 0, .85, -.2, "fire");
	w.helper(`${root}/Debris_Point`, .6, .2, .8, "debris");
	w.helper(`${root}/Vehicle_Interaction_Point`, 1.6, 1, 0, "interact");
}
function sedanBody(w, base, state) {
	const body = paint(state, "vehicle_body");
	const yDrop = state === "destroyed" ? .28 : state === "damaged" ? .1 : 0;
	const crush = state === "destroyed" ? .55 : state === "damaged" ? .88 : 1;
	w.boxC(`${base}/Vehicle_Body`, body, 0, .55 - yDrop, .05, 1.72, .38 * crush, 4.15);
	w.boxC(`${base}/Vehicle_Body`, body, 0, .78 - yDrop, .1, 1.68, .28 * crush, 3.7);
	hoodPanel(w, `${base}/Vehicle_Hood`, 0, .64 - yDrop, -.9, body, 1.58, .16 * crush, state === "destroyed" ? .7 : 1.15, -.7);
	trunkPanel(w, `${base}/Vehicle_Trunk`, 0, .64 - yDrop, 1.2, body, 1.58, .18 * crush, .9, .9);
	w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", state === "damaged" ? .18 : 0, .42 - yDrop, -2.12, 1.5, .16, .18);
	w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, .42 - yDrop, 2.12, 1.5, .16, .18);
	if (state === "normal") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.18, .05, 1.5, .48, 1.85);
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.12, -.95, 1.42, .42, .08);
		carDoor(w, `${base}/Vehicle_Door_L`, -.86, .55, -.35, -1, body);
		carDoor(w, `${base}/Vehicle_Door_R`, .86, .55, -.35, 1, body);
	} else if (state === "damaged") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", .15, 1.08 - yDrop, .2, 1.15, .28, 1.2);
		w.boxC(`${base}/Vehicle_Body`, "debris", .55, .22, -1.1, .4, .1, .55);
		carDoor(w, `${base}/Vehicle_Door_L`, -.86, .48, -.35, -1, body, 1.15, .85, .55);
		carDoor(w, `${base}/Vehicle_Door_R`, .86, .5, -.35, 1, body);
	} else {
		w.boxC(`${base}/Vehicle_Body`, "debris", .4, .22, .6, .5, .12, .7);
		w.boxC(`${base}/Vehicle_Body`, "debris", -.55, .18, -.4, .45, .1, .55);
		w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", .1, .35, .1, 1.4, .22, 2.4);
		w.boxC(`${base}/Vehicle_Body`, "debris", -.7, .12, 1.5, .35, .08, .8);
	}
	addWheels(w, base, .78, 1.35, .32, .32, .22, state);
}
function pickupBody(w, base, state) {
	const body = paint(state, "vehicle_civilian");
	const yDrop = state === "destroyed" ? .3 : state === "damaged" ? .08 : 0;
	const crush = state === "destroyed" ? .5 : state === "damaged" ? .9 : 1;
	w.boxC(`${base}/Vehicle_Body`, body, 0, .58 - yDrop, -.55, 1.85, .42 * crush, 2.5);
	hoodPanel(w, `${base}/Vehicle_Hood`, 0, .7 - yDrop, -1.15, body, 1.7, .18 * crush, 1.15, -.7);
	w.setXform(`${base}/Vehicle_Trunk`, {
		translation: [
			0,
			.42 - yDrop,
			.35
		],
		extras: {
			class: "trunk",
			hinge: true,
			hingeAxis: "x",
			openAngle: .5
		}
	});
	w.box(`${base}/Vehicle_Trunk`, body, -.89, 0, 0, .89, .12, 2.05);
	w.box(`${base}/Vehicle_Trunk`, body, -.9, 0, 0, -.78, .55 * crush, 2);
	w.box(`${base}/Vehicle_Trunk`, body, .78, 0, 0, .9, .55 * crush, 2);
	w.box(`${base}/Vehicle_Trunk`, body, -.9, 0, 1.9, .9, .5 * crush, 2.05);
	w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", state === "damaged" ? .12 : 0, .4 - yDrop, -2.25, 1.6, .16, .16);
	if (state === "normal") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.22, -.55, 1.62, .5, 1.15);
		carDoor(w, `${base}/Vehicle_Door_L`, -.92, .55, -.7, -1, body, 1.05, .9);
		carDoor(w, `${base}/Vehicle_Door_R`, .92, .55, -.7, 1, body, 1.05, .9);
	} else if (state === "damaged") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", .1, 1.12 - yDrop, -.4, 1.2, .32, .8);
		w.boxC(`${base}/Vehicle_Body`, "debris", .7, .2, 1.2, .45, .1, .6);
		carDoor(w, `${base}/Vehicle_Door_L`, -.92, .48, -.7, -1, body, 1.05, .9, .4);
		carDoor(w, `${base}/Vehicle_Door_R`, .92, .5, -.7, 1, body, 1.05, .9);
	} else {
		w.boxC(`${base}/Vehicle_Body`, "debris", .5, .2, 1.4, .6, .14, .8);
		w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0, .32, .2, 1.5, .2, 3.2);
	}
	addWheels(w, base, .82, 1.45, .34, .34, .24, state);
}
function suvBody(w, base, state) {
	const body = paint(state, "vehicle_suv");
	const yDrop = state === "destroyed" ? .26 : state === "damaged" ? .08 : 0;
	const crush = state === "destroyed" ? .58 : state === "damaged" ? .9 : 1;
	w.boxC(`${base}/Vehicle_Body`, body, 0, .62 - yDrop, .05, 1.92, .48 * crush, 4.45);
	w.boxC(`${base}/Vehicle_Body`, body, 0, 1.05 - yDrop, .25, 1.86, .55 * crush, 3.2);
	hoodPanel(w, `${base}/Vehicle_Hood`, 0, .78 - yDrop, -1.35, body, 1.78, .16 * crush, 1.05, -.65);
	trunkPanel(w, `${base}/Vehicle_Trunk`, 0, .78 - yDrop, 1.55, body, 1.78, .16 * crush, .85, .85);
	w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, .48 - yDrop, -2.28, 1.7, .16, .16);
	w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, .48 - yDrop, 2.28, 1.7, .16, .16);
	w.boxC(`${base}/Vehicle_Body`, "trim", 0, 1.38 - yDrop, .2, 1.7, .05, 2.6);
	if (state === "normal") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.28, .15, 1.7, .52, 2.4);
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.22, -1.2, 1.55, .42, .08);
		carDoor(w, `${base}/Vehicle_Door_L`, -.96, .55, -.55, -1, body, 1.05, .95);
		carDoor(w, `${base}/Vehicle_Door_R`, .96, .55, -.55, 1, body, 1.05, .95);
	} else if (state === "damaged") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", .12, 1.18 - yDrop, .35, 1.25, .32, 1.6);
		w.boxC(`${base}/Vehicle_Body`, "debris", .6, .2, -1.4, .4, .1, .5);
		carDoor(w, `${base}/Vehicle_Door_L`, -.96, .5, -.55, -1, body, 1.05, .95, .5);
		carDoor(w, `${base}/Vehicle_Door_R`, .96, .52, -.55, 1, body, 1.05, .95);
	} else {
		w.boxC(`${base}/Vehicle_Body`, "debris", .55, .2, .8, .55, .12, .7);
		w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0, .38, .1, 1.6, .24, 3);
	}
	addWheels(w, base, .86, 1.45, .36, .36, .24, state);
}
function armoredBody(w, base, state) {
	const body = paint(state, "vehicle_military");
	const yDrop = state === "destroyed" ? .22 : state === "damaged" ? .06 : 0;
	const crush = state === "destroyed" ? .62 : state === "damaged" ? .92 : 1;
	w.boxC(`${base}/Vehicle_Body`, body, 0, .85 - yDrop, .1, 2.2, 1.05 * crush, 5.1);
	w.boxC(`${base}/Vehicle_Body`, body, 0, 1.45 - yDrop, .2, 2.05, .55 * crush, 3.4);
	hoodPanel(w, `${base}/Vehicle_Hood`, 0, .7 - yDrop, -1.6, body, 2, .55 * crush, 1.1, -.45);
	trunkPanel(w, `${base}/Vehicle_Trunk`, 0, .7 - yDrop, 1.75, body, 2.05, .7 * crush, .85, .6);
	w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, .55 - yDrop, -2.65, 1.7, .18, .2);
	if (state === "normal") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.55, -1.15, 1.6, .32, .08);
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", -1.05, 1.45, .1, .06, .28, .7);
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 1.05, 1.45, .1, .06, .28, .7);
		carDoor(w, `${base}/Vehicle_Door_L`, -1.1, .55, -.4, -1, body, 1.2, 1.05);
		carDoor(w, `${base}/Vehicle_Door_R`, 1.1, .55, -.4, 1, body, 1.2, 1.05);
	} else if (state === "damaged") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", .2, 1.42 - yDrop, -1.1, 1.1, .22, .06);
		w.boxC(`${base}/Vehicle_Body`, "debris", .9, .28, 1.4, .5, .12, .7);
		carDoor(w, `${base}/Vehicle_Door_L`, -1.1, .5, -.4, -1, body, 1.2, 1.05, .35);
		carDoor(w, `${base}/Vehicle_Door_R`, 1.1, .52, -.4, 1, body, 1.2, 1.05);
	} else {
		w.boxC(`${base}/Vehicle_Body`, "debris", .8, .25, 1.1, .7, .16, .9);
		w.boxC(`${base}/Vehicle_Body`, "debris", -.7, .22, -1.2, .55, .14, .7);
		w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0, .45, 0, 1.9, .35, 3.6);
	}
	addWheels(w, base, .95, 1.55, .42, .42, .32, state);
}
function truckBody(w, base, state) {
	const body = paint(state, "vehicle_cargo");
	const yDrop = state === "destroyed" ? .25 : state === "damaged" ? .07 : 0;
	const crush = state === "destroyed" ? .55 : state === "damaged" ? .9 : 1;
	w.boxC(`${base}/Vehicle_Body`, body, 0, .85 - yDrop, -2.35, 2.15, .85 * crush, 1.8);
	w.boxC(`${base}/Vehicle_Body`, body, 0, 1.55 - yDrop, -2.2, 2.05, .7 * crush, 1.5);
	hoodPanel(w, `${base}/Vehicle_Hood`, 0, .75 - yDrop, -2.8, body, 2, .4 * crush, .7, -.55);
	w.setXform(`${base}/Vehicle_Trunk`, {
		translation: [
			0,
			.42 - yDrop,
			-1.35
		],
		extras: {
			class: "trunk",
			hinge: true,
			hingeAxis: "x",
			openAngle: .4
		}
	});
	w.box(`${base}/Vehicle_Trunk`, body, -1.12, 0, 0, 1.12, 1.85 * crush, 4.4);
	w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, .5 - yDrop, -3.5, 1.8, .18, .2);
	if (state === "normal") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.55, -2.95, 1.7, .5, .08);
		carDoor(w, `${base}/Vehicle_Door_L`, -1.08, .55, -2.4, -1, body, 1, 1.15);
		carDoor(w, `${base}/Vehicle_Door_R`, 1.08, .55, -2.4, 1, body, 1, 1.15);
	} else if (state === "damaged") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", .15, 1.42 - yDrop, -2.9, 1.2, .32, .06);
		w.boxC(`${base}/Vehicle_Body`, "debris", .85, .24, .6, .55, .12, .8);
		carDoor(w, `${base}/Vehicle_Door_L`, -1.08, .5, -2.4, -1, body, 1, 1.15, .45);
		carDoor(w, `${base}/Vehicle_Door_R`, 1.08, .52, -2.4, 1, body, 1, 1.15);
	} else {
		w.boxC(`${base}/Vehicle_Body`, "debris", .9, .28, 1.4, .8, .18, 1.1);
		w.boxC(`${base}/Vehicle_Body`, "debris", -.6, .22, -1.8, .7, .14, .8);
		w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0, .5, .6, 2, .4, 4);
	}
	addWheels(w, base, .92, 2.35, .4, .4, .3, state);
}
function tacticalBody(w, base, state) {
	const body = paint(state, "vehicle_tactical");
	const yDrop = state === "destroyed" ? .24 : state === "damaged" ? .07 : 0;
	const crush = state === "destroyed" ? .6 : state === "damaged" ? .9 : 1;
	w.boxC(`${base}/Vehicle_Body`, body, 0, .95 - yDrop, -.15, 2.05, .95 * crush, 4.35);
	w.boxC(`${base}/Vehicle_Body`, body, 0, 1.55 - yDrop, -.55, 1.95, .55 * crush, 2.4);
	hoodPanel(w, `${base}/Vehicle_Hood`, 0, .85 - yDrop, -1.35, body, 1.9, .35 * crush, .95, -.5);
	trunkPanel(w, `${base}/Vehicle_Trunk`, 0, .85 - yDrop, 1.05, body, 1.95, .7 * crush, 1.15, .55);
	w.boxC(`${base}/Vehicle_Body`, "vehicle_chrome", 0, .55 - yDrop, -2.35, 1.85, .22, .28);
	w.box(`${base}/Vehicle_Body`, "vehicle_chrome", -.85, .35 - yDrop, -2.55, -.72, .95 - yDrop, -2.15);
	w.box(`${base}/Vehicle_Body`, "vehicle_chrome", .72, .35 - yDrop, -2.55, .85, .95 - yDrop, -2.15);
	w.cylinder(`${base}/Vehicle_Body`, state === "destroyed" ? "vehicle_burnt" : "vehicle_rubber", 0, .7 - yDrop, 2.35, .38, .22, 10, true);
	if (state === "normal") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", 0, 1.55, -1.55, 1.55, .38, .08);
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", -.98, 1.45, -.4, .06, .32, 1.1);
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", .98, 1.45, -.4, .06, .32, 1.1);
		carDoor(w, `${base}/Vehicle_Door_L`, -1.02, .6, -.7, -1, body, 1.15, 1.05);
		carDoor(w, `${base}/Vehicle_Door_R`, 1.02, .6, -.7, 1, body, 1.15, 1.05);
	} else if (state === "damaged") {
		w.boxC(`${base}/Vehicle_Glass`, "vehicle_glass", .18, 1.42 - yDrop, -1.5, 1.1, .24, .06);
		w.boxC(`${base}/Vehicle_Body`, "debris", .75, .28, 1.3, .5, .12, .65);
		carDoor(w, `${base}/Vehicle_Door_L`, -1.02, .55, -.7, -1, body, 1.15, 1.05, .4);
		carDoor(w, `${base}/Vehicle_Door_R`, 1.02, .58, -.7, 1, body, 1.15, 1.05);
	} else {
		w.boxC(`${base}/Vehicle_Body`, "debris", .7, .24, 1.2, .65, .14, .85);
		w.boxC(`${base}/Vehicle_Body`, "vehicle_burnt", 0, .48, 0, 1.75, .32, 3.4);
	}
	addWheels(w, base, .92, 1.45, .44, .44, .3, state);
}
function placeVehicle(w, root, x, z, yaw, kind, hp, build) {
	w.setXform(root, {
		translation: [
			x,
			0,
			z
		],
		rotation: quatY(yaw),
		extras: {
			class: "vehicle",
			kind,
			health: hp,
			healthMax: 100,
			thresholds: {
				damaged: 70,
				destroyed: 0
			},
			states: [
				"Vehicle_Normal",
				"Vehicle_Damaged",
				"Vehicle_Destroyed"
			]
		}
	});
	build(w, `${root}/Vehicle_Normal`, "normal");
	build(w, `${root}/Vehicle_Damaged`, "damaged");
	build(w, `${root}/Vehicle_Destroyed`, "destroyed");
	fxPoints(w, root);
}
function addVehicles(w) {
	placeVehicle(w, "Vehicles/Vehicle_Sedan_01", 14.6, 35.6, Math.PI / 2, "sedan", 100, sedanBody);
	placeVehicle(w, "Vehicles/Vehicle_Pickup_01", 17.15, 18.4, 0, "pickup", 100, pickupBody);
	placeVehicle(w, "Vehicles/Vehicle_SUV_01", -6.2, 10.4, Math.PI, "suv", 100, suvBody);
	placeVehicle(w, "Vehicles/Vehicle_Armored_01", 8.1, 19.55, Math.PI, "armored", 100, armoredBody);
	placeVehicle(w, "Vehicles/Vehicle_Truck_01", -12.4, 35.2, -Math.PI / 2, "truck", 100, truckBody);
	placeVehicle(w, "Vehicles/Vehicle_Tactical_01", -22.5, 36, -Math.PI / 2, "tactical", 100, tacticalBody);
}
function crateSet(w, root, x, z, s = .55) {
	w.setXform(root, {
		translation: [
			x,
			0,
			z
		],
		extras: {
			class: "crate",
			health: 25,
			states: [
				"Crate_Intact",
				"Crate_Broken",
				"Crate_Debris"
			]
		}
	});
	w.boxC(`${root}/Crate_Intact`, "worn_planks", 0, s / 2, 0, s, s, s * .9);
	w.boxC(`${root}/Crate_Broken`, "worn_planks", 0, s * .28, 0, s * 1.05, s * .4, s * .95);
	w.boxC(`${root}/Crate_Broken`, "worn_planks", .12, s * .55, .08, s * .5, s * .18, s * .4);
	w.boxC(`${root}/Crate_Debris`, "debris", -.2, .06, .1, s * .45, .08, s * .5);
	w.boxC(`${root}/Crate_Debris`, "debris", .22, .05, -.15, s * .4, .07, s * .35);
	w.boxC(`${root}/Crate_Debris`, "worn_planks", .05, .08, .2, s * .3, .06, s * .28);
}
function barrelSet(w, root, x, z) {
	w.setXform(root, {
		translation: [
			x,
			0,
			z
		],
		extras: {
			class: "barrel",
			health: 30,
			states: [
				"Barrel_Intact",
				"Barrel_Damaged",
				"Barrel_Destroyed"
			]
		}
	});
	w.cylinder(`${root}/Barrel_Intact`, "trim", 0, 0, 0, .28, .9, 10, true);
	w.cylinder(`${root}/Barrel_Damaged`, "trim", 0, 0, 0, .3, .62, 10, true);
	w.boxC(`${root}/Barrel_Damaged`, "debris", .2, .08, .1, .25, .08, .2);
	w.cylinder(`${root}/Barrel_Destroyed`, "debris", 0, 0, 0, .32, .18, 8, true);
	w.boxC(`${root}/Barrel_Destroyed`, "debris", .25, .06, .15, .3, .08, .22);
}
function barrier(w, root, x, z, yaw) {
	w.setXform(root, {
		translation: [
			x,
			0,
			z
		],
		rotation: quatY(yaw),
		extras: {
			class: "barricade",
			health: 90,
			heavy: true,
			states: [
				"Barricade_Intact",
				"Barricade_Damaged",
				"Barricade_Destroyed"
			]
		}
	});
	const n = `${root}/Barricade_Intact`;
	w.boxC(n, "concrete_barrier", 0, .45, 0, 2, .9, .5);
	w.boxC(n, "concrete_barrier", 0, .18, 0, 2.15, .36, .62);
	const d = `${root}/Barricade_Damaged`;
	w.boxC(d, "concrete_barrier", 0, .32, .05, 1.7, .55, .48);
	w.boxC(d, "debris", .7, .1, .25, .5, .16, .35);
	const f = `${root}/Barricade_Destroyed`;
	w.boxC(f, "debris", -.4, .12, .1, .9, .22, .5);
	w.boxC(f, "concrete_barrier", .5, .1, -.15, .8, .18, .4);
}
function lightPole(w, root, x, z) {
	w.setXform(root, {
		translation: [
			x,
			0,
			z
		],
		extras: {
			class: "light_pole",
			health: 35,
			states: [
				"Pole_Intact",
				"Pole_Damaged",
				"Pole_Fallen"
			]
		}
	});
	w.cylinder(`${root}/Pole_Intact`, "trim", 0, 0, 0, .07, 4.2, 8, true);
	w.boxC(`${root}/Pole_Intact`, "trim", .35, 4.15, 0, .8, .08, .12);
	w.boxC(`${root}/Pole_Intact`, "trim", .7, 4, 0, .28, .16, .2);
	w.cylinder(`${root}/Pole_Damaged`, "trim", 0, 0, 0, .07, 2.4, 8, true);
	w.boxC(`${root}/Pole_Damaged`, "debris", .2, .12, .3, .7, .1, .12);
	w.setXform(`${root}/Pole_Fallen`, { extras: { restRotationZ: 1.4 } });
	w.cylinderX(`${root}/Pole_Fallen`, "trim", 2.1, .07, 0, .07, 4.2, 8, true);
	w.boxC(`${root}/Pole_Fallen`, "trim", 4.15, .12, .35, .12, .08, .8);
}
function signPost(w, root, x, z, yaw) {
	w.setXform(root, {
		translation: [
			x,
			0,
			z
		],
		rotation: quatY(yaw),
		extras: {
			class: "sign",
			health: 20,
			states: [
				"Sign_Intact",
				"Sign_Damaged",
				"Sign_Fallen"
			]
		}
	});
	w.boxC(`${root}/Sign_Intact`, "trim", 0, 1.05, 0, .06, 2.1, .06);
	w.boxC(`${root}/Sign_Intact`, "sign_face", 0, 1.85, .04, .7, .55, .04);
	w.boxC(`${root}/Sign_Damaged`, "trim", 0, .7, 0, .06, 1.4, .06);
	w.boxC(`${root}/Sign_Damaged`, "sign_face", .12, 1.15, .08, .55, .4, .04);
	w.boxC(`${root}/Sign_Damaged`, "debris", -.2, .08, .15, .3, .06, .22);
	w.boxC(`${root}/Sign_Fallen`, "trim", .9, .06, 0, 2.1, .06, .06);
	w.boxC(`${root}/Sign_Fallen`, "sign_face", 1.55, .08, .04, .7, .04, .55);
}
function addDestructibles(w) {
	barrier(w, "Destructibles/Barricade_01", -2.4, 31.6, .15);
	barrier(w, "Destructibles/Barricade_02", 5.1, 31.4, -.12);
	barrier(w, "Destructibles/Barricade_03", 16.9, 20.6, Math.PI / 2);
	crateSet(w, "Destructibles/Crate_01", -17.4, 1.4);
	crateSet(w, "Destructibles/Crate_02", 10.8, 10.6);
	crateSet(w, "Destructibles/Crate_03", 11.5, 11.2, .42);
	crateSet(w, "Destructibles/Crate_04", -1.2, 27.4, .48);
	crateSet(w, "Destructibles/Crate_05", 3.2, 20.6, .5);
	crateSet(w, "Destructibles/Crate_06", 16.8, 18.2);
	crateSet(w, "Destructibles/Crate_07", -20.6, 34.8, .5);
	crateSet(w, "Destructibles/Crate_08", 15.8, 34.4, .48);
	barrelSet(w, "Destructibles/Barrel_01", -12.2, 6.6);
	barrelSet(w, "Destructibles/Barrel_02", 4.8, 10.2);
	barrelSet(w, "Destructibles/Barrel_03", 13.6, 6.4);
	barrelSet(w, "Destructibles/Barrel_04", -7.4, 26.8);
	barrelSet(w, "Destructibles/Barrel_05", .6, 27.8);
	barrelSet(w, "Destructibles/Barrel_06", 4.4, 21.4);
	barrelSet(w, "Destructibles/Barrel_07", -6.6, 21);
	lightPole(w, "Destructibles/LightPole_01", -18.2, 36.4);
	lightPole(w, "Destructibles/LightPole_02", 1.6, 40.2);
	lightPole(w, "Destructibles/LightPole_03", 18.5, 36.1);
	lightPole(w, "Destructibles/LightPole_04", -6.4, 21.8);
	signPost(w, "Destructibles/Sign_01", 6.6, 32.6, .08);
	signPost(w, "Destructibles/Sign_02", -16.2, 32.8, -.1);
	signPost(w, "Destructibles/Sign_03", 7.8, -27.8, Math.PI);
}
var HOUSES = [
	[
		-21.2,
		8.3,
		-8.4,
		20.4
	],
	[
		-20.6,
		-6.4,
		-9,
		-.6
	],
	[
		-3.2,
		-3.2,
		16.4,
		17.2
	],
	[
		18.15,
		-5.4,
		25.55,
		14.2
	],
	[
		5.6,
		22.15,
		22.3,
		28.15
	],
	[
		24.7,
		19.1,
		32.55,
		28.05
	],
	[
		-5.15,
		-22.15,
		7.7,
		-10.55
	],
	[
		10.4,
		-22.4,
		22.2,
		-12.2
	],
	[
		-26.6,
		-22.3,
		-18.2,
		-14.4
	],
	[
		-17.4,
		-21.6,
		-10.2,
		-14.2
	],
	[
		-26.8,
		-13.2,
		-21.4,
		-6.6
	],
	[
		-26.6,
		1.6,
		-22.8,
		6.4
	],
	[
		-26.9,
		12.6,
		-22.6,
		18.8
	],
	[
		-27.6,
		21.2,
		-23.8,
		25.4
	],
	[
		-14.7,
		4.1,
		-8.6,
		8.15
	],
	[
		-40,
		-8,
		-32.5,
		2
	],
	[
		-38,
		10,
		-32.2,
		18
	],
	[
		35.2,
		-16,
		42,
		-8
	],
	[
		35.5,
		4,
		43,
		12.5
	],
	[
		6,
		-36,
		16,
		-29.5
	],
	[
		-18,
		-36,
		-8,
		-29.8
	],
	[
		22,
		34.5,
		31,
		41
	]
];
function hash(i) {
	const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return n - Math.floor(n);
}
function blocked(x, z, pad) {
	for (const [x0, z0, x1, z1] of HOUSES) {
		const a = Math.min(x0, x1) - pad;
		const b = Math.max(x0, x1) + pad;
		const c = Math.min(z0, z1) - pad;
		const d = Math.max(z0, z1) + pad;
		if (x > a && x < b && z > c && z < d) return true;
	}
	return false;
}
function lerp(a, b, t) {
	return [
		a[0] + (b[0] - a[0]) * t,
		a[1] + (b[1] - a[1]) * t,
		a[2] + (b[2] - a[2]) * t
	];
}
function add(a, b) {
	return [
		a[0] + b[0],
		a[1] + b[1],
		a[2] + b[2]
	];
}
function scale(a, s) {
	return [
		a[0] * s,
		a[1] * s,
		a[2] * s
	];
}
function norm(v) {
	const l = Math.hypot(v[0], v[1], v[2]) || 1;
	return [
		v[0] / l,
		v[1] / l,
		v[2] / l
	];
}
function cross(a, b) {
	return [
		a[1] * b[2] - a[2] * b[1],
		a[2] * b[0] - a[0] * b[2],
		a[0] * b[1] - a[1] * b[0]
	];
}
function tube(w, node, mat, a, b, r0, r1, sides = 7, steps = 5) {
	const axis = norm([
		b[0] - a[0],
		b[1] - a[1],
		b[2] - a[2]
	]);
	const tng = norm(cross(axis, Math.abs(axis[1]) > .92 ? [
		1,
		0,
		0
	] : [
		0,
		1,
		0
	]));
	const btg = norm(cross(axis, tng));
	const rings = [];
	for (let s = 0; s <= steps; s++) {
		const t = s / steps;
		const center = add(lerp(a, b, t), scale(tng, Math.sin(t * Math.PI) * .08));
		const r = r0 + (r1 - r0) * t;
		const ring = [];
		for (let i = 0; i < sides; i++) {
			const ang = i / sides * Math.PI * 2;
			const wobble = 1 + .08 * Math.sin(ang * 3 + s);
			ring.push(add(center, add(scale(tng, Math.cos(ang) * r * wobble), scale(btg, Math.sin(ang) * r * wobble))));
		}
		rings.push(ring);
	}
	for (let s = 0; s < steps; s++) {
		const ra = rings[s];
		const rb = rings[s + 1];
		for (let i = 0; i < sides; i++) {
			const j = (i + 1) % sides;
			const u0 = i / sides;
			const u1 = (i + 1) / sides;
			const v0 = s / steps;
			const v1 = (s + 1) / steps;
			w.addTri(node, mat, ...ra[i], ...rb[i], ...rb[j], [
				[u0 * 2, v0 * 3],
				[u0 * 2, v1 * 3],
				[u1 * 2, v1 * 3]
			]);
			w.addTri(node, mat, ...ra[i], ...rb[j], ...ra[j], [
				[u0 * 2, v0 * 3],
				[u1 * 2, v1 * 3],
				[u1 * 2, v0 * 3]
			]);
		}
	}
}
function leafCard(w, node, c, axis, size, slot) {
	const n = norm(axis);
	const u = norm(cross(n, Math.abs(n[1]) > .9 ? [
		1,
		0,
		0
	] : [
		0,
		1,
		0
	]));
	const v = norm(cross(n, u));
	const hu = scale(u, size * .5);
	const hv = scale(v, size * .72);
	const p00 = add(add(c, scale(hu, -1)), scale(hv, -1));
	const p10 = add(add(c, hu), scale(hv, -1));
	const p11 = add(add(c, hu), hv);
	const p01 = add(add(c, scale(hu, -1)), hv);
	const col = slot % 2;
	const row = Math.floor(slot / 2) % 2;
	const u0 = col * .5;
	const u1 = u0 + .5;
	const v0 = row * .5;
	const v1 = v0 + .5;
	w.addTri(node, "foliage", ...p00, ...p10, ...p11, [
		[u0, v0],
		[u1, v0],
		[u1, v1]
	]);
	w.addTri(node, "foliage", ...p00, ...p11, ...p01, [
		[u0, v0],
		[u1, v1],
		[u0, v1]
	]);
}
function canopy(w, node, origin, rx, ry, rz, count, seed) {
	for (let i = 0; i < count; i++) {
		const u = hash(seed + i * 3.1);
		const v = hash(seed + i * 5.7 + 2);
		const th = u * Math.PI * 2;
		const ph = Math.acos(2 * v - 1);
		const rad = .55 + .45 * hash(seed + i * 9.2);
		const c = [
			origin[0] + Math.sin(ph) * Math.cos(th) * rx * rad,
			origin[1] + Math.cos(ph) * ry * (.35 + .65 * rad),
			origin[2] + Math.sin(ph) * Math.sin(th) * rz * rad
		];
		const size = .42 + hash(seed + i) * .55;
		const ax = [
			hash(seed + i + 4) - .5,
			.15 + hash(seed + i + 6),
			hash(seed + i + 8) - .5
		];
		leafCard(w, node, c, ax, size, i);
		leafCard(w, node, c, [
			ax[2],
			ax[1],
			-ax[0]
		], size * .92, i + 1);
	}
}
function buildTree(w, node, height, seed, broad) {
	const lean = [
		(hash(seed) - .5) * .55,
		height,
		(hash(seed + 1) - .5) * .55
	];
	const base = [
		0,
		0,
		0
	];
	const top = [
		lean[0],
		height * (broad ? .58 : .72),
		lean[2]
	];
	tube(w, node, "bark", base, top, broad ? .38 : .24, .11, 6, 4);
	tube(w, node, "bark", base, [
		0,
		.55,
		0
	], broad ? .62 : .4, broad ? .36 : .22, 6, 1);
	for (let r = 0; r < 3; r++) {
		const yaw = r / 3 * Math.PI * 2 + hash(seed + r);
		const root = [
			Math.cos(yaw) * .85,
			.02,
			Math.sin(yaw) * .85
		];
		tube(w, node, "bark", [
			Math.cos(yaw) * .2,
			.15,
			Math.sin(yaw) * .2
		], root, .16, .05, 4, 1);
	}
	const branches = broad ? 4 : 3;
	for (let b = 0; b < branches; b++) {
		const origin = lerp(base, top, .38 + b / branches * .5);
		const yaw = hash(seed + b * 4) * Math.PI * 2;
		const rise = broad ? .4 + hash(seed + b) * 1.1 : 1.2 + hash(seed + b) * 1.6;
		const reach = (broad ? 2.6 : 1.35) * (.65 + hash(seed + b + 3));
		const tip = [
			origin[0] + Math.cos(yaw) * reach,
			origin[1] + rise,
			origin[2] + Math.sin(yaw) * reach
		];
		tube(w, node, "bark", origin, tip, .1, .028, 4, 2);
		const yaw2 = yaw + .7;
		const twig = [
			tip[0] + Math.cos(yaw2) * .95,
			tip[1] + .45,
			tip[2] + Math.sin(yaw2) * .95
		];
		tube(w, node, "bark", tip, twig, .04, .012, 4, 1);
		canopy(w, node, twig, broad ? 1.15 : .7, broad ? .7 : .9, broad ? 1.15 : .7, broad ? 4 : 3, seed + b * 20);
	}
	const crown = [
		top[0],
		top[1] + (broad ? 1.35 : 2),
		top[2]
	];
	if (broad) canopy(w, node, crown, 3.6, 2.3, 3.6, 14, seed);
	else canopy(w, node, [
		top[0],
		top[1] + 1.5,
		top[2]
	], 1.55, 3.3, 1.55, 10, seed + 20);
}
function disc(w, node, mat, x, z, rx, rz, y) {
	const segs = 10;
	const c = [
		x,
		y,
		z
	];
	for (let i = 0; i < segs; i++) {
		const a0 = i / segs * Math.PI * 2;
		const a1 = (i + 1) / segs * Math.PI * 2;
		const wob0 = .75 + hash(i + x * 2 + z) * .4;
		const wob1 = .75 + hash(i + 3 + x + z * 2) * .4;
		const p0 = [
			x + Math.cos(a0) * rx * wob0,
			y,
			z + Math.sin(a0) * rz * wob0
		];
		const p1 = [
			x + Math.cos(a1) * rx * wob1,
			y,
			z + Math.sin(a1) * rz * wob1
		];
		w.addTri(node, mat, ...c, ...p0, ...p1);
	}
}
function addNature(w) {
	const trees = [
		[
			-36.5,
			6,
			9.5,
			1
		],
		[
			-37.2,
			20,
			11,
			0
		],
		[
			-35.5,
			-16,
			8.5,
			1
		],
		[
			-12,
			36.5,
			10,
			1
		],
		[
			6,
			38,
			12,
			0
		],
		[
			27,
			37.5,
			9,
			1
		],
		[
			40,
			20,
			11,
			0
		],
		[
			41.5,
			2,
			8.8,
			1
		],
		[
			39,
			-22,
			10,
			1
		],
		[
			16,
			-34,
			9.2,
			1
		],
		[
			-2,
			-35,
			11.5,
			0
		],
		[
			-24,
			-35.5,
			8.4,
			1
		],
		[
			-46,
			8,
			12,
			0
		],
		[
			48,
			-4,
			10,
			1
		],
		[
			14,
			44,
			9,
			1
		],
		[
			-6,
			-8.2,
			7.2,
			1
		],
		[
			29.2,
			8.5,
			7.6,
			1
		],
		[
			1.2,
			-8.6,
			6.8,
			0
		]
	];
	let n = 0;
	for (const [x, z, h, broad] of trees) {
		if (blocked(x, z, 2.4)) continue;
		n += 1;
		const node = `Props/Trees/Tree_${String(n).padStart(2, "0")}`;
		w.setXform(node, {
			translation: [
				x,
				0,
				z
			],
			extras: {
				class: "tree",
				height: h,
				wind: broad > 0 ? "broadleaf" : "conifer"
			}
		});
		buildTree(w, node, h, n * 17.3, broad > 0);
	}
	[
		[
			2.2,
			21.5,
			2.4
		],
		[
			-4.5,
			23.2,
			1.8
		],
		[
			12.4,
			18.6,
			2.1
		],
		[
			-14.2,
			4.2,
			1.6
		],
		[
			28.4,
			14.2,
			1.9
		],
		[
			8.8,
			-8.4,
			2.2
		],
		[
			-12.8,
			-8.8,
			1.7
		],
		[
			16.2,
			30.5,
			1.5
		],
		[
			-2.4,
			27.4,
			2.6
		],
		[
			31.5,
			-2.2,
			1.4
		],
		[
			-30.5,
			28.2,
			1.8
		],
		[
			4.6,
			-26.2,
			2
		],
		[
			22.5,
			24.2,
			1.6
		],
		[
			-18.5,
			16.4,
			1.5
		],
		[
			33.2,
			22.4,
			1.7
		],
		[
			-1.2,
			19.4,
			1.3
		]
	].forEach(([x, z, r], i) => {
		if (blocked(x, z, .4)) return;
		disc(w, "Props/Dirt/Loose", "dirt_blow", x, z, r, r * (.7 + hash(i) * .5), .035 + i % 3 * .008);
	});
	[
		[
			3.4,
			24.6,
			1.15
		],
		[
			-6.2,
			22.4,
			.9
		],
		[
			11.2,
			16.8,
			1.3
		],
		[
			27.2,
			16.4,
			.85
		],
		[
			-13.4,
			2.8,
			1.05
		],
		[
			6.4,
			-7.2,
			1.2
		],
		[
			-8.6,
			-9.4,
			.75
		],
		[
			18.4,
			31.2,
			.95
		],
		[
			.6,
			28.6,
			1.4
		],
		[
			-28.8,
			8.2,
			.7
		],
		[
			21.6,
			23.4,
			1.05
		],
		[
			-16.8,
			14.6,
			.8
		],
		[
			32.4,
			21.2,
			.9
		],
		[
			2.8,
			18.2,
			1.1
		]
	].forEach(([x, z, r], i) => {
		if (blocked(x, z, .35)) return;
		disc(w, "Props/Puddles/Water", "puddle", x, z, r, r * .72, .028);
	});
}
function region(cx, cz) {
	const ix = Math.floor(cx / 10);
	const iz = Math.floor(cz / 10);
	let n = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
	n = Math.imul(n ^ n >>> 13, 1274126177);
	return ((n ^ n >>> 16) >>> 0) % 3;
}
function wallMaterial(node, cx, cz) {
	if (node.startsWith("Neighbors/")) return "mossy_brick";
	const bucket = region(cx, cz);
	if (node.startsWith("Mesh_Walls_Outer")) return bucket === 2 ? "cracked_concrete" : "sandstone";
	if (bucket === 1) return "peeling_paint";
	if (bucket === 2) return "cracked_concrete";
	return "clay_block";
}
function splitWall(part) {
	const buckets = /* @__PURE__ */ new Map();
	const idx = part.indices;
	const pos = part.positions;
	for (let t = 0; t < idx.length; t += 3) {
		const i0 = idx[t];
		const i1 = idx[t + 1];
		const i2 = idx[t + 2];
		const cx = (pos[i0 * 3] + pos[i1 * 3] + pos[i2 * 3]) / 3;
		const cz = (pos[i0 * 3 + 2] + pos[i1 * 3 + 2] + pos[i2 * 3 + 2]) / 3;
		const mat = wallMaterial(part.node, cx, cz);
		const list = buckets.get(mat) ?? [];
		list.push(i0, i1, i2);
		buckets.set(mat, list);
	}
	const out = [];
	for (const [material, tris] of buckets) {
		if (tris.length === 0) continue;
		out.push({
			...part,
			material,
			indices: new Uint32Array(tris)
		});
	}
	return out;
}
/** Reassign building surfaces. Does not touch Mesh_Ground sand, dirt, or grass. */
function varyArchitecture(parts) {
	const out = [];
	for (const part of parts) {
		const node = part.node;
		if (part.material === "concrete_block" && (node.startsWith("Mesh_Walls") || node.startsWith("Neighbors/Mesh_Walls") || node === "Mesh_Roofs")) {
			out.push(...splitWall(part));
			continue;
		}
		if (part.material === "concrete_roof") {
			out.push({
				...part,
				material: "clay_roof"
			});
			continue;
		}
		if (part.material === "corrugated_rust" && node.includes("Roof")) {
			out.push({
				...part,
				material: "roof_tiles"
			});
			continue;
		}
		if (part.material === "plaster" && node.includes("Floor")) {
			out.push({
				...part,
				material: "wood_floor"
			});
			continue;
		}
		if (part.material === "wood" && node.includes("Crate")) {
			out.push({
				...part,
				material: "worn_planks"
			});
			continue;
		}
		if (part.material === "wood" && (node.includes("Fence") || node.startsWith("Doors/"))) {
			out.push({
				...part,
				material: "timber"
			});
			continue;
		}
		out.push(part);
	}
	return out;
}
/** Organic island used by the preview mesh. Buildings stay on the flat pads. */
var HX = 168;
var HZ = 158;
var PADS = [
	[
		-50,
		-44,
		52,
		48
	],
	[
		-24,
		-82,
		36,
		-54
	],
	[
		56,
		-22,
		98,
		26
	],
	[
		34,
		64,
		98,
		124
	],
	[
		-76,
		66,
		-42,
		102
	],
	[
		-116,
		-14,
		-68,
		48
	]
];
function hash2(ix, iy) {
	let n = ix * 374761393 + iy * 668265263 | 0;
	n = Math.imul(n ^ n >>> 13, 1274126177);
	return ((n ^ n >>> 16) >>> 0) / 4294967295;
}
function noise(x, z) {
	const x0 = Math.floor(x);
	const z0 = Math.floor(z);
	const fx = x - x0;
	const fz = z - z0;
	const ux = fx * fx * (3 - 2 * fx);
	const uz = fz * fz * (3 - 2 * fz);
	const a = hash2(x0, z0);
	const b = hash2(x0 + 1, z0);
	const c = hash2(x0, z0 + 1);
	const d = hash2(x0 + 1, z0 + 1);
	return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function wobble(ang) {
	return .16 * Math.sin(ang * 2 + .5) + .11 * Math.sin(ang * 3 + 2.2) + .07 * Math.sin(ang * 5 + .4) + .04 * Math.sin(ang * 8 + 1.3);
}
/** 0 in the middle, about 1 on the waterline. Above 1 is the underwater shelf. */
function coastFactor(x, z) {
	const ang = Math.atan2(z, x);
	return Math.hypot(x / HX, z / HZ) / (1 + wobble(ang));
}
/** 0 on a building pad, 1 once the ground is clear to roll. */
function padMask(x, z) {
	let mask = 1;
	for (const [x0, z0, x1, z1] of PADS) {
		const dx = Math.max(x0 - x, x - x1, 0);
		const dz = Math.max(z0 - z, z - z1, 0);
		const t = Math.min(1, Math.hypot(dx, dz) / 16);
		mask = Math.min(mask, t);
	}
	return mask;
}
function islandHeight(x, z) {
	const f = coastFactor(x, z);
	const dock = Math.exp(-(x * x) / 512 - (z - 170) * (z - 170) / 16200);
	const bridge = Math.exp(-((x - 180) * (x - 180)) / 16200 - z * z / 392);
	const flat = Math.max(1 - padMask(x, z), dock, bridge);
	const broad = noise(x * .018, z * .018) - .5;
	const fine = noise(x * .055 + 4, z * .05) - .5;
	const dx = x + 132;
	const dz = z + 28;
	const hill = Math.exp(-(dx * dx + dz * dz) / 968) * 3.1 * (1 - flat);
	let y = -.04 + (broad * .55 + fine * .16) * (1 - flat) + hill;
	if (f > .72) {
		const t = Math.min(1, (f - .72) / .42);
		const sink = t * t * (3 - 2 * t) * (1 - flat * .85);
		y = y * (1 - sink) + -1.15 * sink;
	}
	return y;
}
function shoreNormal(x, z) {
	const e = 4;
	const dx = islandHeight(x + e, z) - islandHeight(x - e, z);
	const dz = islandHeight(x, z + e) - islandHeight(x, z - e);
	const nx = -dx;
	const ny = 8;
	const nz = -dz;
	const l = Math.hypot(nx, ny, nz) || 1;
	return [
		nx / l,
		ny / l,
		nz / l
	];
}
var WT = .34;
var STORY = 3.05;
var GROUND = "Mesh_Ground";
var OUTER = "Mesh_Walls_Outer";
var INNER = "Mesh_Walls_Inner";
var ROOFS = "Mesh_Roofs";
var FLOORS = "Mesh_Floors_Interior";
function doorsOn(wall, doors, fallback) {
	const list = (doors ?? []).filter((d) => d.wall === wall);
	if (list.length === 0) return fallback ?? [];
	return list.map((d) => ({
		along: d.along,
		width: d.width ?? 1.1,
		height: d.height ?? 2.15,
		sill: 0
	}));
}
function wallOpenings(wall, xa, xb, za, zb, doors, stories, wantWindows) {
	const doorOps = doorsOn(wall, doors);
	if (!wantWindows) return doorOps;
	const isX = wall === "n" || wall === "s";
	const lo = isX ? xa : za;
	const hi = isX ? xb : zb;
	const ww = .78;
	const wh = .95;
	const spacing = 3.15;
	const margin = 1.7;
	const blocked = (along) => doorOps.some((d) => Math.abs(d.along - along) < d.width / 2 + .75);
	const extra = [];
	for (let s = 0; s < stories; s++) {
		const sill = .95 + s * STORY;
		for (let a = lo + margin; a <= hi - margin + .01; a += spacing) if (!blocked(a) && a - lo > .8 && hi - a > .8) extra.push({
			along: a,
			width: ww,
			height: wh,
			sill
		});
	}
	return [...doorOps, ...extra];
}
var windowSerial = 0;
function addGlass(w, wall, along, plane, o) {
	if ((o.sill ?? 0) < .2) return;
	const t = .03;
	const sill = o.sill ?? .95;
	windowSerial += 1;
	const node = `Mesh_Windows/Window_${String(windowSerial).padStart(3, "0")}`;
	if (wall === "n" || wall === "s") w.box(node, "window", along - o.width / 2, sill, plane - t / 2, along + o.width / 2, sill + o.height, plane + t / 2);
	else w.box(node, "window", plane - t / 2, sill, along - o.width / 2, plane + t / 2, sill + o.height, along + o.width / 2);
}
function houseRect(w, x0, z0, x1, z1, opt = {}) {
	const t = opt.t ?? WT;
	const stories = opt.stories ?? 1;
	const wallH = STORY * stories;
	const wallMat = opt.wallMat ?? "clay_block";
	const roof = opt.roof ?? "flat";
	const roofMat = opt.roofMat ?? "clay_roof";
	const doors = opt.doors;
	const walls = opt.walls ?? INNER;
	const roofs = opt.roofs ?? ROOFS;
	const floors = opt.floors ?? FLOORS;
	const xa = Math.min(x0, x1);
	const xb = Math.max(x0, x1);
	const za = Math.min(z0, z1);
	const zb = Math.max(z0, z1);
	const wantWin = opt.windows !== false;
	w.box(walls, wallMat, xa - .06, -.12, za - .06, xb + .06, .06, zb + .06);
	const nOpen = wallOpenings("n", xa, xb, za, zb, doors, stories, wantWin);
	const sOpen = wallOpenings("s", xa, xb, za, zb, doors, stories, wantWin);
	const wOpen = wallOpenings("w", xa, xb, za, zb, doors, stories, wantWin);
	const eOpen = wallOpenings("e", xa, xb, za, zb, doors, stories, wantWin);
	w.wallX(walls, wallMat, za, xa, xb, 0, wallH, t, nOpen);
	w.wallX(walls, wallMat, zb, xa, xb, 0, wallH, t, sOpen);
	w.wallZ(walls, wallMat, xa, za, zb, 0, wallH, t, wOpen);
	w.wallZ(walls, wallMat, xb, za, zb, 0, wallH, t, eOpen);
	if (opt.glass !== false && wantWin) {
		for (const o of nOpen) addGlass(w, "n", o.along, za, o);
		for (const o of sOpen) addGlass(w, "s", o.along, zb, o);
		for (const o of wOpen) addGlass(w, "w", o.along, xa, o);
		for (const o of eOpen) addGlass(w, "e", o.along, xb, o);
	}
	w.floor(floors, "wood_floor", xa + t * .4, za + t * .4, xb - t * .4, zb - t * .4, 0, .07);
	if (stories === 2) w.floor(floors, "wood_floor", xa + t * .5, za + t * .5, xb - t * .5, zb - t * .5, STORY, .12);
	if (roof === "flat") {
		w.floor(roofs, roofMat, xa - .12, za - .12, xb + .12, zb + .12, wallH, .2);
		w.parapet(roofs, wallMat, xa - .08, za - .08, xb + .08, zb + .08, wallH + .2, .46, .15);
	} else if (roof === "gable-x") w.gableRoof(roofs, walls, roofMat, wallMat, xa, xb, za, zb, wallH, opt.rise ?? 1.55, "x");
	else if (roof === "gable-z") w.gableRoof(roofs, walls, roofMat, wallMat, xa, xb, za, zb, wallH, opt.rise ?? 1.7, "z");
	if (opt.rooms !== false && xb - xa > 7.2 && zb - za > 6.2) {
		const mx = (xa + xb) / 2;
		const mz = (za + zb) / 2;
		innerWallZ(w, mx, za + t, zb - t, wallH, [{
			along: mz,
			width: 1.05,
			height: 2.1
		}], .28, walls);
		if (zb - za > 10 || xb - xa > 11) innerWallX(w, mz, xa + t, xb - t, wallH, [{
			along: mx,
			width: 1.05,
			height: 2.1
		}], .28, walls);
	}
}
function hvac(w, node, x, y, z) {
	w.boxC(node, "trim", x, y + .22, z, .85, .44, .7);
	w.boxC(node, "trim", x, y + .48, z, .7, .12, .55);
}
function dish(w, node, x, y, z) {
	w.cylinder(node, "trim", x, y, z, .04, .55, 8, true);
	w.cylinder(node, "trim", x + .15, y + .45, z, .38, .05, 12, true);
}
function shed(w, x0, z0, x1, z1, roofMat, ridge, door) {
	houseRect(w, x0, z0, x1, z1, {
		stories: 1,
		roof: ridge === "x" ? "gable-x" : "gable-z",
		roofMat,
		rise: .95,
		windows: false,
		rooms: false,
		doors: door ? [door] : [{
			wall: "s",
			along: (x0 + x1) / 2
		}],
		t: .28
	});
}
function innerWallX(w, z, x0, x1, h = 3.05, openings = [], t = .28, node = INNER) {
	w.wallX(node, "peeling_paint", z, x0, x1, 0, h, t, openings);
}
function innerWallZ(w, x, z0, z1, h = 3.05, openings = [], t = .28, node = INNER) {
	w.wallZ(node, "peeling_paint", x, z0, z1, 0, h, t, openings);
}
function grassPatch(w, x0, z0, x1, z1) {
	w.floor(GROUND, "grass", x0, z0, x1, z1, .04, .05);
}
function dirtPath(w, x0, z0, x1, z1) {
	w.floor(GROUND, "dirt", x0, z0, x1, z1, .03, .045);
}
function buildCompound() {
	const w = new World();
	const PROPS = "Props/RoofDetails";
	w.floor(GROUND, "sand", -48, -42, 50, 46, -.08, .08);
	dirtPath(w, -48, 32.5, 50, 44);
	dirtPath(w, -30, -30, 36, 32);
	dirtPath(w, -8.6, -10, -4.2, 22);
	dirtPath(w, -4, -10.2, 9, -3.6);
	dirtPath(w, 16.2, -6, 18.6, 22);
	dirtPath(w, -22, 20.2, 25, 22.2);
	dirtPath(w, -1, 16.8, 5.5, 29);
	dirtPath(w, 2.2, -25, 6.4, -10);
	grassPatch(w, 25.8, 8.4, 32.4, 18.2);
	grassPatch(w, 8.4, 8.6, 15.6, 16.4);
	grassPatch(w, .2, 4.2, 7.8, 8.2);
	grassPatch(w, -20.4, -.2, -9.2, 3.4);
	grassPatch(w, 11.5, -21.5, 16.2, -16.8);
	grassPatch(w, -26, -24, -18.5, -20.5);
	grassPatch(w, 19, 1, 24.2, 6.5);
	const H = 3.38;
	const T = .4;
	const xW = -29.2;
	const xE = 33.4;
	const zN = -25.4;
	const zS = 29.2;
	w.wallX(OUTER, "sandstone", zS, xW, -.2, 0, H, T);
	w.wallX(OUTER, "sandstone", zS, 3.4, xE, 0, H, T);
	w.box(OUTER, "sandstone", -.55, 0, 28.75, -.05, 3.55, 29.75);
	w.box(OUTER, "sandstone", 3.25, 0, 28.75, 3.8, 3.55, 29.75);
	hingedGate(w, "Doors/Door_Main_Gate_Left", -.05, zS, 1.6, 2.7, .08, -1, "metal_gate");
	hingedGate(w, "Doors/Door_Main_Gate_Right", 3.3, zS, 1.6, 2.7, .08, 1, "metal_gate");
	w.wallX(OUTER, "sandstone", zN, xW, 2.2, 0, H, T);
	w.wallX(OUTER, "sandstone", zN, 5.6, 30.4, 0, H, T);
	w.box(OUTER, "sandstone", 1.9, 0, -25.9, 2.35, 3.4, -24.9);
	w.box(OUTER, "sandstone", 5.45, 0, -25.9, 5.9, 3.4, -24.9);
	hingedGate(w, "Doors/Door_North_Gate_Left", 2.35, zN, 1.5, 2.65, .08, -1, "timber");
	hingedGate(w, "Doors/Door_North_Gate_Right", 5.45, zN, 1.45, 2.65, .08, 1, "timber");
	w.wallZ(OUTER, "sandstone", xW, zN, -9.5, 0, H, T);
	w.wallX(OUTER, "sandstone", -9.5, xW, -27.4, 0, H, T);
	w.wallZ(OUTER, "sandstone", -27.4, -9.5, 8.6, 0, H, T);
	w.wallX(OUTER, "sandstone", 8.6, xW, -27.4, 0, H, T);
	w.wallZ(OUTER, "sandstone", xW, 8.6, zS, 0, H, T);
	w.wallZ(OUTER, "sandstone", xE, 18.4, zS, 0, H, T);
	w.wallX(OUTER, "sandstone", 18.4, 31, xE, 0, H, T);
	w.wallZ(OUTER, "sandstone", 31, -3.8, 18.4, 0, H, T);
	w.wallX(OUTER, "sandstone", -3.8, 31, xE, 0, H, T);
	w.wallZ(OUTER, "sandstone", xE, -22.2, -3.8, 0, H, T);
	w.wallX(OUTER, "sandstone", -25.229999999999997, 30.2, 33.4, 0, 4.85, .34, [{
		along: 31.8,
		width: .72,
		height: 1,
		sill: 1.2
	}]);
	w.wallX(OUTER, "sandstone", -22.419999999999998, 30.2, 33.4, 0, 4.85, .34, [{
		along: 31.8,
		width: .95,
		height: 2.15,
		sill: 0
	}]);
	w.wallZ(OUTER, "sandstone", 30.37, zN, -22.25, 0, 4.85, .34);
	w.wallZ(OUTER, "sandstone", 33.23, zN, -22.25, 0, 4.85, .34, [{
		along: -23.849999999999998,
		width: .72,
		height: 1,
		sill: 1.2
	}]);
	w.floor(FLOORS, "wood_floor", 30.4, -25.2, 33.2, -22.45, 0, .07);
	w.floor(ROOFS, "clay_roof", 30.2, zN, 33.4, -22.25, 4.85, .16);
	w.parapet(ROOFS, "sandstone", 30.25, -25.349999999999998, 33.35, -22.299999999999997, 5.01, .5, .16);
	addGlass(w, "n", 31.8, -25.229999999999997, {
		along: 31.8,
		width: .72,
		height: 1,
		sill: 1.2
	});
	addGlass(w, "e", -23.849999999999998, 33.23, {
		along: -23.849999999999998,
		width: .72,
		height: 1,
		sill: 1.2
	});
	w.box(OUTER, "sandstone", -29.25, H, 28.7, -28.349999999999998, 3.9299999999999997, 29.349999999999998);
	w.box(OUTER, "sandstone", 32.55, H, 28.7, 33.449999999999996, 3.9299999999999997, 29.349999999999998);
	houseRect(w, -21.2, 8.3, -8.4, 20.4, {
		stories: 2,
		roof: "flat",
		doors: [{
			wall: "e",
			along: 14.6
		}, {
			wall: "s",
			along: -12.2
		}]
	});
	w.tank(PROPS, -19.6, 10.2, 6.5);
	hvac(w, PROPS, -14.4, 6.5, 12.6);
	hvac(w, PROPS, -11.2, 6.5, 16.8);
	dish(w, PROPS, -16.8, 6.5, 18.6);
	w.boxC(PROPS, "trim", -13.5, 6.72, 9.6, .7, .45, .55);
	hingedDoor(w, "Doors/Door_01", "e", 14.6, -8.4);
	hingedDoor(w, "Doors/Door_South_01", "s", -12.2, 20.4);
	const wcx0 = -21.2, wcx1 = -8.4, wcz0 = -.6, wcz1 = 8.3;
	w.box(INNER, "clay_block", wcx0, -.1, wcz0, wcx1, .06, wcz1);
	w.wallX(INNER, "clay_block", wcz0, wcx0, wcx1, 0, 3.05, .3, [{
		along: -14.8,
		width: 1.1,
		height: 2.1
	}]);
	w.wallZ(INNER, "clay_block", wcx0, wcz0, wcz1, 0, 3.05, .3);
	w.wallZ(INNER, "clay_block", wcx1, wcz0, wcz1, 0, 3.05, .3, [{
		along: 3.8,
		width: 1.1,
		height: 2.1
	}]);
	innerWallZ(w, -14.9, wcz0, wcz1, 3, [{
		along: 3.6,
		width: 1,
		height: 2.05
	}]);
	innerWallX(w, 3.9, wcx0, -14.9, 3, [{
		along: -18,
		width: 1,
		height: 2.05
	}]);
	w.floor(FLOORS, "wood_floor", -21, -.39999999999999997, -8.6, 8.100000000000001, 0, .06);
	w.gableRoof(ROOFS, INNER, "corrugated_blue", "cracked_concrete", -14.7, -8.6, 4.1, 8.15, 2.45, .7, "x", .12);
	hingedDoor(w, "Doors/Door_02", "e", 3.8, wcx1);
	houseRect(w, -20.6, -6.4, -9, -.6, {
		stories: 1,
		roof: "none",
		wallMat: "cracked_concrete",
		windows: false,
		rooms: false,
		doors: [{
			wall: "n",
			along: -14.8
		}, {
			wall: "e",
			along: -3.4
		}]
	});
	innerWallZ(w, -14.8, -6.4, -.6, 2.9, [{
		along: -3.5,
		width: .95,
		height: 2
	}]);
	hingedDoor(w, "Doors/Door_03", "n", -14.8, -6.4);
	const cx0 = -3.15, cx1 = 16.15, cz0 = -3.35, cz1 = 16.9;
	w.box(INNER, "clay_block", cx0, -.12, cz0, cx1, .05, cz1);
	w.floor(FLOORS, "wood_floor", -3, -3.2, 15.999999999999998, 16.75, 0, .07);
	const CH = 3.12;
	const CT = .32;
	w.wallX(INNER, "clay_block", cz0, cx0, cx1, 0, CH, CT, [
		{
			along: 1.4,
			width: 1.1,
			height: 2.15
		},
		{
			along: 9.6,
			width: 1.1,
			height: 2.15
		},
		{
			along: 5.5,
			width: .78,
			height: .95,
			sill: .95
		},
		{
			along: 13.2,
			width: .78,
			height: .95,
			sill: .95
		}
	]);
	w.wallX(INNER, "clay_block", cz1, cx0, cx1, 0, CH, CT, [
		{
			along: 2.8,
			width: 1.2,
			height: 2.2
		},
		{
			along: 8.4,
			width: .78,
			height: .95,
			sill: .95
		},
		{
			along: 13,
			width: .78,
			height: .95,
			sill: .95
		}
	]);
	w.wallZ(INNER, "clay_block", cx0, cz0, cz1, 0, CH, CT, [
		{
			along: 6.4,
			width: 1.1,
			height: 2.15
		},
		{
			along: 2.2,
			width: .78,
			height: .95,
			sill: .95
		},
		{
			along: 11.2,
			width: .78,
			height: .95,
			sill: .95
		}
	]);
	w.wallZ(INNER, "clay_block", cx1, cz0, cz1, 0, CH, CT, [
		{
			along: 2.2,
			width: 1.05,
			height: 2.1
		},
		{
			along: 11.8,
			width: 1.05,
			height: 2.1
		},
		{
			along: 6.8,
			width: .78,
			height: .95,
			sill: .95
		}
	]);
	innerWallZ(w, 3.35, cz0, 8.7, CH, [{
		along: 2.4,
		width: 1,
		height: 2.05
	}], .3);
	innerWallZ(w, 8.15, 4.15, cz1, CH, [{
		along: 7.2,
		width: 1,
		height: 2.05
	}, {
		along: 13.4,
		width: 1,
		height: 2.05
	}], .3);
	innerWallZ(w, 12.35, cz0, 9.2, CH, [{
		along: 1.6,
		width: 1,
		height: 2.05
	}], .3);
	innerWallX(w, 4.15, cx0, 8.15, CH, [{
		along: .4,
		width: 1,
		height: 2.05
	}, {
		along: 5.6,
		width: 1,
		height: 2.05
	}], .3);
	innerWallX(w, 8.7, 3.35, cx1, CH, [{
		along: 10.4,
		width: 1.05,
		height: 2.05
	}], .3);
	innerWallX(w, 12.55, cx0, 8.15, CH, [{
		along: 1.1,
		width: 1,
		height: 2.05
	}], .3);
	innerWallZ(w, 5.7, 12.55, cz1, CH, [{
		along: 14.7,
		width: .95,
		height: 2
	}], .28);
	innerWallX(w, 1.15, 12.35, cx1, CH, [{
		along: 14.2,
		width: .95,
		height: 2
	}], .28);
	innerWallZ(w, 10.4, 8.7, 12.4, 2.7, [], .26);
	w.gableRoof(ROOFS, INNER, "clay_roof", "clay_block", -3, 3.2, 8.85, 12.4, 2.55, .85, "x", .08);
	w.floor(ROOFS, "roof_tiles", 3.5, 8.9, 8, 12.35, 2.62, .07);
	w.floor(ROOFS, "corrugated_blue", 8.3, 4.3, 12.2, 8.5, 2.5, .07);
	hingedDoor(w, "Doors/Door_04", "n", 1.4, cz0);
	hingedDoor(w, "Doors/Door_05", "s", 2.8, cz1);
	hingedDoor(w, "Doors/Door_06", "w", 6.4, cx0);
	grassPatch(w, 8.4, 8.9, 15.7, 16.4);
	grassPatch(w, -2.6, 4.4, 2.9, 8.3);
	houseRect(w, 18.15, -5.4, 25.55, 14.2, {
		stories: 2,
		roof: "gable-z",
		roofMat: "clay_roof",
		rise: 1.85,
		doors: [{
			wall: "w",
			along: 2.4
		}, {
			wall: "n",
			along: 21.8
		}]
	});
	hingedDoor(w, "Doors/Door_07", "w", 2.4, 18.15);
	hingedDoor(w, "Doors/Door_08", "n", 21.8, -5.4);
	w.wallZ(INNER, "clay_block", 25.55, 8.2, 18.5, 0, 2.55, .28, [{
		along: 13.2,
		width: 1,
		height: 2
	}]);
	w.wallZ(INNER, "clay_block", 32.5, 8.2, 18.5, 0, 2.55, .28);
	w.wallX(INNER, "clay_block", 8.2, 25.55, 32.5, 0, 2.55, .28);
	w.wallX(INNER, "clay_block", 18.5, 25.55, 32.5, 0, 2.55, .28, [{
		along: 28.8,
		width: 1,
		height: 2
	}]);
	w.floor(GROUND, "sand", 25.7, 8.35, 32.35, 18.35, 0, .05);
	hingedDoor(w, "Doors/Door_09", "w", 13.2, 25.55, "timber", 1, 2);
	w.wallX(INNER, "clay_block", 21.5, -9.4, 3.6, 0, 2.7, .28, [{
		along: -4.2,
		width: 1.05,
		height: 2.05
	}]);
	w.wallZ(INNER, "clay_block", -9.4, 21.5, 28.7, 0, 2.7, .28);
	w.wallZ(INNER, "clay_block", 3.6, 21.5, 28.7, 0, 2.7, .28, [{
		along: 24.6,
		width: 1,
		height: 2
	}]);
	w.floor(FLOORS, "wood_floor", -9.2, 21.7, 3.4, 28.5, 0, .06);
	shed(w, -8.9, 22, -3.6, 25.9, "corrugated_blue", "x", {
		wall: "s",
		along: -6.2
	});
	shed(w, -2.6, 22.4, 2.8, 26.6, "corrugated_blue", "x", {
		wall: "n",
		along: .1
	});
	hingedDoor(w, "Doors/Door_10", "s", -6.2, 25.9, "timber", 1.05, 2.05);
	hingedDoor(w, "Doors/Door_11", "n", .1, 22.4);
	houseRect(w, 5.6, 22.15, 22.3, 28.15, {
		stories: 1,
		roof: "gable-x",
		roofMat: "roof_tiles",
		rise: 1.45,
		doors: [{
			wall: "n",
			along: 10.4
		}, {
			wall: "n",
			along: 16.8
		}]
	});
	hingedDoor(w, "Doors/Door_12", "n", 10.4, 22.15);
	hingedDoor(w, "Doors/Door_13", "n", 16.8, 22.15);
	houseRect(w, 24.7, 19.1, 32.55, 28.05, {
		stories: 2,
		roof: "gable-x",
		roofMat: "clay_roof",
		rise: 1.5,
		doors: [{
			wall: "w",
			along: 24.4,
			width: 1.05
		}]
	});
	hingedDoor(w, "Doors/Door_14", "w", 24.4, 24.7, "door_red");
	w.tank(PROPS, 30.9, 21, 7.7, .48, .95);
	w.tank(PROPS, 29.5, 21, 7.7, .42, .82);
	houseRect(w, -5.15, -22.15, 7.7, -10.55, {
		stories: 2,
		roof: "flat",
		doors: [{
			wall: "s",
			along: 1.2
		}]
	});
	w.tank(PROPS, -3.4, -20.6, 6.5);
	w.tank(PROPS, -2.1, -20.6, 6.5, .4, .7);
	hvac(w, PROPS, 1.4, 6.5, -16.2);
	hvac(w, PROPS, 4.6, 6.5, -12.8);
	w.boxC(PROPS, "trim", -.4, 6.72, -13.4, .8, .4, .6);
	hingedDoor(w, "Doors/Door_15", "s", 1.2, -10.55);
	houseRect(w, 10.4, -22.4, 22.2, -12.2, {
		stories: 1,
		roof: "gable-x",
		roofMat: "roof_tiles",
		rise: 1.6,
		doors: [{
			wall: "s",
			along: 14.6
		}, {
			wall: "w",
			along: -17.4
		}]
	});
	w.wallZ(INNER, "clay_block", 16.6, -12.2, -9.6, 0, 2.4, .26);
	w.wallX(INNER, "clay_block", -9.6, 10.4, 16.6, 0, 2.4, .26);
	hingedDoor(w, "Doors/Door_16", "s", 14.6, -12.2);
	houseRect(w, -26.6, -22.3, -18.2, -14.4, {
		stories: 1,
		roof: "gable-x",
		roofMat: "clay_roof",
		rise: 1.35,
		rooms: false,
		wallMat: "mossy_brick",
		doors: [{
			wall: "s",
			along: -22.4
		}]
	});
	hingedDoor(w, "Doors/Door_17", "s", -22.4, -14.4);
	houseRect(w, -17.4, -21.6, -10.2, -14.2, {
		stories: 1,
		roof: "gable-z",
		roofMat: "roof_tiles",
		rise: 1.4,
		rooms: false,
		doors: [{
			wall: "s",
			along: -13.6
		}]
	});
	hingedDoor(w, "Doors/Door_18", "s", -13.6, -14.2);
	w.wallZ(INNER, "clay_block", -17.8, -21.5, -14.3, 0, 3.05, .36);
	houseRect(w, -26.8, -13.2, -21.4, -6.6, {
		stories: 1,
		roof: "flat",
		windows: true,
		rooms: false,
		doors: [{
			wall: "e",
			along: -9.8
		}]
	});
	hingedDoor(w, "Doors/Door_19", "e", -9.8, -21.4);
	houseRect(w, -26.6, 1.6, -22.8, 6.4, {
		stories: 1,
		roof: "gable-x",
		roofMat: "clay_roof",
		rise: .85,
		windows: false,
		rooms: false,
		doors: [{
			wall: "e",
			along: 4
		}],
		t: .26
	});
	hingedDoor(w, "Doors/Door_20", "e", 4, -22.8, "timber", 1.05, 2.1);
	houseRect(w, -26.9, 12.6, -22.6, 18.8, {
		stories: 1,
		roof: "gable-z",
		roofMat: "clay_roof",
		rise: 1.1,
		rooms: false,
		doors: [{
			wall: "e",
			along: 15.6
		}],
		walls: INNER
	});
	hingedDoor(w, "Doors/Door_21", "e", 15.6, -22.6);
	houseRect(w, -27.6, 21.2, -23.8, 25.4, {
		stories: 1,
		roof: "flat",
		windows: false,
		rooms: false,
		doors: [{
			wall: "e",
			along: 23.2
		}],
		t: .26
	});
	hingedDoor(w, "Doors/Door_22", "e", 23.2, -23.8);
	const nb = {
		walls: "Neighbors/Mesh_Walls",
		roofs: "Neighbors/Mesh_Roofs",
		floors: "Neighbors/Mesh_Floors",
		windows: false,
		rooms: false,
		wallMat: "mossy_brick"
	};
	houseRect(w, -40, -8, -32.5, 2, {
		...nb,
		stories: 1,
		roof: "gable-x",
		roofMat: "clay_roof",
		rise: 1.2
	});
	houseRect(w, -38, 10, -32.2, 18, {
		...nb,
		stories: 1,
		roof: "flat"
	});
	houseRect(w, 35.2, -16, 42, -8, {
		...nb,
		stories: 1,
		roof: "gable-z",
		roofMat: "roof_tiles",
		rise: 1.1
	});
	houseRect(w, 35.5, 4, 43, 12.5, {
		...nb,
		stories: 1,
		roof: "flat"
	});
	houseRect(w, 6, -36, 16, -29.5, {
		...nb,
		stories: 1,
		roof: "gable-x",
		roofMat: "clay_roof",
		rise: 1.2
	});
	houseRect(w, -18, -36, -8, -29.8, {
		...nb,
		stories: 1,
		roof: "flat"
	});
	houseRect(w, 22, 34.5, 31, 41, {
		...nb,
		stories: 1,
		roof: "gable-x",
		roofMat: "clay_roof"
	});
	addIsland(w);
	addVehicles(w);
	addDestructibles(w);
	addNature(w);
	scatterWear(w);
	w.helper("Gameplay_Points/PlayerSpawn", 1.6, .05, 26.4, "player_spawn");
	w.helper("Gameplay_Points/NorthMarker", 0, .08, -24.4, "north");
	w.box("Gameplay_Points/NorthMarker", "trim", -.08, .08, -.2, .08, .14, 2.2);
	w.helper("Gameplay_Points/Explosion_Point", 8.1, .9, 19.55, "explosion");
	w.helper("Gameplay_Points/Smoke_Point", 8.25, 1.4, 19.9, "smoke");
	w.helper("Gameplay_Points/Fire_Point", 8.1, .85, 19.35, "fire");
	w.helper("Gameplay_Points/Debris_Point", 8.7, .2, 20.3, "debris");
	const scene = w.finalize();
	scene.parts = varyArchitecture(scene.parts);
	return scene;
}
function addSpit(w, ax, az, bx, bz, width0, width1) {
	const steps = 20;
	const dx = bx - ax;
	const dz = bz - az;
	const len = Math.hypot(dx, dz) || 1;
	const px = -dz / len;
	const pz = dx / len;
	const up = [
		0,
		1,
		0
	];
	for (let i = 0; i < steps; i++) {
		const t0 = i / steps;
		const t1 = (i + 1) / steps;
		const xA = ax + dx * t0;
		const zA = az + dz * t0;
		const xB = ax + dx * t1;
		const zB = az + dz * t1;
		const wA = width0 + (width1 - width0) * t0;
		const wB = width0 + (width1 - width0) * t1;
		const yA = Math.max(islandHeight(xA, zA), -.2 - t0 * t0 * .9) + .05;
		const yB = Math.max(islandHeight(xB, zB), -.2 - t1 * t1 * .9) + .05;
		const mat = t0 > .72 ? "sand" : "dirt";
		w.addGroundTri(GROUND, mat, xA + px * wA, yA, zA + pz * wA, xA - px * wA, yA, zA - pz * wA, xB - px * wB, yB, zB - pz * wB, up, up, up);
		w.addGroundTri(GROUND, mat, xA + px * wA, yA, zA + pz * wA, xB - px * wB, yB, zB - pz * wB, xB + px * wB, yB, zB + pz * wB, up, up, up);
	}
}
function addIsland(w) {
	const x0 = -250;
	const z0 = -230;
	const step = 6;
	const yard = (x, z) => x > -49 && x < 51 && z > -43 && z < 47;
	const cols = Math.ceil(560 / step);
	const rows = Math.ceil(530 / step);
	const inside = [];
	const h = [];
	const nrm = [];
	const px = [];
	const pz = [];
	const at = (ix, iz) => iz * 95 + ix;
	const project = (x, z) => {
		if (coastFactor(x, z) <= 1.02) return [x, z];
		let x2 = x;
		let z2 = z;
		for (let k = 0; k < 10; k++) {
			const f = coastFactor(x2, z2);
			if (f <= 1.02) break;
			const e = 3;
			const dx = coastFactor(x2 + e, z2) - coastFactor(x2 - e, z2);
			const dz = coastFactor(x2, z2 + e) - coastFactor(x2, z2 - e);
			const len = Math.hypot(dx, dz) || 1;
			const move = Math.min(14, (f - 1.02) * 90);
			x2 -= dx / len * move;
			z2 -= dz / len * move;
		}
		return [x2, z2];
	};
	for (let iz = 0; iz <= rows; iz++) for (let ix = 0; ix <= cols; ix++) {
		const x = x0 + ix * step;
		const z = z0 + iz * step;
		const on = coastFactor(x, z) <= 1.02;
		inside.push(on);
		const [sx, sz] = project(x, z);
		px.push(sx);
		pz.push(sz);
		h.push(islandHeight(sx, sz));
		nrm.push(shoreNormal(sx, sz));
	}
	for (let iz = 0; iz < rows; iz++) for (let ix = 0; ix < cols; ix++) {
		const i00 = at(ix, iz);
		const i10 = at(ix + 1, iz);
		const i11 = at(ix + 1, iz + 1);
		const i01 = at(ix, iz + 1);
		if (![
			inside[i00],
			inside[i10],
			inside[i11],
			inside[i01]
		].some(Boolean)) continue;
		const xa = px[i00];
		const xb = px[i10];
		const xc = px[i11];
		const xd = px[i01];
		const za = pz[i00];
		const zb = pz[i10];
		const zc = pz[i11];
		const zd = pz[i01];
		if (yard(xa, za) && yard(xb, zb) && yard(xc, zc) && yard(xd, zd)) continue;
		const cx = (xa + xb + xc + xd) * .25;
		const cz = (za + zb + zc + zd) * .25;
		const f = coastFactor(cx, cz);
		const blob = Math.sin(cx * .02) * Math.cos(cz * .017);
		const mat = f > .8 ? "sand" : f > .7 ? "dirt" : blob > .45 && f < .5 ? "grass" : "sand";
		w.addGroundTri(GROUND, mat, xa, h[i00], za, xd, h[i01], zd, xc, h[i11], zc, nrm[i00], nrm[i01], nrm[i11]);
		w.addGroundTri(GROUND, mat, xa, h[i00], za, xc, h[i11], zc, xb, h[i10], zb, nrm[i00], nrm[i11], nrm[i10]);
	}
	addSpit(w, 0, 128, 0, 246, 18, 7);
	addSpit(w, 132, 0, 252, 0, 14, 6);
	dirtPath(w, -6, 46, 6, 122);
	dirtPath(w, -6, -82, 6, -42);
	dirtPath(w, 50, -3, 150, 3);
	dirtPath(w, -112, -3, -48, 3);
	const outer = {
		walls: "Neighbors/Mesh_Walls",
		roofs: "Neighbors/Mesh_Roofs",
		floors: "Neighbors/Mesh_Floors",
		windows: true,
		rooms: false
	};
	houseRect(w, -20, -78, -6, -58, {
		...outer,
		stories: 1,
		roof: "gable-x",
		roofMat: "clay_roof",
		wallMat: "clay_block"
	});
	houseRect(w, -4, -76, 12, -60, {
		...outer,
		stories: 2,
		roof: "flat",
		wallMat: "sandstone"
	});
	houseRect(w, 16, -74, 32, -58, {
		...outer,
		stories: 1,
		roof: "gable-z",
		roofMat: "roof_tiles",
		wallMat: "mossy_brick"
	});
	houseRect(w, 62, -18, 78, -4, {
		...outer,
		stories: 1,
		roof: "gable-x",
		roofMat: "clay_roof",
		wallMat: "cracked_concrete"
	});
	houseRect(w, 64, 6, 86, 22, {
		...outer,
		stories: 2,
		roof: "flat",
		wallMat: "sandstone"
	});
	houseRect(w, 70, 70, 92, 88, {
		...outer,
		stories: 1,
		roof: "gable-z",
		roofMat: "roof_tiles",
		wallMat: "clay_block"
	});
	houseRect(w, 40, 96, 62, 118, {
		...outer,
		stories: 1,
		roof: "flat",
		wallMat: "mossy_brick"
	});
	houseRect(w, -70, 72, -48, 96, {
		...outer,
		stories: 1,
		roof: "gable-x",
		roofMat: "clay_roof",
		wallMat: "clay_block"
	});
	houseRect(w, -110, -8, -88, 14, {
		...outer,
		stories: 2,
		roof: "flat",
		wallMat: "sandstone"
	});
	houseRect(w, -96, 24, -74, 42, {
		...outer,
		stories: 1,
		roof: "gable-x",
		roofMat: "roof_tiles",
		wallMat: "cracked_concrete"
	});
	w.floor(GROUND, "concrete_block", 160, -3.2, 248, 3.2, .15, .18);
	for (let i = 0; i < 6; i++) {
		const x = 168 + i * 14;
		w.box(OUTER, "sandstone", x, -1.2, -2.4, x + .7, .2, -1.6);
		w.box(OUTER, "sandstone", x, -1.2, 1.6, x + .7, .2, 2.4);
	}
	w.box(OUTER, "sandstone", 162, .35, -3.2, 246, 1.15, -2.7);
	w.box(OUTER, "sandstone", 162, .35, 2.7, 246, 1.15, 3.2);
	addDock(w);
}
/** Timber pier off the south shore, deck just above the water. */
function addDock(w) {
	const node = "Props/Dock";
	const x0 = -2.4;
	const x1 = 2.4;
	const z0 = 148;
	const z1 = 236;
	w.floor(node, "worn_planks", x0, z0, x1, z1, .08, .14);
	w.box(node, "timber", -2.56, -.55, z0, -2.34, .1, z1);
	w.box(node, "timber", 2.34, -.55, z0, 2.56, .1, z1);
	for (let z = 153; z < 234; z += 7) {
		w.box(node, "timber", -2.48, -1.7, z, -2.2199999999999998, .1, z + .22);
		w.box(node, "timber", 2.2199999999999998, -1.7, z, 2.48, .1, z + .22);
	}
	w.floor(node, "worn_planks", -9.2, 235.7, 9.2, 243.2, .08, .16);
	w.box(node, "timber", -9.4, -.55, 242.7, 9.4, .1, 243.35);
	w.box(node, "timber", -9.05, -1.55, 242.2, -8.7, 1.45, 242.55);
	w.box(node, "timber", 8.7, -1.55, 242.2, 9.05, 1.45, 242.55);
	w.box(node, "timber", -8.9, -1.55, 236.4, -8.55, 1.35, 236.75);
	w.box(node, "timber", 8.55, -1.55, 236.4, 8.9, 1.35, 236.75);
	w.crate(node, -5.4, .24, 238.6, .7);
	w.crate(node, -4.5, .24, 239.3, .5);
	w.crate(node, 5.1, .24, 238.2, .62);
	w.barrel(node, 6.4, 240.4, .24);
	w.barrel(node, 5.7, 241, .24);
}
function wearHash(a, b) {
	let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
	n = Math.imul(n ^ n >>> 13, 1274126177);
	return ((n ^ n >>> 16) >>> 0) / 4294967295;
}
function stamp(w, node, x, y, z, nx, ny, nz, ux, uy, uz, width, height, col, row) {
	const u0 = col / 4;
	const u1 = (col + 1) / 4;
	const v0 = row / 4;
	const v1 = (row + 1) / 4;
	w.decal(node, x, y, z, nx, ny, nz, ux, uy, uz, width, height, u0, v0, u1, v1);
}
function wallWidthAxis(nx, nz) {
	if (Math.abs(nz) > .5) return [
		Math.sign(nz) || 1,
		0,
		0
	];
	return [
		0,
		0,
		-(Math.sign(nx) || 1)
	];
}
/** Unique stains, tracks and edge grime. Does not change architectural meshes. */
function scatterWear(w) {
	const node = "Props/Surface_Wear";
	const ground = [
		[0, 0],
		[1, 0],
		[2, 0],
		[3, 0],
		[0, 1],
		[1, 1],
		[2, 1],
		[0, 2],
		[1, 2],
		[2, 2],
		[3, 2],
		[0, 3],
		[1, 3],
		[2, 3],
		[3, 3]
	];
	for (let ix = -10; ix <= 11; ix++) for (let iz = -9; iz <= 10; iz++) {
		if (wearHash(ix, iz) < .48) continue;
		const x = ix * 4.65 + (wearHash(ix + 19, iz) - .5) * 2.3;
		const z = iz * 4.45 + (wearHash(ix, iz + 23) - .5) * 2.2;
		if (x < -46 || x > 48 || z < -40 || z > 44) continue;
		const cell = ground[Math.floor(wearHash(ix + 4, iz + 7) * ground.length)];
		const width = 1.2 + wearHash(ix + 8, iz + 3) * 2.15;
		const height = width * (.55 + wearHash(ix + 2, iz + 9) * .65);
		const alongX = wearHash(ix + 5, iz) > .5;
		stamp(w, node, x, .02, z, 0, 1, 0, alongX ? 1 : 0, 0, alongX ? 0 : 1, width, height, cell[0], cell[1]);
	}
	[
		[14.6, 35.6],
		[17.15, 18.4],
		[-6.2, 10.4],
		[8.1, 19.55],
		[-12.4, 35.2],
		[-22.5, 36]
	].forEach(([x, z], i) => {
		stamp(w, node, x, .03, z + .4, 0, 1, 0, 1, 0, 0, 2.4, 3.6, 1, 0);
		stamp(w, node, x + .7, .03, z - .2, 0, 1, 0, 0, 0, 1, 1.6, 1.3, 2, 0);
		if (i % 2 === 0) stamp(w, node, x - 1.1, .03, z + 1.4, 0, 1, 0, 1, 0, 0, 1.8, 1.5, 2, 1);
	});
	const half = .2;
	const wallCells = [
		[3, 1],
		[3, 0],
		[1, 1],
		[2, 2],
		[0, 1]
	];
	for (const run of [
		{
			a0: -29.2,
			a1: -.7,
			fixed: 29.2,
			axis: "x",
			out: 1
		},
		{
			a0: 3.9,
			a1: 33.4,
			fixed: 29.2,
			axis: "x",
			out: 1
		},
		{
			a0: -29.2,
			a1: -.7,
			fixed: 29.2,
			axis: "x",
			out: -1
		},
		{
			a0: 3.9,
			a1: 33.4,
			fixed: 29.2,
			axis: "x",
			out: -1
		},
		{
			a0: -29.2,
			a1: 2.1,
			fixed: -25.4,
			axis: "x",
			out: -1
		},
		{
			a0: 5.7,
			a1: 30.4,
			fixed: -25.4,
			axis: "x",
			out: -1
		},
		{
			a0: -29.2,
			a1: 2.1,
			fixed: -25.4,
			axis: "x",
			out: 1
		},
		{
			a0: -9.4,
			a1: 8.5,
			fixed: -29.2,
			axis: "z",
			out: -1
		},
		{
			a0: 8.7,
			a1: 29,
			fixed: -29.2,
			axis: "z",
			out: -1
		},
		{
			a0: -3.6,
			a1: 18.3,
			fixed: 33.4,
			axis: "z",
			out: 1
		},
		{
			a0: 18.6,
			a1: 29,
			fixed: 33.4,
			axis: "z",
			out: 1
		}
	]) {
		const [ux, uy, uz] = wallWidthAxis(run.axis === "z" ? run.out : 0, run.axis === "x" ? run.out : 0);
		const nx = run.axis === "z" ? run.out : 0;
		const nz = run.axis === "x" ? run.out : 0;
		const span = run.a1 - run.a0;
		const step = 3.35;
		for (let t = .9; t < span - .4; t += step) {
			const jitter = (wearHash(Math.round(run.fixed * 10), Math.round(t * 10)) - .5) * .8;
			const along = run.a0 + t + jitter;
			const cell = wallCells[Math.floor(wearHash(Math.round(along * 3), Math.round(run.fixed * 5) + run.out) * wallCells.length)];
			const width = .9 + wearHash(Math.round(along), run.out + 4) * .9;
			const height = 1.15 + wearHash(Math.round(along + 2), 9) * 1.05;
			const face = run.fixed + run.out * half;
			const x = run.axis === "x" ? along : face;
			const z = run.axis === "x" ? face : along;
			stamp(w, node, x, .15 + height * .5, z, nx, 0, nz, ux, uy, uz, width, height, cell[0], cell[1]);
		}
	}
}
var MAT_IDS = [
	"concrete_block",
	"concrete_roof",
	"corrugated_galv",
	"corrugated_rust",
	"corrugated_blue",
	"sand",
	"dirt",
	"grass",
	"wood",
	"door_red",
	"metal_gate",
	"water_tank",
	"window",
	"trim",
	"plaster",
	"vehicle_body",
	"vehicle_military",
	"vehicle_civilian",
	"vehicle_cargo",
	"vehicle_suv",
	"vehicle_tactical",
	"vehicle_rubber",
	"vehicle_glass",
	"vehicle_burnt",
	"vehicle_chrome",
	"debris",
	"fence_metal",
	"concrete_barrier",
	"clay_block",
	"cracked_concrete",
	"peeling_paint",
	"sandstone",
	"mossy_brick",
	"clay_roof",
	"roof_tiles",
	"timber",
	"worn_planks",
	"wood_floor",
	"bark",
	"foliage",
	"puddle",
	"water",
	"dirt_blow",
	"sign_face",
	"surface_wear"
];
var WHITE = [
	1,
	1,
	1,
	1
];
function photo(albedo, normal, orm, tileMeters, stochastic, normalScale = 1) {
	return {
		albedo,
		normal,
		orm,
		tileMeters,
		stochastic,
		useFactors: false,
		normalScale
	};
}
function detail(albedo, normal, orm, tileMeters, normalScale = .55) {
	return {
		albedo,
		normal,
		orm,
		tileMeters,
		stochastic: true,
		useFactors: true,
		normalScale
	};
}
/** PBR sets. UVs are 1 unit = 1 meter; tileMeters is applied as a texture transform. */
var MATERIALS = {
	concrete_block: {
		name: "mat_concrete_block",
		label: "Concrete block",
		hint: "CC0 beige plaster wall. Stochastic blend + vertex grime. Tile ~2.2 m.",
		baseColor: [
			.72,
			.65,
			.52,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .88,
		maps: photo("wall_diff.jpg", "wall_nor.jpg", "wall_arm.jpg", 2.2, true, .9)
	},
	concrete_roof: {
		name: "mat_concrete_roof",
		label: "Concrete roof",
		hint: "CC0 dirty concrete slab. Stochastic. Tile ~2.6 m.",
		baseColor: [
			.78,
			.76,
			.72,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .82,
		maps: photo("concrete_floor_diff.png", "flat_nor.jpg", "concrete_floor_arm.png", 2.4, true, .8)
	},
	corrugated_galv: {
		name: "mat_corrugated_galv",
		label: "Corrugated galvanized",
		hint: "CC0 corrugated iron. Ridges are real repeats, not a photo grid.",
		baseColor: [
			.62,
			.64,
			.66,
			1
		],
		albedoFactor: WHITE,
		metallic: .82,
		roughness: .42,
		maps: photo("corrugated_diff.jpg", "corrugated_nor.jpg", "corrugated_arm.jpg", 1.35, false, .75)
	},
	corrugated_rust: {
		name: "mat_corrugated_rust",
		label: "Corrugated rusted",
		hint: "CC0 rusty corrugated iron. Ridge repeat is the material.",
		baseColor: [
			.55,
			.38,
			.28,
			1
		],
		albedoFactor: WHITE,
		metallic: .45,
		roughness: .72,
		maps: photo("corrugated_rust_diff.jpg", "corrugated_rust_nor.jpg", "corrugated_rust_arm.jpg", 1.35, false, .85)
	},
	corrugated_blue: {
		name: "mat_corrugated_blue",
		label: "Corrugated blue",
		hint: "Same CC0 sheet, blue paint tint over the metal.",
		baseColor: [
			.28,
			.48,
			.68,
			1
		],
		albedoFactor: [
			.42,
			.62,
			.92,
			1
		],
		metallic: .55,
		roughness: .48,
		maps: photo("corrugated_diff.jpg", "corrugated_nor.jpg", "corrugated_arm.jpg", 1.35, false, .7)
	},
	sand: {
		name: "mat_sand",
		label: "Sandy ground",
		hint: "CC0 gravelly sand, graded pale. Stochastic + dirt decals. Tile ~3.4 m.",
		baseColor: [
			.76,
			.66,
			.48,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .98,
		maps: photo("sand_diff.jpg", "sand_nor.jpg", "sand_arm.jpg", 3.4, true, .65)
	},
	dirt: {
		name: "mat_dirt",
		label: "Packed dirt path",
		hint: "CC0 dry mud. Stochastic + track decals. Tile ~2.8 m.",
		baseColor: [
			.52,
			.4,
			.28,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .94,
		maps: photo("dirt_diff.jpg", "dirt_nor.jpg", "dirt_arm.jpg", 2.8, true, .8)
	},
	grass: {
		name: "mat_grass",
		label: "Sparse grass",
		hint: "CC0 withered grass on the yard only — no 3D plants.",
		baseColor: [
			.42,
			.5,
			.28,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .9,
		maps: photo("grass_diff.jpg", "grass_nor.jpg", "grass_arm.jpg", 2.4, true, .7)
	},
	wood: {
		name: "mat_wood",
		label: "Weathered wood",
		hint: "CC0 dirty planks. Stochastic so knots do not line up.",
		baseColor: [
			.42,
			.3,
			.2,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .74,
		maps: photo("wood_diff.jpg", "wood_nor.jpg", "wood_arm.jpg", 1.5, true, .8)
	},
	door_red: {
		name: "mat_door_red",
		label: "Painted door",
		hint: "Flaking red enamel recoloured from the CC0 planks.",
		baseColor: [
			.55,
			.12,
			.12,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .55,
		maps: photo("door_diff.jpg", "door_nor.jpg", "door_arm.jpg", 1.35, true, .7)
	},
	metal_gate: {
		name: "mat_metal_gate",
		label: "Steel gate",
		hint: "Blue painted metal plate on the gates. CC0 albedo and ARM.",
		baseColor: [
			.45,
			.55,
			.62,
			1
		],
		albedoFactor: WHITE,
		metallic: 1,
		roughness: 1,
		maps: photo("blue_metal_diff.png", "flat_nor.jpg", "blue_metal_arm.png", 1.1, false, .8)
	},
	water_tank: {
		name: "mat_water_tank",
		label: "Plastic water tank",
		hint: "Black HDPE. Fine orange-peel normal.",
		baseColor: [
			.07,
			.07,
			.08,
			1
		],
		metallic: .05,
		roughness: .42,
		maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", .35, .35)
	},
	window: {
		name: "mat_window",
		label: "Window glass",
		hint: "Thin pane in a real wall cutout.",
		baseColor: [
			.35,
			.42,
			.48,
			.35
		],
		metallic: .05,
		roughness: .08,
		doubleSided: true
	},
	trim: {
		name: "mat_trim",
		label: "Metal trim / HVAC",
		hint: "AC housings, dishes, pipes, barrels.",
		baseColor: [
			.55,
			.56,
			.54,
			1
		],
		metallic: .6,
		roughness: .5,
		maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", .4, .55)
	},
	plaster: {
		name: "mat_plaster",
		label: "Interior plaster / floor",
		hint: "CC0 worn concrete floor. Stochastic so scratches do not tile.",
		baseColor: [
			.7,
			.64,
			.54,
			1
		],
		albedoFactor: [
			1,
			.97,
			.92,
			1
		],
		metallic: 0,
		roughness: .84,
		maps: photo("plaster_diff.jpg", "plaster_nor.jpg", "plaster_arm.jpg", 2.1, true, .85)
	},
	vehicle_body: {
		name: "mat_vehicle_body",
		label: "Sedan paint",
		hint: "Civilian sedan. Colour coat over a flake normal.",
		baseColor: [
			.22,
			.28,
			.36,
			1
		],
		metallic: .35,
		roughness: .42,
		maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", .38, .45)
	},
	vehicle_military: {
		name: "mat_vehicle_military",
		label: "Military paint",
		hint: "Olive drab armour paint. Low gloss.",
		baseColor: [
			.28,
			.32,
			.2,
			1
		],
		metallic: .15,
		roughness: .72,
		maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", .45, .5)
	},
	vehicle_civilian: {
		name: "mat_vehicle_civilian",
		label: "Pickup paint",
		hint: "Beige / desert civilian pickup.",
		baseColor: [
			.62,
			.52,
			.36,
			1
		],
		metallic: .25,
		roughness: .5,
		maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", .4, .45)
	},
	vehicle_cargo: {
		name: "mat_vehicle_cargo",
		label: "Truck paint",
		hint: "Utility cargo truck, faded khaki.",
		baseColor: [
			.48,
			.4,
			.28,
			1
		],
		metallic: .2,
		roughness: .62,
		maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", .5, .5)
	},
	vehicle_suv: {
		name: "mat_vehicle_suv",
		label: "SUV paint",
		hint: "Dark civilian SUV.",
		baseColor: [
			.16,
			.2,
			.18,
			1
		],
		metallic: .32,
		roughness: .48,
		maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", .4, .45)
	},
	vehicle_tactical: {
		name: "mat_vehicle_tactical",
		label: "Tactical paint",
		hint: "Light tactical vehicle, desert tan.",
		baseColor: [
			.42,
			.38,
			.28,
			1
		],
		metallic: .18,
		roughness: .68,
		maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", .45, .5)
	},
	vehicle_rubber: {
		name: "mat_vehicle_rubber",
		label: "Tyre rubber",
		hint: "Authored tyre rubber. Very rough, no metal.",
		baseColor: [
			.08,
			.08,
			.09,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .96,
		maps: photo("rubber_diff.jpg", "rubber_nor.jpg", "rubber_arm.jpg", .45, true, .8)
	},
	vehicle_glass: {
		name: "mat_vehicle_glass",
		label: "Vehicle glass",
		hint: "Windshield / side glass.",
		baseColor: [
			.25,
			.32,
			.38,
			.45
		],
		metallic: .05,
		roughness: .12,
		doubleSided: true
	},
	vehicle_burnt: {
		name: "mat_vehicle_burnt",
		label: "Burnt metal",
		hint: "Charred body for destroyed vehicles.",
		baseColor: [
			.1,
			.09,
			.08,
			1
		],
		albedoFactor: WHITE,
		metallic: .4,
		roughness: .86,
		maps: photo("burnt_diff.jpg", "burnt_nor.jpg", "burnt_arm.jpg", .7, true, .9)
	},
	vehicle_chrome: {
		name: "mat_vehicle_chrome",
		label: "Chrome / bumper",
		hint: "Bumpers, grilles, light housings.",
		baseColor: [
			.72,
			.74,
			.76,
			1
		],
		metallic: .92,
		roughness: .22,
		maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", .28, .35)
	},
	debris: {
		name: "mat_debris",
		label: "Debris",
		hint: "Broken crate / vehicle fragments over the dirt map.",
		baseColor: [
			.38,
			.3,
			.22,
			1
		],
		albedoFactor: [
			.85,
			.8,
			.72,
			1
		],
		metallic: .05,
		roughness: .9,
		maps: photo("dirt_diff.jpg", "dirt_nor.jpg", "dirt_arm.jpg", 1.4, true, .85)
	},
	fence_metal: {
		name: "mat_fence_metal",
		label: "Metal fence",
		hint: "Welded tube / wire. Dark steel flake.",
		baseColor: [
			.24,
			.25,
			.26,
			1
		],
		metallic: .8,
		roughness: .48,
		maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", .36, .65)
	},
	concrete_barrier: {
		name: "mat_concrete_barrier",
		label: "Jersey barrier",
		hint: "Cast concrete. Same CC0 slab as roofs, tighter tile.",
		baseColor: [
			.68,
			.66,
			.6,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .9,
		maps: photo("cracked_concrete_diff.jpg", "cracked_concrete_nor.jpg", "cracked_concrete_arm.jpg", 1.8, true, .85)
	},
	clay_block: {
		name: "mat_clay_block",
		label: "Clay block wall",
		hint: "Residential exteriors. Uploaded clay_block_wall set. Stochastic on large walls.",
		baseColor: [
			.72,
			.58,
			.42,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .86,
		maps: photo("clay_block_diff.jpg", "clay_block_nor.jpg", "clay_block_arm.jpg", 2.05, true, .9)
	},
	cracked_concrete: {
		name: "mat_cracked_concrete",
		label: "Cracked concrete",
		hint: "Weathered compound concrete and damaged structures.",
		baseColor: [
			.62,
			.6,
			.56,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .9,
		maps: photo("cracked_concrete_diff.jpg", "cracked_concrete_nor.jpg", "cracked_concrete_arm.jpg", 2.2, true, .9)
	},
	peeling_paint: {
		name: "mat_peeling_paint",
		label: "Peeling painted wall",
		hint: "Older interiors and weathered plaster.",
		baseColor: [
			.78,
			.74,
			.66,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .78,
		maps: photo("peeling_paint_diff.jpg", "peeling_paint_nor.jpg", "peeling_paint_arm.jpg", 2, true, .75)
	},
	sandstone: {
		name: "mat_sandstone",
		label: "Sandstone blocks",
		hint: "Perimeter compound walls. Large block courses.",
		baseColor: [
			.75,
			.66,
			.5,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .84,
		maps: photo("sandstone_diff.jpg", "sandstone_nor.jpg", "sandstone_arm.jpg", 2.4, true, .85)
	},
	mossy_brick: {
		name: "mat_mossy_brick",
		label: "Mossy brick",
		hint: "Neighbouring older masonry. Not used on the compound ground.",
		baseColor: [
			.45,
			.38,
			.32,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .88,
		maps: photo("mossy_brick_diff.jpg", "mossy_brick_nor.jpg", "mossy_brick_arm.jpg", 2.1, true, .8)
	},
	clay_roof: {
		name: "mat_clay_roof",
		label: "Clay roof tiles",
		hint: "Flat concrete roofs retiled. Tile repeat is the roofing pattern, not a random photo.",
		baseColor: [
			.55,
			.32,
			.24,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .8,
		maps: photo("clay_roof_diff.jpg", "clay_roof_nor.jpg", "clay_roof_arm.jpg", 2, false, .8)
	},
	roof_tiles: {
		name: "mat_roof_tiles",
		label: "Roof tiles",
		hint: "Rust-hall roofs. Course repeat is intentional.",
		baseColor: [
			.48,
			.28,
			.22,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .82,
		maps: photo("roof_tiles_diff.jpg", "roof_tiles_nor.jpg", "roof_tiles_arm.jpg", 1.85, false, .75)
	},
	timber: {
		name: "mat_timber",
		label: "Weathered timber",
		hint: "Wooden fences, gates and timber doors.",
		baseColor: [
			.42,
			.32,
			.22,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .78,
		maps: photo("timber_diff.jpg", "timber_nor.jpg", "timber_arm.jpg", 1.45, true, .7)
	},
	worn_planks: {
		name: "mat_worn_planks",
		label: "Worn planks",
		hint: "Crates and broken timber.",
		baseColor: [
			.4,
			.3,
			.2,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .8,
		maps: photo("worn_planks_diff.jpg", "worn_planks_nor.jpg", "worn_planks_arm.jpg", 1.2, true, .7)
	},
	wood_floor: {
		name: "mat_wood_floor",
		label: "Wood floor",
		hint: "Interior floors. Ground sand and dirt paths are unchanged.",
		baseColor: [
			.45,
			.34,
			.22,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .7,
		maps: photo("wood_floor_diff.jpg", "wood_floor_nor.jpg", "wood_floor_arm.jpg", 2, true, .65)
	},
	bark: {
		name: "mat_bark",
		label: "Tree bark",
		hint: "Furrowed trunk. Wind shader bends the upper trunk.",
		baseColor: [
			.45,
			.32,
			.2,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .86,
		maps: photo("bark_diff.jpg", "bark_nor.jpg", "bark_arm.jpg", 1.4, false, .9)
	},
	foliage: {
		name: "mat_foliage",
		label: "Tree canopy",
		hint: "Alpha-cut leaf cards. Wind shader moves the crown.",
		baseColor: [
			.72,
			.78,
			.55,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .72,
		doubleSided: true,
		maps: photo("leaf_diff.png", "leaf_nor.jpg", "leaf_arm.jpg", 1, false, .4)
	},
	puddle: {
		name: "mat_puddle",
		label: "Rain puddle",
		hint: "Shallow dirty water. Ripple shader, not a new ground texture.",
		baseColor: [
			.45,
			.5,
			.48,
			.72
		],
		albedoFactor: [
			.55,
			.6,
			.58,
			.78
		],
		metallic: .04,
		roughness: .08,
		doubleSided: true
	},
	water: {
		name: "mat_water",
		label: "River",
		hint: "Open water around the island. Factor colour, animated in the viewer.",
		baseColor: [
			.05,
			.22,
			.28,
			1
		],
		metallic: .08,
		roughness: .18,
		doubleSided: true
	},
	dirt_blow: {
		name: "mat_dirt_blow",
		label: "Loose dirt",
		hint: "Extra dirt piles. Same dirt maps, plus a wind ripple.",
		baseColor: [
			.52,
			.4,
			.28,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .94,
		maps: photo("dirt_diff.jpg", "dirt_nor.jpg", "dirt_arm.jpg", 1.6, true, .75)
	},
	sign_face: {
		name: "mat_sign_face",
		label: "Sign face",
		hint: "Hazard chevrons. Intentional graphic repeat, not a photo tile.",
		baseColor: [
			1,
			1,
			1,
			1
		],
		albedoFactor: WHITE,
		metallic: .15,
		roughness: .55,
		maps: photo("sign_diff.jpg", "sign_nor.jpg", "sign_arm.jpg", .36, false, .15)
	},
	surface_wear: {
		name: "mat_surface_wear",
		label: "Wear decals",
		hint: "Unique stains, tyre tracks, scorch and chips. Alpha atlas, not a tiled photo.",
		baseColor: [
			1,
			1,
			1,
			1
		],
		albedoFactor: WHITE,
		metallic: 0,
		roughness: .92,
		doubleSided: true,
		maps: {
			albedo: "decal_atlas.png",
			normal: "sign_nor.jpg",
			orm: "sign_arm.jpg",
			tileMeters: 1,
			stochastic: false,
			useFactors: false,
			normalScale: .2
		}
	}
};
function albedoTint(def) {
	return def.albedoFactor ?? def.baseColor;
}
function ormFactors(def) {
	if (def.maps && def.maps.useFactors === false) return {
		metallic: 1,
		roughness: 1
	};
	return {
		metallic: def.metallic,
		roughness: def.roughness
	};
}
function textureFiles() {
	const files = /* @__PURE__ */ new Set();
	for (const id of MAT_IDS) {
		const maps = MATERIALS[id].maps;
		if (!maps) continue;
		files.add(maps.albedo);
		files.add(maps.normal);
		files.add(maps.orm);
	}
	return [...files];
}
var MAGIC = 1179937895;
var JSON_CHUNK = 1313821514;
var BIN_CHUNK = 5130562;
function pad4(n) {
	return (4 - n % 4) % 4;
}
function align(n, a = 4) {
	return Math.ceil(n / a) * a;
}
var ROOT = "Environment";
var imageCache = { current: null };
async function loadPbrImages() {
	if (imageCache.current) return imageCache.current;
	const out = /* @__PURE__ */ new Map();
	await Promise.all(textureFiles().map(async (file) => {
		const res = await fetch(`/textures/pbr/${file}`);
		if (!res.ok) throw new Error(`Missing PBR texture ${file}`);
		out.set(file, new Uint8Array(await res.arrayBuffer()));
	}));
	imageCache.current = out;
	return out;
}
function encodeGlb(scene, images) {
	const { parts, xforms, animations } = scene;
	const json = {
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
				notes: "PBR albedo, normal and ORM are embedded. 1 UV unit = 1 meter; KHR_texture_transform sets the tile. Vertex colours are unique grime, not a tiled image. anti_tile.gdshader hash-blends repeats in Godot."
			}
		},
		scene: 0,
		scenes: [{
			name: "Environment",
			nodes: [0]
		}],
		nodes: [],
		meshes: [],
		materials: [],
		accessors: [],
		bufferViews: [],
		buffers: [{ byteLength: 0 }],
		textures: [],
		images: [],
		samplers: [{
			magFilter: 9729,
			minFilter: 9987,
			wrapS: 10497,
			wrapT: 10497
		}]
	};
	const texIndex = /* @__PURE__ */ new Map();
	const extensionsUsed = /* @__PURE__ */ new Set();
	const matIndex = /* @__PURE__ */ new Map();
	MAT_IDS.forEach((id, i) => matIndex.set(id, i));
	const grouped = /* @__PURE__ */ new Map();
	for (const p of parts) {
		const list = grouped.get(p.node) ?? [];
		list.push(p);
		grouped.set(p.node, list);
	}
	const nodeIndex = /* @__PURE__ */ new Map();
	const glNodes = json.nodes;
	function applyXform(fullPath, idx) {
		const rel = fullPath === ROOT ? "" : fullPath.slice(12);
		const xf = xforms.get(rel);
		if (!xf) return;
		if (xf.translation) glNodes[idx].translation = xf.translation;
		if (xf.rotation) glNodes[idx].rotation = xf.rotation;
		if (xf.extras) glNodes[idx].extras = xf.extras;
	}
	function ensureNode(path) {
		const existing = nodeIndex.get(path);
		if (existing !== void 0) return existing;
		const segs = path.split("/").filter(Boolean);
		let acc = "";
		let parent = -1;
		for (const seg of segs) {
			acc = acc ? acc + "/" + seg : seg;
			if (!nodeIndex.has(acc)) {
				const idx = glNodes.length;
				nodeIndex.set(acc, idx);
				glNodes.push({
					name: seg,
					children: []
				});
				if (parent >= 0) {
					const ch = glNodes[parent].children ?? [];
					ch.push(idx);
					glNodes[parent].children = ch;
				}
				applyXform(acc, idx);
			}
			parent = nodeIndex.get(acc);
		}
		return parent;
	}
	glNodes.push({
		name: ROOT,
		children: [],
		extras: {
			class: "environment",
			uvScaleMeters: 1
		}
	});
	nodeIndex.set(ROOT, 0);
	const binChunks = [];
	let binOffset = 0;
	function pushView(bytes, target) {
		const aligned = align(binOffset, 4);
		if (aligned > binOffset) {
			binChunks.push(new Uint8Array(aligned - binOffset));
			binOffset = aligned;
		}
		const viewIndex = json.bufferViews.length;
		const view = {
			buffer: 0,
			byteOffset: binOffset,
			byteLength: bytes.byteLength
		};
		if (target) view.target = target;
		json.bufferViews.push(view);
		binChunks.push(bytes);
		binOffset += bytes.byteLength;
		return viewIndex;
	}
	function minMax3(arr) {
		const min = [
			Infinity,
			Infinity,
			Infinity
		];
		const max = [
			-Infinity,
			-Infinity,
			-Infinity
		];
		for (let i = 0; i < arr.length; i += 3) for (let k = 0; k < 3; k++) {
			const v = arr[i + k];
			if (v < min[k]) min[k] = v;
			if (v > max[k]) max[k] = v;
		}
		return {
			min,
			max
		};
	}
	function textureInfo(file, uvScale, extra) {
		let index = texIndex.get(file);
		if (index === void 0) {
			const bytes = images?.get(file);
			if (!bytes) return void 0;
			const view = pushView(bytes);
			const imageIndex = json.images.length;
			json.images.push({
				mimeType: file.endsWith(".png") ? "image/png" : "image/jpeg",
				bufferView: view,
				name: file
			});
			index = json.textures.length;
			json.textures.push({
				sampler: 0,
				source: imageIndex,
				name: file
			});
			texIndex.set(file, index);
		}
		const info = { index };
		if (extra) Object.assign(info, extra);
		if (Math.abs(uvScale - 1) > 1e-4) {
			extensionsUsed.add("KHR_texture_transform");
			info.extensions = { KHR_texture_transform: { scale: [uvScale, uvScale] } };
		}
		return info;
	}
	const materials = json.materials;
	for (const id of MAT_IDS) {
		const m = MATERIALS[id];
		const tint = albedoTint(m);
		const orm = ormFactors(m);
		const def = {
			name: m.name,
			extras: {
				sketchId: id,
				godotHint: m.hint,
				tileMeters: m.maps?.tileMeters ?? 1,
				stochastic: Boolean(m.maps?.stochastic),
				normalScale: m.maps?.normalScale ?? 1
			},
			pbrMetallicRoughness: {
				baseColorFactor: tint,
				metallicFactor: orm.metallic,
				roughnessFactor: orm.roughness
			},
			doubleSided: Boolean(m.doubleSided)
		};
		if (id === "foliage") {
			def.alphaMode = "MASK";
			def.alphaCutoff = .35;
		} else if (tint[3] < .99 || id === "surface_wear") def.alphaMode = "BLEND";
		if (m.maps && images && images.has(m.maps.albedo)) {
			const uvScale = 1 / m.maps.tileMeters;
			const pbr = def.pbrMetallicRoughness;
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
	if (json.images.length === 0) {
		delete json.textures;
		delete json.images;
		delete json.samplers;
	}
	const accessors = json.accessors;
	const meshes = json.meshes;
	const paths = [...grouped.keys()].sort();
	for (const path of paths) {
		const nodeParts = grouped.get(path);
		const meshIndex = meshes.length;
		const primitives = [];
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
			const idxView = pushView(new Uint8Array(idx.buffer, idx.byteOffset, idx.byteLength), 34963);
			const aPos = accessors.length;
			accessors.push({
				bufferView: posView,
				componentType: 5126,
				count: pos.length / 3,
				type: "VEC3",
				min: mm.min,
				max: mm.max
			});
			const aNrm = accessors.length;
			accessors.push({
				bufferView: nrmView,
				componentType: 5126,
				count: nrm.length / 3,
				type: "VEC3"
			});
			const aUv = accessors.length;
			accessors.push({
				bufferView: uvView,
				componentType: 5126,
				count: uv.length / 2,
				type: "VEC2"
			});
			const aTan = accessors.length;
			accessors.push({
				bufferView: tanView,
				componentType: 5126,
				count: tan.length / 4,
				type: "VEC4"
			});
			const aCol = accessors.length;
			accessors.push({
				bufferView: colView,
				componentType: 5126,
				count: col.length / 3,
				type: "VEC3"
			});
			const aIdx = accessors.length;
			accessors.push({
				bufferView: idxView,
				componentType: 5125,
				count: idx.length,
				type: "SCALAR"
			});
			primitives.push({
				attributes: {
					POSITION: aPos,
					NORMAL: aNrm,
					TEXCOORD_0: aUv,
					TANGENT: aTan,
					COLOR_0: aCol
				},
				indices: aIdx,
				material: matIndex.get(part.material)
			});
		}
		meshes.push({
			name: path.split("/").pop() ?? path,
			primitives
		});
		const ni = ensureNode(ROOT + "/" + path);
		glNodes[ni].mesh = meshIndex;
	}
	for (const path of xforms.keys()) ensureNode(ROOT + "/" + path);
	if (animations.length) json.animations = animations.map((anim) => {
		const samplers = [];
		const channels = [];
		for (const ch of anim.channels) {
			const nodeIdx = nodeIndex.get(ROOT + "/" + ch.node);
			if (nodeIdx === void 0) continue;
			const times = new Float32Array(ch.times);
			const tView = pushView(new Uint8Array(times.buffer, times.byteOffset, times.byteLength));
			const tAcc = accessors.length;
			accessors.push({
				bufferView: tView,
				componentType: 5126,
				count: times.length,
				type: "SCALAR",
				min: [times[0]],
				max: [times[times.length - 1]]
			});
			const vals = new Float32Array(ch.values);
			const vView = pushView(new Uint8Array(vals.buffer, vals.byteOffset, vals.byteLength));
			const vAcc = accessors.length;
			const comp = ch.path === "rotation" ? 4 : 3;
			accessors.push({
				bufferView: vView,
				componentType: 5126,
				count: vals.length / comp,
				type: ch.path === "rotation" ? "VEC4" : "VEC3"
			});
			const s = samplers.length;
			samplers.push({
				input: tAcc,
				output: vAcc,
				interpolation: ch.interpolation ?? "LINEAR"
			});
			channels.push({
				sampler: s,
				target: {
					node: nodeIdx,
					path: ch.path
				}
			});
		}
		return {
			name: anim.name,
			samplers,
			channels
		};
	});
	for (const n of glNodes) if (n.children && n.children.length === 0) delete n.children;
	const binPad = pad4(binOffset);
	const binLength = binOffset + binPad;
	json.buffers[0].byteLength = binLength;
	const jsonStr = JSON.stringify(json);
	const jsonBytesRaw = new TextEncoder().encode(jsonStr);
	const jsonPad = pad4(jsonBytesRaw.length);
	const jsonLength = jsonBytesRaw.length + jsonPad;
	const total = 20 + jsonLength + 8 + binLength;
	const out = new ArrayBuffer(total);
	const view = new DataView(out);
	const u8 = new Uint8Array(out);
	view.setUint32(0, MAGIC, true);
	view.setUint32(4, 2, true);
	view.setUint32(8, total, true);
	view.setUint32(12, jsonLength, true);
	view.setUint32(16, JSON_CHUNK, true);
	u8.set(jsonBytesRaw, 20);
	for (let i = 0; i < jsonPad; i++) u8[20 + jsonBytesRaw.length + i] = 32;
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
function meshStats(scene) {
	let tris = 0;
	let verts = 0;
	const nodes = /* @__PURE__ */ new Set();
	const mats = /* @__PURE__ */ new Set();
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
		doors: scene.animations[0]?.channels.length ?? 0
	};
}
var GLB_NAME = "Godot4_FPS_Environment.glb";
function toHex(c) {
	const ch = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0");
	return `#${ch(c[0])}${ch(c[1])}${ch(c[2])}`;
}
var MATERIAL_LEGEND = MAT_IDS.map((id) => {
	const m = MATERIALS[id];
	return {
		id,
		name: m.name,
		label: m.label,
		hint: m.hint,
		hex: toHex(m.baseColor)
	};
});
var GODOT_NOTES = [
	"Import Godot4_FPS_Environment.glb (or the .tscn pack). Textures are embedded: albedo, OpenGL normal, and ORM (R = AO, G = roughness, B = metallic).",
	"Y-up, 1 unit = 1 metre. North is −Z, east is +X. Mesh UVs stay 1 unit = 1 m. KHR_texture_transform sets each material's tile size.",
	"Vertex colours are unique dirt, sun bleach and wall-base grime. Props/Surface_Wear holds one-off stains, tracks and chips — not a tiled photo.",
	"Instance the .tscn so compound_setup.gd can apply anti_tile.gdshader. That hash-blends repeats without changing stored UVs. Corrugated ridges stay aligned on purpose.",
	"Doors/gates: origin is the hinge. Keep the imported rest pose, then rotate local Y (see door.gd). Each door has Door_Interaction_Point.",
	"6 vehicles, each with Vehicle_Normal / Vehicle_Damaged / Vehicle_Destroyed plus hood, trunk, doors, wheels, glass, FX points. HP 100.",
	"No vegetation. Collision: trimesh on Mesh_Ground, Mesh_Walls_Outer, Mesh_Walls_Inner, Mesh_Roofs, Mesh_Floors_Interior."
];
var PRESETS = {
	aerial: {
		label: "Aerial",
		hint: "Match the source photo",
		position: [
			260,
			460,
			620
		],
		target: [
			10,
			0,
			12
		]
	},
	top: {
		label: "Plan",
		hint: "Straight down",
		position: [
			2,
			95,
			2.4
		],
		target: [
			2,
			0,
			2
		]
	},
	gate: {
		label: "South gate",
		hint: "Street approach",
		position: [
			1.6,
			2.5,
			44
		],
		target: [
			1.6,
			1.5,
			27
		]
	},
	court: {
		label: "Courtyard",
		hint: "Open maze house",
		position: [
			7,
			16,
			24
		],
		target: [
			6,
			1.2,
			6
		]
	},
	street: {
		label: "West path",
		hint: "Between houses",
		position: [
			-10,
			2.3,
			34
		],
		target: [
			-12,
			1.6,
			12
		]
	},
	north: {
		label: "North gate",
		hint: "Wooden doors",
		position: [
			4,
			3.2,
			-42
		],
		target: [
			4,
			1.4,
			-22
		]
	},
	vehicles: {
		label: "Vehicles",
		hint: "South road motor pool",
		position: [
			4,
			8,
			48
		],
		target: [
			2,
			.8,
			34
		]
	},
	dock: {
		label: "Dock",
		hint: "South pier",
		position: [
			24,
			18,
			168
		],
		target: [
			0,
			.6,
			230
		]
	},
	shore: {
		label: "Shore",
		hint: "Sunset over the water",
		position: [
			230,
			3.2,
			8
		],
		target: [
			520,
			8,
			-30
		]
	}
};
async function downloadGlb() {
	const buf = encodeGlb(buildCompound(), await loadPbrImages());
	const blob = new Blob([buf], { type: "model/gltf-binary" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = GLB_NAME;
	a.click();
	window.setTimeout(() => URL.revokeObjectURL(url), 4e3);
}
var LAYER_LABELS = [
	{
		id: "ground",
		label: "Ground"
	},
	{
		id: "outer",
		label: "Outer walls"
	},
	{
		id: "inner",
		label: "Inner walls"
	},
	{
		id: "roofs",
		label: "Roofs"
	},
	{
		id: "floors",
		label: "Floors"
	},
	{
		id: "windows",
		label: "Glass"
	},
	{
		id: "doors",
		label: "Doors"
	},
	{
		id: "vehicles",
		label: "Vehicles"
	},
	{
		id: "destructibles",
		label: "Destructibles"
	},
	{
		id: "neighbors",
		label: "Neighbors"
	}
];
function Overlay(props) {
	const [open, setOpen] = (0, import_react.useState)(true);
	const [mobile, setMobile] = (0, import_react.useState)(false);
	const stats = (0, import_react.useMemo)(() => meshStats(buildCompound()), []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pointer-events-none absolute inset-0 z-10 text-fg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "pointer-events-auto absolute top-4 left-4 max-w-[18.5rem] rounded-xl border border-line bg-ink/88 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-md max-sm:top-3 max-sm:left-3 max-sm:max-w-[calc(100%-5.5rem)] max-sm:p-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-[0.7rem] font-semibold tracking-[0.22em] text-sand uppercase",
						children: "Godot 4 FPS"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display mt-1 text-3xl leading-none font-semibold tracking-tight text-fg max-sm:text-2xl",
						children: "Compound Yard"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm leading-snug text-fg-muted",
						children: "The same compound, pulled back so the island and river show in this view. Stairs in front of the houses are gone. Wall ends overlap so corners stay closed."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "mt-3 space-y-1 font-mono text-[0.68rem] text-fg-subtle",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "CC0 albedo · normal · AO · rough · metal" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Grime, edge wear and unique decals" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "6 vehicles · 3 damage states" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Doors and gates stay separate. Fences are gone." })
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pointer-events-auto absolute top-4 right-4 flex items-center gap-2 max-sm:top-3 max-sm:right-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: downloadGlb,
					className: "inline-flex h-11 items-center gap-2 rounded-lg bg-limestone px-4 font-display text-sm font-semibold tracking-wide text-ink uppercase shadow-[0_10px_24px_rgba(0,0,0,0.28)] transition-transform duration-150 ease-out hover:brightness-105 active:scale-[0.98]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
							className: "size-4",
							strokeWidth: 2
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "max-sm:hidden",
							children: "Download GLB"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "sm:hidden",
							children: "GLB"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": open ? "Hide details" : "Show details",
					onClick: () => {
						setOpen((v) => !v);
						setMobile((v) => !v);
					},
					className: "inline-flex size-11 items-center justify-center rounded-lg border border-line-strong bg-panel text-fg transition-colors hover:bg-panel-2 lg:hidden",
					children: open || mobile ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "size-4" })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "pointer-events-auto absolute bottom-4 left-4 flex max-w-[min(100%-2rem,42rem)] flex-wrap gap-1.5 max-sm:bottom-20 max-sm:left-3",
				children: Object.keys(PRESETS).map((key) => {
					const p = PRESETS[key];
					const active = props.preset === key && props.mode === "orbit";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							props.onMode("orbit");
							props.onPreset(key);
						},
						className: "rounded-md border px-2.5 py-1.5 font-display text-[0.78rem] font-medium tracking-wide uppercase transition-colors " + (active ? "border-limestone bg-limestone text-ink" : "border-line bg-ink/80 text-fg-muted hover:text-fg"),
						children: p.label
					}, key);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pointer-events-auto absolute bottom-4 left-1/2 flex -translate-x-1/2 overflow-hidden rounded-lg border border-line bg-ink/88 max-sm:hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModeBtn, {
					active: props.mode === "orbit",
					onClick: () => props.onMode("orbit"),
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rotate3d, { className: "size-4" }),
					label: "Orbit"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModeBtn, {
					active: props.mode === "walk",
					onClick: () => props.onMode("walk"),
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footprints, { className: "size-4" }),
					label: "Walk"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "pointer-events-auto absolute top-20 right-4 flex w-[22.5rem] max-h-[calc(100%-7.5rem)] flex-col overflow-hidden rounded-xl border border-line bg-panel/94 shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-md max-lg:top-auto max-lg:right-3 max-lg:bottom-3 max-lg:left-3 max-lg:w-auto max-lg:max-h-[70vh] " + (open ? "flex" : "hidden lg:flex"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "flex items-center justify-between border-b border-line px-4 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-[0.68rem] font-semibold tracking-[0.18em] text-sand uppercase",
						children: "Godot ready"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-fg-muted",
						children: [
							stats.triangles.toLocaleString(),
							" tris · ",
							stats.nodes,
							" nodes · ",
							stats.doors,
							" doors"
						]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "hidden size-8 items-center justify-center rounded-md text-fg-muted hover:text-fg lg:inline-flex",
						onClick: () => setOpen(false),
						"aria-label": "Collapse panel",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "size-4" })
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-h-0 flex-1 overflow-y-auto px-4 py-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm font-semibold tracking-wide text-fg uppercase",
								children: "View"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2 grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toggle, {
									on: props.mode === "walk",
									onClick: () => props.onMode(props.mode === "walk" ? "orbit" : "walk"),
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "size-3.5" }),
									label: props.mode === "walk" ? "Walking" : "Orbit"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toggle, {
									on: props.wireframe,
									onClick: () => props.onWireframe(!props.wireframe),
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Box, { className: "size-3.5" }),
									label: "Wireframe"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 flex items-center justify-between gap-3 text-sm text-fg-muted",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Map$1, { className: "size-3.5" }), "Photo overlay"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 0,
									max: 70,
									value: Math.round(props.refOpacity * 100),
									onChange: (e) => props.onRefOpacity(Number(e.target.value) / 100),
									className: "h-1.5 w-28 accent-limestone"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-2 flex items-center justify-between gap-3 text-sm text-fg-muted",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Doors / gates" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 0,
									max: 100,
									value: Math.round(props.doorOpen * 100),
									onChange: (e) => props.onDoorOpen(Number(e.target.value) / 100),
									className: "h-1.5 w-28 accent-limestone"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[0.7rem] tracking-wide text-fg-subtle uppercase",
									children: "Damage state"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-1.5 flex overflow-hidden rounded-md border border-line",
									children: [
										"normal",
										"damaged",
										"destroyed"
									].map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => props.onDamage(d),
										className: "h-9 flex-1 font-display text-[0.7rem] font-semibold tracking-wide uppercase " + (props.damage === d ? "bg-limestone text-ink" : "text-fg-muted hover:text-fg"),
										children: d
									}, d))
								})]
							}),
							props.mode === "walk" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 font-mono text-[0.68rem] text-fg-subtle",
								children: "WASD move · mouse look · Q/E up-down · Shift sprint"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 font-mono text-[0.68rem] text-fg-subtle",
								children: "Drag orbit · scroll zoom · right-drag pan"
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "mt-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm font-semibold tracking-wide text-fg uppercase",
								children: "Layers"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-2 grid grid-cols-2 gap-1",
								children: LAYER_LABELS.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => props.onLayer(l.id, !props.layers[l.id]),
									className: "rounded-md border px-2 py-1.5 text-left text-[0.75rem] " + (props.layers[l.id] ? "border-line bg-ink-2 text-fg" : "border-line text-fg-subtle line-through"),
									children: l.label
								}, l.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "mt-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm font-semibold tracking-wide text-fg uppercase",
								children: "Import in Godot"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
								className: "mt-2 space-y-2 text-sm leading-snug text-fg-muted",
								children: GODOT_NOTES.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "pl-3 -indent-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sand",
										children: "· "
									}), n]
								}, n))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "mt-5 pb-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-sm font-semibold tracking-wide text-fg uppercase",
									children: "Materials"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => props.onIsolate("all"),
									className: "inline-flex items-center gap-1 text-[0.7rem] text-fg-subtle hover:text-fg",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "size-3" }), "Show all"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "mt-2 divide-y divide-line",
								children: MATERIAL_LEGEND.map((m) => {
									const active = props.isolate === m.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => props.onIsolate(active ? "all" : m.id),
										className: "flex w-full items-start gap-2.5 py-2 text-left transition-colors " + (active ? "text-fg" : "text-fg-muted hover:text-fg"),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "mt-0.5 size-3.5 shrink-0 rounded-sm border border-line-strong",
											style: { background: m.hex }
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "block font-mono text-[0.72rem] text-sand",
													children: m.name
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "block text-sm text-fg",
													children: m.label
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "mt-0.5 block text-[0.75rem] leading-snug text-fg-subtle",
													children: m.hint
												})
											]
										})]
									}) }, m.id);
								})
							})]
						})
					]
				})]
			})
		]
	});
}
function ModeBtn({ active, onClick, icon, label }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick,
		className: "inline-flex h-10 items-center gap-1.5 px-3 font-display text-xs font-semibold tracking-wide uppercase " + (active ? "bg-limestone text-ink" : "text-fg-muted hover:text-fg"),
		children: [icon, label]
	});
}
function Toggle({ on, onClick, icon, label }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick,
		className: "inline-flex h-10 items-center justify-center gap-1.5 rounded-md border text-xs font-medium " + (on ? "border-limestone bg-limestone text-ink" : "border-line bg-ink-2 text-fg-muted hover:text-fg"),
		children: [icon, label]
	});
}
function enableWind(mat, amp, mode = "height") {
	mat.userData.windAmp = amp;
	const prev = mat.onBeforeCompile;
	const prevKey = mat.customProgramCacheKey?.bind(mat);
	mat.customProgramCacheKey = () => `${prevKey ? prevKey() : "std"}-wind-${mode}`;
	const displace = mode === "ripple" ? `transformed.y += sin(uTime * 2.2 + position.x * 1.7 + position.z * 1.4) * uAmp;` : mode === "ground" ? `float gust = sin(uTime * 1.2 + position.x * 0.45) + sin(uTime * 2.1 + position.z * 0.5);
           transformed.x += gust * uAmp;
           transformed.z += gust * 0.45 * uAmp;` : `float windH = clamp(transformed.y / 7.5, 0.0, 1.0);
           float windFlex = windH * windH;
           float gust = sin(uTime * 1.35 + position.x * 0.15) + sin(uTime * 2.55 + position.z * 0.19);
           transformed.x += gust * uAmp * windFlex;
           transformed.z += gust * 0.62 * uAmp * windFlex;`;
	mat.onBeforeCompile = (shader, renderer) => {
		prev?.call(mat, shader, renderer);
		shader.uniforms.uTime = { value: 0 };
		shader.uniforms.uAmp = { value: amp };
		shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
       uniform float uTime;
       uniform float uAmp;`);
		shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
       ${displace}`);
		mat.userData.windShader = shader;
	};
	mat.onBeforeRender = () => {
		const shader = mat.userData.windShader;
		if (shader) shader.uniforms.uTime.value = performance.now() * .001;
	};
}
function makeMaterials() {
	const out = {};
	for (const [id, def] of Object.entries(MATERIALS)) {
		const mat = new MeshStandardMaterial({
			name: def.name,
			color: new Color(def.baseColor[0], def.baseColor[1], def.baseColor[2]),
			metalness: def.metallic,
			roughness: def.roughness,
			side: def.doubleSided ? 2 : 0,
			transparent: def.baseColor[3] < .99 || id === "surface_wear",
			opacity: def.baseColor[3],
			vertexColors: true
		});
		if (id === "surface_wear") {
			mat.depthWrite = false;
			mat.polygonOffset = true;
			mat.polygonOffsetFactor = -2;
			mat.polygonOffsetUnits = -2;
		}
		if (id === "foliage") {
			mat.alphaTest = .35;
			mat.transparent = false;
			mat.depthWrite = true;
			mat.side = 2;
		}
		if (id === "puddle") {
			mat.transparent = true;
			mat.depthWrite = false;
			mat.roughness = .06;
			mat.metalness = .02;
		}
		if (id === "foliage" || id === "bark") enableWind(mat, id === "foliage" ? .62 : .14, "height");
		if (id === "dirt_blow") enableWind(mat, .035, "ground");
		if (id === "puddle") enableWind(mat, .012, "ripple");
		if (id === "water") {
			mat.roughness = .16;
			mat.metalness = .12;
			enableWind(mat, .07, "ripple");
		}
		out[id] = mat;
	}
	return out;
}
function prep(tex, srgb, repeat, clamp) {
	tex.colorSpace = srgb ? SRGBColorSpace : LinearSRGBColorSpace;
	tex.wrapS = tex.wrapT = clamp ? ClampToEdgeWrapping : RepeatWrapping;
	tex.repeat.set(repeat, repeat);
	tex.flipY = false;
	tex.anisotropy = 8;
	tex.needsUpdate = true;
}
/** Load embedded-equivalent PBR maps. Resolves when the first paint of every map has arrived. */
function attachPbr(mats) {
	const loader = new TextureLoader();
	const loaded = [];
	const cache = /* @__PURE__ */ new Map();
	const take = (file, srgb, repeat, clamp) => {
		const key = `${file}|${repeat}|${clamp ? 1 : 0}|${srgb ? 1 : 0}`;
		const hit = cache.get(key);
		if (hit) return hit;
		const tex = loader.load(`/textures/pbr/${file}`);
		prep(tex, srgb, repeat, clamp);
		cache.set(key, tex);
		loaded.push(tex);
		return tex;
	};
	for (const [id, def] of Object.entries(MATERIALS)) {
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
function applyXform(g, xf) {
	if (!xf) return;
	if (xf.translation) g.position.set(xf.translation[0], xf.translation[1], xf.translation[2]);
	if (xf.rotation) g.quaternion.set(xf.rotation[0], xf.rotation[1], xf.rotation[2], xf.rotation[3]);
	if (xf.extras) Object.assign(g.userData, xf.extras);
}
function partsToGroup(scene, mats) {
	const root = new Group();
	root.name = "Environment";
	const { parts, xforms } = scene;
	const byNode = /* @__PURE__ */ new Map();
	for (const p of parts) {
		const list = byNode.get(p.node) ?? [];
		list.push(p);
		byNode.set(p.node, list);
	}
	const folders = /* @__PURE__ */ new Map();
	folders.set("", root);
	function folder(path) {
		const hit = folders.get(path);
		if (hit) return hit;
		if (!path) return root;
		const segs = path.split("/");
		const parent = folder(segs.slice(0, -1).join("/"));
		const g = new Group();
		g.name = segs[segs.length - 1] ?? path;
		applyXform(g, xforms.get(path));
		g.userData.path = path;
		parent.add(g);
		folders.set(path, g);
		return g;
	}
	const leafs = [...byNode.keys()].sort();
	for (const path of leafs) {
		const nodeParts = byNode.get(path);
		const segs = path.split("/");
		const parent = folder(segs.slice(0, -1).join("/"));
		const g = new Group();
		g.name = segs[segs.length - 1] ?? path;
		applyXform(g, xforms.get(path));
		g.userData.path = path;
		for (const part of nodeParts) {
			const geo = new BufferGeometry();
			geo.setAttribute("position", new BufferAttribute(part.positions, 3));
			geo.setAttribute("normal", new BufferAttribute(part.normals, 3));
			geo.setAttribute("uv", new BufferAttribute(part.uvs, 2));
			geo.setAttribute("uv2", new BufferAttribute(part.uvs, 2));
			geo.setAttribute("tangent", new BufferAttribute(part.tangents, 4));
			geo.setAttribute("color", new BufferAttribute(part.colors, 3));
			geo.setIndex(new BufferAttribute(part.indices, 1));
			const mesh = new Mesh(geo, mats[part.material]);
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
	for (const path of xforms.keys()) if (!folders.has(path)) folder(path);
	return root;
}
function disposeGroup(root) {
	root.traverse((obj) => {
		const mesh = obj;
		if (mesh.geometry) mesh.geometry.dispose();
	});
}
function layerOf(path) {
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
function damageOf(path) {
	if (/Vehicle_Destroyed|_Destroyed|_Fallen|Crate_Debris/.test(path)) return "destroyed";
	if (/Vehicle_Damaged|_Damaged|Crate_Broken/.test(path)) return "damaged";
	if (/Vehicle_Normal|_Normal|_Intact/.test(path)) return "normal";
	return "always";
}
/**
* Ghost walk: FPS mouse-look, WASD strafe on XZ, Q/E up-down.
* A = −right, D = +right (controls skill §2a).
* Simple wall collision against Mesh_Walls_* so doorways can be verified.
*/
function WalkRig({ enabled, eyeHeight = 1.7, speed = 8 }) {
	const { camera, gl, scene } = useThree();
	const yaw = (0, import_react.useRef)(0);
	const pitch = (0, import_react.useRef)(-.12);
	const pos = (0, import_react.useRef)(new Vector3(1.6, eyeHeight, 24.5));
	const vel = (0, import_react.useRef)(0);
	const keys = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const inject = (0, import_react.useRef)(null);
	const locked = (0, import_react.useRef)(false);
	const dragging = (0, import_react.useRef)(false);
	const last = (0, import_react.useRef)({
		x: 0,
		y: 0
	});
	const forward = (0, import_react.useRef)(new Vector3());
	const right = (0, import_react.useRef)(new Vector3());
	const ray = (0, import_react.useRef)(new Raycaster());
	const walls = (0, import_react.useRef)([]);
	(0, import_react.useEffect)(() => {
		const probe = {
			getYaw: () => yaw.current,
			getSpeed: () => vel.current,
			setKeys: (codes) => {
				inject.current = codes;
			},
			getPosition: () => ({
				x: pos.current.x,
				y: pos.current.y,
				z: pos.current.z
			})
		};
		window.__controlsTest = probe;
		return () => {
			if (window.__controlsTest === probe) delete window.__controlsTest;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const list = [];
		scene.traverse((obj) => {
			const mesh = obj;
			if (!mesh.isMesh) return;
			const p = String(mesh.userData.path ?? mesh.name);
			if (p.startsWith("Mesh_Walls_") || p.startsWith("Doors/") || p.includes("Vehicle_Normal/Vehicle_Body")) list.push(mesh);
		});
		walls.current = list;
	});
	(0, import_react.useEffect)(() => {
		if (!enabled) return;
		const el = gl.domElement;
		const onKeyDown = (e) => {
			keys.current.add(e.code);
			if ([
				"KeyW",
				"KeyA",
				"KeyS",
				"KeyD",
				"KeyQ",
				"KeyE",
				"Space"
			].includes(e.code)) e.preventDefault();
		};
		const onKeyUp = (e) => keys.current.delete(e.code);
		const clear = () => keys.current.clear();
		const onMouseDown = (e) => {
			if (e.button !== 0) return;
			dragging.current = true;
			last.current = {
				x: e.clientX,
				y: e.clientY
			};
			el.requestPointerLock?.().catch(() => {});
		};
		const onMouseUp = () => {
			dragging.current = false;
		};
		const onMouseMove = (e) => {
			const useLock = document.pointerLockElement === el;
			if (!useLock && !dragging.current) return;
			const dx = useLock ? e.movementX : e.clientX - last.current.x;
			const dy = useLock ? e.movementY : e.clientY - last.current.y;
			last.current = {
				x: e.clientX,
				y: e.clientY
			};
			yaw.current -= dx * .0022;
			pitch.current -= dy * .0022;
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
		const dt = Math.min(delta, .1);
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
		const blocked = (ox, oz) => {
			if (walls.current.length === 0) return false;
			const dist = Math.hypot(ox, oz);
			if (dist < 1e-4) return false;
			const origin = new Vector3(pos.current.x, .9, pos.current.z);
			ray.current.far = dist + .32;
			ray.current.set(origin, new Vector3(ox, 0, oz).normalize());
			const hits = ray.current.intersectObjects(walls.current, false);
			return hits.length > 0 && hits[0].distance < dist + .28;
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
		const bridge = Math.abs(pos.current.z) < 8 && pos.current.x > 150 && pos.current.x < 260;
		if (dock || bridge || pos.current.x > -188 && pos.current.x < 196 && pos.current.z > -175 && pos.current.z < 184) {
			pos.current.y += my * speed * .7 * dt;
			pos.current.y = Math.max(eyeHeight, Math.min(28, pos.current.y));
		} else {
			const rise = held.has("Space") ? .35 : held.has("ControlLeft") || held.has("KeyQ") ? -.35 : 0;
			pos.current.y = MathUtils.damp(pos.current.y, .22 + rise, 6, dt);
		}
		const limit = 480;
		const ox = pos.current.x - 1;
		const oz = pos.current.z - 7;
		const dist = Math.hypot(ox, oz);
		if (dist > limit) {
			pos.current.x = 1 + ox / dist * limit;
			pos.current.z = 7 + oz / dist * limit;
		}
		vel.current = Math.hypot(mx, mz, my) * speed * sprint;
		camera.position.copy(pos.current);
		const look = new Vector3(pos.current.x - Math.sin(yaw.current) * Math.cos(pitch.current), pos.current.y + Math.sin(pitch.current), pos.current.z - Math.cos(yaw.current) * Math.cos(pitch.current));
		camera.lookAt(look);
	});
	return null;
}
function slerpDoor(group, t) {
	const openAngle = group.userData.openAngle;
	if (openAngle === void 0) return;
	if ((group.userData.hingeAxis ?? "y") !== "y") return;
	if (!group.userData.restQuat) group.userData.restQuat = group.quaternion.clone();
	const base = group.userData.restQuat.clone();
	const extra = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), openAngle * t);
	group.quaternion.copy(base).multiply(extra);
}
function CompoundMesh({ wireframe, isolate, damage, doorOpen, layers }) {
	const group = (0, import_react.useMemo)(() => {
		const mats = makeMaterials();
		return {
			root: partsToGroup(buildCompound(), mats),
			mats
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const dropTextures = attachPbr(group.mats);
		return () => {
			dropTextures();
			disposeGroup(group.root);
			for (const m of Object.values(group.mats)) m.dispose();
		};
	}, [group]);
	(0, import_react.useEffect)(() => {
		group.root.traverse((obj) => {
			const path = obj.userData.path ?? obj.name;
			if (obj.userData.openAngle !== void 0) slerpDoor(obj, doorOpen);
			const mesh = obj;
			const mat = mesh.material;
			if (!mat || !mesh.isMesh) return;
			mat.wireframe = wireframe;
			const id = mesh.userData.matId;
			const layer = layerOf(mesh.userData.path ?? path);
			const dmg = damageOf(mesh.userData.path ?? path);
			mesh.visible = layers[layer] !== false && (dmg === "always" || dmg === damage) && (isolate === "all" || id === isolate);
		});
	}, [
		group,
		wireframe,
		isolate,
		damage,
		doorOpen,
		layers
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("primitive", { object: group.root });
}
function ReferenceDecal({ opacity }) {
	const tex = useTexture("/reference.jpg");
	tex.colorSpace = SRGBColorSpace;
	tex.anisotropy = 8;
	tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
	if (opacity <= .01) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
		rotation: [
			-Math.PI / 2,
			0,
			0
		],
		position: [
			2.1,
			.12,
			2
		],
		receiveShadow: false,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("planeGeometry", { args: [92, 62] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshBasicMaterial", {
			map: tex,
			transparent: true,
			opacity,
			depthWrite: false
		})]
	});
}
function OrbitRig({ preset, mode }) {
	const { camera } = useThree();
	const p = PRESETS[preset];
	(0, import_react.useLayoutEffect)(() => {
		camera.position.set(p.position[0], p.position[1], p.position[2]);
		camera.lookAt(p.target[0], p.target[1], p.target[2]);
		camera.updateProjectionMatrix();
	}, [
		camera,
		p,
		preset
	]);
	if (mode !== "orbit") return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OrbitControls, {
		makeDefault: true,
		enableDamping: true,
		dampingFactor: .08,
		maxPolarAngle: Math.PI / 2 - .04,
		minPolarAngle: .04,
		minDistance: 6,
		maxDistance: 980,
		target: p.target
	}, preset);
}
var SUN_DIR = new Vector3(.92, .11, -.18).normalize();
var HORIZON = new Color("#fc9e56");
function Lights() {
	const dir = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const light = dir.current;
		if (!light) return;
		const cam = light.shadow.camera;
		cam.left = -90;
		cam.right = 90;
		cam.top = 80;
		cam.bottom = -80;
		cam.near = 1;
		cam.far = 280;
		cam.updateProjectionMatrix();
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("hemisphereLight", { args: [
			"#ffd2a2",
			"#3d6e78",
			.38
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ambientLight", {
			intensity: .18,
			color: "#ffc49a"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("directionalLight", {
			ref: dir,
			position: [
				SUN_DIR.x * 480,
				SUN_DIR.y * 480,
				SUN_DIR.z * 480
			],
			intensity: 2.6,
			color: "#ffb15a",
			castShadow: true,
			"shadow-mapSize-width": 2048,
			"shadow-mapSize-height": 2048,
			"shadow-bias": -35e-5
		})
	] });
}
function SunsetSky() {
	const mesh = (0, import_react.useRef)(null);
	const material = (0, import_react.useMemo)(() => new ShaderMaterial({
		side: 1,
		depthWrite: false,
		uniforms: {
			uSun: { value: SUN_DIR },
			uHdr: { value: new Texture() },
			uHas: { value: 0 }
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
              float photo = smoothstep(0.42, 0.58, dir.y);
              col = mix(col, hdr * 0.9, photo);
            }
            gl_FragColor = vec4(col, 1.0);
          }
        `
	}), []);
	(0, import_react.useEffect)(() => {
		let dead = false;
		new HDRLoader().load("/hdri/the_sky_is_on_fire_2k.hdr", (tex) => {
			if (dead) {
				tex.dispose();
				return;
			}
			tex.colorSpace = LinearSRGBColorSpace;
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
		ref: mesh,
		frustumCulled: false,
		renderOrder: -1,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("sphereGeometry", { args: [
			2400,
			24,
			16
		] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("primitive", {
			object: material,
			attach: "material"
		})]
	});
}
var LIBRARY_PROPS = [
	{
		url: "/props/mountainside.gltf",
		pos: [
			-150,
			-.3,
			96
		],
		rot: .7,
		scale: 3.4
	},
	{
		url: "/props/rockface.gltf",
		pos: [
			168,
			-.2,
			-28
		],
		rot: 1.2,
		scale: 4.2
	},
	{
		url: "/props/boulder.gltf",
		pos: [
			156,
			-.45,
			128
		],
		rot: .4,
		scale: 8
	},
	{
		url: "/props/boulder.gltf",
		pos: [
			-162,
			-.45,
			118
		],
		rot: 1.1,
		scale: 7
	},
	{
		url: "/props/boulder.gltf",
		pos: [
			172,
			-.4,
			-112
		],
		rot: .2,
		scale: 6.5
	},
	{
		url: "/props/boulder.gltf",
		pos: [
			-158,
			-.4,
			-96
		],
		rot: 2.1,
		scale: 7.5
	},
	{
		url: "/props/boulder.gltf",
		pos: [
			48,
			-.35,
			198
		],
		rot: .8,
		scale: 6
	},
	{
		url: "/props/rock09.gltf",
		pos: [
			188,
			-.35,
			48
		],
		rot: .5,
		scale: 28,
		tall: 2.2
	},
	{
		url: "/props/rock09.gltf",
		pos: [
			-186,
			-.35,
			8
		],
		rot: 1.4,
		scale: 32,
		tall: 2.4
	},
	{
		url: "/props/rock09.gltf",
		pos: [
			88,
			-.35,
			-186
		],
		rot: .9,
		scale: 26,
		tall: 2.1
	},
	{
		url: "/props/quiver.gltf",
		pos: [
			-96,
			0,
			58
		],
		rot: .6,
		scale: 3.6
	},
	{
		url: "/props/quiver.gltf",
		pos: [
			78,
			0,
			-88
		],
		rot: 1.8,
		scale: 3.2
	},
	{
		url: "/props/quiver.gltf",
		pos: [
			-36,
			0,
			-102
		],
		rot: 2.4,
		scale: 3.8
	},
	{
		url: "/props/pachira.gltf",
		pos: [
			58,
			0,
			102
		],
		rot: .3,
		scale: 3.4
	},
	{
		url: "/props/pachira.gltf",
		pos: [
			-124,
			0,
			-16
		],
		rot: 1.5,
		scale: 3.1
	}
];
function LibraryProp({ url, pos, rot, scale, tall = 1 }) {
	const gltf = useGLTF(url);
	const obj = (0, import_react.useMemo)(() => gltf.scene.clone(true), [gltf]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("primitive", {
		object: obj,
		position: pos,
		rotation: [
			0,
			rot,
			0
		],
		scale: [
			scale,
			scale * tall,
			scale
		]
	});
}
function LibraryDressing() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
		fallback: null,
		children: LIBRARY_PROPS.map((prop, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LibraryProp, { ...prop }, `${prop.url}-${i}`))
	});
}
function SuppliedOcean() {
	const gltf = useGLTF("/ocean/ocean-water.gltf");
	const material = (0, import_react.useMemo)(() => new ShaderMaterial({
		transparent: true,
		depthWrite: false,
		uniforms: {
			uTime: { value: 0 },
			uSun: { value: SUN_DIR },
			uCam: { value: new Vector3() },
			uColor: { value: new Vector3(.5593096, .8119494, 1) }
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
            vec3 deep = uColor * vec3(0.22, 0.38, 0.55);
            vec3 mid = uColor * vec3(0.72, 0.82, 0.9);
            vec3 col = mix(mid, deep, smoothstep(40.0, 420.0, dist));
            vec3 halfV = normalize(normalize(uSun) + viewDir);
            float spec = pow(max(dot(n, halfV), 0.0), 80.0);
            col += vec3(1.0, 0.9, 0.7) * spec * 0.85;
            col = mix(col, vec3(0.75, 0.86, 0.9), fres * 0.22);
            float far = smoothstep(900.0, 2400.0, length(vWorld - uCam));
            col = mix(col, vec3(0.99, 0.62, 0.34), far * 0.65);
            gl_FragColor = vec4(col, 0.94);
          }
        `
	}), []);
	const mesh = (0, import_react.useMemo)(() => {
		const found = gltf.scene.getObjectByProperty("type", "Mesh");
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("primitive", {
		object: mesh,
		position: [
			4,
			-.62,
			8
		],
		scale: [
			2600,
			1,
			2600
		]
	});
}
function CompoundCanvas({ mode, preset, wireframe, refOpacity, isolate, damage, doorOpen, layers }) {
	const p = PRESETS[preset];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Canvas, {
		shadows: true,
		dpr: [1, 2],
		gl: {
			antialias: true,
			toneMapping: 4,
			toneMappingExposure: 1.08
		},
		style: { touchAction: "none" },
		onCreated: ({ gl, scene, camera }) => {
			gl.setClearColor(HORIZON, 1);
			scene.fog = new Fog(HORIZON, 1100, 3200);
			camera.position.set(p.position[0], p.position[1], p.position[2]);
			camera.lookAt(p.target[0], p.target[1], p.target[2]);
			window.__cam = camera;
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PerspectiveCamera, {
				makeDefault: true,
				fov: 52,
				near: .2,
				far: 6e3,
				position: p.position
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SunsetSky, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SuppliedOcean, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lights, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LibraryDressing, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CompoundMesh, {
				wireframe,
				isolate,
				damage,
				doorOpen,
				layers
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReferenceDecal, { opacity: refOpacity }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContactShadows, {
				position: [
					0,
					.01,
					0
				],
				opacity: .28,
				scale: 120,
				blur: 2.4,
				far: 18,
				color: "#3a2e22"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OrbitRig, {
				preset,
				mode
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WalkRig, { enabled: mode === "walk" })
		]
	});
}
var ALL_LAYERS = {
	ground: true,
	outer: true,
	inner: true,
	roofs: true,
	floors: true,
	windows: true,
	doors: true,
	vehicles: true,
	destructibles: true,
	neighbors: true,
	props: true,
	other: true
};
function CompoundApp() {
	const [mode, setMode] = (0, import_react.useState)("orbit");
	const [preset, setPreset] = (0, import_react.useState)("aerial");
	const [wireframe, setWireframe] = (0, import_react.useState)(false);
	const [refOpacity, setRefOpacity] = (0, import_react.useState)(0);
	const [isolate, setIsolate] = (0, import_react.useState)("all");
	const [damage, setDamage] = (0, import_react.useState)("normal");
	const [doorOpen, setDoorOpen] = (0, import_react.useState)(0);
	const [layers, setLayers] = (0, import_react.useState)(ALL_LAYERS);
	const [gl, setGl] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setGl(true), []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative h-dvh w-full overflow-hidden bg-ink",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: "/reference.jpg",
				alt: "",
				className: "pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 " + (gl ? "opacity-0" : "opacity-80")
			}),
			gl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CompoundCanvas, {
				mode,
				preset,
				wireframe,
				refOpacity,
				isolate,
				damage,
				doorOpen,
				layers
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Overlay, {
				mode,
				onMode: setMode,
				preset,
				onPreset: setPreset,
				wireframe,
				onWireframe: setWireframe,
				refOpacity,
				onRefOpacity: setRefOpacity,
				isolate,
				onIsolate: setIsolate,
				damage,
				onDamage: setDamage,
				doorOpen,
				onDoorOpen: setDoorOpen,
				layers,
				onLayer: (id, on) => setLayers((prev) => ({
					...prev,
					[id]: on
				}))
			})
		]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CompoundApp, {});
}
//#endregion
export { Home as component };
