#!/usr/bin/env python3
"""Slide generator for Environmental Studies video lessons.
1920x1080 classroom-style slides with PIL.
Layout rules: full-width boxes must stop at y=850; bottom-right corner (x>1680, y>840)
is reserved for the teacher avatar picture-in-picture added during encoding.
"""
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
SAFE_BOTTOM = 848          # full-width content must end above this
AV_ZONE = (1690, 858)      # top-left of reserved avatar corner
FONT_DIR = "/usr/share/fonts/truetype/dejavu"
F_BODY = os.path.join(FONT_DIR, "DejaVuSans.ttf")
F_BOLD = os.path.join(FONT_DIR, "DejaVuSans-Bold.ttf")

CREAM = (255, 253, 245)
GREEN_D = (27, 94, 32)
GREEN = (46, 125, 50)
GREEN_L = (200, 230, 201)
BLUE_D = (13, 71, 161)
BLUE = (30, 136, 229)
BLUE_L = (187, 222, 251)
ORANGE = (230, 126, 34)
ORANGE_L = (255, 224, 178)
PURPLE = (106, 27, 154)
PURPLE_L = (225, 190, 231)
YELLOW = (255, 241, 118)
YELLOW_D = (245, 190, 0)
INK = (33, 33, 33)
GRAY = (97, 97, 97)
WHITE = (255, 255, 255)
RED = (198, 40, 40)
TEAL = (0, 121, 107)


def font(size, bold=False):
    return ImageFont.truetype(F_BOLD if bold else F_BODY, size)


def wrap(draw, text, fnt, max_w):
    out = []
    for para in text.split("\n"):
        words, cur = para.split(), ""
        if not words:
            out.append("")
            continue
        for w in words:
            t = (cur + " " + w).strip()
            if draw.textlength(t, font=fnt) <= max_w:
                cur = t
            else:
                if cur:
                    out.append(cur)
                cur = w
        out.append(cur)
    return out


def new_slide(bg=CREAM):
    img = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(img, "RGBA")
    for i in range(150):
        d.line([(0, i), (W, i)], fill=(46, 125, 50, int(26 * (1 - i / 150))))
    return img, d


def header(d, title, subtitle=None, color=GREEN_D, badge=None):
    d.rectangle([0, 0, W, 112], fill=color)
    d.rectangle([0, 112, W, 122], fill=YELLOW_D)
    d.text((60, 26), title, font=font(50, True), fill=WHITE)
    if subtitle:
        d.text((62, 134), subtitle, font=font(29), fill=GRAY)
    if badge:
        bw = d.textlength(badge, font=font(27, True)) + 50
        d.rounded_rectangle([W - bw - 55, 30, W - 55, 84], 27, fill=WHITE)
        d.text((W - bw - 55 + 25, 40), badge, font=font(27, True), fill=color)


def footer(d, text="Environmental Studies  •  One Shot Series"):
    d.text((60, H - 46), text, font=font(22), fill=(155, 155, 155))


