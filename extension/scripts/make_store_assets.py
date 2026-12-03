#!/usr/bin/env python3
"""Generate Chrome Web Store images for DomainScout Pro — Domain Analyzer.

Outputs (in extension/store/):
    screenshot-1-analyze.png     1280x800
    screenshot-2-watchlist.png   1280x800
    screenshot-3-arabic.png      1280x800
    promo-440x280.png            440x280   (small promo tile)

The popup is redrawn from the same design tokens as popup.css so the images
match the real UI. Everything is rendered at 2x and downsampled (crisp edges).

Usage: python3 scripts/make_store_assets.py
"""

from __future__ import annotations

import os
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
STORE = os.path.join(ROOT, "store")
ICON = os.path.join(ROOT, "icons", "icon128.png")

FONT_DIR = "/data/data/com.opencode.android/files/usr/share/fonts/TTF"
SANS = os.path.join(FONT_DIR, "DejaVuSans.ttf")
SANS_BOLD = os.path.join(FONT_DIR, "DejaVuSans-Bold.ttf")
SANS_MONO = os.path.join(FONT_DIR, "DejaVuSansMono-Bold.ttf")
ARABIC = os.path.join(FONT_DIR, "notoarabic.ttf")

K = 2  # supersampling
W, H = 1280, 800

# Palette (must mirror popup.css)
BG = (5, 10, 20)
SURFACE = (11, 26, 54)
LINE = (38, 56, 92)
TEXT = (232, 238, 252)
MUTED = (143, 163, 200)
TEAL = (56, 224, 199)
GOLD = (255, 200, 87)
GREEN = (46, 230, 168)
BLUE = (110, 168, 255)
RED = (255, 107, 107)

FONTS: dict[tuple[str, int, bool], ImageFont.FreeTypeFont] = {}


def font(size: int, *, bold: bool = False, mono: bool = False, arabic: bool = False):
    key = (("ar" if arabic else "mono" if mono else "sans"), size, bold)
    if key in FONTS:
        return FONTS[key]
    if arabic:
        f = ImageFont.truetype(ARABIC, size, layout_engine=ImageFont.Layout.RAQM)
    elif mono:
        f = ImageFont.truetype(SANS_MONO, size)
    else:
        f = ImageFont.truetype(SANS_BOLD if bold else SANS, size)
    FONTS[key] = f
    return f


