export const MAT_IDS = [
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
  "surface_wear",
] as const;

export type MatId = (typeof MAT_IDS)[number];

export type PbrMaps = {
  albedo: string;
  normal: string;
  orm: string;
  /** Metres covered by one repeat. Stored UVs stay 1 unit = 1 m. */
  tileMeters: number;
  /** Hash-blend repeats so large surfaces don't show a tile grid. */
  stochastic: boolean;
  /**
   * false = photo ARM already has roughness/metal (export factors as 1).
   * true = near-white detail map, artistic metallic/roughness stay as factors.
   */
  useFactors: boolean;
  normalScale?: number;
};

export type MatDef = {
  name: string;
  label: string;
  hint: string;
  /** UI swatch. Not always the glTF multiplier — see albedoFactor. */
  baseColor: [number, number, number, number];
  /** Multiplier on the albedo map. Defaults to baseColor. */
  albedoFactor?: [number, number, number, number];
  metallic: number;
  roughness: number;
  doubleSided?: boolean;
  /** CC0 / authored PBR set. Absent = factor-only (glass). */
  maps?: PbrMaps;
};

const WHITE: [number, number, number, number] = [1, 1, 1, 1];

function photo(
  albedo: string,
  normal: string,
  orm: string,
  tileMeters: number,
  stochastic: boolean,
  normalScale = 1,
): PbrMaps {
  return { albedo, normal, orm, tileMeters, stochastic, useFactors: false, normalScale };
}

function detail(
  albedo: string,
  normal: string,
  orm: string,
  tileMeters: number,
  normalScale = 0.55,
): PbrMaps {
  return { albedo, normal, orm, tileMeters, stochastic: true, useFactors: true, normalScale };
}

