#!/usr/bin/env python3
"""Verify a rendered lesson video against its timing json."""
import json, os, re, subprocess, sys
import imageio_ffmpeg
from PIL import Image
import numpy as np

FF = imageio_ffmpeg.get_ffmpeg_exe()
HERE = os.path.dirname(os.path.abspath(__file__))
n = int(sys.argv[1])
import importlib.util
spec = importlib.util.spec_from_file_location("bv", os.path.join(HERE, "build_video.py"))
bv = importlib.util.module_from_spec(spec); spec.loader.exec_module(bv)
L = bv.LESSONS[n]
tim = json.load(open(os.path.join(HERE, "build", f"lesson{n}-timing.json")))
exp = tim["total"]
out = L["out"]
r = subprocess.run([FF, "-i", out], capture_output=True, text=True).stderr
m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", r)
dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
streams = re.findall(r"Stream #\d+:\d+.*", r)
print(f"lesson {n}: file={os.path.getsize(out)/1e6:.1f}MB  duration={dur:.2f}s  expected={exp:.2f}s  "
      f"delta={dur-exp:+.2f}s")
for st in streams:
    print("  ", st.strip()[:120])
if abs(dur - exp) > 3:
    print("  !! DURATION MISMATCH")

# sample one frame per slide (mid) and one at each boundary -1s/+1s
os.makedirs(os.path.join(HERE, "build", "verify"), exist_ok=True)
slides = tim["slides"]
report = []
for i, sl in enumerate(slides):
    mid = sl["start"] + sl["dur"] / 2
    p = os.path.join(HERE, "build", "verify", f"l{n}-{i:02d}.jpg")
    subprocess.run([FF, "-y", "-loglevel", "error", "-ss", f"{mid:.2f}", "-i", out,
                    "-frames:v", "1", p])
    a = np.array(Image.open(p).convert("RGB"))
    # avatar ring detection: white ring pixels near bottom-right corner
    corner = a[860:1040, 1695:1865]
    bright = int((corner.min(axis=2) > 200).sum())
    # subtitle band: dark outline pixels between y 900 and 1040
    band = a[900:1045, 200:1650]
    dark = int((band.max(axis=2) < 100).sum())
    # progress bar yellow at left edge
    bar = int(a[1075, 5][0] > 200 and a[1075, 5][1] > 140)
    report.append((sl["png"], mid, bright, dark, bar))
for png, mid, bright, dark, bar in report:
    flag = "OK " if (bright > 500 and dark > 300) else "CHECK"
    print(f"  {flag} {png:34s} t={mid:7.1f}s  avatar={bright:6d}  subtitle_px={dark:6d}  bar@left={bar}")
