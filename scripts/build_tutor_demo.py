"""Build Daylish self-study and its standalone demo without starting any services."""

import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import shutil

try:
    from .course_voice import cases, course, practice, talks
    from .word_voice import unpack
except ImportError:
    from course_voice import cases, course, practice, talks
    from word_voice import unpack

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src/tutor/demo"


def recorded_lines(greetings, story):
    """Reuse the voice indexing in voices.py and adventure_voice.py."""
    recordings = {}

    def attach(line, name):
        raw = (ROOT / "audio" / f"{name}.mp3").read_bytes()
        recordings[line] = "data:audio/mpeg;base64," + base64.b64encode(raw).decode("ascii")

    for card in greetings["cards"]:
        attach(card["cue"], f"kok-{28 + card['slot']}")
        attach(card["en"], f"kok-{card['slot']}")
    for i, line in enumerate([*story["clues"], story["model"]], 1):
        attach(line, f"story-key-{i}")
    return recordings


def workspace_data():
    rows = json.loads((ROOT / "assets/tutor/workspace-v8.json").read_text())
    keys = "id topic vi en wrong before after why next follow".split()
    ids = {row["id"] for row in rows}
    if len(ids) != len(rows) or len(rows) < 3:
        raise ValueError("Expected three or more distinct topics")
    for row in rows:
        if not all(isinstance(row.get(k), str) and row[k].strip() for k in keys):
            raise ValueError(f"Incomplete example {row['id']}")
        if row["follow"] not in ids or row["before"] not in row["wrong"].split():
            raise ValueError(f"Invalid example {row['id']}")
    return json.dumps(rows, ensure_ascii=False).replace("<", r"\u003c")


# Ranks of lesson words that the packed dictionary lacks, from the same frequency list.
LESSON_RANKS = {"his": 68, "should": 115, "off": 120, "new": 168, "which": 189, "yourself": 258, "baby": 264,
                "problem": 328, "lost": 339, "eat": 363, "white": 561, "himself": 570, "born": 758, "table": 798,
                "single": 835, "machine": 975}


def recorded_words():
    """Words with a recording in three groups, most common first; levelOf in demo.js reads them."""
    ranks = dict(LESSON_RANKS)
    for line in unpack():
        fields = line.split("|")
        if line[0] != " " and len(fields) > 3 and fields[3]:
            ranks[fields[0]] = int(fields[3])
    groups = [], [], []
    for path in sorted((ROOT / "audio/words").glob("us-*.mp3")):
        word = path.stem[3:]
        rank = ranks.get(word, 9999)
        groups[0 if rank <= 1000 else 1 if rank <= 3000 else 2].append(word)
    return "|".join(map(" ".join, groups))


def nano_folder(model, compat=None):
    """Lay out dist/daylish-nano: the files that self-study.html needs to run the model."""
    folder = ROOT / "dist/daylish-nano"
    if folder.exists():
        shutil.rmtree(folder)
    files = folder / "nano"
    shutil.copytree(ROOT / "assets/vendor/wllama", files / "wllama")
    shutil.copytree(ROOT / "dictionary", folder / "dictionary")
    for part in ("words", "lines", "toeic"):
        shutil.copytree(ROOT / "audio" / part, folder / "audio" / part, ignore=shutil.ignore_patterns("*.part"))
    with model.open("rb") as file:
        digest = hashlib.file_digest(file, "sha256").hexdigest()
    # The name changes with the content, so browsers never keep using an old model.
    target = files / f"model-{digest[:16]}.gguf"
    try:
        os.link(model.resolve(), target)
    except OSError:
        shutil.copyfile(model, target)
    shutil.copyfile(ROOT / "src/nano/licenses.txt", files / "licenses.txt")
    shutil.copyfile(ROOT / "src/nano/moved.html", files / "index.html")
    parts = sorted((ROOT / "dictionary").glob("*.js"))
    worker = (ROOT / "src/nano/sw.js").read_text()
    digest = hashlib.sha256(worker.encode() + b"".join(x.read_bytes() for x in parts)).hexdigest()
    (folder / "self-study-sw.js").write_text(f'const cacheName = "daylish-study-{digest[:12]}"\n'
                                  f'const wordParts = "{" ".join(x.stem for x in parts)}"\n' + worker)
    config = {"model": f"nano/{target.name}", "size": target.stat().st_size}
    if compat:
        shutil.copyfile(compat, files / "wllama/compat.wasm")
        config["compat"] = "nano/wllama/compat.wasm"
    course = (ROOT / "src/nano/course.js").read_text()
    (files / "course.js").write_text("(() => {\n" + nano_runtime(config) + course + "\n})();\n")
    return folder, config


def speech_folder(folder, model):
    """Add the speech model of "Luyện đọc" and what runs it to dist/daylish-nano."""
    files = folder / "speako"
    shutil.copytree(ROOT / "assets/vendor/ort", files)
    shutil.copyfile(ROOT / "src/speako/worker.js", files / "worker.js")
    shutil.copyfile(ROOT / "src/speako/licenses.txt", files / "licenses.txt")
    with model.open("rb") as file:
        digest = hashlib.file_digest(file, "sha256").hexdigest()
    target = files / f"model-{digest[:16]}.onnx"
    try:
        os.link(model.resolve(), target)
    except OSError:
        shutil.copyfile(model, target)
    return {"model": f"speako/{target.name}", "size": target.stat().st_size}