def vertical_gradient(size, top, bottom):
    w, h = size
    img = Image.new("RGB", (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        img.putpixel((0, y), tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img.resize((w, h))


def radial_glow(size, center, radius, color, alpha=110):
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    steps = 26
    for i in range(steps, 0, -1):
        r = radius * i / steps
        a = int(alpha * (1 - i / steps) ** 1.7)
        d.ellipse([center[0] - r, center[1] - r, center[0] + r, center[1] + r], fill=color + (a,))
    return layer.filter(ImageFilter.GaussianBlur(radius / 12))


def rounded(img, box, radius, fill=None, outline=None, width=1):
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def paste_with_shadow(base, layer, pos, radius, blur=26, opacity=150):
    w, h = layer.size
    shadow = Image.new("RGBA", (w + blur * 4, h + blur * 4), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle(
        [blur * 2, blur * 2 + 8, blur * 2 + w, blur * 2 + h + 8],
        radius=radius,
        fill=(0, 0, 0, opacity),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(shadow, (pos[0] - blur * 2, pos[1] - blur * 2))
    base.alpha_composite(layer, pos)


def status_color(status_en: str):
    return {
        "Available": GREEN,
        "For Sale": GOLD,
        "Developed": TEAL,
        "Parked": BLUE,
        "Expired": RED,
    }.get(status_en, MUTED)


class Popup:
    """Draws the popup UI at popup-scale coordinates, scaled by *scale*."""

    def __init__(self, scale: float, rtl: bool = False, height: int = 470):
        self.s = scale
        self.rtl = rtl
        self.height = height
        self.w = int(380 * scale)
        self.h = int(height * scale)
        self.img = Image.new("RGBA", (self.w, self.h), BG + (255,))
        self.d = ImageDraw.Draw(self.img)
        # background glows
        self.img.alpha_composite(radial_glow((self.w, self.h), (self.w, 0), self.w * 0.9, TEAL, 70))
        self.img.alpha_composite(radial_glow((self.w, self.h), (0, 0), self.w * 0.5, BLUE, 60))

    # ---- coordinate helpers -------------------------------------------------
    def px(self, v: float) -> int:
        return int(round(v * self.s))

    def bx(self, x: float, w: float = 0) -> float:
        """Flip horizontally for RTL layouts."""
        return (380 - x - w) if self.rtl else x

    def box(self, x, y, w, h):
        x0 = self.bx(x, w)
        return [self.px(x0), self.px(y), self.px(x0 + w), self.px(y + h)]

    def text(self, x, y, s, size, color=TEXT, *, bold=False, mono=False, anchor="la"):
        is_ar = any("\u0600" <= ch <= "\u06ff" for ch in s)
        f = font(int(size * self.s), bold=bold, mono=mono, arabic=is_ar)
        if self.rtl and anchor == "la":
            anchor = "ra"
        xx = self.bx(x)
        # stroke fakes bold for Arabic (no bold Arabic face available)
        stroke = 1 if (is_ar and bold) else 0
        self.d.text(
            (self.px(xx), self.px(y)),
            s,
            font=f,
            fill=color,
            anchor=anchor,
            stroke_width=stroke,
            stroke_fill=color,
        )

    def text_abs(self, x, y, s, size, color=TEXT, *, bold=False, mono=False, anchor="la"):
        """Draw without the RTL mirror, for coordinates already resolved."""
        is_ar = any("\u0600" <= ch <= "\u06ff" for ch in s)
        f = font(int(size * self.s), bold=bold, mono=mono, arabic=is_ar)
        stroke = 1 if (is_ar and bold) else 0
        self.d.text(
            (self.px(x), self.px(y)),
            s,
            font=f,
            fill=color,
            anchor=anchor,
            stroke_width=stroke,
            stroke_fill=color,
        )

    def measure(self, s, size, *, bold=False, mono=False):
        is_ar = any("\u0600" <= ch <= "\u06ff" for ch in s)
        f = font(int(size * self.s), bold=bold, mono=mono, arabic=is_ar)
        return self.d.textlength(s, font=f) / self.s

    # ---- pieces -------------------------------------------------------------
    def header(self, name="DomainScout Pro", tag="Domain Analyzer", settings_label=""):
        icon = Image.open(ICON).convert("RGBA").resize((self.px(36), self.px(36)), Image.LANCZOS)
        self.img.alpha_composite(icon, (self.px(self.bx(14, 36)), self.px(12)))
        self.text(60, 16, name, 14, TEXT, bold=True)
        self.text(60, 33, tag, 11, MUTED)
        # refresh + gear buttons
        for i, kind in enumerate(("refresh", "gear")):
            x = 380 - 14 - 30 - i * 36
            self.d.rounded_rectangle(self.box(x, 14, 30, 30), radius=self.px(9), fill=(255, 255, 255, 12), outline=LINE, width=max(1, self.px(0.8)))
            cx, cy = self.px(self.bx(x + 15)), self.px(29)
            r = self.px(5.2)
            if kind == "gear":
                self.d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=MUTED, width=max(1, self.px(1.2)))
                self.d.ellipse([cx - r * 0.36, cy - r * 0.36, cx + r * 0.36, cy + r * 0.36], fill=MUTED)
                for ang in range(0, 360, 45):
                    import math
                    ax = cx + math.cos(math.radians(ang)) * r * 1.35
                    ay = cy + math.sin(math.radians(ang)) * r * 1.35
                    bx = cx + math.cos(math.radians(ang)) * r * 0.95
                    by = cy + math.sin(math.radians(ang)) * r * 0.95
                    self.d.line([ax, ay, bx, by], fill=MUTED, width=max(1, self.px(1)))
            else:
                self.d.arc([cx - r, cy - r, cx + r, cy + r], start=-50, end=230, fill=MUTED, width=max(1, self.px(1.3)))

    def domain_bar(self, domain, tier=None):
        self.d.rounded_rectangle(self.box(14, 58, 352, 36), radius=self.px(11), fill=(14, 28, 58, 255), outline=LINE, width=max(1, self.px(0.8)))
        # globe
        cx, cy, r = self.px(self.bx(30)), self.px(76), self.px(7)
        self.d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=MUTED, width=max(1, self.px(1)))
        self.d.line([cx - r, cy, cx + r, cy], fill=MUTED, width=max(1, self.px(0.8)))
        self.d.arc([cx - r * 0.55, cy - r, cx + r * 0.55, cy + r], start=-90, end=90, fill=MUTED, width=max(1, self.px(0.8)))
        self.d.arc([cx - r * 0.55, cy - r, cx + r * 0.55, cy + r], start=90, end=270, fill=MUTED, width=max(1, self.px(0.8)))
        self.text(50, 68, domain, 13, TEXT, bold=True, mono=True)
        if tier:
            tw = self.measure(tier, 10, bold=True) + 14
            self.d.rounded_rectangle(self.box(380 - 14 - 11 - tw, 68.5, tw, 16), radius=self.px(8), fill=(255, 200, 87, 26), outline=(255, 200, 87, 115), width=max(1, self.px(0.8)))
            self.text(380 - 14 - 11 - tw + 7, 70.5, tier, 10, GOLD, bold=True)

    def score_ring(self, score, color):
        x, y, size = 14, 106, 86
        box = self.box(x, y, size, size)
        self.d.ellipse(box, outline=(255, 255, 255, 20), width=self.px(7))
        self.d.arc(box, start=-90, end=-90 + int(360 * score / 100), fill=color, width=self.px(7))
        inner = self.box(x + 7, y + 7, size - 14, size - 14)
        self.d.ellipse(inner, fill=(10, 23, 48, 255), outline=LINE, width=max(1, self.px(0.8)))
        self.text(x + size / 2, y + 26, str(score), 25, TEXT, bold=True, anchor="ma")
        self.text(x + size / 2, y + 56, "SCORE" if not self.rtl else "درجة", 8, MUTED, anchor="ma")

    def status_pill(self, label, color, x=112, y=110):
        tw = self.measure(label, 11, bold=True) + 20
        self.d.rounded_rectangle(self.box(x, y, tw, 22), radius=self.px(11), fill=color + (26,), outline=color + (120,), width=max(1, self.px(0.8)))
        self.text(x + 10, y + 5.5, label, 11, color, bold=True, anchor="la" if not self.rtl else "la")

    def metrics(self, items):
        for i, (k, v) in enumerate(items):
            col, row = i % 2, i // 2
            x = 14 + col * 182
            y = 218 + row * 48
            self.d.rounded_rectangle(self.box(x, y, 170, 40), radius=self.px(10), fill=(255, 255, 255, 9), outline=LINE, width=max(1, self.px(0.8)))
            self.text(x + 9, y + 7, k, 9.5, MUTED)
            self.text(x + 9, y + 21, v, 11.5, TEXT, bold=True)

    def action_buttons(self, primary, secondary, third):
        # primary (teal gradient)
        grad = vertical_gradient((self.px(352), self.px(38)), (60, 230, 204), (34, 184, 165)).convert("RGBA")
        mask = Image.new("L", grad.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, grad.size[0] - 1, grad.size[1] - 1], radius=self.px(10), fill=255)
        self.img.paste(grad, (self.px(self.bx(14, 352)), self.px(336)), mask)
        self.text(190, 348, primary, 12, (4, 33, 29), bold=True, anchor="ma")
        # two secondary buttons
        for idx, label in enumerate((secondary, third)):
            x = 14 + idx * 182
            self.d.rounded_rectangle(self.box(x, 382, 170, 36), radius=self.px(10), fill=(255, 255, 255, 14), outline=LINE, width=max(1, self.px(0.8)))
            self.text(x + 85, 392, label, 11.5, TEXT, bold=True, anchor="ma")

    def footer(self, tab_active="analyze", labels=("Analysis", "Watchlist"), count=0, privacy="Privacy policy"):
        y = self.height - 44
        self.d.line([self.px(0), self.px(y), self.px(380), self.px(y)], fill=LINE, width=max(1, self.px(1)))
        w0 = self.measure(labels[0], 11, bold=True) + 22
        w1 = self.measure(labels[1], 11, bold=True) + 22
        cont_w = w0 + w1 + 8
        # In RTL the tab pill docks to the right and the privacy link to the left.
        pill_x = (380 - 14 - cont_w) if self.rtl else 14
        self.d.rounded_rectangle(
            [self.px(pill_x), self.px(y + 9), self.px(pill_x + cont_w), self.px(y + 35)],
            radius=self.px(10), fill=(255, 255, 255, 13),
        )
        cursor = pill_x + 4
        for i, (label, wid) in enumerate(zip(labels, (w0, w1))):
            active = (tab_active == "analyze" and i == 0) or (tab_active == "watchlist" and i == 1)
            if active:
                self.d.rounded_rectangle(
                    [self.px(cursor), self.px(y + 12), self.px(cursor + wid), self.px(y + 32)],
                    radius=self.px(7), fill=TEAL + (44,),
                )
            self.text_abs(cursor + wid / 2, y + 17, label, 11, TEAL if active else MUTED, bold=True, anchor="ma")
            cursor += wid
        if self.rtl:
            self.text_abs(14, y + 17, privacy, 10, MUTED, anchor="la")
        else:
            self.text_abs(366, y + 17, privacy, 10, MUTED, anchor="ra")


def draw_note(p: Popup, text: str, y: float = 190):
    if not text:
        return
    max_w = 240
    words = text.split()
    lines, cur = [], ""
    for w in words:
        probe = (cur + " " + w).strip()
        if p.measure(probe, 11) > max_w and cur:
            lines.append(cur)
            cur = w
        else:
            cur = probe
    if cur:
        lines.append(cur)
    for i, line in enumerate(lines[:2]):
        p.text(112, y + i * 14, line, 11, MUTED)


def build_screenshot(path, *, headline, sub, bullets, popup_state, rtl_hint=False):
    canvas = Image.new("RGBA", (W * K, H * K), BG + (255,))
    bg = vertical_gradient((W * K, H * K), (6, 13, 28), (3, 6, 14)).convert("RGBA")
    canvas.alpha_composite(bg)
    canvas.alpha_composite(radial_glow((W * K, H * K), (W * K * 0.92, 0), W * K * 0.55, TEAL, 95))
    canvas.alpha_composite(radial_glow((W * K, H * K), (0, H * K), W * K * 0.45, BLUE, 70))

    # dotted grid
    dots = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    for gx in range(0, W * K, 40 * K // 2):
        for gy in range(0, H * K, 40 * K // 2):
            dd.ellipse([gx, gy, gx + 2 * K, gy + 2 * K], fill=(255, 255, 255, 10))
    canvas.alpha_composite(dots)

    # --- text column
    d = ImageDraw.Draw(canvas)
    arabic = popup_state.get("rtl", False)
    LEFT = 90 * K
    RIGHT = 570 * K
    f_pill = font(int(12 * K), bold=True)
    pill = "إضافة كروم" if arabic else "CHROME EXTENSION"
    pw = d.textlength(pill, font=f_pill)
    pill_x = (RIGHT - pw - 26 * K) if arabic else LEFT
    pill_layer = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0))
    ImageDraw.Draw(pill_layer).rounded_rectangle(
        [pill_x, 196 * K, pill_x + pw + 26 * K, 222 * K], radius=13 * K,
        fill=TEAL + (34,), outline=TEAL + (150,), width=K,
    )
    canvas.alpha_composite(pill_layer)
    d.text((pill_x + 13 * K, 201 * K), pill, font=f_pill, fill=TEAL)

    f_head = font(int(40 * K), bold=True)
    f_head_ar = font(int(40 * K))
    y = 244 * K
    for line in headline:
        f = f_head_ar if arabic else f_head
        if arabic:
            w = d.textlength(line, font=f)
            d.text((RIGHT - w, y), line, font=f, fill=TEXT)
        else:
            d.text((LEFT, y), line, font=f, fill=TEXT)
        y += 52 * K

    f_sub = font(int(18 * K)) if not arabic else font(int(18 * K), arabic=True)
    y += 8 * K
    for line in sub:
        if arabic:
            w = d.textlength(line, font=f_sub)
            d.text((RIGHT - w, y), line, font=f_sub, fill=MUTED)
        else:
            d.text((LEFT, y), line, font=f_sub, fill=MUTED)
        y += 28 * K

    f_bul = font(int(15 * K)) if not arabic else font(int(15 * K), arabic=True)
    y += 22 * K
    for b in bullets:
        if arabic:
            w = d.textlength(b, font=f_bul)
            tx = RIGHT - 26 * K - w
            d.text((tx, y), b, font=f_bul, fill=TEXT)
            cx = RIGHT - 8 * K
        else:
            d.text((112 * K, y), b, font=f_bul, fill=TEXT)
            cx = 96 * K
        d.ellipse([cx, y + 5 * K, cx + 14 * K, y + 19 * K], fill=TEAL + (40,))
        d.line([cx + 4 * K, y + 12 * K, cx + 6 * K, y + 15 * K], fill=TEAL, width=max(1, 2 * K))
        d.line([cx + 6 * K, y + 15 * K, cx + 11 * K, y + 8 * K], fill=TEAL, width=max(1, 2 * K))
        y += 34 * K

    # --- popup
    height = popup_state.get("height", 470)
    scale = min(1.55, 712 / height)
    p = Popup(scale * K, rtl=popup_state.get("rtl", False), height=height)
    p.header(name="DomainScout Pro", tag=popup_state.get("tag", "Domain Analyzer"))
    data = popup_state["data"]
    p.domain_bar(data["domain"], data.get("tier"))
    if popup_state["view"] == "analyze":
        p.score_ring(data["score"], data["ring_color"])
        p.status_pill(data["status_label"], data["status_color"])
        p.text(112, 140, data["tier"], 12, MUTED)
        p.text(112, 160, data["value"], 13, GOLD, bold=True)
        draw_note(p, data.get("note", ""), 186)
        p.metrics(data["metrics"])
        p.action_buttons(data["primary"], data["secondary"], data["third"])
    else:
        p.text(14, 102, popup_state["title"], 13, TEXT, bold=True)
        for i, item in enumerate(popup_state["items"]):
            y = 124 + i * 46
            p.d.rounded_rectangle(p.box(14, y, 352, 40), radius=p.px(10), fill=(255, 255, 255, 9), outline=LINE, width=max(1, p.px(0.8)))
            p.text(24, y + 13, item["domain"], 11.5, TEXT, bold=True, mono=True)
            p.text(300, y + 13, str(item["score"]), 11, TEAL, bold=True)
            p.text(352, y + 12, "✕", 12, MUTED)
    p.footer(
        tab_active=popup_state["view"],
        labels=popup_state["tabs"],
        privacy=popup_state.get("privacy", "Privacy policy"),
    )

    pop = p.img
    mask = Image.new("L", pop.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, pop.size[0] - 1, pop.size[1] - 1], radius=int(14 * p.s), fill=255
    )
    pop.putalpha(ImageChops.multiply(pop.getchannel("A"), mask))
    pop_x = int(1280 * K - 60 * K - pop.size[0])
    pop_y = int((H * K - pop.size[1]) / 2)
    paste_with_shadow(canvas, pop, (pop_x, pop_y), radius=int(14 * p.s), blur=30 * K // 2, opacity=170)

    canvas = canvas.convert("RGB").resize((W, H), Image.LANCZOS)
    canvas.save(path, "PNG", optimize=True)
    print("wrote", path, f"{os.path.getsize(path) // 1024} KB")


def en_state():
    return {
        "view": "analyze",
        "rtl": False,
        "tag": "Domain Analyzer",
        "tabs": ("Analysis", "Watchlist"),
        "privacy": "Privacy policy",
        "data": {
            "domain": "example.com",
            "tier": "Premium Gem",
            "score": 78,
            "ring_color": TEAL,
            "status_label": "Developed",
            "status_color": TEAL,
            "tier": "Premium Gem",
            "value": "$1,800 – $3,200",
            "note": "Live site (HTTP 200) — established brand.",
            "metrics": [
                ("Confidence", "high"),
                ("Registrar", "Internet Assigned"),
                ("Expires", "2027-08-13"),
                ("Days left", "253"),
            ],
            "primary": "Register domain",
            "secondary": "Buy on market",
            "third": "Add to watchlist",
        },
    }


def ar_state():
    return {
        "view": "analyze",
        "rtl": True,
        "tag": "محلّل النطاقات",
        "tabs": ("التحليل", "المراقبة"),
        "privacy": "سياسة الخصوصية",
        "data": {
            "domain": "example.com",
            "tier": "ممتاز",
            "score": 78,
            "ring_color": TEAL,
            "status_label": "مطوّر",
            "status_color": TEAL,
            "value": "$1,800 – $3,200",
            "note": "موقع حيّ وعلامة مستقرة.",
            "metrics": [
                ("الثقة", "عالية"),
                ("المسجّل", "Internet Assigned"),
                ("الانتهاء", "2027-08-13"),
                ("الأيام المتبقية", "253"),
            ],
            "primary": "تسجيل النطاق",
            "secondary": "شراء من السوق",
            "third": "أضف إلى المراقبة",
        },
    }


def watch_state():
    return {
        "view": "watchlist",
        "rtl": False,
        "height": 366,
        "tag": "Domain Analyzer",
        "title": "Watchlist",
        "tabs": ("Analysis", "Watchlist"),
        "privacy": "Privacy policy",
        "items": [
            {"domain": "example.com", "score": 78},
            {"domain": "aiforbusiness.io", "score": 86},
            {"domain": "quietcoffee.com", "score": 54},
            {"domain": "brandable.dev", "score": 41},
        ],
        "data": {"domain": "example.com", "tier": "Premium Gem", "score": 78},
    }


def promo_marquee():
    """1400x560 marquee image for the Chrome Web Store listing."""
    w, h = 1400, 560
    img = vertical_gradient((w, h), (8, 18, 38), (3, 7, 15)).convert("RGBA")
    img.alpha_composite(radial_glow((w, h), (w * 0.72, h * 0.1), 620, TEAL, 100))
    img.alpha_composite(radial_glow((w, h), (0, h), 460, BLUE, 80))
    d = ImageDraw.Draw(img)

    icon = Image.open(ICON).convert("RGBA").resize((92, 92), Image.LANCZOS)
    img.alpha_composite(icon, (96, 96))

    d.text((96, 214), "DomainScout Pro", font=font(46, bold=True), fill=TEXT)
    d.text((98, 274), "Domain Analyzer for Chrome", font=font(24), fill=TEAL)
    d.text((96, 334), "Flip score, status, market value and registrar", font=font(19), fill=MUTED)
    d.text((96, 362), "for the tab you are already on.", font=font(19), fill=MUTED)

    pill = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(pill).rounded_rectangle(
        [96, 414, 306, 458], radius=22, fill=TEAL + (34,), outline=TEAL + (150,), width=1
    )
    img.alpha_composite(pill)
    d.text((122, 426), "ADD TO CHROME", font=font(16, bold=True), fill=TEAL)

    # mini popup on the right
    p = Popup(1.0, height=470)
    p.header()
    data = en_state()["data"]
    p.domain_bar(data["domain"], data["tier"])
    p.score_ring(data["score"], data["ring_color"])
    p.status_pill(data["status_label"], data["status_color"])
    p.text(112, 140, data["tier"], 12, MUTED)
    p.text(112, 160, data["value"], 13, GOLD, bold=True)
    draw_note(p, data["note"], 186)
    p.metrics(data["metrics"])
    p.action_buttons(data["primary"], data["secondary"], data["third"])
    p.footer()

    pop = p.img
    mask = Image.new("L", pop.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, pop.size[0] - 1, pop.size[1] - 1], radius=int(14 * p.s), fill=255
    )
    pop.putalpha(ImageChops.multiply(pop.getchannel("A"), mask))
    paste_with_shadow(img, pop, (int(w - pop.size[0] - 120), int((h - pop.size[1]) / 2)),
                      radius=int(14 * p.s), blur=26, opacity=170)

    out = os.path.join(STORE, "promo-1400x560.png")
    img.convert("RGB").save(out, "PNG", optimize=True)
    print("wrote", out, f"{os.path.getsize(out) // 1024} KB")


def og_image():
    """1200x630 social card for the website (og:image / twitter:image)."""
    w, h = 1200, 630
    img = vertical_gradient((w, h), (7, 16, 34), (3, 7, 15)).convert("RGBA")
    img.alpha_composite(radial_glow((w, h), (w * 0.85, 0), 620, TEAL, 110))
    img.alpha_composite(radial_glow((w, h), (0, h), 440, BLUE, 80))
    d = ImageDraw.Draw(img)

    icon = Image.open(ICON).convert("RGBA").resize((72, 72), Image.LANCZOS)
    img.alpha_composite(icon, (70, 62))
    d.text((156, 68), "DomainScout Pro", font=font(26, bold=True), fill=TEXT)
    d.text((158, 104), "Domain Analyzer for Chrome", font=font(15), fill=TEAL)

    d.text((70, 188), "Know a domain's", font=font(42, bold=True), fill=TEXT)
    d.text((70, 240), "real value in one click.", font=font(42, bold=True), fill=TEXT)
    d.text((72, 308), "Flip score · status · value estimate · registrar", font=font(19), fill=MUTED)
    d.text((72, 338), "right from the tab you are already on.", font=font(19), fill=MUTED)

    pill = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(pill).rounded_rectangle(
        [72, 400, 262, 444], radius=22, fill=TEAL + (40,), outline=TEAL + (150,), width=1
    )
    img.alpha_composite(pill)
    d.text((97, 411), "ADD TO CHROME", font=font(15, bold=True), fill=TEAL)

    p = Popup(0.98, height=470)
    p.header()
    data = en_state()["data"]
    p.domain_bar(data["domain"], data["tier"])
    p.score_ring(data["score"], data["ring_color"])
    p.status_pill(data["status_label"], data["status_color"])
    p.text(112, 140, data["tier"], 12, MUTED)
    p.text(112, 160, data["value"], 13, GOLD, bold=True)
    draw_note(p, data["note"], 186)
    p.metrics(data["metrics"])
    p.action_buttons(data["primary"], data["secondary"], data["third"])
    p.footer()

    pop = p.img
    mask = Image.new("L", pop.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, pop.size[0] - 1, pop.size[1] - 1], radius=int(14 * p.s), fill=255
    )
    pop.putalpha(ImageChops.multiply(pop.getchannel("A"), mask))
    paste_with_shadow(img, pop, (int(w - pop.size[0] - 56), int((h - pop.size[1]) / 2)),
                      radius=int(14 * p.s), blur=28, opacity=170)

    out_dir = os.path.join(ROOT, "..", "website", "img")
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, "og-image.png")
    img.convert("RGB").save(out, "PNG", optimize=True)
    print("wrote", out, f"{os.path.getsize(out) // 1024} KB")


