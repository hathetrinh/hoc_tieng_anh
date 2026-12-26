"""Check T01 audio and prepare a private listening sheet outside the website."""
import array
import html
import json
import math
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def clips():
    lesson = (ROOT / 'assets/lessons/meet.js').read_text()
    practice = json.loads(subprocess.check_output([
        'node', '-e', lesson + '\nconsole.log(JSON.stringify(meetLesson.practice))'
    ]))
    forms = json.loads((ROOT / 'assets/assessment/meet.json').read_text())['forms']
    for row in practice + forms:
        folder = 'assets/assessment' if 'day' in row else 'audio'
        for field in ('cue', 'sample', 'followUp'):
            if field in row:
                yield f"{folder}/meet-{row['id']}-{field}.mp3", row[field]


def measure(path):
    data = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-xerror', '-i', str(path), '-ac', '1',
        '-ar', '24000', '-f', 'f32le', '-'
    ])
    samples = array.array('f', data)
    if sys.byteorder == 'big':
        samples.byteswap()
    peak = max(map(abs, samples), default=0)
    if not 0 < peak < math.inf:
        raise ValueError(f'{path.name} không có tín hiệu hợp lệ')
    duration = len(samples) / 24000
    rms = math.sqrt(sum(x*x for x in samples) / len(samples))
    return duration, 20 * math.log10(peak), 20 * math.log10(rms)


def main():
    cards = []
    seen = set()
    for name, text in clips():
        path = ROOT / name
        data = path.read_bytes()
        if data in seen:
            raise ValueError(f'{name} trùng bản thu trước')
        seen.add(data)
        seconds, peak, rms = measure(path)
        print(f'{name} {seconds:.2f}s peak {peak:.1f} dBFS RMS {rms:.1f} dBFS')
        cards.append(f"""
        <section>
          <h2>Lượt {len(cards)+1} · {path.stem}</h2>
          <audio controls preload="none" src="../{name}"></audio>
          <details><summary>Đối chiếu lời thoại</summary><p lang="en">{html.escape(text)}</p></details>
          <small>{seconds:.2f} giây · Đỉnh {peak:.1f} dBFS · RMS {rms:.1f} dBFS</small>
          <p><label><input type="checkbox"> Đúng lời</label>
          <label><input type="checkbox"> Rõ tên và từ khóa</label>
          <label><input type="checkbox"> Tốc độ phù hợp</label></p>
          <label>Chỗ cần sửa <input type="text"></label>
        </section>""")
    if len(cards) != 9:
        raise ValueError('Cần kiểm tra đủ 9 tệp T01')
    target = ROOT / 'pilot/review-meet.html'
    target.parent.mkdir(exist_ok=True, mode=0o700)
    target.write_text("""<!doctype html><html lang="vi"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Daylish · Nghe duyệt T01</title>
    <style>
    body{background:#edf5f4;color:#18334b;font:16px/1.5 system-ui;max-width:720px;margin:auto;padding:16px}
    section{background:white;padding:18px;border-radius:18px;margin:16px 0;break-inside:avoid}
    h2{font-size:18px}audio,input{max-width:100%}label{display:inline-block;margin:6px}
    summary{cursor:pointer;color:#006454}button{padding:12px}
    @media print{button,audio{display:none}}
    </style><h1>Nghe duyệt bài làm quen</h1>
    <p>Chỉ dành cho người duyệt. Nghe ở tốc độ 1× trước khi mở lời thoại.
    Sáu lượt đầu là bài luyện, ba lượt cuối là đề riêng. Kiểm tra Jo đã xưng tên.
    Đánh dấu sau khi nghe. Phiếu không tự lưu.</p>
    <button onclick="window.print()">In hoặc lưu PDF trước khi đóng</button>
    """ + ''.join(cards) + '</html>', encoding='utf-8')
    print(target)


if __name__ == '__main__':
    main()
