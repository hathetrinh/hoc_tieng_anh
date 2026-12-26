import json, subprocess
from pathlib import Path
from kokoro import KPipeline
import soundfile as sf
tts = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
missions = json.loads(subprocess.check_output(["node", "-e", Path("challenges.js").read_text().split("// UI")[0] + "\nconsole.log(JSON.stringify(missions))"]))
for i, (_, *turns) in enumerate(missions):
    for j, (prompt, reply, answers, _) in enumerate(turns):
        for side, line in enumerate([prompt, reply.replace("___", answers.split("|")[0])]):
            path = Path(f"audio/kok-{56+i*6+j*2+side}.mp3")
            if not path.exists():
                data = next(iter(tts(line, voice=["am_michael","af_heart"][side], speed=1))).audio.numpy()
                sf.write(path, data, 24000)
                print(path, flush=True)
