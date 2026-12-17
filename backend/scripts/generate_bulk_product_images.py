#!/usr/bin/env python3
"""
Generate 269 unique, product-specific Representative Demo Product Visuals (WebP)
for:
  - 13 existing products currently marked needs_image = true
  - 256 new capacity-test catalogue products

Design & Compliance:
  - Target size: ~105-185 KB per WebP image (within 100-200 KB target and strictly < 512 KB bucket limit)
  - Resolution: 1000 x 750 px (4:3 product card ratio)
  - ZERO fake manufacturer logos or copied external/Green Hardwares imagery
  - Explicitly badged as "DEMO REPRESENTATIVE VISUAL"
"""

import hashlib
import io
import json
import math
import os
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT_DIR = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT_DIR / "seed-images-bulk"
DATA_13 = ROOT_DIR / "data" / "existing-needs-image-13.json"
DATA_256 = ROOT_DIR / "data" / "bulk-catalogue-256.json"

WIDTH, HEIGHT = 1000, 750
TARGET_MIN_BYTES = 104_000   # ~101.5 KB
TARGET_MAX_BYTES = 200_000   # ~195 KB
HARD_MAX_BYTES = 480_000     # safely below 524,288 bytes (512 KB) Supabase bucket limit

NAVY = (23, 43, 77)
ORANGE = (242, 140, 40)
OFFWHITE = (246, 243, 236)


def load_font(size: int, bold: bool = False):
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


FONT_BADGE = load_font(16, bold=True)
FONT_CAT = load_font(18, bold=True)
FONT_TITLE = load_font(26, bold=True)
FONT_SUB = load_font(18, bold=False)
FONT_TINY = load_font(15, bold=True)


def seed_rng(slug: str) -> random.Random:
    digest = hashlib.sha256(slug.encode("utf-8")).hexdigest()
    return random.Random(int(digest[:16], 16))


def pick_palette(item: dict, rng: random.Random):
    name = (item.get("name") or "").lower()
    cat = (item.get("category_slug") or "").lower()

    if "brass" in name or "gold" in name:
        primary = (206, 162, 62)
        secondary = (138, 102, 34)
    elif "copper" in name:
        primary = (186, 108, 66)
        secondary = (120, 62, 36)
    elif "stainless" in name or "chrome" in name or "steel" in name or "gi " in name:
        primary = (168, 178, 190)
        secondary = (92, 102, 114)
    elif "cpvc" in name:
        primary = (218, 206, 184)
        secondary = (165, 152, 132)
    elif "upvc" in name or "white" in name:
        primary = (232, 236, 240)
        secondary = (158, 168, 180)
    elif "swr" in name or "grey" in name:
        primary = (132, 140, 150)
        secondary = (86, 94, 104)
    elif cat == "safety-equipment":
        primary = rng.choice([(240, 180, 32), (235, 112, 34), (40, 148, 92)])
        secondary = (42, 48, 56)
    elif cat == "paints":
        primary = rng.choice([(36, 112, 178), (226, 98, 52), (56, 148, 112), (242, 184, 48), (112, 86, 158)])
        secondary = (236, 238, 242)
    elif cat == "agricultural-watering-supplies":
        primary = rng.choice([(44, 142, 74), (38, 128, 164), (228, 134, 34)])
        secondary = (36, 62, 48)
    elif cat == "vectus-water-tanks-products":
        primary = rng.choice([(30, 88, 152), (46, 52, 62), (226, 224, 218), (62, 132, 168)])
        secondary = (22, 42, 72)
    elif cat in ("power-tools", "engines-machinery", "motors-pumps"):
        primary = rng.choice([(24, 96, 152), (218, 86, 36), (34, 124, 96), (176, 52, 46)])
        secondary = (42, 48, 58)
    else:
        primary = rng.choice([(48, 88, 142), (214, 110, 38), (62, 122, 104), (116, 128, 142)])
        secondary = (44, 52, 64)

    bg_tint = rng.choice([
        (244, 241, 234),
        (238, 242, 247),
        (245, 243, 238),
        (240, 244, 242),
    ])
    return primary, secondary, bg_tint


