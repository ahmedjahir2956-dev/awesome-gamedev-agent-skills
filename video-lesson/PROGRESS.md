# Environmental Studies — One Shot Video Series (production status)

Source: `environment so _compressed.pdf` (83 scanned pages, Heena Classes / Apni Didi).
All content was extracted with RapidOCR (`ocr-all.txt`) and diagram/table pages were
verified visually against `pages/page-0XX.png`.

## Pipeline (all scripts live in `video-lesson/`)

| File | Role |
|---|---|
| `make_slides.py` | 1920x1080 slide toolkit (header, card, num_row, exam_tip, strip, def_box, arrow, node). Layout rules: content must stop at `SAFE_BOTTOM = 848`, and the bottom-right corner (x>1690, y>858) is reserved for the teacher picture-in-picture. |
| `lessonN_slides.py` | Renders that lesson's slides into `slides/lessonN/`. |
| `lessonN-script.txt` | Narration, one `CLIP nn \| slides: ...` paragraph per clip, each ≤1500 characters (speech API limit). |
| `build_video.py` | Reads script + audio + slides, runs `silencedetect` to snap captions and slide changes to the teacher's real pauses, writes `build/lessonN.ass`, per-segment ASS files, and `build/lessonN-run.sh`. |
| `build/lessonN-run.sh` | Encodes one segment per slide (bounded memory — a single 14-minute filtergraph gets OOM-killed in this 3 GB sandbox), then concatenates the segments losslessly with the audio track. |
| `make_srt.py` | Exports a plain `.srt` sidecar for YouTube from `build/lessonN-timing.json`. |
| `verify.py` | Checks final duration, streams, and samples one frame per slide for avatar + subtitle presence. |

Voice used: `voice-00` (en-IN, feminine, educational). Avatar: `assets/teacher-avatar.png`.

## Lesson plan (follows PDF order, nothing skipped)

| # | PDF pages | Topics | Script | Slides | Audio | Video |
|---|---|---|---|---|---|---|
| 1 | 1–14 | Environment, importance, components, types, environmental studies, human–environment relationship, sustainability, 3 pillars, SDGs, revision, 12 practice Qs | done | 14 done | 10 clips done | **DONE 14:06** |
| 2 | 15–25 | Ecosystem (Tansley 1935), characteristics, size, biosphere, components, producers/consumers/decomposers, food chain + 3 types, trophic levels, revision, practice | done | 17 done | ⏳ needs 10 clips | pending |
| 3 | 26–34 | Ecological pyramids (numbers/biomass/energy, 10% law), succession (Ragnar Hult 1885, primary vs secondary), types of ecosystem, forest ecosystem, 7 forest types, revision, practice | done | 16 done | ⏳ needs 12 clips | pending |
| 4 | 35–42 | Desert, grassland, aquatic (features, types, lentic/lotic, 5 water zones), estuary formation + examples, revision, practice | done | 14 done | ⏳ needs 11 clips | pending |
| 5 | 43–52 | Resources, renewable vs non-renewable, water resources + conservation, land resources/management, soil types of India, forest significance, deforestation, forest conservation | OCR read | ⏳ | ⏳ | pending |
| 6 | 51–64 | Biodiversity (W.G. Rosen 1985), 3 levels, in-situ vs ex-situ, biosphere reserve, energy classification + non-conventional types | OCR read | ⏳ | ⏳ | pending |
| 7 | 57–72 | Pollution, pollutant types, primary vs secondary, causes, air/water/soil/noise/nuclear/thermal, point vs non-point, Bhopal 1984 | OCR read | ⏳ | ⏳ | pending |
| 8 | 73–83 | Waste + 5R, hazardous waste, greenhouse effect, global warming, ozone depletion, acid rain, Indian environmental laws, natural disasters, attitudes & ethics, final revision + full practice set | OCR read | ⏳ | ⏳ | pending |

## NEXT TURN — do this

1. Generate speech (limit is 10 clips per turn, so Lesson 2's 10 clips first):
   `generate_speech`, voice_id `voice-00`, language `en-IN`, files `audio/lesson2/clip-01.mp3` …
   `clip-10.mp3`, text taken verbatim from the `CLIP nn` paragraphs of `lesson2-script.txt`.
2. Then: `python3 build_video.py 2 --dry` → `bash build/lesson2-run.sh` → `python3 verify.py 2`
   → `python3 make_srt.py 2`.
3. Lessons 3 (12 clips) and 4 (11 clips) audio in the following turns, same three commands.
4. Then write `lesson5-script.txt` … `lesson8-script.txt` (pages 43–83, same format), slides, audio, build.

Cut phrases in `build_video.py → LESSONS[n]["map"]` must appear verbatim in the script;
`build_video.py` aborts with "cut phrase not found" if they drift.

## Output spec (matches the request)

16:9 landscape, 1920×1080, 25 fps, H.264 High + AAC 48 kHz stereo, `+faststart`.
Burned-in English subtitles (also shipped as `.srt`), persistent teacher avatar, animated
progress bar, no music or sound effects. Lesson 1 = 14 min 06 s, 55 MB.
