#!/usr/bin/env python3
"""Render all Lesson 1 slides (auto-fitting cards)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_slides import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "slides", "lesson1")
issues = []

def guard(name, bottom):
    if bottom > SAFE_BOTTOM:
        issues.append(f"{name}: bottom {int(bottom)} > {SAFE_BOTTOM}")

# ---------- 01 TITLE ----------
img, d = new_slide()
d.rectangle([0, 0, W, H], fill=GREEN_D)
for i in range(H):
    t = i / H
    d.line([(0, i), (W, i)], fill=(int(18 + 16 * t), int(74 + 32 * t), int(26 + 22 * t)))
d.rounded_rectangle([130, 150, 570, 226], 38, fill=YELLOW)
d.text((163, 168), "LESSON  •  1", font=font(40, True), fill=(20, 70, 25))
d.text((126, 300), "ENVIRONMENTAL", font=font(94, True), fill=WHITE)
d.text((126, 404), "STUDIES", font=font(94, True), fill=WHITE)
d.text((126, 530), "One Shot Series", font=font(52, True), fill=YELLOW)
d.line([(126, 606), (1180, 606)], fill=(255, 255, 255, 120), width=3)
d.text((126, 636), "Environment  •  Components & Types  •  Environmental Studies", font=font(34), fill=(222, 242, 222))
d.text((126, 692), "Human–Environment Relationship  •  Sustainability  •  SDGs", font=font(34), fill=(222, 242, 222))
d.rounded_rectangle([126, 770, 940, 850], 20, outline=WHITE, width=3)
d.text((160, 792), "Beginner friendly  •  Exam focused", font=font(34, True), fill=WHITE)
d.text((126, 900), "Heena Classes  •  Apni Didi", font=font(30), fill=(190, 225, 190))
save(img, OUT, "01-title.png")

# ---------- 02 WHAT IS ENVIRONMENT ----------
img, d = new_slide()
header(d, "What is the Environment?", "The most basic question of this course", badge="Basics")
y = def_box(d, 70, 188, W - 140, "DEFINITION",
            "The environment is everything that is around us. It includes soil, water, animals and plants.")
cw = (W - 170) // 2
b1 = card(d, 70, y + 30, cw, None, "In Simple Words", [
    "It is the SUM TOTAL of living and",
    "non-living components and their",
    "EFFECTS which influence human life.",
    "Around us = nature + people + things",
], accent=BLUE_D, body_size=28)
b2 = card(d, 100 + cw, y + 30, cw, None, "Think of Your Own House", [
    "The air you breathe, the water you",
    "drink, the soil that grows your food,",
    "the plants, the insects, the sunlight —",
    "all of it is your environment.",
], accent=TEAL, body_size=28)
b = max(b1, b2)
exam_tip(d, "Environment = Biotic (living) + Abiotic (non-living) components AND their interaction. This exact line is asked almost every year.", y=b + 30)
footer(d); guard("02", b + 160)
save(img, OUT, "02-what-is-environment.png")
print("02 bottom", b)

# ---------- 03 BIOTIC / ABIOTIC ----------
img, d = new_slide()
header(d, "Biotic and Abiotic Elements", "The two halves of every environment", badge="Key Terms")
cw = (W - 170) // 2
b1 = card(d, 70, 188, cw, None, "BIOTIC  =  LIVING", [
    "All the LIVING things around us.",
    "Examples:  birds, plants, forests,",
    "humans, insects, bacteria, fungi",
    "They show life processes — growth,",
    "reproduction and respiration.",
], accent=GREEN, body_size=29)
b2 = card(d, 100 + cw, 188, cw, None, "ABIOTIC  =  NON-LIVING", [
    "All the NON-LIVING things around us.",
    "Examples:  water, land / soil, sunlight,",
    "air, temperature, minerals",
    "They have no life, but they strongly",
    "control living things.",
], accent=BLUE_D, body_size=29)
b = max(b1, b2)
strip(d, 70, place(b, 700), W - 140, "MEMORY TRICK:   BIO = life.    The prefix a- means NOT   →   a-biotic = not living.",
      fill=GREEN_L, outline=GREEN_D, tc=GREEN_D)
d.text((76, place(b, 700) + 128), "Both groups interact continuously: fish (biotic) need water (abiotic); plants (biotic) need sunlight (abiotic).",
       font=font(28), fill=GRAY)
footer(d); guard("03", b + 170)
save(img, OUT, "03-biotic-abiotic.png")
print("03 bottom", b)

# ---------- 04 IMPORTANCE ----------
img, d = new_slide()
header(d, "Importance of Environment", "Five points — learn all five in order", badge="5 Points")
items = [
    ("Life Support System", "Provides air, water, food and shelter — without which life cannot exist. Can you live without air? No.", GREEN),
    ("Source of Natural Resources", "Renewable (forests, water, sunlight) and non-renewable (minerals, fossil fuels) for our needs and economic development.", BLUE_D),
    ("Maintains Ecological Balance", "Regulates food chains, nutrient cycles and energy flow — keeping ecosystems balanced and stable.", TEAL),
    ("Regulates Climate", "Controls temperature, rainfall and seasons, creating conditions suitable for life on Earth.", PURPLE),
    ("Supports Biodiversity", "Provides habitat for diverse plants, animals and microorganisms — ensuring species diversity.", ORANGE),
]
y = 186
for i, (t, b, c) in enumerate(items, 1):
    y = num_row(d, 80, y, W - 160, i, t, b, c, body_size=27, title_size=31) + 20
exam_tip(d, "One-line answer: the environment is the foundation of LIFE, DEVELOPMENT and SUSTAINABILITY.",
         y=min(y + 10, 786), keep_avatar=True)
footer(d); guard("04", y)
save(img, OUT, "04-importance.png")
print("04 bottom", y)

# ---------- 05 COMPONENTS ----------
img, d = new_slide()
header(d, "Components of Environment", "Features and examples in detail", badge="Compare")
cw = (W - 170) // 2
b1 = card(d, 70, 188, cw, None, "Biotic Components", [
    "All LIVING organisms present in the environment.",
    "Features",
    "•  Alive — show growth, reproduction, respiration",
    "•  Interdependent — depend on each other",
    "•  Play roles: producers, consumers, decomposers",
    "Examples: plants, animals, humans, bacteria, fungi",
], accent=GREEN, body_size=28, bullet=False)
b2 = card(d, 100 + cw, 188, cw, None, "Abiotic Components", [
    "Non-living PHYSICAL and CHEMICAL elements.",
    "Features",
    "•  Do not have life",
    "•  Influence living organisms",
    "•  Include natural resources essential for survival",
    "Examples: air, water, soil, sunlight, temperature",
], accent=BLUE_D, body_size=28, bullet=False)
b = max(b1, b2)
strip(d, 70, place(b, 700), W - 140, "Biotic = living        Abiotic = non-living        Environment = Biotic + Abiotic + Interaction",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0))
footer(d); guard("05", b + 140)
save(img, OUT, "05-components.png")
print("05 bottom", b)

# ---------- 06 TYPES ----------
img, d = new_slide()
header(d, "Types of Environment", "Classified by origin and human involvement", badge="3 Types")
cw = (W - 200) // 3
cols = [
    ("1. Natural", "Created by NATURE, without any human interference.",
     ["•  Exists naturally", "•  Maintains ecological balance", "•  Supports life processes"],
     "Examples:  forest, river, mountain", GREEN),
    ("2. Human-made", "Created ENTIRELY by humans for their needs and comfort.",
     ["•  Artificial in nature", "•  Developed using technology", "•  Focuses on human convenience"],
     "Examples:  buildings, roads, bridges", BLUE_D),
    ("3. Human-modified", "A NATURAL environment that has been altered or changed by humans.",
     ["•  Natural + human effort", "•  Modified for economic activity", "•  Impacts natural balance"],
     "Examples:  agricultural land, dams", ORANGE),
]
bots = []
for i, (t, lead, feats, ex, c) in enumerate(cols):
    bots.append(card(d, 70 + i * (cw + 65), 188, cw, None, t, [lead, ""] + feats + ["", ex], accent=c, body_size=27))
b = max(bots)
strip(d, 70, place(b, 700), W - 140,
      "TRICK:  Natural → nature made it   •   Human-made → humans made it   •   Human-modified → nature made it, humans changed it",
      fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=27)
footer(d); guard("06", b + 130)
save(img, OUT, "06-types.png")
print("06 bottom", b)

# ---------- 07 ENVIRONMENTAL STUDIES ----------
img, d = new_slide()
header(d, "What is Environmental Studies?", "And why do we need it", badge="Important")
b1 = card(d, 70, 186, W - 140, None, "Definition", [
    "A branch of study which deals with the environment — all about the PROTECTION and",
    "CONSERVATION of the environment. It includes biological, economic, social, cultural,",
    "political and legal aspects. At present we have created a large number of environmental issues.",
], accent=GREEN_D, body_size=27, bullet=False)
b2 = card(d, 70, b1 + 26, W - 140, None, "Why is Environmental Studies Important?   (5 reasons)", [
    "1.  Gives information about changes in the environment   —   e.g. global warming",
    "2.  Helps achieve SUSTAINABLE DEVELOPMENT — resources used for present needs without harming",
    "     future generations   —   e.g. renewable energy like solar power",
    "3.  EDUCATES people about the environment — spreads awareness   —   e.g. Swachh Bharat Abhiyan",
    "4.  Improves QUALITY OF LIFE — a clean environment means good health   —   e.g. clean air reduces",
    "     diseases like asthma",
    "5.  Protects BIODIVERSITY — conserving plants, animals and habitats   —   e.g. wildlife protection",
    "     in national parks",
], accent=BLUE_D, body_size=27, bullet=False)
footer(d); guard("07", b2)
save(img, OUT, "07-environmental-studies.png")
print("07 bottom", b2)

# ---------- 08 HUMAN - ENVIRONMENT ----------
img, d = new_slide()
header(d, "Human–Environment Relationship", "Three schools of thought — a guaranteed exam question", badge="Very Important")
cols = [
    ("1. Determinism", [
        ">By FRIEDRICH RATZEL",
        "Nature DECIDES everything",
        "",
        "• Climate, landforms decide life",
        "• Food, dress, job set by nature",
        "• Humans are PASSIVE, not active",
        "",
        ">Example",
        "Loose clothes in deserts, woollen in cold areas"], RED),
    ("2. Possibilism", [
        ">By PAUL VIDAL DE LA BLACHE",
        "Nature only gives CHOICES",
        "",
        "• Environment cannot control us",
        "• We use technology and skills",
        "• Humans are ACTIVE agents",
        "",
        ">Example",
        "Desert irrigation, roads through mountains"], BLUE_D),
    ("3. Environmentalism", [
        ">By GRIFFITH TAYLOR",
        "Balanced view = NEO-DETERMINISM",
        "",
        "• Nature sets LIMITS for us",
        "• Also called STOP-AND-GO view",
        "• Misuse brings problems",
        "",
        ">Example",
        "Overuse → climate change; control → growth"], GREEN),
]
cw = (W - 200) // 3
bots = []
for i, (t, lines, c) in enumerate(cols):
    bots.append(card(d, 70 + i * (cw + 65), 188, cw, None, t, lines, accent=c, body_size=26, title_size=30))
b = max(bots)
strip(d, 70, place(b, 740), W - 140,
      "SUMMARY:   Determinism = nature controls (humans passive)   •   Possibilism = nature gives choices (humans active)   •   Environmentalism = balance with limited freedom",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=27)
footer(d); guard("08", b + 150)
save(img, OUT, "08-human-environment.png")
print("08 bottom", b)

# ---------- 09 SUSTAINABILITY ----------
img, d = new_slide()
header(d, "Sustainability & Sustainable Development", "Use wisely today, save enough for tomorrow", badge="Definitions")
cw = (W - 170) // 2
b1 = card(d, 70, 186, cw, None, "Sustainability", [
    "The ability to MAINTAIN or SUPPORT a process",
    "continuously over time.",
    "Keywords: balance, conservation, equality, development"], accent=GREEN_D, body_size=26)
b2 = card(d, 100 + cw, 186, cw, None, "Sustainable Development", [
    "Meeting the needs of the PRESENT without compromising the",
    "ability of FUTURE GENERATIONS to meet their own needs.",
    "Money-box example: spend it all today → nothing for tomorrow!"], accent=BLUE_D, body_size=26)
b = max(b1, b2)
b3 = card(d, 70, b + 24, W - 140, None, "Importance of Sustainable Development  (6 points)", [
    "1.  Reduces waste generation and minimises pollution   →  keyword: waste management",
    "2.  Sustainable use of water prevents water scarcity   →  keyword: water conservation",
    "3.  Protects forests and biodiversity, keeps ecological balance  →  keyword: biodiversity protection",
    "4.  Reduces soil erosion and maintains soil fertility   →  keyword: soil conservation",
    "5.  Efficient use of resources saves them for the future   →  keyword: resource efficiency",
    "6.  Environmental protection reduces pollution and climate impact  →  keyword: environmental safety",
], accent=PURPLE, body_size=26, bullet=False)
strip(d, 70, b3 + 22, 1560, "ONE-LINE SUMMARY:  use resources wisely TODAY to ensure a better TOMORROW",
      fill=YELLOW, outline=YELLOW_D, tc=(110, 75, 0), body_size=28)
footer(d)
save(img, OUT, "09-sustainability.png")
print("09 bottom", b3)

# ---------- 10 THREE PILLARS ----------
img, d = new_slide()
header(d, "Three Pillars of Sustainability", "A sustainable future needs all three together", badge="3 Pillars")
cw = (W - 200) // 3
cols = [
    ("1. Environmental", [
        "Sustainability",
        "Managing and CONSERVING natural",
        "resources for future generations.",
        "Key idea: protect nature today to",
        "secure tomorrow.",
        "Examples: organic farming, renewable",
        "energy, afforestation, water",
        "conservation"], GREEN),
    ("2. Social", [
        "Sustainability",
        "Focuses on PEOPLE, human rights",
        "and social justice.",
        "Key idea: a society where everyone",
        "has equal rights and opportunities.",
        "Examples: employment opportunities,",
        "women empowerment, farmer",
        "training and support"], BLUE_D),
    ("3. Economic", [
        "Sustainability",
        "Conserving natural and FINANCIAL",
        "resources for long-term stability.",
        "Key idea: a strong economy today",
        "ensures a stable, prosperous future.",
        "Examples: farmers' income,",
        "entrepreneurship opportunities,",
        "sustainable businesses"], ORANGE),
]
bots = []
for i, (t, lines, c) in enumerate(cols):
    bots.append(card(d, 70 + i * (cw + 65), 188, cw, None, t, lines, accent=c, body_size=27))
b = max(bots)
strip(d, 70, place(b, 700), W - 140,
      "Environmental care   +   Social equity   +   Economic growth   =   a SUSTAINABLE future",
      fill=GREEN_L, outline=GREEN_D, tc=GREEN_D)
footer(d); guard("10", b + 140)
save(img, OUT, "10-three-pillars.png")
print("10 bottom", b)

# ---------- 11 SDGs ----------
img, d = new_slide()
header(d, "Sustainable Development Goals (SDGs)", "The United Nations promise to the world", badge="Facts")
facts = [("2015", "Started by the", "UNITED NATIONS", GREEN_D),
         ("193", "member countries", "made the promise", BLUE_D),
         ("17", "Sustainable", "DEVELOPMENT GOALS", ORANGE),
         ("2030", "Target year for", "COMPLETION", PURPLE)]
bw = (W - 230) // 4
for i, (big, l1, l2, c) in enumerate(facts):
    x = 70 + i * (bw + 50)
    d.rounded_rectangle([x, 182, x + bw, 342], 20, fill=c)
    d.text((x + 24, 200), big, font=font(60, True), fill=WHITE)
    d.text((x + 24, 276), l1, font=font(23), fill=(238, 238, 238))
    d.text((x + 24, 304), l2, font=font(25, True), fill=WHITE)
b1 = card(d, 70, 372, W - 140, None, "The 17 Goals", [
    "1 No Poverty  •  2 Zero Hunger  •  3 Good Health & Well-being  •  4 Quality Education  •  5 Gender Equality",
    "6 Clean Water & Sanitation  •  7 Affordable Clean Energy  •  8 Decent Work & Economic Growth  •  9 Industry & Innovation",
    "10 Reduced Inequalities  •  11 Sustainable Cities & Communities  •  12 Responsible Consumption & Production",
    "13 Climate Action  •  14 Life Below Water  •  15 Life on Land  •  16 Peace, Justice & Strong Institutions  •  17 Partnerships",
], accent=GREEN_D, body_size=27, bullet=False)
exam_tip(d, "Remember these numbers together: United Nations • 2015 • 193 member countries • 17 goals • complete by 2030.",
         y=b1 + 24, keep_avatar=True)
footer(d); guard("11", b1 + 120)
save(img, OUT, "11-sdgs.png")
print("11 bottom", b1)

# ---------- 12 REVISION ----------
img, d = new_slide()
header(d, "Lesson 1  —  Quick Revision", "Read this once more just before the exam", badge="Revision", color=PURPLE)
pts = [
    ("Environment", "Everything around us; sum total of living + non-living components and their effects on human life.", GREEN),
    ("Biotic / Abiotic", "Biotic = living (birds, plants, forests).   Abiotic = non-living (water, land, sunlight, air).", BLUE_D),
    ("Importance — 5", "Life support • Natural resources • Ecological balance • Regulates climate • Biodiversity.", TEAL),
    ("Components — 2", "Biotic and Abiotic, together with their interaction.", ORANGE),
    ("Types — 3", "Natural, Human-made, Human-modified.", GREEN_D),
    ("Env. Studies", "Branch of study dealing with the environment and its protection and conservation.", PURPLE),
    ("3 Approaches", "Determinism (Ratzel) • Possibilism (Vidal de la Blache) • Environmentalism (Griffith Taylor).", RED),
    ("Sustainability", "Maintaining a process over time; present needs without harming future generations.", BLUE),
    ("Pillars & SDGs", "Environmental, Social, Economic.   SDGs: UN, 2015, 193 countries, 17 goals, by 2030.", TEAL),
]
y = 184
for t, b, c in pts:
    d.rounded_rectangle([80, y, 400, y + 58], 12, fill=c)
    d.text((96, y + 13), t, font=font(26, True), fill=WHITE)
    d.text((420, y + 12), b, font=font(25), fill=INK)
    y += 73
footer(d); guard("12", y)
save(img, OUT, "12-revision.png")
print("12 bottom", y)

# ---------- 13 / 14 PRACTICE ----------
qs1 = [
    ("Define environment.", "The sum total of living and non-living components and their effects which influence human life."),
    ("What are biotic elements? Give two examples.", "Living elements — e.g. birds and plants."),
    ("What are abiotic elements? Give two examples.", "Non-living elements — e.g. water and sunlight."),
    ("Name any three importance of environment.", "Life support system, source of natural resources, ecological balance."),
    ("Difference between natural and human-made environment?", "Natural is created by nature, like a forest; human-made is created entirely by humans, like buildings."),
    ("Who introduced Determinism?", "Friedrich Ratzel — nature controls everything, humans are passive."),
]
qs2 = [
    ("Who introduced Possibilism?", "Paul Vidal de la Blache — nature only gives choices, humans are active."),
    ("Who introduced Environmentalism?", "Griffith Taylor — also called neo-determinism or stop-and-go determinism."),
    ("Define sustainable development.", "Meeting present needs without compromising the ability of future generations to meet their own needs."),
    ("Name the three pillars of sustainability.", "Environmental, Social and Economic."),
    ("How many SDGs are there, and by when?", "17 SDGs, to be completed by 2030."),
    ("Which organisation started the SDGs?", "The United Nations, in 2015, with 193 member countries."),
]
for idx, qs, start, nxt in [(1, qs1, 1, "Q7 to Q12 on the next slide"),
                            (2, qs2, 7, "NEXT LESSON: Ecosystems, Food Chains, Trophic Levels and Ecological Pyramids!")]:
    img, d = new_slide()
    header(d, f"Practice Questions  ({start}-{start+5})",
           "Pause the video, answer out loud, then check your answer", badge="Practice", color=BLUE_D)
    y = 190
    for i, (q, a) in enumerate(qs):
        n = start + i
        d.ellipse([80, y, 138, y + 58], fill=BLUE_D)
        d.text((101, y + 12), str(n), font=font(30, True), fill=WHITE)
        d.text((156, y + 2), "Q:  " + q, font=font(28, True), fill=INK)
        d.text((156, y + 44), "A:  " + a, font=font(26), fill=(46, 110, 50))
        y += 104
    strip(d, 80, 828, 1560, nxt, fill=GREEN_L, outline=GREEN_D, tc=GREEN_D, body_size=28)
    footer(d)
    save(img, OUT, f"1{2+idx}-practice-{idx}.png")

print("ISSUES:", issues if issues else "none")
print("DONE", len(os.listdir(OUT)), "slides")