def create_textured_backdrop(bg_tint: tuple, rng: random.Random, grain_strength: int = 8) -> Image.Image:
    """Create a bright clean architectural studio cyclorama with soft radial light and fine texture."""
    # Build smooth gradient at low res then scale up for natural studio sweep
    small_w, small_h = 250, 188
    grad = Image.new("RGB", (small_w, small_h), bg_tint)
    px = grad.load()
    cx, cy = small_w * 0.5, small_h * 0.42
    for y in range(small_h):
        floor_blend = max(0.0, (y - small_h * 0.68) / (small_h * 0.32))
        for x in range(small_w):
            dist = math.hypot((x - cx) / (small_w * 0.55), (y - cy) / (small_h * 0.55))
            spot = max(-14.0, 16.0 - dist * 24.0)
            r = int(max(0, min(255, bg_tint[0] + spot - floor_blend * 16)))
            g = int(max(0, min(255, bg_tint[1] + spot - floor_blend * 15)))
            b = int(max(0, min(255, bg_tint[2] + spot - floor_blend * 12)))
            px[x, y] = (r, g, b)

    img = grad.resize((WIDTH, HEIGHT), Image.Resampling.BICUBIC)

    # Subtle diagonal workshop blueprint/grid texture + natural micro-grain
    noise_tile_w, noise_tile_h = 250, 250
    noise = Image.new("RGB", (noise_tile_w, noise_tile_h), (128, 128, 128))
    npx = noise.load()
    for y in range(noise_tile_h):
        for x in range(noise_tile_w):
            d = rng.randint(-grain_strength, grain_strength)
            v = max(0, min(255, 128 + d))
            npx[x, y] = (v, v, v)

    # Blend repeating noise cleanly across canvas
    full_noise = Image.new("RGB", (WIDTH, HEIGHT))
    for oy in range(0, HEIGHT, noise_tile_h):
        for ox in range(0, WIDTH, noise_tile_w):
            full_noise.paste(noise, (ox, oy))

    from PIL import ImageChops
    base = ImageChops.soft_light(img, full_noise)

    draw = ImageDraw.Draw(base)
    # Crisp studio horizon & subtle technical blueprint ticks
    horizon_y = int(HEIGHT * 0.72)
    draw.line([(40, horizon_y), (WIDTH - 40, horizon_y)], fill=(212, 216, 222), width=2)
    for gx in range(80, WIDTH - 60, 60):
        draw.line([(gx, 90), (gx, horizon_y - 10)], fill=(228, 231, 236), width=1)
    for gy in range(110, horizon_y, 60):
        draw.line([(60, gy), (WIDTH - 60, gy)], fill=(228, 231, 236), width=1)

    return base


def shade(color: tuple, delta: int) -> tuple:
    return tuple(max(0, min(255, c + delta)) for c in color)


def draw_shadow_ellipse(canvas: Image.Image, box: tuple, blur: int = 16):
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse(box, fill=(20, 30, 48, 72))
    overlay = overlay.filter(ImageFilter.GaussianBlur(blur))
    canvas.paste(overlay, (0, 0), overlay)


