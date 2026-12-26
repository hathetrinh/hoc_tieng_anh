import subprocess, sys, json
import soundfile as sf
from pathlib import Path

source = Path("app.js").read_text().split("const main")[0]
lines = json.loads(subprocess.check_output(["node","-e",source + Path("scenes.js").read_text() +
    ";console.log(JSON.stringify([...lessons.flatMap(l=>[l[3],l[5]]),...cues]))"]))
model = sys.argv[1]
if model not in ("vie","vi","kok"):
    raise SystemExit("Choose kok, vie or vi")
Path("audio").mkdir(exist_ok=True)
if model == "vi":
    lines = json.loads(subprocess.check_output(["node","-e",source + ";console.log(JSON.stringify(lessons.flatMap(l=>[l[4],l[6]])))"]))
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
