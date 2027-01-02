#!/usr/bin/env python3
"""Assemble a lesson video: slides + narration + synced subtitles + avatar PiP.

Usage: python3 build_video.py <lesson_number> [--dry]
Timing is derived from silencedetect so captions and slide changes land on the
teacher's real pauses.
"""
import os, re, sys, json, subprocess, shlex
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
import imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()

W, H, FPS = 1920, 1080, 25
XD = 0.5          # crossfade duration
TAIL = 1.2        # hold after the last word
LEAD = 0.5        # hold before the first word

# ---------------- lesson spec ----------------
LESSONS = {
    1: {
        "title": "Lesson 1 — Environment, Sustainability & SDGs",
        "script": os.path.join(HERE, "lesson1-script.txt"),
        "audio": os.path.join(HERE, "audio", "lesson1"),
        "slides": os.path.join(HERE, "slides", "lesson1"),
        "out": os.path.join(HERE, "output", "lesson1-environmental-studies.mp4"),
        # clip number -> list of (slide png, cut_after phrase or None for end of clip)
        "map": {
            1: [("01-title.png", "Sustainable Development Goals."),
                ("02-what-is-environment.png", "influence human life."),
                ("03-biotic-abiotic.png", None)],
            2: [("04-importance.png", None)],
            3: [("05-components.png", None)],
            4: [("06-types.png", None)],
            5: [("07-environmental-studies.png", None)],
            6: [("08-human-environment.png", None)],
            7: [("09-sustainability.png", None)],
            8: [("10-three-pillars.png", "economic growth."),
                ("11-sdgs.png", None)],
            9: [("12-revision.png", None)],
            10: [("13-practice-1.png", "Friedrich Ratzel."),
                 ("14-practice-2.png", None)],
        },
    },
    2: {
        "title": "Lesson 2 — Ecosystem, Food Chain & Trophic Levels",
        "script": os.path.join(HERE, "lesson2-script.txt"),
        "audio": os.path.join(HERE, "audio", "lesson2"),
        "slides": os.path.join(HERE, "slides", "lesson2"),
        "out": os.path.join(HERE, "output", "lesson2-ecosystem.mp4"),
        "map": {
            1: [("01-title.png", "nutrient cycling."), ("02-ecosystem-intro.png", None)],
            2: [("03-characteristics.png", "size of an ecosystem?"), ("04-size.png", None)],
            3: [("05-biosphere.png", None)],
            4: [("06-components.png", None)],
            5: [("07-producers.png", "living world."), ("08-consumers.png", None)],
            6: [("09-decomposers.png", "next."), ("10-food-chain-definition.png", None)],
            7: [("11-food-chain-diagram.png", "big ones."), ("12-food-chain-types.png", None)],
            8: [("13-trophic-levels.png", "similar way."), ("14-trophic-diagram.png", None)],
            9: [("15-revision.png", None)],
            10: [("16-practice-1.png", "apex predator."), ("17-practice-2.png", None)],
        },
    },
    3: {
        "title": "Lesson 3 — Ecological Pyramids & Succession",
        "script": os.path.join(HERE, "lesson3-script.txt"),
        "audio": os.path.join(HERE, "audio", "lesson3"),
        "slides": os.path.join(HERE, "slides", "lesson3"),
        "out": os.path.join(HERE, "output", "lesson3-pyramids-succession-forest.mp4"),
        "map": {
            1: [("01-title.png", "Let's understand this."), ("02-pyramid-intro.png", None)],
            2: [("03-pyramid-numbers.png", None)],
            3: [("04-pyramid-biomass.png", None)],
            4: [("05-pyramid-energy.png", None)],
            5: [("06-succession.png", "RAGNAR HULT in 1885."), ("07-succession-diagram.png", None)],
            6: [("08-primary-secondary.png", None)],
            7: [("09-types-of-ecosystem.png", "one by one."), ("10-forest-ecosystem.png", None)],
            8: [("11-forest-features.png", None)],
            9: [("12-forest-types-1.png", None)],
            10: [("13-forest-types-2.png", None)],
            11: [("14-revision.png", None)],
            12: [("15-practice-1.png", "Ragnar Hult, in 1885."), ("16-practice-2.png", None)],
        },
    },
    4: {
        "title": "Lesson 4 — Desert, Grassland, Aquatic Ecosystems & Estuary",
        "script": os.path.join(HERE, "lesson4-script.txt"),
        "audio": os.path.join(HERE, "audio", "lesson4"),
        "slides": os.path.join(HERE, "slides", "lesson4"),
        "out": os.path.join(HERE, "output", "lesson4-desert-grassland-aquatic.mp4"),
        "map": {
            1: [("01-title.png", "shortage of water."), ("02-desert-ecosystem.png", None)],
            2: [("03-desert-features.png", None)],
            3: [("04-grassland.png", None)],
            4: [("05-aquatic-ecosystem.png", "maintain ecological balance."),
                ("06-aquatic-features.png", None)],
            5: [("07-aquatic-types.png", None)],
            6: [("08-freshwater-lentic-lotic.png", None)],
            7: [("09-aquatic-zones.png", None)],
            8: [("10-estuary.png", None)],
            9: [("11-estuary-examples.png", None)],
            10: [("12-revision.png", "world's largest estuary."), ("13-practice-1.png", None)],
            11: [("14-practice-2.png", None)],
        },
    },
}

