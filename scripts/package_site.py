"""Create a fresh, allowlisted Pages artifact under dist/daylish."""
from pathlib import Path
import os
import re
import shutil
import tempfile

root = Path(__file__).resolve().parents[1]
dest = root / 'dist/daylish'
dest.parent.mkdir(exist_ok=True)
files = ['index.html', 'style.css', 'trail.svg', 'app.js', 'scenes.js',
         'challenges.js', 'src/progress.js', 'assets/lessons/greetings.json']
files.extend(['src/time-machine.js', 'src/adventure.js', 'assets/lessons/adventures.js'])
files.extend(f'audio/story-{key}-{i}.mp3' for key in ('key', 'lunch') for i in range(5))
files.extend(['src/teacher.js', 'src/today.js', 'src/assessment.js', 'src/meet.js', 'assets/lessons/meet.js'])
files.extend(f'audio/meet-{turn}-{field}.mp3'
             for turn in ('welcome', 'partner') for field in ('cue', 'sample', 'followUp'))
for voice, count in [('kok', 80), ('vi', 28)]:
    files.extend(f'audio/{voice}-{i}.mp3' for i in range(count))
files.extend(f'audio/vie-{i}.mp3' for i in (0, 1, 3, 17, 22, 25, 26))
with tempfile.TemporaryDirectory(dir=dest.parent) as folder:
    site = Path(folder) / 'site'
    size = 0
    for name in files:
        target = site / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(root / name, target)
        size += target.stat().st_size
    revision = os.environ.get("GITHUB_SHA")
    if revision:
        if not re.fullmatch("[a-f0-9]{40}", revision):
            raise ValueError("Mã commit không hợp lệ")
        index = site / "index.html"
        marker = f'<meta name="daylish-revision" content="{revision}" />'
        index.write_text(index.read_text().replace("<title>", marker + "\n  <title>", 1))
        size += len(marker) + 3
    if size > 1_000_000_000:
        raise ValueError('Gói vượt 1 GB')
    if dest.exists():
        shutil.rmtree(dest)
    site.rename(dest)
    print(f'{len(files)} files, {size} bytes: {dest}')
