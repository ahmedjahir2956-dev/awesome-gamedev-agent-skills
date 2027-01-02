#!/usr/bin/env python3
"""Export plain .srt subtitles (for YouTube upload) from the timing json."""
import json, os, sys, re

HERE = os.path.dirname(os.path.abspath(__file__))
n = int(sys.argv[1])
data = json.load(open(os.path.join(HERE, "build", f"lesson{n}-timing.json")))


def ts(t):
    h = int(t // 3600); m = int((t % 3600) // 60); s = t % 60
    return f"{h:02d}:{m:02d}:{s:06.3f}".replace(".", ",")


def wrap(text, maxw=42):
    out, cur = [], ""
    for w in text.split():
        if len(cur) + len(w) + 1 <= maxw:
            cur = (cur + " " + w).strip()
        else:
            out.append(cur); cur = w
    if cur:
        out.append(cur)
    return out[:3]


lines = []
for i, (a, b, cue) in enumerate(data["cues"], 1):
    txt = " ".join(cue)
    body = "\n".join(w for w in wrap(txt))
    lines.append(f"{i}\n{ts(a)} --> {ts(b)}\n{body}\n")
out = os.path.join(HERE, "output", f"lesson{n}-subtitles.srt")
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, "w", encoding="utf-8").write("\n".join(lines))
print("wrote", out, len(data["cues"]), "cues")
