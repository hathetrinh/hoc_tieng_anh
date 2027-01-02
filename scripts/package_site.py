"""Create a fresh, allowlisted Pages artifact under dist/daylish."""
from pathlib import Path
import os
import re
import shutil
import tempfile
from web_report import render
from build_lessons import build
from build_tutor_demo import build as build_tutor

build()

root = Path(__file__).resolve().parents[1]
dest = root / 'dist/daylish'
dest.parent.mkdir(exist_ok=True)
files = ['index.html', 'self-study.html', 'style.css', 'trail.svg', 'favicon.svg', 'app.js', 'scenes.js',
         'challenges.js', 'src/merge.js', 'src/progress.js', 'src/lesson-data.js']
files.extend(['assets/placement.js', 'src/placement.js', 'assets/lessons-week.js', 'src/starter-week.js', 'src/spaced-review.js'])
files.extend(['src/sync.js', 'src/account-config.js', 'src/account.js'])
# Only needed once accounts are configured. tests/account.cjs checks that.
if (root / 'assets/vendor/supabase.js').exists():
    files.append('assets/vendor/supabase.js')
files.extend(['src/time-machine.js', 'src/adventure.js'])
files.extend(f'audio/story-{key}-{i}.mp3' for key in ('key', 'lunch') for i in range(5))
files.extend(['src/teacher.js', 'src/today.js', 'src/assessment.js', 'src/meet.js'])
files.extend(f'audio/meet-{turn}-{field}.mp3'
             for turn in ('welcome', 'partner') for field in ('cue', 'sample', 'followUp'))
for voice, count in [('kok', 80), ('vi', 28)]:
    files.extend(f'audio/{voice}-{i}.mp3' for i in range(count))
files.extend(f'audio/vie-{i}.mp3' for i in (0, 1, 3, 17, 22, 25, 26))
files.extend(f'audio/{part}/{x.name}' for part in ('words', 'lines') for x in sorted((root / 'audio' / part).glob('us-*.mp3')))
files.extend(f'audio/toeic/{x.name}' for x in sorted((root / 'audio/toeic').glob('*.mp3')))
files.extend(f'dictionary/{x.name}' for x in sorted((root / 'dictionary').iterdir()))
with tempfile.TemporaryDirectory(dir=dest.parent) as folder:
    site = Path(folder) / 'site'
    size = 0
    for name in files:
        target = site / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(root / name, target)
        size += target.stat().st_size
    report = site / 'bao-cao.html'
    report.write_text(render(), encoding='utf-8')
    size += report.stat().st_size
    index = site / "index.html"
    footer = '<footer class="wrap" style="padding-block:20px"><a href="bao-cao.html" style="color:#006c58">Về dự án Daylish →</a></footer>'
    index.write_text(index.read_text().replace('<dialog>', footer + '\n  <dialog>', 1))
    size += len(footer.encode()) + 3
    revision = os.environ.get("GITHUB_SHA")
    if revision:
        if not re.fullmatch("[a-f0-9]{40}", revision):
            raise ValueError("Mã commit không hợp lệ")
        marker = f'<meta name="daylish-revision" content="{revision}" />'
        index.write_text(index.read_text().replace("<title>", marker + "\n  <title>", 1))
        size += len(marker) + 3
    # The self-study page with its AI tutor. The model comes from a GitHub release, so local builds skip it.
    if os.environ.get('NANO_MODEL'):
        page = build_tutor(v8=True, voice=True, nano=os.environ['NANO_MODEL'], compat=os.environ.get('NANO_COMPAT'),
                           speech=os.environ.get('SPEECH_MODEL'), dictation=os.environ.get('DICTATION_MODEL'))
        size -= (site / 'self-study.html').stat().st_size
        parts = [x for x in ('nano', 'speako', 'dictation') if (page.parent / x).exists()]
        for part in parts:
            shutil.copytree(page.parent / part, site / part, copy_function=os.link)
        script = '<script src="nano/course.js"></script>\n  '
        anchor = '<script src="app.js">'
        index.write_text(index.read_text().replace(anchor, script + anchor, 1))
        size += len(script.encode())
        added = [site / 'self-study.html', site / 'self-study-sw.js']
        for target in added:
            shutil.copyfile(page.parent / target.name, target)
        added += [x for part in parts for x in (site / part).rglob('*') if x.is_file()]
        size += sum(x.stat().st_size for x in added)
    if size > 1_000_000_000:
        raise ValueError('Gói vượt 1 GB')
    if dest.exists():
        shutil.rmtree(dest)
    site.rename(dest)
    print(f'{len(files) + 1} files, {size} bytes: {dest}')
