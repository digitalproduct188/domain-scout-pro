#!/usr/bin/env python3
"""Generate every PNG icon for the DomainScout Pro extension.

The artwork mirrors the brand mark used by the website favicon:
a dark navy rounded square, a teal "C" ring and a gold dot.

Usage:  python3 scripts/make_icons.py
"""

from __future__ import annotations

import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT_DIR = os.path.join(ROOT, "icons")

SS = 8  # supersampling factor for crisp edges
NAVY_TOP = (16, 38, 74)
NAVY_BOTTOM = (6, 12, 26)
TEAL = (56, 224, 199)
GOLD = (255, 200, 87)


def rounded_gradient(size: int) -> Image.Image:
    """Vertical gradient inside a rounded square."""
    big = size * SS
    layer = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    grad = Image.new("RGBA", (1, big))
    for y in range(big):
        t = y / max(1, big - 1)
        pixel = tuple(int(NAVY_TOP[i] + (NAVY_BOTTOM[i] - NAVY_TOP[i]) * t) for i in range(3))
        grad.putpixel((0, y), pixel + (255,))
    grad = grad.resize((big, big))

    mask = Image.new("L", (big, big), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, big - 1, big - 1], radius=int(big * 0.235), fill=255)
    layer.paste(grad, (0, 0), mask)
    return layer


def draw_mark(size: int) -> Image.Image:
    big = size * SS
    canvas = rounded_gradient(size)
    draw = ImageDraw.Draw(canvas)

    # Soft teal glow behind the ring.
    glow = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    cx, cy = big * 0.46, big * 0.45
    r = big * 0.30
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=TEAL + (38,))
    canvas.alpha_composite(glow)

    # Teal "C" ring, opening to the right.
    width = max(2, int(big * 0.105))
    box = [big * 0.20, big * 0.19, big * 0.72, big * 0.71]
    draw.arc(box, start=52, end=308, fill=TEAL + (255,), width=width)

    # Gold dot at the ring opening.
    dot_r = big * 0.105
    dcx, dcy = big * 0.755, big * 0.675
    draw.ellipse([dcx - dot_r, dcy - dot_r, dcx + dot_r, dcy + dot_r], fill=GOLD + (255,))

    return canvas.resize((size, size), Image.LANCZOS)


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    for size in (16, 32, 48, 128):
        icon = draw_mark(size)
        path = os.path.join(OUT_DIR, f"icon{size}.png")
        icon.save(path, "PNG", optimize=True)
        print("wrote", path, f"{os.path.getsize(path)} B")

    # Store listing icon (128x128, opaque background is recommended).
    store = draw_mark(128)
    store_path = os.path.join(OUT_DIR, "store-icon-128.png")
    store.save(store_path, "PNG", optimize=True)
    print("wrote", store_path)


if __name__ == "__main__":
    main()
