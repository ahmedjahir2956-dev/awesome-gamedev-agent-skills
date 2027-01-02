#!/usr/bin/env python3
"""Render all Lesson 4 slides: Desert, Grassland, Aquatic Ecosystems, Estuary."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_slides import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "slides", "lesson4")
issues = []


def guard(name, b):
    if b > SAFE_BOTTOM:
        issues.append(f"{name}: bottom {int(b)} > {SAFE_BOTTOM}")


def flow(d, y, items, x0=90, gap=40, bh=132, bw=None, fsize=25, tag="STEP"):
    n = len(items)
    bw = bw or (W - 2 * x0 - (n - 1) * gap) // n
    for i, (t, sub, c) in enumerate(items):
        x = x0 + i * (bw + gap)
        d.rounded_rectangle([x, y, x + bw, y + bh], 16, fill=WHITE, outline=c, width=4)
        d.rounded_rectangle([x, y, x + bw, y + 40], 16, fill=c)
        d.rectangle([x, y + 28, x + bw, y + 40], fill=c)
        d.text((x + 14, y + 7), f"{tag} {i+1}", font=font(21, True), fill=WHITE)
        yy = y + 50
        for ln in wrap(d, t, font(fsize, True), bw - 24):
            d.text((x + 12, yy), ln, font=font(fsize, True), fill=c); yy += fsize + 4
        for ln in wrap(d, sub, font(20), bw - 24):
            d.text((x + 12, yy), ln, font=font(20), fill=GRAY); yy += 24
        if i < n - 1:
            arrow(d, x + bw + 4, y + bh / 2, x + bw + gap - 4, y + bh / 2, color=GREEN_D, w=6)
    return y + bh


# ---------- 01 TITLE ----------
img, d = new_slide()
d.rectangle([0, 0, W, H], fill=(0, 70, 110))
for i in range(H):
    t = i / H
    d.line([(0, i), (W, i)], fill=(int(0 + 20 * t), int(70 + 60 * t), int(110 + 70 * t)))
d.rounded_rectangle([130, 150, 570, 226], 38, fill=YELLOW)
d.text((163, 168), "LESSON  •  4", font=font(40, True), fill=(0, 60, 100))
d.text((126, 300), "MORE ECOSYSTEMS", font=font(84, True), fill=WHITE)
d.text((126, 424), "Desert  •  Grassland  •  Aquatic  •  Estuary", font=font(46, True), fill=YELLOW)
d.line([(126, 500), (1340, 500)], fill=(255, 255, 255, 120), width=3)
d.text((126, 532), "Adaptations in xerophytes and nocturnal animals", font=font(34), fill=(210, 235, 250))
d.text((126, 590), "Lentic vs Lotic  •  Neuston, Plankton, Nekton, Periphyton, Benthos", font=font(34), fill=(210, 235, 250))
d.text((126, 648), "How an estuary is formed  •  Sundarbans, the world's largest estuary", font=font(34), fill=(210, 235, 250))
d.rounded_rectangle([126, 726, 1180, 806], 20, outline=WHITE, width=3)
d.text((160, 748), "Continues from Lesson 3 (Forest Ecosystem & Pyramids)", font=font(31, True), fill=WHITE)
save(img, OUT, "01-title.png")

# ---------- 02 DESERT ----------
img, d = new_slide()
header(d, "The Desert Ecosystem", "A land shaped by the shortage of water", badge="Terrestrial 2")
b1 = card(d, 70, 188, W - 140, None, "Definition", [
    "A desert ecosystem is a type of ecosystem where the climate is VERY DRY and",
    "which receives very low rainfall — LESS THAN 25 CM ANNUALLY. Due to the lack of",
    "water, living conditions are harsh, but some plants and animals have ADAPTED to survive.",
], accent=(180, 120, 40), body_size=30, bullet=False)
b2 = card(d, 70, b1 + 26, (W - 170) // 2, None, "Extreme temperatures", [
    "Very HOT during the day,",
    "quite COLD at night.",
    "Organisms must handle both.",
], accent=ORANGE, body_size=28)
b3 = card(d, 100 + (W - 170) // 2, b1 + 26, (W - 170) // 2, None, "The key idea", [
    "WATER is the limiting factor.",
    "Plants, animals and even the soil are",
    "all shaped by the shortage of water.",
], accent=RED, body_size=28)
b = max(b2, b3)
strip(d, 70, place(b, 690), W - 140, "EXAM NUMBER:  desert rainfall is LESS THAN 25 cm per year.",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=30)
footer(d); guard("02", b + 150)
save(img, OUT, "02-desert-ecosystem.png")

# ---------- 03 DESERT FEATURES ----------
img, d = new_slide()
header(d, "Desert Ecosystem — 6 Features", "Everything is an adaptation to no water", badge="Points")
feats = [
    ("1. Low rainfall", "Less than 25 cm per year; water is scarce, survival is difficult.", ORANGE),
    ("2. Extreme temperature", "Very high during the day, drops significantly at night.", RED),
    ("3. Sparse vegetation", "Few plants; common ones are XEROPHYTES like cactus that store water.", GREEN),
    ("4. Adaptations", "Plants: thick leaves, spines, deep roots. Animals: mostly NOCTURNAL and conserve water.", BLUE_D),
    ("5. Poor soil quality", "Sandy or rocky, low in nutrients, low water-holding capacity.", (140, 100, 50)),
    ("6. Low biodiversity", "Only specially adapted species can survive here.", PURPLE),
]
cw = (W - 220) // 3
for i, (t, b, c) in enumerate(feats):
    card(d, 70 + (i % 3) * (cw + 55), 186 + (i // 3) * 250, cw, None, t, [b], accent=c, body_size=25, title_size=27)
strip(d, 70, 700, W - 140, "EXAMPLES:   THAR DESERT (India)   •   SAHARA DESERT (Africa)",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=31)
footer(d); guard("03", 790)
save(img, OUT, "03-desert-features.png")

# ---------- 04 GRASSLAND ----------
img, d = new_slide()
header(d, "The Grassland Ecosystem", "Between a forest and a desert", badge="Terrestrial 3")
b1 = card(d, 70, 186, W - 140, None, "Definition", [
    "A terrestrial ecosystem in which GRASSES and small plants are the dominant vegetation.",
    "It develops in regions with MODERATE rainfall — not enough for forests, but more than deserts.",
], accent=GREEN_D, body_size=28, bullet=False)
feats = [("1. Dominant vegetation", "Grasses, herbs, small shrubs; large trees absent or very few.", GREEN),
         ("2. Climate", "Rainfall 25–75 cm/year; hot summers, cold winters.", ORANGE),
         ("3. Soil", "Highly fertile and rich in nutrients — good for wheat and maize.", (140, 100, 50)),
         ("4. Biodiversity", "Grazing animals (deer, zebra, bison) and predators (lions, wolves).", BLUE_D),
         ("5. Fire adaptation", "Natural fires are frequent; they control tree growth and maintain grasslands.", RED)]
cw = (W - 240) // 3
for i, (t, b, c) in enumerate(feats):
    card(d, 70 + (i % 3) * (cw + 60), b1 + 24 + (i // 3) * 190, cw, None, t, [b], accent=c, body_size=24, title_size=26)
x = 70 + 3 * (cw + 60) - cw - 60
strip(d, 70, b1 + 24 + 190 + 150, W - 140,
      "EXAMPLES:  SAVANNAH (Africa)  •  PRAIRIE (North America)  •  STEPPES (Asia)  •  PAMPAS (South America)",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=28)
footer(d); guard("04", b1 + 24 + 190 + 240)
save(img, OUT, "04-grassland.png")

# ---------- 05 AQUATIC ECOSYSTEM ----------
img, d = new_slide()
header(d, "The Aquatic Ecosystem", "Life in water", badge="Water based")
b1 = card(d, 70, 188, W - 140, None, "Definition", [
    "An aquatic ecosystem is a WATER BASED ecosystem that exists in water bodies like",
    "rivers, lakes, seas and oceans. It provides habitat to a wide variety of organisms",
    "and supports life processes in a water environment.",
], accent=BLUE_D, body_size=29, bullet=False)
b2 = card(d, 70, b1 + 26, (W - 170) // 2, None, "Biotic components", [
    "Plants, animals and", "microorganisms.",
], accent=GREEN, body_size=28)
b3 = card(d, 100 + (W - 170) // 2, b1 + 26, (W - 170) // 2, None, "Abiotic components", [
    "Water, light, temperature and", "nutrients — together they maintain", "ecological balance.",
], accent=TEAL, body_size=28)
strip(d, 70, place(max(b2, b3), 700), W - 140, "THREE TYPES:  Freshwater   •   Marine   •   Brackish (Estuarine)",
      fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=31)
footer(d); guard("05", max(b2, b3) + 150)
save(img, OUT, "05-aquatic-ecosystem.png")

# ---------- 06 AQUATIC FEATURES ----------
img, d = new_slide()
header(d, "Aquatic Ecosystem — 5 Features", "Why water life is different from land life", badge="Points")
items = [
    ("Water as the main medium", "Water is the basic requirement that supports life and helps in the movement of nutrients and organisms.", BLUE_D),
    ("Light availability", "Sunlight penetration DECREASES with depth, so photosynthesis mainly occurs near the surface.", TEAL),
    ("Low oxygen level", "Oxygen is less available in water than in air, so aquatic organisms have special adaptations (gills in fish).", GREEN),
    ("Stable temperature", "Water temperature changes slowly compared to land, so the environment is more stable than terrestrial ecosystems.", PURPLE),
    ("High biodiversity", "Especially in the oceans, where a very large variety of plants and animals are found.", ORANGE),
]
y = 186
for i, (t, b, c) in enumerate(items, 1):
    y = num_row(d, 80, y, W - 160, i, t, b, c, body_size=27, title_size=31) + 18
exam_tip(d, "LOGIC: deep water is dark → no plants there. That is why the producers of a lake always stay near the surface.", y=min(y + 6, 790), keep_avatar=True)
footer(d); guard("06", y + 120)
save(img, OUT, "06-aquatic-features.png")

# ---------- 07 AQUATIC TYPES ----------
img, d = new_slide()
header(d, "Three Types of Aquatic Ecosystem", "Freshwater, Marine and Brackish", badge="Compare")
cw = (W - 200) // 3
card(d, 70, 188, cw, None, "1. FRESH WATER", [
    "•  Contains NO salt (very low salinity)",
    "•  Depends on the terrestrial ecosystem",
    "    for nutrients",
    "•  Water is drinkable and less dense",
    "•  Supports algae and hydrophytes",
    "",
    ">Examples",
    "Lakes, ponds, rivers, streams, swamps",
], accent=GREEN, body_size=25)
card(d, 135 + cw, 188, cw, None, "2. MARINE", [
    "•  Contains HIGH salt (salinity)",
    "•  Rich in minerals — sodium chloride,",
    "    calcium, potassium, magnesium",
    "•  Covers ~70% of the Earth's surface",
    "•  High biodiversity — fish, corals,",
    "    plankton",
    "",
    ">Examples",
    "Oceans, seas, coral reefs, deep sea",
], accent=BLUE_D, body_size=25)
card(d, 200 + 2 * cw, 188, cw, None, "3. BRACKISH WATER", [
    "•  MIXTURE of fresh + marine water",
    "•  Salinity is MODERATE (in between)",
    "•  VERY PRODUCTIVE ecosystem",
    "•  Organisms are salt-tolerant",
    "    (adapted)",
    "",
    "",
    ">Examples",
    "Estuaries, lagoons, mangroves,",
    "salt marshes",
], accent=PURPLE, body_size=25)
strip(d, 70, 700, W - 140, "TRICK:   NO salt = freshwater   •   HIGH salt = marine   •   MIXED salt = brackish",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=30)
footer(d); guard("07", 790)
save(img, OUT, "07-aquatic-types.png")

# ---------- 08 LENTIC / LOTIC ----------
img, d = new_slide()
header(d, "Freshwater: Lentic vs Lotic", "Still water and running water", badge="Diagram")
d.rounded_rectangle([70, 200, 620, 272], 14, fill=GREEN)
d.text((100, 216), "FRESH WATER ECOSYSTEM", font=font(30, True), fill=WHITE)
arrow(d, 340, 274, 250, 330, color=GREEN_D, w=6)
arrow(d, 340, 274, 440, 330, color=GREEN_D, w=6)
card(d, 70, 336, 250, None, "LENTIC", [">Still water", "Pond", "Lake"], accent=BLUE_D, body_size=27, title_size=30)
card(d, 350, 336, 250, None, "LOTIC", [">Running water", "River", "Stream"], accent=TEAL, body_size=27, title_size=30)
b1 = card(d, 700, 200, W - 770, None, "Memory trick", [
    "LEN-TIC sounds like NEST → a bird sits STILL in a nest → still water.",
    "LO-TIC sounds like MOTION → moving water.",
], accent=ORANGE, body_size=27)
b2 = card(d, 700, b1 + 24, W - 770, None, "The difference in nature", [
    "In a LENTIC system the water does not flow, so temperature and",
    "nutrients become layered and the system depends on its local",
    "surroundings.",
    "In a LOTIC system the water keeps moving, so it carries oxygen and",
    "nutrients from place to place, and the organisms must withstand",
    "the current — that is why river fish are stronger swimmers.",
], accent=BLUE_D, body_size=26)
footer(d); guard("08", max(b2, 640))
save(img, OUT, "08-freshwater-lentic-lotic.png")

# ---------- 09 AQUATIC ZONES ----------
img, d = new_slide()
header(d, "Zones of an Aquatic Ecosystem", "Who lives at which depth", badge="Diagram")
x0, y0, wcol, hcol = 150, 186, 620, 574
layers = [("NEUSTON", "at the surface — air/water contact line", (120, 190, 230), 76),
          ("PLANKTON", "upper water — drifting organisms", (90, 170, 220), 116),
          ("NEKTON", "middle water — free swimmers", (60, 145, 205), 136),
          ("PERIPHYTON", "attached to plants, stones, logs", (40, 120, 185), 126),
          ("BENTHOS", "bottom — snails, crabs, worms", (25, 95, 155), 120)]
yy = y0
for i, (t, s, c, hh) in enumerate(layers):
    d.rectangle([x0, yy, x0 + wcol, yy + hh], fill=c)
    d.text((x0 + 26, yy + 22), t, font=font(32, True), fill=WHITE)
    d.text((x0 + 26, yy + 62), s, font=font(24), fill=(235, 245, 255))
    if i == 0:
        d.line([(x0 - 20, yy), (x0 + wcol + 20, yy)], fill=(90, 90, 90), width=3)
        d.text((x0 + wcol + 30, yy - 34), "AIR  /  WATER SURFACE", font=font(23, True), fill=(90, 90, 90))
    d.line([(x0 + wcol, yy + hh / 2), (800, yy + hh / 2)], fill=(180, 180, 180), width=3)
    yy += hh
d.rectangle([x0, y0 + 574, x0 + wcol, y0 + 574 + 24], fill=(120, 90, 60))
d.text((x0 + 26, y0 + 576), "BOTTOM / BED OF THE WATER BODY", font=font(19, True), fill=WHITE)
b1 = card(d, 830, 190, 1020, None, "Read from the top", [
    "•  NEUSTON — surface organisms such as floating insects and spiders.",
    "•  PLANKTON — drifters of the upper water. PHYTOPLANKTON are the tiny",
    "    plants that need sunlight, so they are the MAIN PRODUCERS.",
    "•  NEKTON — true swimmers such as fish that can move against the current.",
    "•  PERIPHYTON — organisms ATTACHED to submerged surfaces.",
    "•  BENTHOS — the organisms of the very bottom, such as snails, crabs,",
    "    worms and bacteria.",
], accent=BLUE_D, body_size=25)
strip(d, 830, b1 + 22, 1020, "TRICK:   Neu = surface, Plank = drift, Nek = swim, Peri = around/attached, Ben = base.",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=25)
footer(d); guard("09", max(b1 + 120, y0 + 600))
save(img, OUT, "09-aquatic-zones.png")

# ---------- 10 ESTUARY ----------
img, d = new_slide()
header(d, "The Estuary", "Where a river meets the sea", badge="Definition")
b1 = card(d, 70, 186, W - 140, None, "Definition", [
    "An estuary is a SEMI-ENCLOSED COASTAL area where FRESHWATER from rivers mixes",
    "with SALTWATER from the sea, forming BRACKISH water.",
], accent=PURPLE, body_size=30, bullet=False)
flow(d, b1 + 30, [
    ("River flow towards sea", "Rivers carry freshwater and sediments from the land to the ocean.", BLUE_D),
    ("Meeting point at coast", "River water enters the sea and creates a transition zone.", TEAL),
    ("Mixing of waters", "Fresh water mixes with salty sea water → brackish water (low salinity).", GREEN),
    ("Tidal action", "Sea tides push salty water upstream, helping proper mixing.", ORANGE),
    ("Formation of estuary", "A stable mixing zone develops — this is the ESTUARY.", PURPLE),
], bh=170, fsize=24, gap=30)
strip(d, 70, b1 + 250, W - 140,
      "THE LOGIC:  the river pushes OUT, the tide pushes IN, and between them a completely new ecosystem is born.",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=29)
footer(d); guard("10", b1 + 350)
save(img, OUT, "10-estuary.png")

# ---------- 11 ESTUARY EXAMPLES ----------
img, d = new_slide()
header(d, "Estuaries in India", "Two names to remember", badge="Examples")
cw = (W - 170) // 2
b1 = card(d, 70, 188, cw, None, "SUNDERBANS (West Bengal)", [
    "THE WORLD'S LARGEST ESTUARY.",
    "Formed where the Ganga and Brahmaputra",
    "rivers meet the Bay of Bengal.",
    "Famous for MANGROVE forests and the",
    "Royal Bengal Tiger.",
], accent=GREEN, body_size=28)
b2 = card(d, 100 + cw, 188, cw, None, "KERALA COAST", [
    "Many SMALL ESTUARIES are found along",
    "the coast, because the short rivers of",
    "Kerala flow directly into the Arabian Sea.",
], accent=BLUE_D, body_size=28)
b3 = card(d, 70, max(b1, b2) + 26, W - 140, None, "Why estuaries matter", [
    "They are BRACKISH and extremely PRODUCTIVE.",
    "They support mangroves, fishing and coastal protection — this is why mangroves are called the",
    "protection wall of the coast.",
    ">ONE-MARK:  the largest estuary in the world is the SUNDERBANS (India).",
], accent=PURPLE, body_size=28)
footer(d)
save(img, OUT, "11-estuary-examples.png")

# ---------- 12 REVISION ----------
img, d = new_slide()
header(d, "Lesson 4  —  Quick Revision", "Desert, grassland, aquatic, estuary", badge="Revision", color=TEAL)
pts = [
    ("Desert", "Rainfall < 25 cm, extreme day/night heat, xerophytes (cactus), nocturnal animals, poor sandy soil, low biodiversity.", ORANGE),
    ("Desert examples", "Thar (India) • Sahara (Africa).", RED),
    ("Grassland", "Rainfall 25–75 cm, fertile soil, grazing + predators, fire adaptation.", GREEN),
    ("Grassland examples", "Savannah (Africa) • Prairie (N. America) • Steppes (Asia) • Pampas (S. America).", TEAL),
    ("Aquatic features", "Water = medium, light falls with depth, low oxygen, stable temperature, high biodiversity.", BLUE_D),
    ("Aquatic types", "Freshwater (no salt) • Marine (high salt, ~70% of Earth) • Brackish (moderate, very productive).", PURPLE),
    ("Freshwater", "LENTIC = still (pond, lake)   •   LOTIC = running (river, stream).", GREEN_D),
    ("Water zones", "Neuston → Plankton → Nekton → Periphyton → Benthos.", (0, 110, 170)),
    ("Estuary", "Semi-enclosed coastal mix of river + sea water = brackish. Sundarbans = world's largest.", ORANGE),
]
y = 184
for t, b, c in pts:
    d.rounded_rectangle([80, y, 430, y + 58], 12, fill=c)
    d.text((96, y + 13), t, font=font(25, True), fill=WHITE)
    d.text((450, y + 12), b, font=font(24), fill=INK)
    y += 73
footer(d); guard("12", y)
save(img, OUT, "12-revision.png")

# ---------- 13 / 14 PRACTICE ----------
qs1 = [
    ("What is the annual rainfall of a desert ecosystem?", "Less than 25 cm per year."),
    ("What are xerophytes?", "Desert plants such as cactus that store water in their tissues."),
    ("Why are most desert animals nocturnal?", "To avoid extreme daytime heat and to conserve water."),
    ("Name the grassland of Asia and of South America.", "Steppes (Asia) and Pampas (South America)."),
    ("Why does photosynthesis occur only near the surface of water?", "Because sunlight penetration decreases with depth."),
]
qs2 = [
    ("Name the two types of freshwater ecosystem.", "Lentic (still water) and lotic (running water)."),
    ("Which ecosystem covers about 70% of the Earth's surface?", "The marine ecosystem."),
    ("What is the salinity of a brackish water ecosystem?", "Moderate — it is a mixture of freshwater and seawater."),
    ("Which group of organisms lives at the bottom of a water body?", "Benthos."),
    ("Which organisms drift in the upper water and act as the main producers?", "Plankton, especially phytoplankton."),
    ("Define an estuary.", "A semi-enclosed coastal area where freshwater from rivers mixes with saltwater from the sea, forming brackish water."),
    ("Which is the largest estuary in the world?", "The Sundarbans, in West Bengal (India)."),
]
qs1 = qs1[:5]
for idx, qs, start, nxt in [(1, qs1, 1, "Q6 to Q12 on the next slide"),
                            (2, qs2, 6, "NEXT LESSON: Natural Resources — energy, water, land and soil of India!")]:
    img, d = new_slide()
    header(d, f"Practice Questions  ({start}-{start+len(qs)-1})",
           "Pause the video, answer out loud, then check your answer", badge="Practice", color=BLUE_D)
    y = 190
    for i, (q, a) in enumerate(qs):
        n = start + i
        d.ellipse([80, y, 138, y + 58], fill=BLUE_D)
        d.text((101, y + 12), str(n), font=font(30, True), fill=WHITE)
        d.text((156, y + 2), "Q:  " + q, font=font(28, True), fill=INK)
        d.text((156, y + 44), "A:  " + a, font=font(25), fill=(46, 110, 50))
        y += 104 if len(qs) == 6 else 88
    strip(d, 80, 828, 1560, nxt, fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=28)
    footer(d)
    save(img, OUT, f"1{2+idx}-practice-{idx}.png")

print("ISSUES:", issues if issues else "none")
print("DONE", len(os.listdir(OUT)), "slides")