ABBR_SET = {"eg", "ie", "etc", "vs", "dr", "mr", "mrs", "ms", "shri", "st", "approx", "viz", "cf", "fig", "no"}


def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    return p.returncode, p.stdout, p.stderr


def probe_dur(path):
    _, out, err = run([FF, "-hide_banner", "-i", path])
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", err)
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else 0.0


def silences(path, noise="-35dB", d=0.25):
    """Return speech intervals [(start, end), ...]."""
    dur = probe_dur(path)
    _, _, err = run([FF, "-hide_banner", "-af", f"silencedetect=noise={noise}:d={d}", "-f", "null", path])
    starts = [float(x) for x in re.findall(r"silence_start:\s*([\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end:\s*([\d.]+)", err)]
    sil = list(zip(starts, ends))
    segs, cur = [], 0.0
    for s, e in sil:
        if s - cur > 0.12:
            segs.append((cur, s))
        cur = max(cur, e)
    if dur - cur > 0.12:
        segs.append((cur, dur))
    return segs, dur


def split_sentences(text):
    text = re.sub(r"\s+", " ", text).strip()
    out, cur, i, n = [], "", 0, len(text)
    while i < n:
        cur += text[i]
        if text[i] in ".!?;":
            j = i + 1
            while j < n and text[j] in '"\u201d)':
                cur += text[j]; j += 1
            m = re.findall(r"[A-Za-z.]+$", cur.strip())
            w = m[0] if m else ""
            if not (w.lower().rstrip(".") in ABBR_SET or (len(w) <= 2 and w.isalpha() and w[0].isupper())):
                k = j
                while k < n and text[k] == " ":
                    k += 1
                if k < n and (text[k].isupper() or text[k].isdigit() or text[k] in '("\u201c'):
                    out.append(cur.strip()); cur = ""; i = k - 1
        i += 1
    if cur.strip():
        out.append(cur.strip())
    return out


def map_to_timeline(items, segs, dur):
    """items = list of char-counts. Returns list of (start, end) in seconds,
    distributing total text over detected speech intervals."""
    total_c = sum(items) or 1
    speech = sum(e - s for s, e in segs) or dur
    bounds, acc = [], 0.0
    for c in items:
        a, b = acc, acc + c / total_c * speech
        bounds.append((a, b))
        acc = b
    out = []
    for a, b in bounds:
        def pos(t):
            run_ = 0.0
            for s, e in segs:
                L = e - s
                if run_ + L >= t:
                    return s + (t - run_)
                run_ += L
            return segs[-1][1] if segs else dur
        out.append((pos(a), pos(b)))
    return out


