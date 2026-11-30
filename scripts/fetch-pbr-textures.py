#!/usr/bin/env python3
"""Download CC0 Poly Haven 1K maps and author extra tile-breaking textures.

Poly Haven assets are CC0. Derived sand/door grades and the procedural
micro/decal maps are original. See public/textures/pbr/CREDITS.txt.
"""
from __future__ import annotations

import json
import math
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps

OUT = Path("/workspace/public/textures/pbr")
OUT.mkdir(parents=True, exist_ok=True)

# Our filename stem -> Poly Haven asset id
PHOTOS = {
    "wall": "beige_wall_002",
    "plaster": "concrete_floor_worn_001",
    "roof": "dirty_concrete",
    "sand": "gravelly_sand",
    "dirt": "brown_mud_dry",
    "grass": "withered_grass",
    "corrugated": "corrugated_iron",
    "corrugated_rust": "rusty_corrugated_iron",
    "wood": "wood_planks_dirt",
}
KINDS = {"diff": "Diffuse", "nor": "nor_gl", "arm": "arm"}


def fetch_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 CompoundYard"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 CompoundYard"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read()


def save_photo(stem: str, asset: str) -> None:
    meta = fetch_json(f"https://api.polyhaven.com/files/{asset}")
    for suffix, kind in KINDS.items():
        dest = OUT / f"{stem}_{suffix}.jpg"
        if dest.exists() and dest.stat().st_size > 1000:
            continue
        url = meta[kind]["1k"]["jpg"]["url"]
        dest.write_bytes(fetch_bytes(url))
        print(f"  {dest.name} {dest.stat().st_size // 1024}KB")


def grade_sand() -> None:
    im = Image.open(OUT / "sand_diff.jpg").convert("RGB")
    im = ImageEnhance.Brightness(im).enhance(1.42)
    im = ImageEnhance.Color(im).enhance(0.72)
    im = ImageEnhance.Contrast(im).enhance(0.92)
    tan = Image.new("RGB", im.size, (196, 170, 126))
    im = Image.blend(im, tan, 0.34)
    im.save(OUT / "sand_diff.jpg", quality=86, optimize=True)


def grade_dirt() -> None:
    im = Image.open(OUT / "dirt_diff.jpg").convert("RGB")
    im = ImageEnhance.Brightness(im).enhance(1.18)
    im = ImageEnhance.Color(im).enhance(0.8)
    im.save(OUT / "dirt_diff.jpg", quality=86, optimize=True)


def make_door() -> None:
    src = Image.open(OUT / "wood_diff.jpg").convert("RGB")
    lum = ImageOps.grayscale(src)
    # Keep plank luminance, repaint as flaking barn-red enamel.
    r = ImageEnhance.Contrast(lum).enhance(1.15)
    px = r.load()
    w, h = r.size
    out = Image.new("RGB", (w, h))
    op = out.load()
    for y in range(h):
        for x in range(w):
            t = px[x, y] / 255.0
            op[x, y] = (
                max(0, min(255, int((0.28 + 0.62 * t) * 255))),
                max(0, min(255, int((0.045 + 0.16 * t) * 255))),
                max(0, min(255, int((0.04 + 0.12 * t) * 255))),
            )
    out = ImageEnhance.Color(out).enhance(1.05)
    out.save(OUT / "door_diff.jpg", quality=86, optimize=True)
    # Reuse wood normal + ORM (paint sits on the same grain).
    for suffix in ("nor", "arm"):
        data = (OUT / f"wood_{suffix}.jpg").read_bytes()
        (OUT / f"door_{suffix}.jpg").write_bytes(data)


def noise_l(size: int, sigma: float) -> Image.Image:
    return Image.effect_noise((size, size), sigma).convert("L")