def card(d, x, y, w, h, title, lines, accent=GREEN, title_size=32, body_size=29,
         fill=WHITE, bullet=True, sub=None, sub_size=24):
    """Card with a solid accent header band (white title) and a body.
    Line kinds: '' spacer | '>' bold accent subheading | '-'/'•' plain marker line | else bulleted."""
    fnt = font(body_size)
    lh = body_size + 11
    pad = 60 if bullet else 28
    blocks = []
    for ln in lines:
        if ln == "":
            blocks.append(("spacer", ""))
            continue
        if ln[0] in ">-•":
            kind = "head" if ln[0] == ">" else "mark"
            txt = ln[1:].strip() if ln[0] == ">" else ln
            left = x + (30 if kind == "mark" else 28)
            wf = font(body_size, True) if kind == "head" else fnt
            for wl in wrap(d, txt, wf, x + w - 28 - left):
                blocks.append((kind, wl))
        else:
            left = x + pad
            for j, wl in enumerate(wrap(d, ln, fnt, x + w - 28 - left)):
                if bullet:
                    blocks.append(("item" if j == 0 else "cont", wl))
                else:
                    blocks.append(("mark", wl))
    band = 66
    need = band + 22 + len(blocks) * lh + 20
    if h is None or h < need:
        h = need
    d.rounded_rectangle([x + 8, y + 10, x + w + 8, y + h + 10], 22, fill=(0, 0, 0, 26))
    d.rounded_rectangle([x, y, x + w, y + h], 22, fill=fill, outline=accent, width=3)
    d.rounded_rectangle([x, y, x + w, y + band], 22, fill=accent)
    d.rectangle([x, y + band - 24, x + w, y + band], fill=accent)
    ft = font(title_size, True)
    d.text((x + 28, y + (band - 38) // 2), title, font=ft, fill=WHITE)
    if sub:
        fs = font(sub_size, True)
        sw = d.textlength(sub, font=fs)
        if x + 28 + d.textlength(title, font=ft) + 30 + sw < x + w - 20:
            d.text((x + w - sw - 26, y + 22), sub, font=fs, fill=(255, 255, 255, 225))
        else:
            blocks.insert(0, ("head", "Given by  " + sub))
            h += lh
            d.rectangle([x + 2, y + band - 22, x + w - 2, y + band], fill=accent)
    cy = y + band + 22
    for kind, bl in blocks:
        if kind == "spacer":
            cy += lh - 10
            continue
        if kind == "item":
            d.ellipse([x + 30, cy + 11, x + 44, cy + 25], fill=accent)
            d.text((x + 58, cy), bl, font=fnt, fill=INK)
        elif kind == "cont":
            d.text((x + 58, cy), bl, font=fnt, fill=INK)
        elif kind == "head":
            d.text((x + 28, cy), bl, font=font(body_size, True), fill=accent)
        else:
            d.text((x + 30, cy), bl, font=fnt, fill=INK)
        cy += lh
    return y + h


def num_row(d, x, y, w, num, title, body, accent=GREEN, body_size=28, title_size=32):
    d.ellipse([x, y, x + 62, y + 62], fill=accent)
    tw = d.textlength(str(num), font=font(32, True))
    d.text((x + 31 - tw / 2, y + 11), str(num), font=font(32, True), fill=WHITE)
    d.text((x + 82, y), title, font=font(title_size, True), fill=accent)
    fnt = font(body_size)
    cy = y + 46
    for ln in wrap(d, body, fnt, w - 82):
        d.text((x + 82, cy), ln, font=fnt, fill=INK)
        cy += body_size + 9
    return cy


def exam_tip(d, text, y=None, accent=YELLOW_D, fill=YELLOW, tc=(110, 75, 0),
             label="★  EXAM TIP", body_size=30, keep_avatar=False, x=70, w=None):
    """Full-width highlight strip. Auto-ends before the avatar corner if it would overlap."""
    r = (x + w) if w else W - 70
    fnt = font(body_size)
    lh = body_size + 10
    lines = wrap(d, text, fnt, r - x - 56)
    h = 62 + len(lines) * lh
    if keep_avatar and y is not None and y + h > AV_ZONE[1] - 6:
        r = min(r, AV_ZONE[0] - 30)
        lines = wrap(d, text, fnt, r - x - 56)
        h = 62 + len(lines) * lh
    if y is None:
        y = SAFE_BOTTOM - h
    d.rounded_rectangle([x, y, r, y + h], 18, fill=fill, outline=accent, width=3)
    d.text((x + 28, y + 15), label, font=font(26, True), fill=accent if accent != YELLOW_D else (150, 95, 0))
    cy = y + 58
    for ln in lines:
        d.text((x + 28, cy), ln, font=fnt, fill=tc)
        cy += lh
    return y + h


def def_box(d, x, y, w, label, text, accent=GREEN_D, body_size=36):
    fnt = font(body_size, True)
    lines = wrap(d, text, fnt, w - 60)
    lh = body_size + 13
    h = 58 + len(lines) * lh + 16
    d.rounded_rectangle([x, y, x + w, y + h], 20, fill=(232, 245, 233), outline=accent, width=3)
    d.text((x + 30, y + 16), label, font=font(25, True), fill=accent)
    cy = y + 58
    for ln in lines:
        d.text((x + 30, cy), ln, font=fnt, fill=INK)
        cy += lh
    return y + h


def strip(d, x, y, w, text, fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=31):
    fnt = font(body_size, True)
    lines = wrap(d, text, fnt, w - 60)
    lh = body_size + 10
    h = 34 + len(lines) * lh
    d.rounded_rectangle([x, y, x + w, y + h], 18, fill=fill, outline=outline, width=3)
    cy = y + 20
    for ln in lines:
        tw = d.textlength(ln, font=fnt)
        d.text((x + (w - tw) / 2, cy), ln, font=fnt, fill=tc)
        cy += lh
    return y + h


def save(img, outdir, name):
    os.makedirs(outdir, exist_ok=True)
    img.save(os.path.join(outdir, name))


def check(name, bottom_used, extras=()):
    """Guard against content running into the safe area / avatar corner."""
    if bottom_used > SAFE_BOTTOM:
        print(f"  !! {name}: content reaches y={int(bottom_used)} (limit {SAFE_BOTTOM})")
    for (x2, y2) in extras:
        if x2 > AV_ZONE[0] and y2 > AV_ZONE[1] - 40:
            print(f"  !! {name}: element at ({x2},{y2}) enters avatar corner")


def place(bottom, low=760, high=None):
    """Vertical spot for a bottom strip: keep the slide balanced but never crowded."""
    y = max(bottom + 30, low)
    if high is not None:
        y = min(y, high)
    return y


def arrow(d, x1, y1, x2, y2, color=GREEN_D, w=6):
    import math
    d.line([(x1, y1), (x2, y2)], fill=color, width=w)
    ang = math.atan2(y2 - y1, x2 - x1)
    L = 22
    for off in (0.5, -0.5):
        d.line([(x2, y2), (x2 - L * math.cos(ang - off), y2 - L * math.sin(ang - off))],
               fill=color, width=w)


def node(d, cx, cy, w, h, name, role, color, fsize=30):
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], 16,
                        fill=WHITE, outline=color, width=4)
    lines = wrap(d, name, font(fsize, True), w - 24)
    yy = cy - (len(lines) * (fsize + 6) + 30) / 2
    for ln in lines:
        tw = d.textlength(ln, font=font(fsize, True))
        d.text((cx - tw / 2, yy), ln, font=font(fsize, True), fill=color)
        yy += fsize + 6
    if role:
        tw = d.textlength(role, font=font(23))
        d.text((cx - tw / 2, yy + 2), role, font=font(23), fill=GRAY)
