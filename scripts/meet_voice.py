"""Render T01 prompts locally using the same voices as the existing lessons."""
import json
from pathlib import Path
import subprocess

import soundfile as sf
from kokoro import KPipeline

lesson = json.loads(subprocess.check_output([
    'node', '-e', Path('assets/lessons/meet.js').read_text() +
    'console.log(JSON.stringify(meetLesson))'
]))
forms = json.loads(Path('assets/assessment/meet.json').read_text())['forms']
pipeline = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M', device='cpu')
for folder, rows in [('audio', lesson['practice']), ('assets/assessment', forms)]:
    for row in rows:
        for field in ('cue', 'sample', 'followUp'):
            if field not in row:
                continue
            voice = 'af_heart' if field == 'sample' else 'am_michael'
            audio = next(iter(pipeline(row[field], voice=voice, speed=.94))).audio.numpy()
            path = Path(folder) / f"meet-{row['id']}-{field}.mp3"
            sf.write(path, audio, 24000)
            print(path, round(len(audio) / 24000, 2))
