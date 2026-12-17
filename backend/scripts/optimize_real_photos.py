#!/usr/bin/env python3
"""
Optimize downloaded real hardware photographs into crisp 1000x750 WebP product images
inside backend/seed-images-bulk/ targeting ~100-200 KB (strictly < 512 KB Supabase limit).
"""

import io
import json
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT_DIR = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT_DIR / "raw-photos-cache"
OUT_DIR = ROOT_DIR / "seed-images-bulk"
MANIFEST = ROOT_DIR / "data" / "real-photo-assignments.json"

WIDTH, HEIGHT = 1000, 750
TARGET_MIN = 85_000
TARGET_MAX = 210_000
HARD_MAX = 490_000


def process_photo(src_path: Path) -> bytes:
    with Image.open(src_path) as im:
        im = ImageOps.exif_transpose(im)
        if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
            bg = Image.new("RGBA", im.size, (248, 248, 246, 255))
            rgba = im.convert("RGBA")
            bg.paste(rgba, (0, 0), rgba)
            rgb = bg.convert("RGB")
        else:
            rgb = im.convert("RGB")

        # Clean 4:3 product card crop/scale
        fitted = ImageOps.fit(
            rgb,
            (WIDTH, HEIGHT),
            method=Image.Resampling.LANCZOS,
            centering=(0.5, 0.5),
        )
        fitted = ImageEnhance.Sharpness(fitted).enhance(1.12)
        fitted = ImageEnhance.Contrast(fitted).enhance(1.04)

        best_data = None
        for q in (84, 78, 72, 65, 58, 90, 94):
            buf = io.BytesIO()
            fitted.save(buf, format="WEBP", quality=q, method=4)
            data = buf.getvalue()
            if best_data is None or (len(data) <= HARD_MAX and abs(len(data) - 140_000) < abs(len(best_data) - 140_000)):
                best_data = data
            if TARGET_MIN <= len(data) <= TARGET_MAX:
                return data
            if q == 84 and len(data) < TARGET_MIN:
                # Try higher quality for cleaner natural photo detail
                for hq in (92, 95, 97):
                    hbuf = io.BytesIO()
                    fitted.save(hbuf, format="WEBP", quality=hq, method=2)
                    hdata = hbuf.getvalue()
                    if len(hdata) <= HARD_MAX and len(hdata) > len(best_data):
                        best_data = hdata
                break

        if len(best_data) > HARD_MAX:
            for lq in (50, 42, 35):
                lbuf = io.BytesIO()
                fitted.save(lbuf, format="WEBP", quality=lq, method=4)
                ldata = lbuf.getvalue()
                if len(ldata) <= HARD_MAX:
                    return ldata

        return best_data


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(MANIFEST, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    assigned = manifest.get("assigned", [])
    sizes = []
    errors = []

    for idx, entry in enumerate(assigned, start=1):
        slug = entry["slug"]
        src_path = Path(entry["cached_file"])
        if not src_path.exists():
            # Fallback look up in RAW_DIR
            found = next((RAW_DIR / f"{slug}{ext}" for ext in (".jpg", ".png", ".webp") if (RAW_DIR / f"{slug}{ext}").exists()), None)
            if not found:
                errors.append((slug, "Cached raw image missing"))
                continue
            src_path = found

        try:
            webp_bytes = process_photo(src_path)
            out_path = OUT_DIR / f"{slug}.webp"
            out_path.write_bytes(webp_bytes)
            sizes.append(len(webp_bytes))
        except Exception as exc:
            errors.append((slug, str(exc)))

        if idx % 50 == 0 or idx == len(assigned):
            print(f"[{idx}/{len(assigned)}] Optimized real photos...")

    if sizes:
        print(
            f"\nOptimized {len(sizes)}/{len(assigned)} real photos -> {OUT_DIR}\n"
            f"Total: {sum(sizes)/(1024*1024):.2f} MB | Avg: {sum(sizes)/len(sizes)/1024:.1f} KB | "
            f"Min: {min(sizes)/1024:.1f} KB | Max: {max(sizes)/1024:.1f} KB | Errors: {len(errors)}"
        )
    if errors:
        print("Errors:", errors[:10])
        raise SystemExit(1)


if __name__ == "__main__":
    main()