def dictation_folder(folder, model):
    """Add the dictation model of the writing page and what runs it to dist/daylish-nano."""
    files = folder / "dictation"
    shutil.copytree(ROOT / "assets/vendor/tinyasr", files)
    for name in ("worker.js", "licenses.txt"):
        shutil.copyfile(ROOT / "src/dictation" / name, files / name)
    with model.open("rb") as file:
        digest = hashlib.file_digest(file, "sha256").hexdigest()
    # Not .gz: a server could then unpack it on the way, and its size would not match.
    target = files / f"model-{digest[:16]}.bin"
    try:
        os.link(model.resolve(), target)
    except OSError:
        shutil.copyfile(model, target)
    return {"model": f"dictation/{target.name}", "size": target.stat().st_size}


def nano_runtime(config):
    irregular = (ROOT / "assets/tutor/irregular.json").read_text()
    return (f"\nconst irregular = {irregular}\nconst nanoConfig = {json.dumps(config)}\n"
            + (ROOT / "src/nano/grade.js").read_text() + (ROOT / "src/nano/runtime.js").read_text())


def nano_script(config):
    drills = (ROOT / "assets/tutor/drills.json").read_text()
    return (nano_runtime(config) + (ROOT / "src/nano/tutor.js").read_text()
            + (ROOT / "src/nano/three.js").read_text() + f"\nconst drills = {drills}\n"
            + (ROOT / "src/nano/mistakes.js").read_text() + (ROOT / "src/nano/report.js").read_text()
            + (ROOT / "src/nano/live.js").read_text())