def parse_script(path):
    raw = open(path, encoding="utf-8").read()
    clips = {}
    for m in re.finditer(r"CLIP\s+(\d+)\s*\|.*?\n(.*?)(?=\n\s*\n|\Z)", raw, re.S):
        clips[int(m.group(1))] = re.sub(r"\s+", " ", m.group(2)).strip()
    return clips


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def ass_time(t):
    t = max(0.0, t)
    h = int(t // 3600); m = int((t % 3600) // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def build(n, dry=False):
    L = LESSONS[n]
    script = parse_script(L["script"])
    slides, cues = [], []          # global timeline
    t0 = LEAD
    for cid in sorted(L["map"]):
        audio = os.path.join(L["audio"], f"clip-{cid:02d}.mp3")
        if not os.path.exists(audio):
            raise SystemExit(f"MISSING AUDIO: {audio}")
        text = script[cid]
        segs, dur = silences(audio)
        # split clip text per slide using cut_after phrases
        rest, chunks = text, []
        for i, (png, cut) in enumerate(L["map"][cid]):
            if cut is None or i == len(L["map"][cid]) - 1:
                chunks.append((png, rest)); rest = ""
            else:
                idx = rest.find(cut)
                if idx < 0:
                    raise SystemExit(f"clip {cid}: cut phrase not found: {cut!r}")
                end = idx + len(cut)
                chunks.append((png, rest[:end].strip()))
                rest = rest[end:].strip()
        if rest:
            raise SystemExit(f"clip {cid}: leftover text {rest[:60]!r}")
        # sentence-level timings across the whole clip
        sents = [x for _, ch in chunks for x in split_sentences(ch)]
        bounds = [len(x) for x in sents]
        times = [(a + t0, b + t0) for a, b in map_to_timeline(bounds, segs, dur)]
        # group sentences back per slide
        k = 0
        for png, ch in chunks:
            ss = split_sentences(ch)
            seg = times[k:k + len(ss)]
            k += len(ss)
            slides.append({"png": png, "start": seg[0][0], "end": seg[-1][1],
                           "clip": cid, "sents": list(zip(ss, seg))})
        t0 += dur
    # slide durations (boundary = start of next slide)
    for i, s in enumerate(slides):
        nxt = slides[i + 1]["start"] if i + 1 < len(slides) else t0 + TAIL
        s["dur"] = nxt - s["start"]
    slides[0]["dur"] += LEAD          # keep the concat timeline aligned with the audio
    total = t0 + TAIL

    # ---- caption cues: split long sentences, then pack to <= 96 chars ----
    frags = []
    for sl in slides:
        for sent, (a, b) in sl["sents"]:
            cps = (b - a) / max(1, len(sent))
            for lo, hi, txt in split_phrase(sent, 88):
                frags.append((a + lo * cps, a + hi * cps, txt))
    buf, bstart = [], None
    for a, b, txt in frags:
        if bstart is None:
            bstart = a
        if buf and sum(len(x) for x in buf) + len(txt) > 96:
            cues.append((bstart, prev_end, buf)); buf, bstart = [], a
        buf.append(txt); prev_end = b
    if buf:
        cues.append((bstart, prev_end, buf))
    # fix cue ends (use start of the next cue, capped)
    for i, (a, b, lines) in enumerate(cues):
        b = max(b, a + 0.9)
        if i + 1 < len(cues):
            b = min(b, cues[i + 1][0] + 0.15)
        cues[i] = (a, b, lines)

    print(f"lesson {n}: {len(slides)} slides, {len(cues)} captions, total {total:.1f}s ({total/60:.1f} min)")
    for s in slides:
        print(f"   {s['png']:34s} {s['start']:7.1f} -> {s['start']+s['dur']:7.1f}  ({s['dur']:5.1f}s)")

    # ---- ass subtitle file ----
    ass = ["""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,DejaVu Sans,44,&H00FFFFFF,&H00FFFFFF,&H00102A12,&H96000000,-1,0,0,0,100,100,0.4,0,1,3,1.2,2,80,80,44,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"""]
    for a, b, lines in cues:
        txt = "\\N".join(esc(x) for x in wrap_cue(lines))
        ass.append(f"Dialogue: 0,{ass_time(a)},{ass_time(b)},Cap,,0,0,0,,{txt}")
    os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
    assp = os.path.join(HERE, "build", f"lesson{n}.ass")
    open(assp, "w", encoding="utf-8").write("\n".join(ass) + "\n")

    bar = os.path.join(HERE, "build", "bar.png")
    Image.new("RGBA", (W, 10), (245, 190, 0, 255)).save(bar)
    # ---- pip avatar with alpha circle ----
    pip = make_pip(os.path.join(HERE, "assets", "teacher-avatar.png"),
                   os.path.join(HERE, "build", "pip.png"), size=236)

    # ---- per-slide segments (bounded memory) + lossless concat ----
    segdir = os.path.join(HERE, "build", f"lesson{n}-seg")
    os.makedirs(segdir, exist_ok=True)
    ass_all = "\n".join(ass) + "\n"
    segs = []
    for i, sl in enumerate(slides):
        st = sl["start"]
        cues_i = [(max(0.0, c[0] - st), max(0.4, min(sl["dur"], c[1] - st)), c[2])
                  for c in cues if st - 0.001 <= c[0] < st + sl["dur"] - 0.001]
        fp = os.path.join(segdir, f"s{i:02d}.ass")
        rows = []
        for x, y, z in cues_i:
            body = "\\N".join(esc(w) for w in wrap_cue(z))
            rows.append(f"Dialogue: 0,{ass_time(x)},{ass_time(y)},Cap,,0,0,0,,{body}")
        head = ass_all[:ass_all.index("[Events]")]
        txt = head + "[Events]\nFormat: Layer, Start, End, Style, Name, " \
                    "MarginL, MarginR, MarginV, Effect, Text\n" + "\n".join(rows)
        open(fp, "w", encoding="utf-8").write(txt + "\n")
        segs.append((sl, st, fp))
    ap = os.path.join(HERE, "build", f"lesson{n}-audio.m4a")
    alist = os.path.join(HERE, "build", f"lesson{n}-audio.txt")
    with open(alist, "w") as f:
        for cid in sorted(L["map"]):
            f.write(f"file '{os.path.join(L['audio'], f'clip-{cid:02d}.mp3')}'\n")
    cmd_a = [FF, "-y", "-f", "concat", "-safe", "0", "-i", alist,
             "-af", f"adelay={int(LEAD*1000)}|{int(LEAD*1000)},apad=whole_dur={total:.3f}",
             "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", ap]
    seg_files = []
    for i, (sl, st, fp) in enumerate(segs):
        out = os.path.join(segdir, f"s{i:02d}.mp4")
        seg_files.append(out)
        xexpr = f"-{W}*({(total - st):.3f}-t)/{total:.3f}"
        fc = (f"[0:v]fps={FPS},setsar=1,format=rgba[base];"
              f"[base][1:v]overlay={W-262}:{H-266}:format=auto[vava];"
              f"[vava]drawbox=x=0:y={H-10}:w=iw:h=10:color=0x222222@0.30:t=fill[vtrk];"
              f"[vtrk][2:v]overlay=x='{xexpr}':y={H-10}:format=auto[vbar];"
              f"[vbar]subtitles=filename={fp}:fontsdir=/usr/share/fonts/truetype/dejavu,format=yuv420p[vout]")
        cmd = [FF, "-y", "-loglevel", "error", "-loop", "1", "-framerate", str(FPS),
               "-t", f"{sl['dur']:.3f}", "-i", os.path.join(L["slides"], sl["png"]),
               "-i", pip, "-i", bar, "-filter_complex", fc, "-map", "[vout]",
               "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage", "-crf", "20",
               "-g", str(FPS * 4), "-r", str(FPS), "-pix_fmt", "yuv420p", "-an", out]
        open(os.path.join(HERE, "build", f"lesson{n}-seg{i:02d}.sh"), "w").write(shlex.join(cmd) + "\n")
    clist = os.path.join(segdir, "list.txt")
    open(clist, "w").write("\n".join(f"file '{p_}'" for p_ in seg_files) + "\n")
    final = [FF, "-y", "-f", "concat", "-safe", "0", "-i", clist, "-i", ap,
             "-c", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
             "-shortest", L["out"]]
    json.dump({"total": total, "slides": [{k: v for k, v in sl.items() if k != "sents"} for sl in slides],
               "cues": [[a_, b_, l] for a_, b_, l in cues]},
              open(os.path.join(HERE, "build", f"lesson{n}-timing.json"), "w"), indent=1)
    script = ["#!/bin/bash", "set -e"]
    for i in range(len(segs)):
        script.append(f"bash build/lesson{n}-seg{i:02d}.sh")
    script.append("# audio")
    script.append(shlex.join(cmd_a))
    script.append("# final")
    script.append(shlex.join(final))
    script.append(f'echo "EXIT=0"')
    os.makedirs(os.path.dirname(L["out"]), exist_ok=True)
    rp = os.path.join(HERE, "build", f"lesson{n}-run.sh")
    open(rp, "w").write("\n".join(script) + "\n")
    print("DRY: wrote", rp, f"({len(segs)} segments)")
    if dry:
        return
    return rp


def split_phrase(text, maxlen):
    """Greedy word packing: split text into char ranges of <= maxlen chars."""
    if len(text) <= maxlen:
        return [(0, len(text), text)]
    groups, cur = [], None
    for m in re.finditer(r"\S+", text):
        st, en = m.start(), m.end()
        if cur is None:
            cur = [st, en]
        elif en - cur[0] <= maxlen:
            cur[1] = en
        else:
            groups.append((cur[0], cur[1])); cur = [st, en]
    if cur:
        groups.append((cur[0], cur[1]))
    return [(x, y, text[x:y].strip()) for x, y in groups if text[x:y].strip()]


def wrap_cue(lines, maxw=58):
    """Balanced two-line caption wrap."""
    text = " ".join(" ".join(l.split()) for l in lines)
    if len(text) <= maxw:
        return [text]
    words, tot, best, bd, pos = text.split(" "), len(text), 1, 1e9, 0
    for i, w in enumerate(words[:-1]):
        pos += len(w) + 1
        if pos <= maxw * 2 - 4:
            d = abs(pos - tot / 2)
            if d < bd:
                best, bd = i + 1, d
    l2 = " ".join(words[best:])
    return [text if not l2 else " ".join(words[:best]), l2] if len(l2) <= maxw * 1.5 else \
           [" ".join(words[:best]), l2]


def make_pip(src, dst, size=236):
    av = Image.open(src).convert("RGB")
    w, h = av.size
    side = min(w, h)
    av = av.crop(((w - side) // 2, int(h * 0.03), (w - side) // 2 + side, int(h * 0.03) + side))
    S = size * 4
    av = av.resize((S, S), Image.LANCZOS)
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, S, S], fill=255)
    ring = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    rd.ellipse([0, 0, S, S], fill=(255, 255, 255, 255))
    out = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    out.paste(av, (0, 0), mask)
    od = ImageDraw.Draw(out)
    od.ellipse([10, 10, S - 10, S - 10], outline=(255, 255, 255, 255), width=22)
    od.ellipse([1, 1, S - 1, S - 1], outline=(27, 94, 32, 235), width=10)
    out = out.resize((size, size), Image.LANCZOS)
    out.save(dst)
    return dst


if __name__ == "__main__":
    n = int(sys.argv[1]); dry = "--dry" in sys.argv
    build(n, dry)
