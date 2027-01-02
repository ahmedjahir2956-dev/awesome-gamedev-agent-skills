#!/usr/bin/env python3
"""Render all Lesson 3 slides: Ecological Pyramids, Succession, Forest Ecosystem."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_slides import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "slides", "lesson3")
issues = []


def guard(name, b):
    if b > SAFE_BOTTOM:
        issues.append(f"{name}: bottom {int(b)} > {SAFE_BOTTOM}")


def tbar(d, cx, base, rows, bw, rh, inverted=False):
    """rows = [(label, value, color)] bottom -> top. inverted=True widens upward."""
    n = len(rows)
    step = (bw / n) * 0.66
    for i, (lab, val, col) in enumerate(rows):
        if inverted:
            w1 = bw * 0.42 + i * step
            w2 = bw * 0.42 + (i + 1) * step
        else:
            w1 = bw - i * step
            w2 = bw - (i + 1) * step
        y2, y1 = base - i * rh, base - (i + 1) * rh
        d.polygon([(cx - w1 / 2, y2), (cx + w1 / 2, y2), (cx + w2 / 2, y1), (cx - w2 / 2, y1)],
                  fill=col, outline=CREAM, width=5)
        txt = lab if not val else f"{lab}   {val}"
        fs = 25
        while d.textlength(txt, font=font(fs, True)) > w2 - 30 and fs > 17:
            fs -= 1
        d.text((cx - d.textlength(txt, font=font(fs, True)) / 2, (y1 + y2) / 2 - fs // 2 - 2),
               txt, font=font(fs, True), fill=WHITE)


def flow(d, y, items, x0=90, gap=54, bh=112, bw=None, fsize=26):
    n = len(items)
    bw = bw or (W - 2 * x0 - (n - 1) * gap) // n
    for i, (t, sub, c) in enumerate(items):
        x = x0 + i * (bw + gap)
        d.rounded_rectangle([x, y, x + bw, y + bh], 16, fill=WHITE, outline=c, width=4)
        d.rounded_rectangle([x, y, x + bw, y + 42], 16, fill=c)
        d.rectangle([x, y + 30, x + bw, y + 42], fill=c)
        d.text((x + 14, y + 8), f"STEP {i+1}" if i else "STEP 1", font=font(22, True), fill=WHITE)
        yy = y + 54
        for ln in wrap(d, t, font(fsize, True), bw - 24):
            d.text((x + 14, yy), ln, font=font(fsize, True), fill=c); yy += fsize + 5
        for ln in wrap(d, sub, font(21), bw - 24):
            d.text((x + 14, yy), ln, font=font(21), fill=GRAY); yy += 25
        if i < n - 1:
            arrow(d, x + bw + 6, y + bh / 2, x + bw + gap - 6, y + bh / 2, color=GREEN_D, w=6)
    return y + bh


# ---------- 01 TITLE ----------
img, d = new_slide()
d.rectangle([0, 0, W, H], fill=(90, 40, 110))
for i in range(H):
    t = i / H
    d.line([(0, i), (W, i)], fill=(int(70 + 30 * t), int(24 + 40 * t), int(90 + 50 * t)))
d.rounded_rectangle([130, 150, 570, 226], 38, fill=YELLOW)
d.text((163, 168), "LESSON  •  3", font=font(40, True), fill=(110, 40, 20))
d.text((126, 296), "ECOLOGICAL PYRAMIDS", font=font(78, True), fill=WHITE)
d.text((126, 396), "& SUCCESSION", font=font(78, True), fill=YELLOW)
d.text((126, 512), "Numbers  •  Biomass  •  Energy (10% law)", font=font(40), fill=(230, 215, 240))
d.text((126, 572), "Primary & Secondary Succession  •  Types of Ecosystem", font=font(40), fill=(230, 215, 240))
d.text((126, 632), "Forest Ecosystem  •  Seven Types of Forests", font=font(40), fill=(230, 215, 240))
d.rounded_rectangle([126, 720, 1180, 800], 20, outline=WHITE, width=3)
d.text((160, 742), "Continues from Lesson 2 (Ecosystem & Food Chain)", font=font(31, True), fill=WHITE)
save(img, OUT, "01-title.png")

# ---------- 02 PYRAMID INTRO ----------
img, d = new_slide()
header(d, "Ecological Pyramids", "Definition, history and the three types", badge="Definition")
b1 = card(d, 70, 188, W - 140, None, "Definition", [
    "An ecological pyramid is a GRAPHICAL REPRESENTATION of the relationship",
    "between organisms at DIFFERENT TROPHIC LEVELS in a food chain.",
], accent=GREEN_D, body_size=30, bullet=False)
b2 = card(d, 70, b1 + 26, (W - 170) // 2, None, "Who introduced it?", [
    ">CHARLES ELTON  —  1927",
    "That is why it is also called the",
    "ELTONIAN PYRAMID.",
], accent=ORANGE, body_size=29)
b3 = card(d, 100 + (W - 170) // 2, b1 + 26, (W - 170) // 2, None, "Always remember", [
    "The BASE of every pyramid = PRODUCERS",
    "(trophiclevel 1).",
    "The TOP = the highest consumer.",
], accent=BLUE_D, body_size=29)
b = max(b2, b3)
strip(d, 70, place(b, 720), W - 140,
      "THREE TYPES:   1. Pyramid of NUMBERS   •   2. Pyramid of BIOMASS   •   3. Pyramid of ENERGY",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=30)
footer(d); guard("02", b + 150)
save(img, OUT, "02-pyramid-intro.png")

# ---------- 03 PYRAMID OF NUMBERS ----------
img, d = new_slide()
header(d, "1. Pyramid of NUMBERS", "How many organisms at each level?", badge="Type 1")
b1 = card(d, 70, 186, 700, None, "Definition", [
    "A graphical representation of the NUMBER of",
    "organisms at each trophic level in a food chain.",
], accent=GREEN_D, body_size=27, bullet=False)
b2 = card(d, 70, b1 + 20, 700, None, "Key features", [
    "•  The number decreases from bottom to top.",
    "•  Producers are the HIGHEST in number.",
    "•  Consumers keep decreasing at higher levels.",
    "•  The pyramid is usually UPRIGHT.",
], accent=GREEN, body_size=27)
tbar(d, 1290, 690, [("GRASS", "many", GREEN), ("GRASSHOPPER", "", TEAL),
                    ("FROG", "", BLUE_D), ("SNAKE", "", RED)], 700, 108)
d.text((940, 700), "Example: number falls at every step  →  UPRIGHT", font=font(24, True), fill=GRAY)
strip(d, 70, max(b2, 740) + 20, W - 140,
      "EXCEPTIONS (very important):  INVERTED in a tree ecosystem (1 tree, many insects and birds)  •  SPINDLE-SHAPED in some ecosystems.",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=27)
footer(d); guard("03", 848)
save(img, OUT, "03-pyramid-numbers.png")

# ---------- 04 PYRAMID OF BIOMASS ----------
img, d = new_slide()
header(d, "2. Pyramid of BIOMASS", "The dry weight of living organisms", badge="Type 2")
b1 = card(d, 70, 186, 640, None, "Definition", [
    "A graphical representation of the TOTAL BIOMASS",
    "(DRY WEIGHT) of organisms at each trophic level",
    "in a food chain at a given time.",
], accent=GREEN_D, body_size=26, bullet=False)
b2 = card(d, 70, b1 + 20, 640, None, "Key features", [
    "•  Shows the MASS of living organisms.",
    "•  Biomass decreases from bottom to top.",
    "•  Producers have the MAXIMUM biomass.",
    "•  ALWAYS UPRIGHT in a grassland ecosystem.",
    "•  Can be INVERTED in some ecosystems.",
], accent=TEAL, body_size=26)
tbar(d, 1030, 620, [("GRASS", "100 g", GREEN), ("GRASSHOPPER", "10 g", TEAL),
                    ("FROG", "1 g", BLUE_D), ("SNAKE", "0.1 g", RED)], 620, 96)
d.text((720, 630), "GRASSLAND  →  UPRIGHT", font=font(25, True), fill=GREEN_D)
tbar(d, 1650, 620, [("PHYTOPLANKTON", "tiny mass", GREEN), ("HERBIVOROUS FISH", "", TEAL),
                    ("FISH", "", BLUE_D), ("BIG FISH / BIRD", "", RED)], 560, 96, inverted=True)
d.text((1350, 630), "AQUATIC  →  INVERTED", font=font(25, True), fill=BLUE_D)
strip(d, 70, 680, W - 140,
      "WHY INVERTED IN WATER?  The producers are tiny phytoplankton with very little mass, but they reproduce so fast that they support a larger mass of fish above them.",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=27)
exam_tip(d, "EXAM PAIR:  Grassland biomass pyramid = UPRIGHT   •   Aquatic biomass pyramid = INVERTED", y=790, keep_avatar=True)
footer(d)
save(img, OUT, "04-pyramid-biomass.png")

# ---------- 05 PYRAMID OF ENERGY ----------
img, d = new_slide()
header(d, "3. Pyramid of ENERGY", "Always upright — never inverted", badge="Type 3")
b1 = card(d, 70, 186, 760, None, "Definition", [
    "A graphical representation of the FLOW OF ENERGY at",
    "each trophic level in a food chain, per unit area,",
    "per unit time.",
], accent=GREEN_D, body_size=27, bullet=False)
b2 = card(d, 70, b1 + 20, 760, None, "Key features", [
    "•  Energy DECREASES from one level to the next.",
    "•  Only about 10% is transferred to the next level",
    "    — this is the TEN PERCENT LAW.",
    "•  The remaining 90% is used for living and is lost",
    "    as HEAT.",
    "•  So a food chain rarely crosses 4–5 levels.",
    "•  ALWAYS UPRIGHT and NEVER INVERTED.",
], accent=ORANGE, body_size=27)
rows = [("GRASS", "10,000", GREEN), ("FROG", "1,000", TEAL), ("SNAKE", "100", ORANGE), ("EAGLE", "10", RED)]
tbar(d, 1330, 690, rows, 780, 110)
d.text((1050, 700), "Kcal / m² / year   →   only 10% moves up", font=font(25, True), fill=GRAY)
exam_tip(d, "Write this line: the pyramid of energy is ALWAYS UPRIGHT because energy keeps decreasing at every step.", y=760, keep_avatar=True)
footer(d); guard("05", 848)
save(img, OUT, "05-pyramid-energy.png")

# ---------- 06 SUCCESSION ----------
img, d = new_slide()
header(d, "Ecological Succession", "How nature builds a community step by step", badge="Definition")
b1 = card(d, 70, 188, W - 140, None, "Definition", [
    "Ecological succession is the NATURAL PROCESS by which different communities of",
    "plants and animals GRADUALLY DEVELOP and REPLACE ONE ANOTHER in an area over",
    "time, until a STABLE COMMUNITY is formed.",
], accent=GREEN_D, body_size=29, bullet=False)
b2 = card(d, 70, b1 + 24, (W - 170) // 2, None, "History", [
    ">RAGNAR HULT  —  1885",
    "He introduced the term",
    "ECOLOGICAL SUCCESSION.",
], accent=PURPLE, body_size=29)
b3 = card(d, 100 + (W - 170) // 2, b1 + 24, (W - 170) // 2, None, "Characteristics", [
    "•  Natural development of a series of communities",
    "•  One community replaces another",
    "•  Each stage makes the place more favourable for the next",
    "•  Needs both biotic and abiotic factors",
    "•  Ends in a stable CLIMAX community",
], accent=TEAL, body_size=25)
b = max(b2, b3)
strip(d, 70, b + 22, W - 140, "EXAM NAMES:  Elton 1927 – pyramids   •   RAGNAR HULT 1885 – succession   •   Tansley 1935 – ecosystem",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=27)
footer(d)
save(img, OUT, "06-succession.png")

# ---------- 07 SUCCESSION DIAGRAM ----------
img, d = new_slide()
header(d, "Stages of Succession", "Bare rock becomes a forest — read the diagram", badge="Diagram")
b0 = flow(d, 210, [
    ("Bare area / Bare rock", "No soil, no life yet. This is the starting point.", GRAY),
    ("Pioneer species", "The FIRST organisms to arrive — lichens and mosses on rock.", GREEN),
    ("Intermediate stages", "Grasses, herbs and shrubs. Soil keeps improving.", TEAL),
    ("Climax community", "A stable, mature community — usually a forest.", GREEN_D),
])
b1 = card(d, 70, b0 + 40, W - 140, None, "Understand the logic", [
    "The lichens break the rock and slowly create SOIL.   Now soil exists, so small plants can grow.",
    "Their roots and dead leaves make the soil richer, so shrubs and grasses take over.",
    "Then big trees can grow. Each stage makes the place BETTER for the next stage.",
    "Finally the community becomes stable — this is the CLIMAX COMMUNITY.",
], accent=BLUE_D, body_size=28, bullet=False)
strip(d, 70, b1 + 26, W - 140, "DIAGRAM IN THE NOTES:   Bare Rock → Lichens → Grasses & Shrubs → Climax Community",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=29)
footer(d); guard("07", b1 + 130)
save(img, OUT, "07-succession-diagram.png")

# ---------- 08 PRIMARY vs SECONDARY ----------
img, d = new_slide()
header(d, "Primary vs Secondary Succession", "Same process, different starting point", badge="Compare")
rows = [
    ("Definition", "Development where NO LIFE existed before and the surface is barren.",
     "Development where LIFE EXISTED BEFORE but was destroyed by a disturbance."),
    ("Starting point", "Bare surfaces — rock, lava, sand.", "Areas where soil is ALREADY present."),
    ("Soil", "No soil at the beginning; it forms gradually.", "Soil already present — so the process is faster."),
    ("Speed", "VERY SLOW — hundreds to thousands of years.", "FAST compared to primary succession."),
    ("Pioneer species", "LICHENS and MOSSES.", "GRASSES, HERBS and small plants."),
    ("Examples", "Volcanic areas, glacier retreat areas.", "Forest regrowth after fire, flood-affected areas, abandoned agricultural fields."),
]
x0, x1, x2 = 70, 470, 1140
cw1, cw2 = 650, 710
d.rounded_rectangle([x1, 186, x1 + cw1, 246], 12, fill=GREEN)
d.text((x1 + 24, 198), "PRIMARY SUCCESSION", font=font(28, True), fill=WHITE)
d.rounded_rectangle([x2, 186, x2 + cw2, 246], 12, fill=ORANGE)
d.text((x2 + 24, 198), "SECONDARY SUCCESSION", font=font(28, True), fill=WHITE)
y = 262
for i, (lab, a_, b_) in enumerate(rows):
    d.rounded_rectangle([x0, y, x0 + 370, y + 46], 10, fill=(235, 235, 225))
    d.text((x0 + 18, y + 9), lab, font=font(25, True), fill=INK)
    la = wrap(d, a_, font(24), cw1 - 30)
    lb = wrap(d, b_, font(24), cw2 - 30)
    h = max(len(la), len(lb)) * 30 + 20
    d.rectangle([x1, y - 6, x1 + cw1, y - 6 + h], fill=(240, 248, 240) if i % 2 == 0 else WHITE, outline=(210, 210, 200))
    d.rectangle([x2, y - 6, x2 + cw2, y - 6 + h], fill=(253, 245, 235) if i % 2 == 0 else WHITE, outline=(210, 210, 200))
    yy = y + 4
    for ln in la:
        d.text((x1 + 16, yy), ln, font=font(24), fill=GREEN_D); yy += 30
    yy = y + 4
    for ln in lb:
        d.text((x2 + 16, yy), ln, font=font(24), fill=(150, 75, 10)); yy += 30
    y += h + 12
strip(d, 70, y + 6, W - 140, "ONE LINE:   NO soil → PRIMARY.      Soil already there → SECONDARY.",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=30)
footer(d); guard("08", y + 100)
save(img, OUT, "08-primary-secondary.png")

# ---------- 09 TYPES OF ECOSYSTEM ----------
img, d = new_slide()
header(d, "Types of Ecosystem", "Two big families, five members", badge="Overview")
d.rounded_rectangle([70, 190, 950, 258], 14, fill=GREEN)
d.text((100, 204), "TERRESTRIAL ECOSYSTEM  (land based)", font=font(30, True), fill=WHITE)
d.rounded_rectangle([990, 190, W - 70, 258], 14, fill=BLUE_D)
d.text((1020, 204), "AQUATIC ECOSYSTEM  (water based)", font=font(30, True), fill=WHITE)
card(d, 70, 272, 420, None, "Forest Ecosystem", ["Dominated by trees and", "dense vegetation.", "(Lesson 3)"], accent=GREEN_D, body_size=25)
card(d, 510, 272, 420, None, "Grassland Ecosystem", ["Grasses dominate;", "moderate rainfall.", "(Lesson 4)"], accent=TEAL, body_size=25)
card(d, 990, 272, 280, None, "Freshwater", ["Lakes, rivers,", "ponds, streams", "(Lesson 4)"], accent=BLUE, body_size=25)
card(d, 1290, 272, 280, None, "Marine", ["Oceans, seas,", "coral reefs", "(Lesson 4)"], accent=(0, 90, 160), body_size=25)
card(d, 1590, 272, 260, None, "Estuary", ["River + sea", "mix (brackish)", "(Lesson 4)"], accent=ORANGE, body_size=25)
strip(d, 70, 560, W - 140, "These ecosystems are NOT separate boxes — a forest depends on rain water, and rivers carry soil from the land into the sea.",
      fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=29)
exam_tip(d, "Exam question: Name the two main types of ecosystem → TERRESTRIAL and AQUATIC. Under aquatic remember freshwater, marine and estuarine.",
         y=680, keep_avatar=True)
footer(d); guard("09", 800)
save(img, OUT, "09-types-of-ecosystem.png")

# ---------- 10 FOREST ECOSYSTEM ----------
img, d = new_slide()
header(d, "The Forest Ecosystem", "Definition and the core idea", badge="Terrestrial 1")
b1 = card(d, 70, 188, W - 140, None, "Definition", [
    "A forest ecosystem is a COMPLEX TERRESTRIAL ECOSYSTEM dominated by TREES",
    "and DENSE VEGETATION.",
    "It includes biotic components (plants) interacting with abiotic factors",
    "(soil, water, climate) to maintain ECOLOGICAL BALANCE and ENERGY FLOW.",
], accent=GREEN_D, body_size=29, bullet=False)
b2 = card(d, 70, b1 + 26, (W - 170) // 2, None, "The core idea", [
    "A forest is NOT just a group of trees.",
    "It is a complete system where living and",
    "non-living parts work together.",
], accent=TEAL, body_size=28)
b3 = card(d, 100 + (W - 170) // 2, b1 + 26, (W - 170) // 2, None, "Layers you can see in a forest", [
    "CANOPY  →  UNDERSTORY  →  SHRUBS  →  FOREST FLOOR",
    "This layered structure is called STRATIFIED",
    "VEGETATION.",
], accent=PURPLE, body_size=28)
b = max(b2, b3)
strip(d, 70, place(b, 700), W - 140, "KEY WORDS for the answer:  complex • terrestrial • dominated by trees • dense vegetation • ecological balance • energy flow",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=27)
footer(d); guard("10", b + 140)
save(img, OUT, "10-forest-ecosystem.png")

# ---------- 11 FOREST FEATURES ----------
img, d = new_slide()
header(d, "Forest Ecosystem — Features, Functions & Importance", "Four features, and why forests matter", badge="Points")
cw = (W - 230) // 4
feats = [("1. High Biodiversity", "A large variety of species because of diverse habitats and niches.", GREEN),
         ("2. Stratified Vegetation", "Layered structure: canopy, understory, shrubs, forest floor.", TEAL),
         ("3. Self-Sustaining", "Efficient energy flow and nutrient cycling inside the forest.", BLUE_D),
         ("4. Climate Regulation", "Controls temperature, rainfall and carbon sequestration.", PURPLE)]
for i, (t, b, c) in enumerate(feats):
    card(d, 70 + i * (cw + 46), 186, cw, None, t, [b], accent=c, body_size=24, title_size=26)
b1 = card(d, 70, 400, (W - 170) // 2, None, "Functions", [
    "•  Maintains biodiversity and ecological stability.",
    "•  Acts as a CARBON SINK and regulates the climate.",
    "•  Supports nutrient cycling and the water cycle.",
], accent=GREEN, body_size=26)
b2 = card(d, 100 + (W - 170) // 2, 400, (W - 170) // 2, None, "Importance & Example", [
    "•  Provides timber, food and medicine.",
    "•  Helps in soil conservation and environmental protection.",
    ">Example",
    "AMAZON RAINFOREST — the largest tropical rainforest, with",
    "rich biodiversity and high carbon storage.",
], accent=ORANGE, body_size=25)
strip(d, 70, max(b1, b2) + 22, W - 140, "REMEMBER:  Forests = CARBON SINK (they absorb CO₂)   •   Example = AMAZON",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=29)
footer(d)
save(img, OUT, "11-forest-features.png")

# ---------- 12 / 13 FOREST TYPES ----------
ft_a = [("1. Coniferous", "Cone-bearing EVERGREEN trees; cold regions with long winters. Very cold climate, low to moderate rainfall (mostly snow).",
         "Needle-shaped leaves; tall, straight, cone-shaped trees.", "Pine, Fir, Spruce", GREEN),
        ("2. Temperate Deciduous", "Trees SHED LEAVES seasonally, usually in autumn. Moderate climate, moderate rainfall all year.",
         "Broad leaves; clear four-season change.", "Oak, Maple, Birch", TEAL),
        ("3. Temperate Evergreen", "Trees remain GREEN all year. Mild climate, moderate to high rainfall, often dry summers — the Mediterranean type.",
         "Evergreen broad leaves.", "Eucalyptus, Laurel", BLUE_D),
        ("4. Temperate Rainforest", "Temperate regions with VERY HIGH rainfall (over 200 cm/year), cool and mild climate.",
         "Dense forest with mosses, ferns, tall trees; very high biodiversity, thick canopy.", "Redwood, Douglas Fir, W. Hemlock", PURPLE)]
ft_b = [("5. Tropical Rainforest", "Near the EQUATOR. Hot and wet, almost uniform climate, very high rainfall.",
         "HIGHEST biodiversity; dense, multi-layered structure. Animals: monkey, sloth, leopard, snake, frog.",
         "Important plant: BAMBOO", GREEN),
        ("6. Tropical Seasonal (Monsoon)", "Wet and DRY seasons. Rainfall over 200 cm but SEASONAL.",
         "Trees SHED LEAVES in the dry season. Found in India and South-East Asia.",
         "Also called Monsoon Forest", ORANGE),
        ("7. Subtropical Rainforest", "High rainfall with LESS temperature variation.",
         "Broad-leaved evergreen vegetation.", "Mahogany, Palms; epiphytes & ferns; STRANGLER FIG", BLUE_D)]
for idx, data, sub in [(1, ft_a, "Types 1 to 4 — cool and temperate"), (2, ft_b, "Types 5 to 7 — hot tropical and subtropical")]:
    img, d = new_slide()
    header(d, f"Types of Forests  ({'1-4' if idx==1 else '5-7'})", sub, badge="7 Types")
    if idx == 1:
        cw = (W - 230) // 4
        for i, (t, clim, veg, ex, c) in enumerate(data):
            card(d, 70 + i * (cw + 46), 186, cw, None, t,
                 [clim, "", ">Vegetation", veg, "", ">Examples", ex], accent=c, body_size=21, title_size=25)
        strip(d, 70, 700, W - 140, "COLD + SNOW → coniferous      MODERATE + 4 seasons → deciduous      MILD + dry summer → evergreen      COOL + very heavy rain → temperate rainforest",
              fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=25)
    else:
        cw = (W - 180) // 3
        for i, (t, clim, feat, ex, c) in enumerate(data):
            card(d, 70 + i * (cw + 60), 186, cw, None, t,
                 [clim, "", ">Feature", feat, "", ">Key", ex], accent=c, body_size=23, title_size=26)
        strip(d, 70, 700, W - 140, "HOT + HEAVY RAIN near the equator → tropical rainforest (highest biodiversity, bamboo)",
              fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=28)
    footer(d); guard(f"1{2+idx}", 800)
    save(img, OUT, f"{11+idx:02d}-forest-types-{idx}.png")

# ---------- 14 REVISION ----------
img, d = new_slide()
header(d, "Lesson 3  —  Quick Revision", "Pyramids, succession, forest ecosystem", badge="Revision", color=PURPLE)
pts = [
    ("Ecological Pyramid", "Graphical representation of organisms at different trophic levels. Charles Elton, 1927 → Eltonian pyramid.", GREEN),
    ("3 Types", "Numbers • Biomass • Energy.", BLUE_D),
    ("Numbers", "Usually upright; INVERTED in a tree ecosystem; sometimes SPINDLE-shaped.", TEAL),
    ("Biomass", "Dry weight. Upright in grassland; INVERTED in an aquatic ecosystem.", ORANGE),
    ("Energy", "Always upright, never inverted. Only ~10% moves to the next level (10% law).", PURPLE),
    ("Succession", "Communities gradually replace one another until a stable climax. Ragnar Hult, 1885.", GREEN_D),
    ("Stages", "Bare area → pioneer species → intermediate stages → climax community.", RED),
    ("Primary vs Secondary", "Primary: no life, no soil, slow, lichens/mosses. Secondary: life existed, soil present, fast, grasses/herbs.", BLUE),
    ("Forest Ecosystem", "Complex terrestrial system dominated by trees. 4 features; carbon sink; Amazon = largest tropical rainforest.", TEAL),
]
y = 184
for t, b, c in pts:
    d.rounded_rectangle([80, y, 430, y + 58], 12, fill=c)
    d.text((96, y + 13), t, font=font(25, True), fill=WHITE)
    d.text((450, y + 12), b, font=font(24), fill=INK)
    y += 73
footer(d); guard("14", y)
save(img, OUT, "14-revision.png")

# ---------- 15 / 16 PRACTICE ----------
qs1 = [
    ("Who introduced ecological pyramids and in which year?", "Charles Elton, in 1927 — also called the Eltonian pyramid."),
    ("Name the three types of ecological pyramids.", "Pyramid of numbers, pyramid of biomass, pyramid of energy."),
    ("In which ecosystem is the pyramid of numbers inverted?", "In a tree ecosystem (one tree supports many insects and birds)."),
    ("Which pyramid is always upright and never inverted?", "The pyramid of energy."),
    ("State the ten per cent law.", "Only about 10% of the energy is transferred from one trophic level to the next."),
    ("Who introduced the term ecological succession and when?", "Ragnar Hult, in 1885."),
]
qs2 = [
    ("Name the four stages of succession in order.", "Bare area → pioneer species → intermediate stages → climax community."),
    ("What are the pioneer species in primary succession?", "Lichens and mosses."),
    ("Why is secondary succession faster?", "Because the soil is already present in the area."),
    ("Name the two main types of ecosystems.", "Terrestrial (forest, grassland) and aquatic (freshwater, marine, estuarine)."),
    ("Which is the largest tropical rainforest in the world?", "The Amazon rainforest."),
    ("Which forest has needle-shaped leaves, and what is the important plant of a tropical rainforest?", "Coniferous forest; bamboo."),
]
for idx, qs, start, nxt in [(1, qs1, 1, "Q7 to Q12 on the next slide"),
                            (2, qs2, 7, "NEXT LESSON: Desert, Grassland and Aquatic Ecosystems + Estuaries!")]:
    img, d = new_slide()
    header(d, f"Practice Questions  ({start}-{start+5})",
           "Pause the video, answer out loud, then check your answer", badge="Practice", color=BLUE_D)
    y = 190
    for i, (q, a) in enumerate(qs):
        n = start + i
        d.ellipse([80, y, 138, y + 58], fill=BLUE_D)
        d.text((101, y + 12), str(n), font=font(30, True), fill=WHITE)
        d.text((156, y + 2), "Q:  " + q, font=font(28, True), fill=INK)
        d.text((156, y + 44), "A:  " + a, font=font(25), fill=(46, 110, 50))
        y += 104
    strip(d, 80, 828, 1560, nxt, fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=28)
    footer(d)
    save(img, OUT, f"1{4+idx}-practice-{idx}.png")

print("ISSUES:", issues if issues else "none")
print("DONE", len(os.listdir(OUT)), "slides")