def build(*, demo=True, v8=False, voice=False, nano=None, compat=None, speech=None, dictation=None):
    if dictation and not nano:
        raise ValueError("Use --dictation with --nano")
    if speech and not nano:
        raise ValueError("Use --speech with --nano")
    if nano and not (v8 and voice):
        raise ValueError("Use --nano with --v8 --voice")
    if nano:
        demo = voice = False  # Nano is part of the self-study page.
    if voice and not v8:
        raise ValueError("Use --voice with --v8")
    if voice and not demo:
        raise ValueError("The self-study page already uses the device voice")
    full = not demo  # This page has the full dictionary beside them.
    page = (SOURCE / "page.html").read_text()
    words = json.loads((ROOT / "assets/tutor/words.json").read_text())
    words.update(json.loads((ROOT / "assets/tutor/demo-words.json").read_text()))
    script = (SOURCE / "demo.js").read_text()
    lines = (ROOT / "assets/tutor/lesson-words.txt").read_text()
    forms = json.loads((ROOT / "assets/tutor/word-forms.json").read_text())
    data = "\n".join(
        f"const {name} = " + json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
        for name, value in (
            ("curatedWords", words), ("packedWords", lines), ("wordForms", forms),
            ("verbData", json.loads((ROOT / "assets/tutor/verb-forms.json").read_text())),
            # Single-file demos have no folder beside them, so they keep the lesson words only.
            ("wordFolder", "dictionary/" if full else ""),
            ("wordFiles", " ".join(sorted(x.stem for x in (ROOT / "dictionary").glob("*.js"))) if full else ""),
            ("wordClips", recorded_words() if full else ""),
            ("lineClips", " ".join(sorted(x.stem[3:] for x in (ROOT / "audio/lines").glob("us-*.mp3"))) if full else ""))
    ) + "\n" + (SOURCE / "words.js").read_text() + (SOURCE / "forms.js").read_text()
    styles = (SOURCE / "style.css").read_text()
    if v8:
        page = page.replace('<div id="lesson">', (SOURCE / "home.html").read_text() + '<div id="lesson">')
        page = page.replace('<button id="grammar"', '<button id="homeTab" aria-controls="home">Trang chủ</button><button id="grammar"')
        start = page.index('<div class="workspace">')
        end = page.index('<div id="reader"', start)
        page = page[:start] + (SOURCE / "workspace.html").read_text() + page[end:]
        # Outside <main>, whose zoom on a computer would also enlarge a dialog in it.
        page = page.replace('<dialog id="quick"', '<dialog id="extra" aria-labelledby="extraTitle"></dialog>\n<dialog id="quick"')
        page = page.replace('>Ngữ pháp</button>', '>Viết câu</button>')
        page = page.replace('xMaxYMax slice', 'xMaxYMax meet')
        page = page.replace('>Kể về hôm qua</h1>', '>Hôm qua bạn đã làm gì?</h1>')
        styles += (SOURCE / "workspace.css").read_text() + (SOURCE / "home.css").read_text()
        lessons = ROOT / "assets/lessons"
        activities = {
            "greetings": json.loads((lessons / "greetings.json").read_text()),
            "story": json.loads((lessons / "adventures/key.json").read_text()),
        }
        activities["recordings"] = recorded_lines(activities["greetings"], activities["story"])
        page = page.replace("connect-src 'none';", "connect-src 'none'; media-src data:;")
        content = json.dumps(activities, ensure_ascii=False).replace("<", r"\u003c")
        script += f"\nconst topics = {workspace_data()}\n" + (SOURCE / "workspace.js").read_text()
        script += f"\nconst activities = {content}\n" + (SOURCE / "home.js").read_text()
        if nano:
            folder, config = nano_folder(Path(nano), compat)
            script += nano_script(config)
            page = page.replace("connect-src 'none';", "connect-src 'self' blob:; worker-src 'self' blob:;")
            page = page.replace("script-src 'unsafe-inline'", "script-src 'self' blob: 'unsafe-inline' 'wasm-unsafe-eval'")
        if not demo:
            script += "\n" + (SOURCE / "writing.js").read_text()
            rows = json.dumps(json.loads((ROOT / "assets/tutor/read-aloud.json").read_text()), ensure_ascii=False)
            script += f"\nconst readAloudLines = {rows}\n".replace("<", r"\u003c") + (SOURCE / "pronounce.js").read_text()
            if speech:
                config = speech_folder(folder, Path(speech))
                script += f"\nconst speechConfig = {json.dumps(config)}\n" + (ROOT / "src/speako/speech.js").read_text()
            else:
                script += "\nconst speechConfig = null\n"
            script += (SOURCE / "melody.js").read_text() + (SOURCE / "read-aloud.js").read_text()
            if dictation:
                config = dictation_folder(folder, Path(dictation))
                script += f"\nconst dictationConfig = {json.dumps(config)}\n" + (ROOT / "src/dictation/dictate.js").read_text()
            units = json.dumps(course(), ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
            days = json.dumps(json.loads((ROOT / "assets/tutor/plan.json").read_text()), ensure_ascii=False)
            script += f"\nconst planDays = {days}\n" + (SOURCE / "plan.js").read_text()
            files = json.dumps(cases(), ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
            script += f"\nconst caseFiles = {files}\n"
            script += f"\nconst courseUnits = {units}\n" + (SOURCE / "course.js").read_text()
            places = json.dumps(practice(), ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
            script += f"\nconst listeningSituations = {places}\n" + (SOURCE / "listening.js").read_text()
            rows = json.dumps(talks(), ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
            script += f"\nconst talkSituations = {rows}\n" + (SOURCE / "talk.js").read_text() + (SOURCE / "cases.js").read_text()
            styles += (SOURCE / "course.css").read_text() + (SOURCE / "desktop.css").read_text()
            script = script.replace("'Kể về ngày hôm qua'", "'6 chủ đề · 6 thì cơ bản'")

    if not demo:
        page = page.replace("script-src 'unsafe-inline'", "script-src 'self' 'unsafe-inline'")
        page = page.replace("media-src data:", "media-src 'self' data: blob:")
    page = page.replace("/* styles */", styles)
    mode = "true" if demo and not voice else "false"
    page = page.replace("/* script */", f"const demoMode = {mode}\n{data}\n{script}")
    page = page.replace("{{navigation}}", (
        "<span>Demo ngoại tuyến</span>" if demo else
        # V8 has its own "Trang chủ" tab, so the link names the course instead.
        f'<a class="home-link" href="index.html">← {"Khóa học" if v8 else "Trang chính"}</a>'
    ))
    page = page.replace("{{voice_note}}", (
        "Demo chỉ mô phỏng nút nghe." if demo else
        "Từ thông dụng và câu ví dụ có bản thu giọng Mỹ. Các từ và câu khác dùng giọng của thiết bị."
    ))
    output = ROOT / ("dist/daylish-demo-v7.html" if demo else "self-study.html")
    if v8:
        page = page.replace('class="version">V7', 'class="version">V8')
        if voice or not demo:
            for note in ("Demo chỉ mô phỏng nút nghe.", "Âm thanh được mô phỏng trong bản thử."):
                page = page.replace(note, "Giọng đọc tùy thuộc vào thiết bị.")
        if voice:
            page = page.replace("Demo ngoại tuyến", "Thử giọng thiết bị")
        if demo:
            output = ROOT / f"dist/daylish-{'voice' if voice else 'demo'}-v8.html"
        if nano:
            output = folder / "self-study.html"
    output.parent.mkdir(exist_ok=True)
    output.write_text(page)
    return output


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--v8", action="store_true", help="Build the offline V8 prototype")
    parser.add_argument("--voice", action="store_true", help="Separate V8 browser speech test")
    parser.add_argument("--nano", metavar="GGUF", help="Self-study page with this model, in dist/daylish-nano")
    parser.add_argument("--compat", metavar="WASM", help="wllama fallback engine, which Safari needs")
    parser.add_argument("--speech", metavar="ONNX", help="Speech model for reading aloud, with --nano")
    parser.add_argument("--dictation", metavar="TZF_GZ", help="TinyASR model for saying a sentence, with --nano")
    args = parser.parse_args()
    print(build(v8=args.v8, voice=args.voice, nano=args.nano, compat=args.compat, speech=args.speech,
                dictation=args.dictation))
