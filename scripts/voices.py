import sys
from build_lessons import course_data
import soundfile as sf
from pathlib import Path

_, cards = course_data()
lines = [c['en'] for c in cards] + [c['cue'] for c in cards]
model = sys.argv[1]
if model not in ("vie","vi","kok"):
    raise SystemExit("Choose kok, vie or vi")
Path("audio").mkdir(exist_ok=True)
if model == "vi":
    lines = [c['vi'] for c in cards]
if model != "kok":
    from vieneu import Vieneu
    engine = Vieneu()
else:
    from kokoro import KPipeline
    engine = KPipeline(lang_code="a",repo_id="hexgrad/Kokoro-82M")
for i, line in enumerate(lines):
    if model=="vie" and i not in (0,1,3,17,22,25,26): continue
    dest = Path(f"audio/{model}-{i}.mp3")
    if dest.exists():
        continue
    if model != "kok":
        data = engine.infer(text=line,voice="Mai Anh")
    else:
        data = next(iter(engine(line,voice="af_heart" if i<28 else "am_michael", speed=.94))).audio.numpy()
    rate = engine.sample_rate if model!="kok" else 24000
    sf.write(dest,data,rate)
    print(i,line,len(data)/rate,flush=True)
