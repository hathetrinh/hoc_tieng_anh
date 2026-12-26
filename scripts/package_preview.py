"""Build a separate offline preview without private data or teacher materials."""
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
subprocess.run([sys.executable, root / 'scripts/package_site.py'], check=True)
dest = root / 'dist/preview'
with TemporaryDirectory(dir=dest.parent) as folder:
    site = Path(folder) / 'preview'
    shutil.copytree(root / 'dist/daylish', site)
    (site / 'index.html').unlink()
    (site / 'bao-cao.html').unlink()
    for name in ['preview.html', 'src/pathways.js', 'src/pathways.css',
                 'assets/lessons/pathways.js']:
        shutil.copyfile(root / name, site / name)
    if dest.exists():
        shutil.rmtree(dest)
    site.rename(dest)
print(shutil.make_archive(str(dest), 'zip', dest))
