"""Render the two Daylish adventures using local Kokoro voices."""
import json
from pathlib import Path
import subprocess

from kokoro import KPipeline
import soundfile as sf

source = Path("assets/lessons/adventures.js").read_text()
stories = json.loads(subprocess.check_output([
    "node", "-e", source + "\nconsole.log(JSON.stringify(adventures))"
]))
pipeline = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M", device="cpu")
for key, story in stories.items():
    lines = [story["cue"], *story["clues"], story["model"]]
    voices = [story["voices"][0], *story["voices"], "af_heart"]
    for i, (line, voice) in enumerate(zip(lines, voices, strict=True)):
        audio = next(iter(pipeline(line, voice=voice, speed=.94))).audio.numpy()
        path = Path(f"audio/story-{key}-{i}.mp3")
        sf.write(path, audio, 24000)
        print(path, round(len(audio) / 24000, 2), flush=True)