def promo_tile():
    w, h = 440, 280
    img = vertical_gradient((w, h), (9, 20, 42), (4, 8, 16)).convert("RGBA")
    img.alpha_composite(radial_glow((w, h), (w, 0), w * 0.9, TEAL, 90))
    icon = Image.open(ICON).convert("RGBA").resize((64, 64), Image.LANCZOS)
    img.alpha_composite(icon, (28, 28))
    d = ImageDraw.Draw(img)
    d.text((104, 42), "DomainScout Pro", font=font(22, bold=True), fill=TEXT)
    d.text((104, 72), "Domain Analyzer", font=font(13), fill=TEAL)
    d.text((28, 130), "Flip score & value on any domain,", font=font(14), fill=MUTED)
    d.text((28, 152), "right from your browser.", font=font(14), fill=MUTED)
    d.rounded_rectangle([28, 190, 178, 222], radius=16, fill=TEAL + (36,), outline=TEAL + (130,), width=1)
    d.text((49, 198), "chrome web store", font=font(12, bold=True), fill=TEAL)
    out = os.path.join(STORE, "promo-440x280.png")
    img.convert("RGB").save(out, "PNG", optimize=True)
    print("wrote", out)


def main() -> None:
    os.makedirs(STORE, exist_ok=True)

    build_screenshot(
        os.path.join(STORE, "screenshot-1-analyze.png"),
        headline=["Know a domain's", "real value in one click."],
        sub=["Flip Score, status, market value and registrar", "for the tab you are already on."],
        bullets=["Works on any website, no account needed", "One-click watchlist", "Private: no trackers, no ads"],
        popup_state=en_state(),
    )

    build_screenshot(
        os.path.join(STORE, "screenshot-2-watchlist.png"),
        headline=["Track the domains", "you plan to buy."],
        sub=["Save domains while you browse and come back", "when the price or status changes."],
        bullets=["Scores stored with every domain", "Search-ready shortlist", "Synced to your own API when configured"],
        popup_state=watch_state(),
    )

    build_screenshot(
        os.path.join(STORE, "screenshot-3-arabic.png"),
        headline=["افحص قيمة أي نطاق", "بضغطة واحدة."],
        sub=["درجة الاستثمار والحالة والقيمة والمسجّل", "للصفحة التي تفتحها الآن."],
        bullets=["واجهة عربية كاملة من اليمين لليسار", "قائمة مراقبة بضغطة", "بلا متتبّعات أو إعلانات"],
        popup_state=ar_state(),
    )

    promo_tile()
    promo_marquee()
    og_image()
    popup_for_website()


def popup_for_website():
    """Plain popup image used by the marketing website."""
    out_dir = os.path.join(ROOT, "..", "website", "img")
    os.makedirs(out_dir, exist_ok=True)
    p = Popup(2.0, height=470)
    p.header()
    data = en_state()["data"]
    p.domain_bar(data["domain"], data["tier"])
    p.score_ring(data["score"], data["ring_color"])
    p.status_pill(data["status_label"], data["status_color"])
    p.text(112, 140, data["tier"], 12, MUTED)
    p.text(112, 160, data["value"], 13, GOLD, bold=True)
    draw_note(p, data["note"], 186)
    p.metrics(data["metrics"])
    p.action_buttons(data["primary"], data["secondary"], data["third"])
    p.footer()
    out = os.path.join(out_dir, "extension-popup.png")
    flat = Image.new("RGBA", p.img.size, BG + (255,))
    flat.alpha_composite(p.img)
    flat.convert("RGB").save(out, "PNG", optimize=True)
    print("wrote", out)


if __name__ == "__main__":
    main()
