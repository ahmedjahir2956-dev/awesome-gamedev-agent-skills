#!/usr/bin/env python3
"""Render all Lesson 2 slides (Ecosystem, Food Chain, Trophic Levels)."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_slides import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "slides", "lesson2")
issues = []


def guard(name, bottom):
    if bottom > SAFE_BOTTOM:
        issues.append(f"{name}: bottom {int(bottom)} > {SAFE_BOTTOM}")


def arrow(d, x1, y1, x2, y2, color=GREEN_D, w=6, label=None):
    d.line([(x1, y1), (x2, y2)], fill=color, width=w)
    ang = math.atan2(y2 - y1, x2 - x1)
    L = 22
    for off in (0.5, -0.5):
        d.line([(x2, y2), (x2 - L * math.cos(ang - off), y2 - L * math.sin(ang - off))], fill=color, width=w)
    if label:
        d.text(((x1 + x2) / 2 - 30, (y1 + y2) / 2 - 40), label, font=font(22, True), fill=color)


def node(d, cx, cy, w, h, name, role, color, fsize=30):
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], 16, fill=WHITE, outline=color, width=4)
    lines = wrap(d, name, font(fsize, True), w - 24)
    yy = cy - (len(lines) * (fsize + 6) + 30) / 2
    for ln in lines:
        tw = d.textlength(ln, font=font(fsize, True))
        d.text((cx - tw / 2, yy), ln, font=font(fsize, True), fill=color)
        yy += fsize + 6
    tw = d.textlength(role, font=font(23))
    d.text((cx - tw / 2, yy + 2), role, font=font(23), fill=GRAY)


def pyramid(d, cx, base, levels, bw, lh):
    """levels = [(label, sublabel, color)] bottom -> top."""
    n = len(levels)
    for i, (lab, sub, col) in enumerate(levels):
        w1 = bw - i * (bw / n) * 0.72
        w2 = bw - (i + 1) * (bw / n) * 0.72
        y2 = base - i * lh
        y1 = base - (i + 1) * lh
        d.polygon([(cx - w1 / 2, y2), (cx + w1 / 2, y2), (cx + w2 / 2, y1), (cx - w2 / 2, y1)],
                  fill=col, outline=WHITE, width=4)
        d.text((cx - d.textlength(lab, font=font(26, True)) / 2, (y1 + y2) / 2 - 30), lab,
               font=font(26, True), fill=WHITE)
        d.text((cx - d.textlength(sub, font=font(22)) / 2, (y1 + y2) / 2 + 2), sub, font=font(22), fill=(240, 240, 240))


# ---------- 01 TITLE ----------
img, d = new_slide()
d.rectangle([0, 0, W, H], fill=BLUE_D)
for i in range(H):
    t = i / H
    d.line([(0, i), (W, i)], fill=(int(9 + 14 * t), int(48 + 30 * t), int(110 + 40 * t)))
d.rounded_rectangle([130, 150, 570, 226], 38, fill=YELLOW)
d.text((163, 168), "LESSON  •  2", font=font(40, True), fill=(10, 50, 110))
d.text((126, 300), "THE ECOSYSTEM", font=font(96, True), fill=WHITE)
d.text((126, 428), "Components  •  Food Chain  •  Trophic Levels", font=font(46, True), fill=YELLOW)
d.line([(126, 508), (1300, 508)], fill=(255, 255, 255, 120), width=3)
d.text((126, 540), "Origin (Tansley, 1935)  •  Biosphere & its three spheres", font=font(33), fill=(215, 230, 250))
d.text((126, 596), "Producers, Consumers, Decomposers  •  Grazing, Detritus, Parasitic", font=font(33), fill=(215, 230, 250))
d.text((126, 652), "Trophic Levels 1 to 5  •  Practice Questions", font=font(33), fill=(215, 230, 250))
d.rounded_rectangle([126, 730, 1010, 810], 20, outline=WHITE, width=3)
d.text((160, 752), "Continues from Lesson 1 (Environment & Sustainability)", font=font(31, True), fill=WHITE)
save(img, OUT, "01-title.png")

# ---------- 02 ECOSYSTEM INTRO ----------
img, d = new_slide()
header(d, "What is an Ecosystem?", "Origin of the term and the exact definition", badge="Definition")
b1 = card(d, 70, 188, W - 140, None, "Origin of the Term", [
    ">A. G. Tansley  —  1935",
    "He defined the ecosystem as a FUNCTIONAL UNIT OF NATURE",
    "where living and non-living components interact.",
], accent=ORANGE, body_size=30)
b2 = card(d, 70, b1 + 26, W - 140, None, "Definition", [
    "An ecosystem is a DYNAMIC and SELF-REGULATING system consisting",
    "of a community of living organisms (Biotic components) interacting",
    "with their physical environment (Abiotic components) through",
    "ENERGY FLOW and NUTRIENT CYCLING.",
], accent=GREEN_D, body_size=30, bullet=False)
e = strip(d, 70, place(b2, 700), W - 140,
      "ECOSYSTEM  =  BIOTIC  +  ABIOTIC  +  INTERACTION   (the interaction = energy flow + nutrient cycling)",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=29)
footer(d); guard("02", e)
save(img, OUT, "02-ecosystem-intro.png")

# ---------- 03 CHARACTERISTICS ----------
img, d = new_slide()
header(d, "Key Characteristics of an Ecosystem", "Five features — every one is examinable", badge="5 Points")
items = [
    ("Self-Regulating System", "The ecosystem maintains its own balance automatically, without outside control.", GREEN),
    ("Open System", "There is a continuous exchange of energy and matter with the surroundings.", BLUE_D),
    ("Dynamic Nature", "It is always changing over time — species, numbers and conditions keep shifting.", TEAL),
    ("Ecological Balance", "It maintains stability in the environment despite those changes.", PURPLE),
    ("Unidirectional Energy Flow", "Energy flows in ONE direction only: sun → producers → consumers. It never comes back.", ORANGE),
]
y = 186
for i, (t, b, c) in enumerate(items, 1):
    y = num_row(d, 80, y, W - 160, i, t, b, c, body_size=27, title_size=32) + 22
exam_tip(d, "Two favourite words here: OPEN system (matter and energy enter and leave) and UNIDIRECTIONAL energy flow (one way, never cyclic).",
         y=min(y + 8, 780), keep_avatar=True)
footer(d); guard("03", y + 120)
save(img, OUT, "03-characteristics.png")

# ---------- 04 SIZE ----------
img, d = new_slide()
header(d, "Size of an Ecosystem", "How big or small can an ecosystem be?", badge="Concept")
b1 = card(d, 70, 188, W - 140, None, "The size is NOT fixed", [
    "It may be as SMALL as a pond or a garden.",
    "It may be as LARGE as a forest or an ocean.",
    "It depends on the AREA and on the interaction between the",
    "biotic and the abiotic components.",
], accent=BLUE_D, body_size=29)
ex_w = (W - 200) // 4
exs = [("Pond", "very small", GREEN), ("Garden", "small", TEAL), ("Forest", "large", ORANGE), ("Ocean", "very large", PURPLE)]
for i, (t, sub, c) in enumerate(exs):
    x = 70 + i * (ex_w + 42)
    d.rounded_rectangle([x, b1 + 30, x + ex_w, b1 + 150], 18, fill=c)
    d.text((x + 24, b1 + 46), t, font=font(38, True), fill=WHITE)
    d.text((x + 24, b1 + 94), sub, font=font(25), fill=(240, 240, 240))
    arrow(d, x + ex_w + 4, b1 + 90, x + ex_w + 38, b1 + 90, color=GRAY, w=5) if i < 3 else None
e = strip(d, 70, b1 + 200, W - 140, "ALL of these are ecosystems — only the AREA changes, not the definition.",
      fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=30)
exam_tip(d, "The LARGEST ecosystem is the BIOSPHERE.  It is also called the ECOSPHERE.", y=e + 26, keep_avatar=True)
footer(d)
save(img, OUT, "04-size.png")

# ---------- 05 BIOSPHERE ----------
img, d = new_slide()
header(d, "The Biosphere  =  Ecosphere", "The largest ecosystem of all", badge="Diagram")
b1 = card(d, 70, 188, 700, None, "What is the Biosphere?", [
    "The part of the Earth where LIFE can exist.",
    "It includes ALL living organisms and their environment.",
    "It is also called the ECOSPHERE.",
    "The three spheres are INTERCONNECTED and together they support life on Earth.",
], accent=GREEN_D, body_size=26)
exam_tip(d, "EXAM:  Biosphere is also called ECOSPHERE, and it is the LARGEST ecosystem.", y=b1 + 26, w=700, keep_avatar=False)
# concentric diagram
cx, cy = 1330, 430
d.ellipse([cx - 235, cy - 235, cx + 235, cy + 235], fill=(214, 240, 255), outline=BLUE_D, width=4)
d.ellipse([cx - 172, cy - 172, cx + 172, cy + 172], fill=(196, 231, 176), outline=GREEN_D, width=4)
d.ellipse([cx - 108, cy - 108, cx + 108, cy + 108], fill=(228, 200, 164), outline=(120, 80, 40), width=4)
d.text((cx - d.textlength("AIR", font=font(26, True)) / 2, cy - 215), "AIR", font=font(26, True), fill=BLUE_D)
d.text((cx - d.textlength("WATER", font=font(26, True)) / 2, cy - 155), "WATER", font=font(26, True), fill=GREEN_D)
d.text((cx - d.textlength("LAND", font=font(26, True)) / 2, cy - 18), "LAND", font=font(26, True), fill=(110, 75, 40))
d.text((cx - 235, cy + 258), "Life exists only where all three spheres meet.", font=font(25, True), fill=GRAY)
chips = [("LITHOSPHERE", "Land — crust and mantle", "Provides space and mineral nutrients", (120, 80, 40)),
         ("HYDROSPHERE", "Water — all water bodies", "Essential for survival of organisms", TEAL),
         ("ATMOSPHERE", "Air — the gas blanket", "Provides oxygen and carbon dioxide", BLUE_D)]
cwd = 320
for i, (t, l1, l2, c) in enumerate(chips):
    x = 880 + i * (cwd + 30)
    d.rounded_rectangle([x, 700, x + cwd, 700 + 146], 16, fill=WHITE, outline=c, width=4)
    d.rounded_rectangle([x, 700, x + cwd, 748], 16, fill=c)
    d.rectangle([x, 736, x + cwd, 748], fill=c)
    d.text((x + 18, 712), t, font=font(26, True), fill=WHITE)
    d.text((x + 18, 762), l1, font=font(22), fill=INK)
    d.text((x + 18, 792), l2, font=font(22), fill=GRAY)
footer(d)
save(img, OUT, "05-biosphere.png")

# ---------- 06 COMPONENTS ----------
img, d = new_slide()
header(d, "Components of the Ecosystem", "Two groups, three biotic types", badge="Structure")
cw = (W - 170) // 2
b1 = card(d, 70, 188, cw, None, "BIOTIC Components (Living)", [
    ">Only THREE main types — learn these names:",
    "1.  Producers",
    "2.  Consumers",
    "3.  Decomposers",
    "",
    "Every living organism in an ecosystem belongs",
    "to one of these three groups.",
    "They decide WHO EATS WHOM.",
], accent=GREEN, body_size=28)
b2 = card(d, 100 + cw, 188, cw, None, "ABIOTIC Components (Non-living)", [
    ">Main parts:",
    "•  Light",
    "•  Temperature",
    "•  Water",
    "•  Air",
    "•  Soil",
    "",
    "They decide whether LIFE IS POSSIBLE at all",
    "in that ecosystem.",
], accent=BLUE_D, body_size=28)
b = max(b1, b2)
strip(d, 70, place(b, 700), W - 140,
      "QUESTION: Name the biotic components.  →  ANSWER: Producers, Consumers, Decomposers.",
      fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=29)
footer(d); guard("06", b + 140)
save(img, OUT, "06-components.png")

# ---------- 07 PRODUCERS ----------
img, d = new_slide()
header(d, "1. Producers (Autotrophs)", "They bring energy into the living world", badge="Component 1")
b1 = card(d, 70, 188, W - 140, None, "Key points", [
    "They are biotic members of the ecosystem.",
    "They PREPARE THEIR OWN FOOD from simple inorganic substances.",
    "The process used is PHOTOSYNTHESIS.",
    "They form the BASE of the food chain.",
    "They START the energy flow in the ecosystem.",
], accent=GREEN, body_size=30)
b2 = card(d, 70, b1 + 26, (W - 170) // 2, None, "Examples", [
    "Plants, Algae",
    "(also phytoplankton in water)",
], accent=TEAL, body_size=30)
b3 = card(d, 100 + (W - 170) // 2, b1 + 26, (W - 170) // 2, None, "Also called", [
    "AUTOTROPHS",
    "auto = self,  trophic = nourishment",
], accent=BLUE_D, body_size=30)
strip(d, 70, max(b2, b3) + 26, W - 140,
      "REMEMBER: without producers there is NO ecosystem — they are the only organisms that capture sunlight.",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=28)
footer(d); guard("07", max(b2, b3) + 130)
save(img, OUT, "07-producers.png")

# ---------- 08 CONSUMERS ----------
img, d = new_slide()
header(d, "2. Consumers (Heterotrophs)", "Four levels of consumers", badge="Component 2")
b1 = card(d, 70, 186, W - 140, None, "Definition", [
    "Unable to make their own food; they depend on other organisms for energy and survival.",
    "Also called HETEROTROPHS or PHAGOTROPHS. They help in the TRANSFER of energy.",
], accent=BLUE_D, body_size=28, bullet=False)
rows = [
    ("Primary Consumers", "Herbivores — eat plants", "Cow, Deer", GREEN),
    ("Secondary Consumers", "Eat herbivores", "Frog", TEAL),
    ("Tertiary Consumers", "Eat secondary consumers", "Snake", ORANGE),
    ("Top Carnivores", "Apex predators — highest level, no natural enemy", "Lion, Eagle", RED),
]
cw = (W - 230) // 4
for i, (t, e, ex, c) in enumerate(rows):
    x = 70 + i * (cw + 50)
    d.rounded_rectangle([x, b1 + 28, x + cw, b1 + 258], 18, fill=WHITE, outline=c, width=4)
    d.rounded_rectangle([x, b1 + 28, x + cw, b1 + 96], 18, fill=c)
    d.rectangle([x, b1 + 76, x + cw, b1 + 96], fill=c)
    d.text((x + 20, b1 + 40), t, font=font(28, True), fill=WHITE)
    yy = b1 + 112
    for ln in wrap(d, e, font(26), cw - 40):
        d.text((x + 20, yy), ln, font=font(26), fill=INK); yy += 34
    d.text((x + 20, b1 + 200), "Example", font=font(22, True), fill=GRAY)
    d.text((x + 20, b1 + 226), ex, font=font(29, True), fill=c)
strip(d, 70, b1 + 300, W - 140, "FLOW:  Plants  →  Herbivore  →  Carnivore  →  Top Carnivore (apex predator)",
      fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=30)
footer(d); guard("08", b1 + 400)
save(img, OUT, "08-consumers.png")

# ---------- 09 DECOMPOSERS ----------
img, d = new_slide()
header(d, "3. Decomposers (Saprotrophs)", "The recyclers of the ecosystem", badge="Component 3")
b1 = card(d, 70, 188, (W - 170) // 2, None, "What they do", [
    "Break down dead plants and dead animals.",
    "Convert organic matter into simple INORGANIC substances.",
    "Maintain the NUTRIENT CYCLE in the ecosystem.",
    "Make the soil FERTILE.",
    "Prevent the accumulation of waste.",
], accent=TEAL, body_size=28)
b2 = card(d, 100 + (W - 170) // 2, 188, (W - 170) // 2, None, "Names and examples", [
    ">Also called",
    "SAPROTROPHS   or   REDUCERS",
    ">Examples",
    "Fungi and Bacteria",
    ">Think of it",
    "No decomposers = dead bodies and leaves",
    "piling up, and nutrients never returning",
    "to the soil.",
], accent=PURPLE, body_size=28)
b = max(b1, b2)
strip(d, 70, place(b, 700), W - 140,
      "EXAM PAIR:  Producers = Autotrophs   •   Consumers = Heterotrophs / Phagotrophs   •   Decomposers = Saprotrophs / Reducers",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=27)
footer(d); guard("09", b + 140)
save(img, OUT, "09-decomposers.png")

# ---------- 10 FOOD CHAIN DEF ----------
img, d = new_slide()
header(d, "Food Chain", "Who eats whom", badge="Definition")
b1 = card(d, 70, 186, W - 140, None, "Detailed definition", [
    "A food chain is a LINEAR SEQUENCE of organisms through which energy and",
    "nutrients pass, where each organism is eaten by the next organism at a",
    "HIGHER LEVEL.",
    "It shows WHO EATS WHOM in an ecosystem and how energy flows from",
    "producers to consumers and finally to decomposers.",
], accent=GREEN_D, body_size=29, bullet=False)
b2 = card(d, 70, b1 + 26, (W - 170) // 2, None, "Easy line to remember", [
    "Energy and food move STEP BY STEP",
    "from one organism to another.",
], accent=TEAL, body_size=29)
b3 = card(d, 100 + (W - 170) // 2, b1 + 26, (W - 170) // 2, None, "Simple example", [
    "Grass  →  Deer  →  Lion",
    "(producer → herbivore → carnivore)",
], accent=ORANGE, body_size=29)
b = max(b2, b3)
strip(d, 70, place(b, 700), W - 140, "There are THREE types of food chain: Grazing, Detritus and Parasitic.",
      fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=30)
footer(d); guard("10", b + 140)
save(img, OUT, "10-food-chain-definition.png")

# ---------- 11 FOOD CHAIN DIAGRAM ----------
img, d = new_slide()
header(d, "Food Chain — Diagram Explained", "Follow the arrows: energy moves with them", badge="Diagram")
nodes = [
    ("Grass & Plants", "Producer", GREEN),
    ("Grasshopper", "Primary Consumer", TEAL),
    ("Bird, Sparrow, Frog", "Secondary Consumer", BLUE_D),
    ("Snake", "Tertiary Consumer", ORANGE),
    ("Owl & Hawk", "Apex Predator", RED),
]
bw, bh = 300, 132
top = 300
xs = []
for i, (nm, rl, c) in enumerate(nodes):
    x = 80 + i * (bw + 66)
    xs.append(x)
    node(d, x + bw / 2, top + bh / 2, bw, bh, nm, rl, c, fsize=27)
    if i < 4:
        arrow(d, x + bw + 8, top + bh / 2, x + bw + 60, top + bh / 2, color=GREEN_D)
    d.text((x + 60, top - 46), f"Level {i+1}", font=font(25, True), fill=c)
dcx = xs[2] + bw / 2
dcy = top + bh + 190
for i, x in enumerate(xs):
    cx = x + bw / 2
    if i == 2:
        arrow(d, cx, top + bh + 8, cx, dcy - 66, color=PURPLE, w=5)
    else:
        d.line([(cx, top + bh + 10), (cx, top + bh + 58)], fill=(170, 170, 170), width=4)
        d.line([(cx, top + bh + 58), (dcx, top + bh + 58)], fill=(170, 170, 170), width=4)
        d.line([(dcx, top + bh + 58), (dcx, dcy - 70)], fill=(170, 170, 170), width=4)
node(d, dcx, dcy, 430, 120, "Fungi & Earthworm", "Decomposers", PURPLE, fsize=28)
d.text((dcx + 240, dcy - 44), "dead matter from\nevery level", font=font(24), fill=GRAY)
b = dcy + 96
strip(d, 70, b + 26, W - 140,
      "READ IT LIKE THIS:  grass takes sunlight → grasshopper eats grass → frog eats grasshopper → snake eats frog → owl eats snake → decomposers return nutrients to the soil.",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=28)
footer(d); guard("11", b + 110)
save(img, OUT, "11-food-chain-diagram.png")

# ---------- 12 FOOD CHAIN TYPES ----------
img, d = new_slide()
header(d, "Three Types of Food Chain", "Grazing, Detritus and Parasitic", badge="Compare")
cw = (W - 200) // 3
b1 = card(d, 70, 188, cw, None, "1. GRAZING", [
    ">Starts from green plants (producers)",
    "•  Herbivores eat plants",
    "•  Carnivores eat herbivores",
    "",
    ">Example",
    "Grass → Grasshopper → Frog → Snake",
    ">Key idea",
    "Always starts from PLANTS.",
], accent=GREEN, body_size=26)
b2 = card(d, 135 + cw, 188, cw, None, "2. DETRITUS", [
    ">Starts from dead organic matter",
    "•  Detritus = dead remains and waste of plants and animals",
    "•  Decomposers break it down and then consumers feed on them",
    "",
    ">Example",
    "Dead matter → Bacteria/Fungi →",
    "Earthworm → Bird",
    ">Key idea: starts from DEAD matter.",
], accent=PURPLE, body_size=26)
b3 = card(d, 200 + 2 * cw, 188, cw, None, "3. PARASITIC", [
    ">Energy flows from LARGE to SMALL",
    "•  Starts from plants or large organisms",
    "•  Small parasites depend on the big host",
    "",
    ">Example",
    "Plant → Herbivore → Parasite",
    "    (lice, bacteria)",
    ">Key idea: small depend on big.",
], accent=ORANGE, body_size=26)
b = max(b1, b2, b3)
strip(d, 70, place(b, 760), W - 140,
      "TRICK:   Grazing = live plants   •   Detritus = dead matter   •   Parasitic = small on big",
      fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=29)
footer(d); guard("12", b + 140)
save(img, OUT, "12-food-chain-types.png")

# ---------- 13 TROPHIC LEVELS DEF ----------
img, d = new_slide()
header(d, "Trophic Levels", "Trophic means NOURISHMENT (food)", badge="Definition")
b1 = card(d, 70, 186, W - 140, None, "Standard definition", [
    "Trophic levels are the SUCCESSIVE STAGES in a food chain that represent the",
    "flow of ENERGY and the transfer of BIOMASS in an ecosystem. Each level",
    "consists of organisms that have the SAME FEEDING POSITION and obtain energy",
    "in a similar way.",
], accent=GREEN_D, body_size=29, bullet=False)
strip(d, 70, b1 + 30, W - 140, "The word you must write in the exam: SUCCESSIVE STAGES with the SAME FEEDING POSITION.",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=28)
footer(d); guard("13", b1 + 140)
save(img, OUT, "13-trophic-levels.png")

# ---------- 14 TROPHIC DIAGRAM ----------
img, d = new_slide()
header(d, "The Five Trophic Levels", "Successive feeding stages in a food chain", badge="Diagram")
levels = [
    ("PRODUCERS", "Autotrophs — make their own food by photosynthesis; the base of every ecosystem.", GREEN),
    ("PRIMARY CONSUMERS", "Herbivores — feed directly on the producers.", TEAL),
    ("SECONDARY CONSUMERS", "Carnivores or omnivores — feed on primary consumers.", BLUE_D),
    ("TERTIARY CONSUMERS", "Higher-level predators — feed on other carnivores.", ORANGE),
    ("TOP CARNIVORES", "Apex predators — NO natural predator; they control populations below.", RED),
]
base, lh, bw, cx = 836, 92, 620, 420
b0 = card(d, 70, 182, 1200, None, "Exam example", [
    "Grass (L1)  →  Deer (L2)  →  Snake (L3)  →  Eagle (L5)",
    "Note the jump — the eagle sits at level 5, so level 4 is empty in this chain.",
], accent=BLUE_D, body_size=26, bullet=False)
for i, (lab, desc, col) in enumerate(levels):
    w1 = bw - i * (bw / 5) * 0.68
    w2 = bw - (i + 1) * (bw / 5) * 0.68
    y2, y1 = base - i * lh, base - (i + 1) * lh
    d.polygon([(cx - w1 / 2, y2), (cx + w1 / 2, y2), (cx + w2 / 2, y1), (cx - w2 / 2, y1)],
              fill=col, outline=CREAM, width=5)
    cy = (y1 + y2) / 2
    txt = f"{i+1}  {lab}"
    fs = 24
    while d.textlength(txt, font=font(fs, True)) > w2 - 36 and fs > 17:
        fs -= 1
    d.text((cx - d.textlength(txt, font=font(fs, True)) / 2, cy - 15), txt, font=font(fs, True), fill=WHITE)
    d.line([(cx + w1 / 2 + 6, cy), (886, cy)], fill=(190, 190, 190), width=3)
    d.rounded_rectangle([896, cy - 20, 952, cy + 22], 8, fill=col)
    d.text((906, cy - 14), f"L{i+1}", font=font(21, True), fill=WHITE)
    d.text((968, cy - 30), lab.title(), font=font(26, True), fill=col)
    d.text((968, cy + 2), desc, font=font(22), fill=INK)
footer(d); guard("14", base + 10)
save(img, OUT, "14-trophic-diagram.png")

# ---------- 15 REVISION ----------
img, d = new_slide()
header(d, "Lesson 2  —  Quick Revision", "Ecosystem, Food Chain, Trophic Levels", badge="Revision", color=PURPLE)
pts = [
    ("Origin", "Term ECOSYSTEM introduced by A. G. Tansley in 1935 — a functional unit of nature.", GREEN),
    ("Definition", "Dynamic, self-regulating system of biotic + abiotic interacting through energy flow and nutrient cycling.", BLUE_D),
    ("5 Characteristics", "Self-regulating • Open system • Dynamic • Ecological balance • Unidirectional energy flow.", TEAL),
    ("Size", "Not fixed — pond or garden up to forest or ocean. Largest ecosystem = BIOSPHERE (ECOSPHERE).", ORANGE),
    ("Biosphere", "Lithosphere (land) • Hydrosphere (water) • Atmosphere (air) — interconnected.", GREEN_D),
    ("Biotic", "Producers (autotrophs) • Consumers (heterotrophs/phagotrophs) • Decomposers (saprotrophs/reducers).", PURPLE),
    ("Abiotic", "Light, temperature, water, air, soil.", RED),
    ("Food Chain", "Linear sequence, who eats whom. Types: Grazing, Detritus, Parasitic.", BLUE),
    ("Trophic Levels", "Trophic = nourishment. Five levels; level 5 = apex predator with no natural predator.", TEAL),
]
y = 184
for t, b, c in pts:
    d.rounded_rectangle([80, y, 400, y + 58], 12, fill=c)
    d.text((96, y + 13), t, font=font(26, True), fill=WHITE)
    d.text((420, y + 12), b, font=font(24), fill=INK)
    y += 73
footer(d); guard("15", y)
save(img, OUT, "15-revision.png")

# ---------- 16 / 17 PRACTICE ----------
qs1 = [
    ("Who introduced the term ecosystem and in which year?", "A. G. Tansley, in 1935."),
    ("Define ecosystem.", "A dynamic, self-regulating system of living organisms interacting with their physical environment through energy flow and nutrient cycling."),
    ("What is the largest ecosystem?", "The biosphere, also called the ecosphere."),
    ("Name the three parts of the biosphere.", "Lithosphere (land), hydrosphere (water), atmosphere (air)."),
    ("Name the three types of biotic components.", "Producers, consumers and decomposers."),
    ("What are autotrophs? Give an example.", "Producers that make their own food by photosynthesis — plants and algae."),
]
qs2 = [
    ("Name the types of consumers in order.", "Primary, secondary, tertiary and top carnivores (apex predators)."),
    ("What are decomposers also called?", "Saprotrophs or reducers."),
    ("Name the three types of food chain.", "Grazing, detritus and parasitic."),
    ("What does 'trophic' mean?", "Nourishment, that is food."),
    ("Which trophic level has no natural predator?", "Level 5 — the top carnivore or apex predator."),
    ("In grass → deer → snake → eagle, who is the secondary consumer?", "The snake (deer is the primary consumer)."),
]
for idx, qs, start, nxt in [(1, qs1, 1, "Q7 to Q12 on the next slide"),
                            (2, qs2, 7, "NEXT LESSON: Ecological Pyramids, Ecological Succession and Types of Ecosystems!")]:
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
    save(img, OUT, f"1{5+idx}-practice-{idx}.png")

print("ISSUES:", issues if issues else "none")
print("DONE", len(os.listdir(OUT)), "slides")