/** PBR sets. UVs are 1 unit = 1 meter; tileMeters is applied as a texture transform. */
export const MATERIALS: Record<MatId, MatDef> = {
  concrete_block: {
    name: "mat_concrete_block",
    label: "Concrete block",
    hint: "CC0 beige plaster wall. Stochastic blend + vertex grime. Tile ~2.2 m.",
    baseColor: [0.72, 0.65, 0.52, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.88,
    maps: photo("wall_diff.jpg", "wall_nor.jpg", "wall_arm.jpg", 2.2, true, 0.9),
  },
  concrete_roof: {
    name: "mat_concrete_roof",
    label: "Concrete roof",
    hint: "CC0 dirty concrete slab. Stochastic. Tile ~2.6 m.",
    baseColor: [0.78, 0.76, 0.72, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.82,
    maps: photo("concrete_floor_diff.png", "flat_nor.jpg", "concrete_floor_arm.png", 2.4, true, 0.8),
  },
  corrugated_galv: {
    name: "mat_corrugated_galv",
    label: "Corrugated galvanized",
    hint: "CC0 corrugated iron. Ridges are real repeats, not a photo grid.",
    baseColor: [0.62, 0.64, 0.66, 1],
    albedoFactor: WHITE,
    metallic: 0.82,
    roughness: 0.42,
    maps: photo("corrugated_diff.jpg", "corrugated_nor.jpg", "corrugated_arm.jpg", 1.35, false, 0.75),
  },
  corrugated_rust: {
    name: "mat_corrugated_rust",
    label: "Corrugated rusted",
    hint: "CC0 rusty corrugated iron. Ridge repeat is the material.",
    baseColor: [0.55, 0.38, 0.28, 1],
    albedoFactor: WHITE,
    metallic: 0.45,
    roughness: 0.72,
    maps: photo("corrugated_rust_diff.jpg", "corrugated_rust_nor.jpg", "corrugated_rust_arm.jpg", 1.35, false, 0.85),
  },
  corrugated_blue: {
    name: "mat_corrugated_blue",
    label: "Corrugated blue",
    hint: "Same CC0 sheet, blue paint tint over the metal.",
    baseColor: [0.28, 0.48, 0.68, 1],
    albedoFactor: [0.42, 0.62, 0.92, 1],
    metallic: 0.55,
    roughness: 0.48,
    maps: photo("corrugated_diff.jpg", "corrugated_nor.jpg", "corrugated_arm.jpg", 1.35, false, 0.7),
  },
  sand: {
    name: "mat_sand",
    label: "Sandy ground",
    hint: "CC0 gravelly sand, graded pale. Stochastic + dirt decals. Tile ~3.4 m.",
    baseColor: [0.76, 0.66, 0.48, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.98,
    maps: photo("sand_diff.jpg", "sand_nor.jpg", "sand_arm.jpg", 3.4, true, 0.65),
  },
  dirt: {
    name: "mat_dirt",
    label: "Packed dirt path",
    hint: "CC0 dry mud. Stochastic + track decals. Tile ~2.8 m.",
    baseColor: [0.52, 0.4, 0.28, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.94,
    maps: photo("dirt_diff.jpg", "dirt_nor.jpg", "dirt_arm.jpg", 2.8, true, 0.8),
  },
  grass: {
    name: "mat_grass",
    label: "Sparse grass",
    hint: "CC0 withered grass on the yard only — no 3D plants.",
    baseColor: [0.42, 0.5, 0.28, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.9,
    maps: photo("grass_diff.jpg", "grass_nor.jpg", "grass_arm.jpg", 2.4, true, 0.7),
  },
  wood: {
    name: "mat_wood",
    label: "Weathered wood",
    hint: "CC0 dirty planks. Stochastic so knots do not line up.",
    baseColor: [0.42, 0.3, 0.2, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.74,
    maps: photo("wood_diff.jpg", "wood_nor.jpg", "wood_arm.jpg", 1.5, true, 0.8),
  },
  door_red: {
    name: "mat_door_red",
    label: "Painted door",
    hint: "Flaking red enamel recoloured from the CC0 planks.",
    baseColor: [0.55, 0.12, 0.12, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.55,
    maps: photo("door_diff.jpg", "door_nor.jpg", "door_arm.jpg", 1.35, true, 0.7),
  },
  metal_gate: {
    name: "mat_metal_gate",
    label: "Steel gate",
    hint: "Blue painted metal plate on the gates. CC0 albedo and ARM.",
    baseColor: [0.45, 0.55, 0.62, 1],
    albedoFactor: WHITE,
    metallic: 1,
    roughness: 1,
    maps: photo("blue_metal_diff.png", "flat_nor.jpg", "blue_metal_arm.png", 1.1, false, 0.8),
  },
  water_tank: {
    name: "mat_water_tank",
    label: "Plastic water tank",
    hint: "Black HDPE. Fine orange-peel normal.",
    baseColor: [0.07, 0.07, 0.08, 1],
    metallic: 0.05,
    roughness: 0.42,
    maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", 0.35, 0.35),
  },
  window: {
    name: "mat_window",
    label: "Window glass",
    hint: "Thin pane in a real wall cutout.",
    baseColor: [0.35, 0.42, 0.48, 0.35],
    metallic: 0.05,
    roughness: 0.08,
    doubleSided: true,
  },
  trim: {
    name: "mat_trim",
    label: "Metal trim / HVAC",
    hint: "AC housings, dishes, pipes, barrels.",
    baseColor: [0.55, 0.56, 0.54, 1],
    metallic: 0.6,
    roughness: 0.5,
    maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", 0.4, 0.55),
  },
  plaster: {
    name: "mat_plaster",
    label: "Interior plaster / floor",
    hint: "CC0 worn concrete floor. Stochastic so scratches do not tile.",
    baseColor: [0.7, 0.64, 0.54, 1],
    albedoFactor: [1, 0.97, 0.92, 1],
    metallic: 0,
    roughness: 0.84,
    maps: photo("plaster_diff.jpg", "plaster_nor.jpg", "plaster_arm.jpg", 2.1, true, 0.85),
  },
  vehicle_body: {
    name: "mat_vehicle_body",
    label: "Sedan paint",
    hint: "Civilian sedan. Colour coat over a flake normal.",
    baseColor: [0.22, 0.28, 0.36, 1],
    metallic: 0.35,
    roughness: 0.42,
    maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", 0.38, 0.45),
  },
  vehicle_military: {
    name: "mat_vehicle_military",
    label: "Military paint",
    hint: "Olive drab armour paint. Low gloss.",
    baseColor: [0.28, 0.32, 0.2, 1],
    metallic: 0.15,
    roughness: 0.72,
    maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", 0.45, 0.5),
  },
  vehicle_civilian: {
    name: "mat_vehicle_civilian",
    label: "Pickup paint",
    hint: "Beige / desert civilian pickup.",
    baseColor: [0.62, 0.52, 0.36, 1],
    metallic: 0.25,
    roughness: 0.5,
    maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", 0.4, 0.45),
  },
  vehicle_cargo: {
    name: "mat_vehicle_cargo",
    label: "Truck paint",
    hint: "Utility cargo truck, faded khaki.",
    baseColor: [0.48, 0.4, 0.28, 1],
    metallic: 0.2,
    roughness: 0.62,
    maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", 0.5, 0.5),
  },
  vehicle_suv: {
    name: "mat_vehicle_suv",
    label: "SUV paint",
    hint: "Dark civilian SUV.",
    baseColor: [0.16, 0.2, 0.18, 1],
    metallic: 0.32,
    roughness: 0.48,
    maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", 0.4, 0.45),
  },
  vehicle_tactical: {
    name: "mat_vehicle_tactical",
    label: "Tactical paint",
    hint: "Light tactical vehicle, desert tan.",
    baseColor: [0.42, 0.38, 0.28, 1],
    metallic: 0.18,
    roughness: 0.68,
    maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", 0.45, 0.5),
  },
  vehicle_rubber: {
    name: "mat_vehicle_rubber",
    label: "Tyre rubber",
    hint: "Authored tyre rubber. Very rough, no metal.",
    baseColor: [0.08, 0.08, 0.09, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.96,
    maps: photo("rubber_diff.jpg", "rubber_nor.jpg", "rubber_arm.jpg", 0.45, true, 0.8),
  },
  vehicle_glass: {
    name: "mat_vehicle_glass",
    label: "Vehicle glass",
    hint: "Windshield / side glass.",
    baseColor: [0.25, 0.32, 0.38, 0.45],
    metallic: 0.05,
    roughness: 0.12,
    doubleSided: true,
  },
  vehicle_burnt: {
    name: "mat_vehicle_burnt",
    label: "Burnt metal",
    hint: "Charred body for destroyed vehicles.",
    baseColor: [0.1, 0.09, 0.08, 1],
    albedoFactor: WHITE,
    metallic: 0.4,
    roughness: 0.86,
    maps: photo("burnt_diff.jpg", "burnt_nor.jpg", "burnt_arm.jpg", 0.7, true, 0.9),
  },
  vehicle_chrome: {
    name: "mat_vehicle_chrome",
    label: "Chrome / bumper",
    hint: "Bumpers, grilles, light housings.",
    baseColor: [0.72, 0.74, 0.76, 1],
    metallic: 0.92,
    roughness: 0.22,
    maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", 0.28, 0.35),
  },
  debris: {
    name: "mat_debris",
    label: "Debris",
    hint: "Broken crate / vehicle fragments over the dirt map.",
    baseColor: [0.38, 0.3, 0.22, 1],
    albedoFactor: [0.85, 0.8, 0.72, 1],
    metallic: 0.05,
    roughness: 0.9,
    maps: photo("dirt_diff.jpg", "dirt_nor.jpg", "dirt_arm.jpg", 1.4, true, 0.85),
  },
  fence_metal: {
    name: "mat_fence_metal",
    label: "Metal fence",
    hint: "Welded tube / wire. Dark steel flake.",
    baseColor: [0.24, 0.25, 0.26, 1],
    metallic: 0.8,
    roughness: 0.48,
    maps: detail("micro_diff.jpg", "micro_nor.jpg", "micro_arm.jpg", 0.36, 0.65),
  },
  concrete_barrier: {
    name: "mat_concrete_barrier",
    label: "Jersey barrier",
    hint: "Cast concrete. Same CC0 slab as roofs, tighter tile.",
    baseColor: [0.68, 0.66, 0.6, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.9,
    maps: photo("cracked_concrete_diff.jpg", "cracked_concrete_nor.jpg", "cracked_concrete_arm.jpg", 1.8, true, 0.85),
  },
  clay_block: {
    name: "mat_clay_block",
    label: "Clay block wall",
    hint: "Residential exteriors. Uploaded clay_block_wall set. Stochastic on large walls.",
    baseColor: [0.72, 0.58, 0.42, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.86,
    maps: photo("clay_block_diff.jpg", "clay_block_nor.jpg", "clay_block_arm.jpg", 2.05, true, 0.9),
  },
  cracked_concrete: {
    name: "mat_cracked_concrete",
    label: "Cracked concrete",
    hint: "Weathered compound concrete and damaged structures.",
    baseColor: [0.62, 0.6, 0.56, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.9,
    maps: photo("cracked_concrete_diff.jpg", "cracked_concrete_nor.jpg", "cracked_concrete_arm.jpg", 2.2, true, 0.9),
  },
  peeling_paint: {
    name: "mat_peeling_paint",
    label: "Peeling painted wall",
    hint: "Older interiors and weathered plaster.",
    baseColor: [0.78, 0.74, 0.66, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.78,
    maps: photo("peeling_paint_diff.jpg", "peeling_paint_nor.jpg", "peeling_paint_arm.jpg", 2.0, true, 0.75),
  },
  sandstone: {
    name: "mat_sandstone",
    label: "Sandstone blocks",
    hint: "Perimeter compound walls. Large block courses.",
    baseColor: [0.75, 0.66, 0.5, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.84,
    maps: photo("sandstone_diff.jpg", "sandstone_nor.jpg", "sandstone_arm.jpg", 2.4, true, 0.85),
  },
  mossy_brick: {
    name: "mat_mossy_brick",
    label: "Mossy brick",
    hint: "Neighbouring older masonry. Not used on the compound ground.",
    baseColor: [0.45, 0.38, 0.32, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.88,
    maps: photo("mossy_brick_diff.jpg", "mossy_brick_nor.jpg", "mossy_brick_arm.jpg", 2.1, true, 0.8),
  },
  clay_roof: {
    name: "mat_clay_roof",
    label: "Clay roof tiles",
    hint: "Flat concrete roofs retiled. Tile repeat is the roofing pattern, not a random photo.",
    baseColor: [0.55, 0.32, 0.24, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.8,
    maps: photo("clay_roof_diff.jpg", "clay_roof_nor.jpg", "clay_roof_arm.jpg", 2.0, false, 0.8),
  },
  roof_tiles: {
    name: "mat_roof_tiles",
    label: "Roof tiles",
    hint: "Rust-hall roofs. Course repeat is intentional.",
    baseColor: [0.48, 0.28, 0.22, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.82,
    maps: photo("roof_tiles_diff.jpg", "roof_tiles_nor.jpg", "roof_tiles_arm.jpg", 1.85, false, 0.75),
  },
  timber: {
    name: "mat_timber",
    label: "Weathered timber",
    hint: "Wooden fences, gates and timber doors.",
    baseColor: [0.42, 0.32, 0.22, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.78,
    maps: photo("timber_diff.jpg", "timber_nor.jpg", "timber_arm.jpg", 1.45, true, 0.7),
  },
  worn_planks: {
    name: "mat_worn_planks",
    label: "Worn planks",
    hint: "Crates and broken timber.",
    baseColor: [0.4, 0.3, 0.2, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.8,
    maps: photo("worn_planks_diff.jpg", "worn_planks_nor.jpg", "worn_planks_arm.jpg", 1.2, true, 0.7),
  },
  wood_floor: {
    name: "mat_wood_floor",
    label: "Wood floor",
    hint: "Interior floors. Ground sand and dirt paths are unchanged.",
    baseColor: [0.45, 0.34, 0.22, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.7,
    maps: photo("wood_floor_diff.jpg", "wood_floor_nor.jpg", "wood_floor_arm.jpg", 2.0, true, 0.65),
  },
  bark: {
    name: "mat_bark",
    label: "Tree bark",
    hint: "Furrowed trunk. Wind shader bends the upper trunk.",
    baseColor: [0.45, 0.32, 0.2, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.86,
    maps: photo("bark_diff.jpg", "bark_nor.jpg", "bark_arm.jpg", 1.4, false, 0.9),
  },
  foliage: {
    name: "mat_foliage",
    label: "Tree canopy",
    hint: "Alpha-cut leaf cards. Wind shader moves the crown.",
    baseColor: [0.72, 0.78, 0.55, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.72,
    doubleSided: true,
    maps: photo("leaf_diff.png", "leaf_nor.jpg", "leaf_arm.jpg", 1, false, 0.4),
  },
  puddle: {
    name: "mat_puddle",
    label: "Rain puddle",
    hint: "Shallow dirty water. Ripple shader, not a new ground texture.",
    baseColor: [0.45, 0.5, 0.48, 0.72],
    albedoFactor: [0.55, 0.6, 0.58, 0.78],
    metallic: 0.04,
    roughness: 0.08,
    doubleSided: true,
  },
  water: {
    name: "mat_water",
    label: "River",
    hint: "Open water around the island. Factor colour, animated in the viewer.",
    baseColor: [0.05, 0.22, 0.28, 1],
    metallic: 0.08,
    roughness: 0.18,
    doubleSided: true,
  },
  dirt_blow: {
    name: "mat_dirt_blow",
    label: "Loose dirt",
    hint: "Extra dirt piles. Same dirt maps, plus a wind ripple.",
    baseColor: [0.52, 0.4, 0.28, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.94,
    maps: photo("dirt_diff.jpg", "dirt_nor.jpg", "dirt_arm.jpg", 1.6, true, 0.75),
  },
  sign_face: {
    name: "mat_sign_face",
    label: "Sign face",
    hint: "Hazard chevrons. Intentional graphic repeat, not a photo tile.",
    baseColor: [1, 1, 1, 1],
    albedoFactor: WHITE,
    metallic: 0.15,
    roughness: 0.55,
    maps: photo("sign_diff.jpg", "sign_nor.jpg", "sign_arm.jpg", 0.36, false, 0.15),
  },
  surface_wear: {
    name: "mat_surface_wear",
    label: "Wear decals",
    hint: "Unique stains, tyre tracks, scorch and chips. Alpha atlas, not a tiled photo.",
    baseColor: [1, 1, 1, 1],
    albedoFactor: WHITE,
    metallic: 0,
    roughness: 0.92,
    doubleSided: true,
    maps: {
      albedo: "decal_atlas.png",
      normal: "sign_nor.jpg",
      orm: "sign_arm.jpg",
      tileMeters: 1,
      stochastic: false,
      useFactors: false,
      normalScale: 0.2,
    },
  },
};

export function albedoTint(def: MatDef): [number, number, number, number] {
  return def.albedoFactor ?? def.baseColor;
}

export function ormFactors(def: MatDef): { metallic: number; roughness: number } {
  if (def.maps && def.maps.useFactors === false) return { metallic: 1, roughness: 1 };
  return { metallic: def.metallic, roughness: def.roughness };
}

export function textureFiles(): string[] {
  const files = new Set<string>();
  for (const id of MAT_IDS) {
    const maps = MATERIALS[id].maps;
    if (!maps) continue;
    files.add(maps.albedo);
    files.add(maps.normal);
    files.add(maps.orm);
  }
  return [...files];
}