def fbm(size: int) -> Image.Image:
    a = noise_l(size, 28).resize((size, size))
    b = noise_l(size // 2, 48).resize((size, size), Image.BILINEAR)
    c = noise_l(size // 4, 70).resize((size, size), Image.BILINEAR)
    return Image.blend(Image.blend(a, b, 0.45), c, 0.28)


def normal_from_height(height: Image.Image, strength: float = 2.4) -> Image.Image:
    h = height.convert("L")
    # Sobel-ish via shifted subtracts.
    px = h.load()
    w, ht = h.size
    out = Image.new("RGB", (w, ht))
    op = out.load()
    for y in range(ht):
        ym = ht - 1 if y == 0 else y - 1
        yp = 0 if y == ht - 1 else y + 1
        for x in range(w):
            xm = w - 1 if x == 0 else x - 1
            xp = 0 if x == w - 1 else x + 1
            dx = (px[xp, y] - px[xm, y]) / 255.0 * strength
            dy = (px[x, yp] - px[x, ym]) / 255.0 * strength
            nz = 1.0
            length = math.sqrt(dx * dx + dy * dy + nz * nz) or 1.0
            op[x, y] = (
                int((-dx / length * 0.5 + 0.5) * 255),
                int((-dy / length * 0.5 + 0.5) * 255),
                int((nz / length * 0.5 + 0.5) * 255),
            )
    return out


def save_jpg(im: Image.Image, name: str, q: int = 86) -> None:
    im.convert("RGB").save(OUT / name, quality=q, optimize=True)


def make_micro() -> None:
    size = 512
    height = fbm(size)
    # Near-white albedo so baseColorFactor supplies the paint / steel colour.
    speckle = ImageEnhance.Contrast(height).enhance(1.4)
    alb = Image.merge("RGB", (speckle, speckle, speckle))
    alb = ImageEnhance.Brightness(alb).enhance(1.85)
    alb = Image.blend(alb, Image.new("RGB", (size, size), (235, 235, 235)), 0.72)
    save_jpg(alb, "micro_diff.jpg")
    save_jpg(normal_from_height(height, 3.2).resize((512, 512)), "micro_nor.jpg", 80)
    rough = ImageEnhance.Brightness(height).enhance(0.62)
    rough = ImageEnhance.Contrast(rough).enhance(1.3)
    ao = Image.new("L", (size, size), 255)
    metal = Image.new("L", (size, size), 255)
    save_jpg(Image.merge("RGB", (ao, rough, metal)), "micro_arm.jpg", 84)


def make_rubber() -> None:
    size = 512
    n = fbm(size)
    dark = ImageEnhance.Brightness(n).enhance(0.22)
    save_jpg(Image.merge("RGB", (dark, dark, dark)), "rubber_diff.jpg")
    save_jpg(normal_from_height(n, 4.5), "rubber_nor.jpg", 80)
    rough = Image.new("L", (size, size), 242)
    ao = ImageOps.autocontrast(n.point(lambda p: 180 + p // 5))
    metal = Image.new("L", (size, size), 0)
    save_jpg(Image.merge("RGB", (ao, rough, metal)), "rubber_arm.jpg", 84)


def make_burnt() -> None:
    size = 512
    n = fbm(size)
    soot = ImageEnhance.Brightness(n).enhance(0.28)
    warm = soot.point(lambda p: min(255, int(p * 1.15)))
    cool = soot.point(lambda p: int(p * 0.75))
    save_jpg(Image.merge("RGB", (warm, soot, cool)), "burnt_diff.jpg")
    save_jpg(normal_from_height(n, 5.0), "burnt_nor.jpg", 80)
    rough = ImageEnhance.Brightness(n).enhance(0.95)
    ao = n.point(lambda p: 80 + int(p * 0.5))
    metal = Image.new("L", (size, size), 90)
    save_jpg(Image.merge("RGB", (ao, rough, metal)), "burnt_arm.jpg", 84)


def make_sign() -> None:
    size = 512
    im = Image.new("RGB", (size, size), (150, 28, 22))
    d = ImageDraw.Draw(im)
    # Diagonal hazard chevrons — intentional repeat, not a photo tile.
    stripe = 64
    for i in range(-size, size * 2, stripe):
        d.polygon([(i, 0), (i + stripe // 2, 0), (i - size + stripe // 2, size), (i - size, size)], fill=(236, 214, 86))
    d.rectangle((18, 18, size - 18, size - 18), outline=(28, 22, 18), width=14)
    save_jpg(im, "sign_diff.jpg", 90)
    flat = Image.new("RGB", (size, size), (128, 128, 255))
    save_jpg(flat, "sign_nor.jpg", 80)
    arm = Image.merge(
        "RGB",
        (
            Image.new("L", (size, size), 255),
            Image.new("L", (size, size), 150),
            Image.new("L", (size, size), 40),
        ),
    )
    save_jpg(arm, "sign_arm.jpg", 86)


def blot(draw: ImageDraw.ImageDraw, cx, cy, r, fill, n=7):
    import random

    rng = random.Random(cx * 13 + cy)
    pts = []
    for i in range(n):
        a = i / n * math.tau + rng.random()
        rr = r * (0.55 + rng.random() * 0.7)
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * 0.8))
    draw.polygon(pts, fill=fill)


def make_decals() -> None:
    size = 1024
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    cell = size // 4
    colors = {
        "dirt": (92, 70, 46, 210),
        "track": (48, 40, 32, 200),
        "oil": (18, 16, 14, 220),
        "crack": (30, 26, 22, 230),
        "chip": (210, 196, 170, 180),
        "pock": (40, 36, 32, 230),
        "scorch": (20, 16, 14, 210),
        "grime": (74, 60, 44, 190),
        "dust": (160, 140, 110, 150),
        "stain": (70, 58, 48, 180),
    }

    def origin(col, row):
        return col * cell, row * cell

    # 0,0 dirt blotch
    d = ImageDraw.Draw(im, "RGBA")
    x, y = origin(0, 0)
    blot(d, x + cell * 0.5, y + cell * 0.52, cell * 0.36, colors["dirt"], 9)
    blot(d, x + cell * 0.38, y + cell * 0.4, cell * 0.16, (60, 46, 30, 160), 6)
    # 1,0 tire track
    x, y = origin(1, 0)
    for i in range(5):
        yy = y + 28 + i * 40
        d.rounded_rectangle((x + 16, yy, x + cell - 16, yy + 16), 6, fill=colors["track"])
    # 2,0 oil
    x, y = origin(2, 0)
    blot(d, x + cell * 0.5, y + cell * 0.5, cell * 0.28, colors["oil"], 8)
    blot(d, x + cell * 0.62, y + cell * 0.58, cell * 0.1, (8, 8, 8, 180), 5)
    # 3,0 crack
    x, y = origin(3, 0)
    d.line([(x + 40, y + 20), (x + 90, y + 80), (x + 70, y + 140), (x + 130, y + 200), (x + 110, y + 240)], fill=colors["crack"], width=4)
    d.line([(x + 90, y + 80), (x + 160, y + 100), (x + 200, y + 70)], fill=colors["crack"], width=3)
    # 0,1 pale plaster patch (edge wear / filler)
    x, y = origin(0, 1)
    blot(d, x + cell * 0.5, y + cell * 0.48, cell * 0.34, colors["chip"], 8)
    # 1,1 bullet cluster
    x, y = origin(1, 1)
    rng_pts = [(70, 80), (120, 60), (150, 110), (90, 140), (180, 160), (60, 180), (140, 190), (200, 90)]
    for px, py in rng_pts:
        d.ellipse((x + px - 10, y + py - 10, x + px + 10, y + py + 10), fill=colors["pock"])
        d.ellipse((x + px - 4, y + py - 4, x + px + 4, y + py + 4), fill=(20, 18, 16, 255))
    # 2,1 scorch
    x, y = origin(2, 1)
    blot(d, x + cell * 0.5, y + cell * 0.55, cell * 0.4, colors["scorch"], 10)
    blot(d, x + cell * 0.48, y + cell * 0.5, cell * 0.16, (50, 32, 18, 140), 6)
    # 3,1 vertical grime streak (wall base)
    x, y = origin(3, 1)
    d.polygon(
        [(x + 70, y + 8), (x + 190, y + 8), (x + 160, y + cell - 8), (x + 40, y + cell - 8)],
        fill=colors["grime"],
    )
    blot(d, x + 100, y + cell - 40, 50, (50, 40, 28, 180), 6)
    # 0,2 dust
    x, y = origin(0, 2)
    blot(d, x + cell * 0.45, y + cell * 0.5, cell * 0.38, colors["dust"], 9)
    # 1,2 stain
    x, y = origin(1, 2)
    blot(d, x + cell * 0.55, y + cell * 0.42, cell * 0.3, colors["stain"], 7)
    blot(d, x + cell * 0.35, y + cell * 0.62, cell * 0.18, (90, 70, 50, 140), 6)
    # 2,2 edge chip line
    x, y = origin(2, 2)
    d.rectangle((x + 10, y + cell * 0.35, x + cell - 10, y + cell * 0.62), fill=(40, 34, 28, 150))
    blot(d, x + 60, y + cell * 0.5, 36, colors["chip"], 5)
    blot(d, x + 180, y + cell * 0.48, 28, colors["dirt"], 5)
    # 3,2 second dirt variant
    x, y = origin(3, 2)
    blot(d, x + cell * 0.4, y + cell * 0.45, cell * 0.22, colors["dirt"], 7)
    blot(d, x + cell * 0.66, y + cell * 0.6, cell * 0.2, (80, 62, 40, 170), 6)
    # row 3: more unique stains so neighbouring decals don't match
    for col, seed_shift in enumerate((0.3, 0.5, 0.7, 0.42)):
        x, y = origin(col, 3)
        blot(d, x + cell * seed_shift, y + cell * 0.5, cell * 0.26, colors["dirt" if col % 2 == 0 else "stain"], 8)
        blot(d, x + cell * (1 - seed_shift), y + cell * 0.58, cell * 0.12, colors["dust"], 5)

    im = im.filter(ImageFilter.GaussianBlur(radius=1.2))
    im.save(OUT / "decal_atlas.png", optimize=True)
    print("  decal_atlas.png", (OUT / "decal_atlas.png").stat().st_size // 1024, "KB")


def write_credits() -> None:
    lines = [
        "PBR textures in this map",
        "",
        "Photo-based maps are CC0 from Poly Haven (https://polyhaven.com/license).",
        "1K JPG: Diffuse, OpenGL normal (nor_gl), and ARM (R=AO, G=roughness, B=metallic).",
        "",
        "Assets:",
    ]
    for stem, asset in PHOTOS.items():
        lines.append(f"  {stem}_*.jpg  <=  {asset}   https://polyhaven.com/a/{asset}")
    lines += [
        "",
        "door_*.jpg is a recolour of wood_planks_dirt (still CC0-derived).",
        "sand_diff.jpg is a brightness/hue grade of gravelly_sand so the yard reads as pale Sahel sand.",
        "dirt_diff.jpg is a slight grade of brown_mud_dry.",
        "",
        "Original (not from Poly Haven), authored for this map:",
        "  micro_*.jpg    orange-peel / flake used by paint, steel, chrome, plastic",
        "  rubber_*.jpg   tyre rubber",
        "  burnt_*.jpg    charred metal",
        "  sign_*.jpg     hazard chevrons",
        "  decal_atlas.png  unique stains, tracks, scorch, chips (alpha)",
        "",
        "Large surfaces also carry unique vertex-colour grime (not a tiled image)",
        "plus the decal atlas. Godot anti_tile.gdshader breaks remaining repeats",
        "without changing stored UV coordinates (1 metre = 1 UV unit).",
    ]
    (OUT / "CREDITS.txt").write_text("\n".join(lines) + "\n")


def main() -> None:
    print("downloading CC0 maps…")
    for stem, asset in PHOTOS.items():
        print(stem, asset)
        save_photo(stem, asset)
    print("grading + authoring")
    grade_sand()
    grade_dirt()
    make_door()
    make_micro()
    make_rubber()
    make_burnt()
    make_sign()
    make_decals()
    write_credits()
    total = sum(p.stat().st_size for p in OUT.iterdir() if p.is_file())
    print(f"done {total/1024/1024:.2f} MB in {OUT}")


if __name__ == "__main__":
    main()