def draw_cylinder(draw: ImageDraw.Draw, x0: int, y0: int, x1: int, y1: int, color: tuple, outline=(36, 44, 56)):
    """Shaded horizontal/vertical metallic or PVC cylinder."""
    draw.rounded_rectangle([x0, y0, x1, y1], radius=min(28, abs(y1 - y0) // 3), fill=color, outline=outline, width=3)
    # Specular highlight band
    hx0, hy0 = x0 + 12, y0 + max(6, (y1 - y0) // 6)
    hx1, hy1 = x1 - 12, y0 + max(14, (y1 - y0) // 3)
    if hx1 > hx0 and hy1 > hy0:
        draw.rounded_rectangle([hx0, hy0, hx1, hy1], radius=8, fill=shade(color, 34))


def draw_product_illustration(canvas: Image.Image, item: dict, primary: tuple, secondary: tuple):
    name = (item.get("name") or "").lower()
    sub = (item.get("subcategory") or "").lower()
    cat = (item.get("category_slug") or "").lower()
    cx, cy = WIDTH // 2, 345

    draw_shadow_ellipse(canvas, (cx - 190, 485, cx + 190, 538), blur=18)
    d = ImageDraw.Draw(canvas)

    # 1. Power Tools (drills, grinders, saws, routers, heat guns, blowers, washers)
    if cat == "power-tools" or any(k in name for k in ("drill", "grinder", "cutter", "saw", "sander", "router", "heat gun", "blower", "demolition", "vibrator")):
        if "blade" in name or "disc" in name or "saw" in name and "circular" in name:
            # Saw body + circular toothed blade
            d.ellipse([cx - 125, cy - 115, cx + 125, cy + 135], fill=(205, 212, 220), outline=(45, 52, 62), width=4)
            for a in range(0, 360, 15):
                rad = math.radians(a)
                px = cx + math.cos(rad) * 128
                py = cy + 10 + math.sin(rad) * 128
                d.ellipse([px - 6, py - 6, px + 6, py + 6], fill=(140, 148, 160))
            d.ellipse([cx - 32, cy - 22, cx + 32, cy + 42], fill=primary, outline=(36, 44, 56), width=3)
            d.pieslice([cx - 135, cy - 125, cx + 135, cy + 145], 175, 355, fill=primary, outline=(30, 38, 50), width=4)
            d.rounded_rectangle([cx - 55, cy - 155, cx + 65, cy - 95], radius=16, fill=secondary, outline=(30, 38, 50), width=3)
        elif "grinder" in name or "cutter" in name:
            # Angle grinder profile
            draw_cylinder(d, cx - 150, cy - 42, cx + 70, cy + 36, primary)
            d.rounded_rectangle([cx - 185, cy - 30, cx - 135, cy + 24], radius=10, fill=secondary, outline=(30, 38, 50), width=3)
            d.rectangle([cx + 45, cy - 52, cx + 125, cy + 38], fill=(165, 174, 184), outline=(36, 44, 56), width=3)
            d.ellipse([cx + 35, cy + 12, cx + 165, cy + 115], fill=(98, 108, 120), outline=(30, 38, 50), width=4)
            d.ellipse([cx + 48, cy + 25, cx + 152, cy + 102], fill=(198, 206, 216))
            d.line([(cx + 68, cy - 48), (cx + 30, cy - 115)], fill=secondary, width=18)
        else:
            # Drill / Driver / Hammer Gun profile
            draw_cylinder(d, cx - 125, cy - 88, cx + 95, cy - 8, primary)
            d.rounded_rectangle([cx - 95, cy - 68, cx - 25, cy - 28], radius=8, fill=secondary)
            # Vent louvers
            for vx in range(cx - 88, cx - 32, 10):
                d.line([(vx, cy - 64), (vx, cy - 32)], fill=primary, width=3)
            # Chuck & drill bit
            d.rectangle([cx + 95, cy - 72, cx + 148, cy - 24], fill=(78, 86, 98), outline=(30, 38, 50), width=3)
            d.rectangle([cx + 148, cy - 54, cx + 225, cy - 42], fill=(190, 198, 208), outline=(45, 52, 62), width=2)
            # Pistol grip + battery/cord base
            d.polygon([(cx - 48, cy - 10), (cx + 2, cy - 10), (cx - 24, cy + 110), (cx - 72, cy + 110)], fill=secondary, outline=(30, 38, 50))
            d.rounded_rectangle([cx - 92, cy + 95, cx + 8, cy + 142], radius=12, fill=primary, outline=(30, 38, 50), width=3)
            # Trigger
            d.rounded_rectangle([cx + 2, cy - 6, cx + 26, cy + 22], radius=6, fill=ORANGE)

    # 2. Tanks (Cylindrical vertical ribbed tanks)
    elif cat == "vectus-water-tanks-products" or "tank" in name:
        tw, th = 220, 290
        d.rounded_rectangle([cx - tw // 2, cy - th // 2 + 25, cx + tw // 2, cy + th // 2], radius=28, fill=primary, outline=(30, 38, 50), width=4)
        # Dome top + threaded lid
        d.pieslice([cx - tw // 2 + 6, cy - th // 2 - 8, cx + tw // 2 - 6, cy - th // 2 + 65], 180, 360, fill=shade(primary, 14), outline=(30, 38, 50), width=3)
        d.rounded_rectangle([cx - 46, cy - th // 2 - 22, cx + 46, cy - th // 2 + 12], radius=8, fill=secondary, outline=(30, 38, 50), width=3)
        # Horizontal strength ribs
        for ry in (-65, -10, 45, 100):
            d.rounded_rectangle([cx - tw // 2 - 6, cy + ry, cx + tw // 2 + 6, cy + ry + 18], radius=8, fill=shade(primary, -18), outline=(30, 38, 50), width=2)
        # Water gauge emblem
        d.rounded_rectangle([cx - 44, cy - 38, cx + 44, cy + 32], radius=12, fill=(245, 248, 252), outline=secondary, width=2)
        d.text((cx, cy - 3), "UV+", fill=NAVY, anchor="mm", font=FONT_CAT)

    # 3. PVC Doors & Sheets
    elif cat == "pvc-doors-fittings" or "door" in name:
        if "hinge" in name or "handle" in name or "lock" in name or "stopper" in name or "closer" in name:
            # Door hardware metallic piece
            d.rounded_rectangle([cx - 85, cy - 115, cx - 12, cy + 115], radius=8, fill=(178, 186, 196), outline=(42, 48, 58), width=3)
            d.rounded_rectangle([cx + 12, cy - 115, cx + 85, cy + 115], radius=8, fill=(198, 206, 216), outline=(42, 48, 58), width=3)
            draw_cylinder(d, cx - 16, cy - 125, cx + 16, cy + 125, primary)
            for hy in (-75, 0, 75):
                d.ellipse([cx - 56, cy + hy - 8, cx - 40, cy + hy + 8], fill=(64, 72, 82))
                d.ellipse([cx + 40, cy + hy - 8, cx + 56, cy + hy + 8], fill=(64, 72, 82))
        else:
            # Molded PVC Door leaf + frame
            d.rectangle([cx - 105, cy - 165, cx + 105, cy + 150], fill=(235, 232, 224), outline=(42, 48, 58), width=4)
            d.rectangle([cx - 85, cy - 145, cx + 85, cy + 142], fill=primary, outline=(62, 68, 78), width=3)
            # Inset panels
            d.rounded_rectangle([cx - 60, cy - 118, cx + 60, cy - 12], radius=10, fill=shade(primary, 20), outline=shade(primary, -35), width=3)
            d.rounded_rectangle([cx - 60, cy + 10, cx + 60, cy + 114], radius=10, fill=shade(primary, 20), outline=shade(primary, -35), width=3)
            # Lever handle
            d.rounded_rectangle([cx + 48, cy - 6, cx + 78, cy + 12], radius=5, fill=(210, 214, 220), outline=(40, 44, 52), width=2)

    # 4. Pipes & Fittings / Plumbing Materials
    elif cat in ("pipes-and-fittings", "plumbing-materials") or any(k in name for k in ("pipe", "elbow", "tee", "coupler", "valve", "tap", "faucet", "shower", "sink", "cistern", "trap", "siphon", "flange")):
        if any(k in name for k in ("tap", "bib", "faucet", "mixer", "shower", "jet", "valve")):
            # Brass/Chrome tap or ball valve silhouette
            draw_cylinder(d, cx - 115, cy - 28, cx + 65, cy + 28, primary)
            d.rounded_rectangle([cx + 25, cy - 22, cx + 95, cy + 75], radius=22, fill=primary, outline=(36, 44, 56), width=3)
            d.rectangle([cx + 45, cy + 55, cx + 88, cy + 95], fill=shade(primary, -18), outline=(36, 44, 56), width=3)
            # Quarter-turn lever
            d.rounded_rectangle([cx - 35, cy - 82, cx + 95, cy - 48], radius=12, fill=ORANGE if "valve" in name else shade(primary, 22), outline=(36, 44, 56), width=3)
            d.rectangle([cx - 35, cy - 52, cx - 5, cy - 26], fill=secondary, outline=(36, 44, 56), width=3)
        elif any(k in name for k in ("elbow", "tee", "coupler", "reducer", "bend", "trap")):
            # 90-degree pipe fitting with socket collars
            d.rounded_rectangle([cx - 120, cy - 42, cx + 25, cy + 48], radius=18, fill=primary, outline=(42, 48, 58), width=3)
            d.rounded_rectangle([cx - 42, cy - 130, cx + 48, cy + 48], radius=18, fill=primary, outline=(42, 48, 58), width=3)
            d.rounded_rectangle([cx - 134, cy - 52, cx - 92, cy + 58], radius=8, fill=shade(primary, -14), outline=(42, 48, 58), width=3)
            d.rounded_rectangle([cx - 52, cy - 144, cx + 58, cy - 102], radius=8, fill=shade(primary, -14), outline=(42, 48, 58), width=3)
        else:
            # Stacked Bundle of 3 Pipes with bell sockets
            for idx, (ox, oy) in enumerate([(-35, -75), (25, -5), (-10, 65)]):
                draw_cylinder(d, cx - 190 + ox, cy + oy - 24, cx + 170 + ox, cy + oy + 24, shade(primary, idx * 8 - 8))
                d.rounded_rectangle([cx + 150 + ox, cy + oy - 30, cx + 188 + ox, cy + oy + 30], radius=6, fill=shade(primary, -22), outline=(42, 48, 58), width=3)

    # 5. Paints & Painting Tools
    elif cat == "paints" or any(k in name for k in ("paint", "emulsion", "enamel", "primer", "putty", "varnish", "roller", "brush", "thinner")):
        if "brush" in name or "roller" in name or "scraper" in name:
            # Paint roller + tray / brush
            draw_cylinder(d, cx - 120, cy - 115, cx + 120, cy - 45, (238, 234, 218))
            d.rounded_rectangle([cx - 115, cy - 110, cx + 40, cy - 50], radius=8, fill=primary)
            d.line([(cx + 120, cy - 80), (cx + 148, cy - 80), (cx + 148, cy - 15), (cx, cy + 25), (cx, cy + 68)], fill=(120, 128, 138), width=10)
            d.rounded_rectangle([cx - 24, cy + 65, cx + 24, cy + 165], radius=14, fill=ORANGE, outline=(36, 44, 56), width=3)
        else:
            # Paint Bucket / Pail with color swatch band & handle
            d.polygon([(cx - 108, cy - 95), (cx + 108, cy - 95), (cx + 90, cy + 130), (cx - 90, cy + 130)], fill=(242, 244, 248), outline=(42, 48, 58))
            d.rectangle([cx - 118, cy - 115, cx + 118, cy - 88], fill=primary, outline=(42, 48, 58), width=3)
            # Color band on bucket
            d.polygon([(cx - 100, cy - 35), (cx + 100, cy - 35), (cx + 94, cy + 68), (cx - 94, cy + 68)], fill=primary, outline=secondary)
            d.arc([cx - 122, cy - 165, cx + 122, cy - 45], 190, 350, fill=(96, 104, 114), width=5)

    # 6. Electrical Items (wires, switches, MCBs, LEDs, fans)
    elif cat == "electrical-items" or any(k in name for k in ("wire", "cable", "switch", "socket", "mcb", "rccb", "distribution", "led", "batten", "fan", "conduit", "tape")):
        if "wire" in name or "cable" in name:
            # Coiled cable roll
            for r_off, col in [(135, primary), (112, shade(primary, 18)), (88, primary)]:
                d.ellipse([cx - r_off, cy - r_off, cx + r_off, cy + r_off], outline=col, width=22)
            d.ellipse([cx - 64, cy - 64, cx + 64, cy + 64], fill=OFFWHITE, outline=(60, 68, 78), width=3)
            # Copper strand ends sticking out
            d.rectangle([cx + 95, cy + 65, cx + 168, cy + 82], fill=primary, outline=(30, 38, 50), width=2)
            d.rectangle([cx + 168, cy + 68, cx + 195, cy + 79], fill=(198, 122, 68))
        elif "mcb" in name or "rccb" in name or "distribution" in name:
            # DIN rail MCB / DB module
            d.rounded_rectangle([cx - 95, cy - 130, cx + 95, cy + 130], radius=12, fill=(238, 240, 244), outline=(42, 48, 58), width=4)
            for px in (-48, 0, 48):
                d.rectangle([cx + px - 20, cy - 108, cx + px + 20, cy + 108], fill=(248, 250, 252), outline=(180, 188, 198), width=2)
                d.rounded_rectangle([cx + px - 12, cy - 18, cx + px + 12, cy + 28], radius=4, fill=(38, 44, 54))
            d.rectangle([cx - 58, cy - 42, cx + 58, cy - 26], fill=ORANGE)
        elif "bulb" in name or "light" in name or "led" in name or "batten" in name:
            d.ellipse([cx - 88, cy - 140, cx + 88, cy + 36], fill=(252, 250, 238), outline=(90, 98, 108), width=3)
            d.ellipse([cx - 62, cy - 115, cx + 62, cy + 10], fill=(255, 244, 185))
            d.rectangle([cx - 46, cy + 28, cx + 46, cy + 85], fill=(215, 220, 226), outline=(50, 58, 68), width=3)
            d.rounded_rectangle([cx - 34, cy + 85, cx + 34, cy + 132], radius=8, fill=(168, 174, 182), outline=(50, 58, 68), width=3)
        else:
            # Modular switch plate
            d.rounded_rectangle([cx - 145, cy - 95, cx + 145, cy + 95], radius=16, fill=(248, 249, 252), outline=(52, 60, 72), width=4)
            d.rounded_rectangle([cx - 120, cy - 72, cx + 120, cy + 72], radius=10, fill=(235, 238, 244), outline=(170, 178, 188), width=2)
            for sx in (-80, -28, 24):
                d.rounded_rectangle([cx + sx - 18, cy - 38, cx + sx + 18, cy + 38], radius=5, fill=(255, 255, 255), outline=(120, 128, 140), width=2)
                d.rectangle([cx + sx - 8, cy - 22, cx + sx + 8, cy - 14], fill=ORANGE)
            # 3-pin socket holes
            for hx, hy in [(cx + 80, cy - 20), (cx + 66, cy + 16), (cx + 94, cy + 16)]:
                d.ellipse([hx - 6, hy - 6, hx + 6, hy + 6], fill=NAVY)

    # 7. Hand Tools & Hardware Fasteners
    elif cat in ("hand-tools", "hardware-fittings", "other-hardware-products"):
        if any(k in name for k in ("bolt", "screw", "nut", "anchor", "nail", "rivet", "clamp", "washer")):
            # Large crisp hex bolt + nut pair
            draw_cylinder(d, cx - 145, cy - 32, cx + 115, cy + 32, primary)
            # Threads
            for tx in range(cx - 20, cx + 108, 14):
                d.line([(tx, cy - 32), (tx + 6, cy + 32)], fill=secondary, width=4)
            # Hex head
            d.rounded_rectangle([cx - 182, cy - 66, cx - 135, cy + 66], radius=10, fill=shade(primary, -15), outline=(36, 44, 56), width=3)
            # Matching hex nut
            d.rounded_rectangle([cx + 42, cy - 58, cx + 96, cy + 58], radius=10, fill=shade(primary, 15), outline=(36, 44, 56), width=3)
        elif "hammer" in name or "mallet" in name:
            # Claw hammer angled
            d.rounded_rectangle([cx - 18, cy - 75, cx + 18, cy + 150], radius=14, fill=(182, 126, 68), outline=(42, 34, 26), width=3)
            d.rounded_rectangle([cx - 18, cy + 45, cx + 18, cy + 150], radius=12, fill=secondary)
            d.rounded_rectangle([cx - 115, cy - 120, cx + 95, cy - 58], radius=12, fill=(142, 150, 160), outline=(36, 44, 56), width=3)
        elif "pliers" in name or "cutter" in name or "nipper" in name or "wrench" in name or "spanner" in name:
            # Spanner / Wrench silhouette
            draw_cylinder(d, cx - 125, cy - 22, cx + 125, cy + 22, (168, 176, 186))
            d.ellipse([cx - 175, cy - 52, cx - 95, cy + 52], fill=(168, 176, 186), outline=(42, 48, 58), width=3)
            d.ellipse([cx + 95, cy - 52, cx + 175, cy + 52], fill=(168, 176, 186), outline=(42, 48, 58), width=3)
            d.ellipse([cx - 155, cy - 22, cx - 118, cy + 22], fill=OFFWHITE)
            d.pieslice([cx + 115, cy - 26, cx + 175, cy + 26], 330, 30, fill=OFFWHITE)
        else:
            # Padlock / Bracket / Tape / General tool box hardware
            d.rounded_rectangle([cx - 95, cy - 45, cx + 95, cy + 115], radius=18, fill=primary, outline=(36, 44, 56), width=4)
            d.arc([cx - 64, cy - 138, cx + 64, cy - 4], 180, 360, fill=(176, 184, 194), width=18)
            d.ellipse([cx - 16, cy + 15, cx + 16, cy + 47], fill=NAVY)
            d.polygon([(cx - 8, cy + 35), (cx + 8, cy + 35), (cx + 12, cy + 72), (cx - 12, cy + 72)], fill=NAVY)

    # 8. Motors, Pumps & Engines
    elif cat in ("motors-pumps", "engines-machinery"):
        # Finned electric motor / centrifugal pump housing
        draw_cylinder(d, cx - 135, cy - 82, cx + 75, cy + 82, primary)
        for fy in range(cy - 64, cy + 68, 18):
            d.line([(cx - 115, fy), (cx + 48, fy)], fill=shade(primary, -34), width=6)
        # Mounting feet + terminal box
        d.rectangle([cx - 110, cy + 78, cx + 50, cy + 104], fill=secondary, outline=(30, 38, 50), width=3)
        d.rounded_rectangle([cx - 65, cy - 122, cx + 5, cy - 78], radius=8, fill=secondary, outline=(30, 38, 50), width=3)
        # Volute chamber on right
        d.ellipse([cx + 48, cy - 74, cx + 168, cy + 66], fill=shade(primary, 16), outline=(30, 38, 50), width=4)
        d.ellipse([cx + 88, cy - 22, cx + 128, cy + 18], fill=secondary)
        d.rectangle([cx + 90, cy - 115, cx + 126, cy - 68], fill=(168, 176, 186), outline=(30, 38, 50), width=3)

    # 9. Safety Equipment
    elif cat == "safety-equipment":
        if "glove" in name:
            # Left & Right safety gloves silhouette
            for gx in (-65, 65):
                d.rounded_rectangle([cx + gx - 48, cy - 35, cx + gx + 48, cy + 105], radius=24, fill=primary, outline=(36, 44, 56), width=3)
                d.rounded_rectangle([cx + gx - 44, cy + 52, cx + gx + 44, cy + 128], radius=10, fill=secondary, outline=(36, 44, 56), width=3)
                for fx in (-32, -11, 10, 31):
                    d.rounded_rectangle([cx + gx + fx - 9, cy - 95, cx + gx + fx + 9, cy - 15], radius=9, fill=primary, outline=(36, 44, 56), width=3)
        else:
            # Hard hat / safety helmet
            d.pieslice([cx - 135, cy - 125, cx + 135, cy + 110], 180, 360, fill=primary, outline=(36, 44, 56), width=4)
            d.rounded_rectangle([cx - 155, cy - 12, cx + 155, cy + 20], radius=12, fill=shade(primary, -18), outline=(36, 44, 56), width=3)
            d.rounded_rectangle([cx - 26, cy - 130, cx + 26, cy - 12], radius=8, fill=shade(primary, 24), outline=(36, 44, 56), width=2)
            # Reflective stripe
            d.rectangle([cx - 115, cy - 42, cx + 115, cy - 26], fill=(242, 246, 250))

    # 10. Agricultural, Tarpaulins, Building Materials, Adhesives & Remaining
    elif cat == "tarpaulins-ropes-utility":
        # Folded tarpaulin sheet with brass grommets / rope coil
        d.polygon([(cx - 155, cy - 75), (cx + 125, cy - 105), (cx + 165, cy + 65), (cx - 115, cy + 95)], fill=primary, outline=(36, 44, 56))
        d.polygon([(cx - 135, cy - 45), (cx + 140, cy - 72), (cx + 165, cy + 65), (cx - 115, cy + 95)], fill=shade(primary, 20), outline=(36, 44, 56))
        for gx, gy in [(cx - 102, cy + 72), (cx - 10, cy + 62), (cx + 82, cy + 52), (cx + 145, cy + 44)]:
            d.ellipse([gx - 10, gy - 10, gx + 10, gy + 10], fill=(212, 174, 62), outline=(42, 48, 58), width=2)
            d.ellipse([gx - 4, gy - 4, gx + 4, gy + 4], fill=OFFWHITE)

    elif cat == "agricultural-watering-supplies":
        if "sprayer" in name:
            d.rounded_rectangle([cx - 82, cy - 95, cx + 82, cy + 125], radius=28, fill=primary, outline=(36, 44, 56), width=4)
            d.rounded_rectangle([cx - 32, cy - 132, cx + 32, cy - 88], radius=8, fill=ORANGE, outline=(36, 44, 56), width=3)
            d.line([(cx + 82, cy - 45), (cx + 150, cy - 95), (cx + 195, cy - 115)], fill=(178, 184, 192), width=8)
        else:
            # Coiled reinforced garden hose
            for r in (138, 114, 90):
                d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=primary, width=20)
            d.ellipse([cx - 64, cy - 64, cx + 64, cy + 64], fill=OFFWHITE)
            d.rounded_rectangle([cx + 78, cy + 64, cx + 175, cy + 98], radius=8, fill=ORANGE, outline=(36, 44, 56), width=3)

    elif cat == "adhesives-sealants-household-utility":
        # Sealant cartridge / Adhesive container
        d.rounded_rectangle([cx - 65, cy - 55, cx + 65, cy + 135], radius=16, fill=primary, outline=(36, 44, 56), width=4)
        d.rounded_rectangle([cx - 52, cy - 12, cx + 52, cy + 92], radius=10, fill=(248, 249, 252), outline=secondary, width=2)
        d.polygon([(cx - 24, cy - 55), (cx + 24, cy - 55), (cx + 7, cy - 145), (cx - 7, cy - 145)], fill=ORANGE, outline=(36, 44, 56))
        d.text((cx, cy + 40), "BOND", fill=NAVY, anchor="mm", font=FONT_CAT)

    else:
        # Building materials / heavy sack / chemical carboy
        d.rounded_rectangle([cx - 115, cy - 115, cx + 115, cy + 125], radius=24, fill=primary, outline=(36, 44, 56), width=4)
        d.rounded_rectangle([cx - 88, cy - 55, cx + 88, cy + 65], radius=12, fill=(246, 244, 238), outline=secondary, width=3)
        d.rectangle([cx - 68, cy - 18, cx + 68, cy + 28], fill=ORANGE)


def wrap_text(text: str, font, max_width: int, draw: ImageDraw.Draw, max_lines: int = 2):
    words = text.split()
    lines = []
    current = ""
    for w in words:
        trial = f"{current} {w}".strip()
        bbox = draw.textbbox((0, 0), trial, font=font)
        if bbox[2] - bbox[0] <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = w
            if len(lines) == max_lines - 1:
                break
    if current and len(lines) < max_lines:
        lines.append(current)
    return lines


def render_image(item: dict) -> bytes:
    rng = seed_rng(item["slug"])
    primary, secondary, bg_tint = pick_palette(item, rng)

    # First attempt with moderate studio texture; adapt grain/quality to reliably hit 100-200 KB WebP
    for grain, quality in [(10, 86), (14, 92), (18, 95)]:
        canvas = create_textured_backdrop(bg_tint, rng, grain_strength=grain)
        draw_product_illustration(canvas, item, primary, secondary)

        d = ImageDraw.Draw(canvas)
        # Top header bar: Category pill + explicit DEMO REPRESENTATIVE VISUAL badge
        cat_label = (item.get("subcategory") or item.get("category_slug") or "HARDWARE").upper()[:32]
        d.rounded_rectangle([36, 28, 36 + max(210, len(cat_label) * 12 + 36), 68], radius=12, fill=NAVY)
        d.text((54, 48), cat_label, fill=(255, 255, 255), anchor="lm", font=FONT_BADGE)

        # Explicit Demo Visual disclaimer pill (top-right)
        badge_w = 290
        d.rounded_rectangle([WIDTH - 36 - badge_w, 28, WIDTH - 36, 68], radius=12, fill=(255, 243, 224), outline=ORANGE, width=2)
        d.text((WIDTH - 36 - badge_w // 2, 48), "DEMO REPRESENTATIVE VISUAL", fill=(180, 82, 12), anchor="mm", font=FONT_TINY)

        # Bottom specification card
        d.rounded_rectangle([36, 560, WIDTH - 36, HEIGHT - 28], radius=18, fill=(255, 255, 255), outline=(212, 218, 226), width=2)
        d.rectangle([36, 560, 48, HEIGHT - 28], fill=ORANGE)

        lines = wrap_text(item["name"], FONT_TITLE, WIDTH - 140, d, max_lines=2)
        y_text = 588 if len(lines) == 2 else 606
        for line in lines:
            d.text((70, y_text), line, fill=NAVY, anchor="lm", font=FONT_TITLE)
            y_text += 34

        meta_parts = []
        if item.get("brand"):
            meta_parts.append(f"Ref Type: {item['brand']}")
        if item.get("variants"):
            meta_parts.append(item["variants"])
        meta_parts.append(f"SKU: {item['slug'][:26]}")
        meta_text = "   |   ".join(meta_parts)
        d.text((70, HEIGHT - 54), meta_text[:92], fill=(88, 98, 114), anchor="lm", font=FONT_SUB)

        buf = io.BytesIO()
        canvas.save(buf, format="WEBP", quality=quality, method=4)
        data = buf.getvalue()
        if TARGET_MIN_BYTES <= len(data) <= TARGET_MAX_BYTES:
            return data

    # Fallback: binary-search quality or light noise adjustment if still outside 100-200 KB
    if len(data) > TARGET_MAX_BYTES:
        for q in (82, 76, 70, 62):
            buf = io.BytesIO()
            canvas.save(buf, format="WEBP", quality=q, method=4)
            data = buf.getvalue()
            if len(data) <= TARGET_MAX_BYTES:
                return data
    elif len(data) < TARGET_MIN_BYTES:
        # Higher crisp studio film-grain pass ensures > 100 KB target for capacity test
        canvas = create_textured_backdrop(bg_tint, rng, grain_strength=24)
        draw_product_illustration(canvas, item, primary, secondary)
        d = ImageDraw.Draw(canvas)
        cat_label = (item.get("subcategory") or item.get("category_slug") or "HARDWARE").upper()[:32]
        d.rounded_rectangle([36, 28, 36 + max(210, len(cat_label) * 12 + 36), 68], radius=12, fill=NAVY)
        d.text((54, 48), cat_label, fill=(255, 255, 255), anchor="lm", font=FONT_BADGE)
        badge_w = 290
        d.rounded_rectangle([WIDTH - 36 - badge_w, 28, WIDTH - 36, 68], radius=12, fill=(255, 243, 224), outline=ORANGE, width=2)
        d.text((WIDTH - 36 - badge_w // 2, 48), "DEMO REPRESENTATIVE VISUAL", fill=(180, 82, 12), anchor="mm", font=FONT_TINY)
        d.rounded_rectangle([36, 560, WIDTH - 36, HEIGHT - 28], radius=18, fill=(255, 255, 255), outline=(212, 218, 226), width=2)
        d.rectangle([36, 560, 48, HEIGHT - 28], fill=ORANGE)
        lines = wrap_text(item["name"], FONT_TITLE, WIDTH - 140, d, max_lines=2)
        y_text = 588 if len(lines) == 2 else 606
        for line in lines:
            d.text((70, y_text), line, fill=NAVY, anchor="lm", font=FONT_TITLE)
            y_text += 34
        meta_parts = [f"Ref Type: {item['brand']}" if item.get("brand") else "Demo Product"]
        if item.get("variants"):
            meta_parts.append(item["variants"])
        meta_parts.append(f"SKU: {item['slug'][:26]}")
        d.text((70, HEIGHT - 54), "   |   ".join(meta_parts)[:92], fill=(88, 98, 114), anchor="lm", font=FONT_SUB)

        for q in (96, 98, 92, 88):
            buf = io.BytesIO()
            canvas.save(buf, format="WEBP", quality=q, method=2)
            candidate = buf.getvalue()
            if len(candidate) <= HARD_MAX_BYTES:
                data = candidate
                if TARGET_MIN_BYTES <= len(data) <= TARGET_MAX_BYTES:
                    return data

    if len(data) > HARD_MAX_BYTES:
        raise RuntimeError(f"Generated image for {item['slug']} exceeded bucket limit: {len(data)} bytes")
    return data


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(DATA_13, "r", encoding="utf-8") as f:
        items_13 = json.load(f)
    with open(DATA_256, "r", encoding="utf-8") as f:
        items_256 = json.load(f)

    all_items = items_13 + items_256
    assert len(all_items) == 269, f"Expected 269 items, got {len(all_items)}"

    sizes = []
    for idx, item in enumerate(all_items, start=1):
        out_file = OUT_DIR / f"{item['slug']}.webp"
        img_bytes = render_image(item)
        out_file.write_bytes(img_bytes)
        sizes.append(len(img_bytes))
        if idx % 50 == 0 or idx == len(all_items):
            print(f"[{idx}/{len(all_items)}] Rendered {out_file.name} ({len(img_bytes)/1024:.1f} KB)")

    total_mb = sum(sizes) / (1024 * 1024)
    avg_kb = (sum(sizes) / len(sizes)) / 1024
    min_kb = min(sizes) / 1024
    max_kb = max(sizes) / 1024
    in_range = sum(1 for s in sizes if 100 * 1024 <= s <= 210 * 1024)
    print(f"\nCompleted {len(sizes)} WebP images in {OUT_DIR}")
    print(f"Total size: {total_mb:.2f} MB | Avg: {avg_kb:.1f} KB | Min: {min_kb:.1f} KB | Max: {max_kb:.1f} KB")
    print(f"Images in 100-210 KB band: {in_range}/{len(sizes)} | Over 512 KB limit: {sum(1 for s in sizes if s > 524288)}")


if __name__ == "__main__":
    main()
