"""Record the TOEIC lessons and the listening practice with local Kokoro voices, American and British.

    python scripts/course_voice.py [--part 0/2] [--list]

Writes audio/toeic/<hash>.mp3 and skips files that exist. The name comes from the
voices and the text, so a changed line gets a new recording. Needs the same packages
as word_voice.py.
"""
import argparse
import json
from pathlib import Path
import re

try:
    from .line_voice import name
    from .word_voice import RATE
except ImportError:
    from line_voice import name
    from word_voice import RATE

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "audio/toeic"
LESSONS = ROOT / "assets/tutor/toeic"
PRACTICE = ROOT / "assets/tutor/listening.json"
TALKS = ROOT / "assets/tutor/talks.json"
CASES = ROOT / "assets/tutor/cases.json"
READER = "af_heart"


def clip(lines):
    """The file name for [(voice, text), ...], read one after the other."""
    return name("\n".join(f"{voice}: {text}" for voice, text in lines))


def heard(unit):
    """What is listened to, with the harder part of the entry test."""
    return unit["listening"] + unit.get("more", {}).get("listening", [])


def course():
    """The entry test, then the lessons in order, with the name of each recording added."""
    units = [json.loads(path.read_text()) for path in sorted(LESSONS.glob("*.json"))]
    units.sort(key=lambda unit: (unit["id"] != "test", unit["id"]))
    for unit in units:
        for word in unit.get("words", []):
            word["clip"] = clip([(READER, word["en"])])
            word["exampleClip"] = clip([(READER, word["example"])])
        for group in heard(unit):
            group["clip"] = clip([line[:2] for line in group["lines"]])
        for line in unit.get("speak", []):
            line["clip"] = clip([(READER, line["en"])])
    return units


def practice():
    """The situations of "Luyện nghe", with the name of each recording added."""
    situations = json.loads(PRACTICE.read_text())
    for situation in situations:
        use = situation["use"]
        use["clip"] = clip([(use["voice"], use["en"])])
        for item in situation["items"]:
            if item["type"] == "talk":
                item["clip"] = clip([line[:2] for line in item["lines"]])
                # The line with the answer can be heard again on its own.
                for q in item["questions"]:
                    q["clip"] = clip([item["lines"][q["line"]][:2]])
            else:
                item["clip"] = clip([(item["line"][0], whole(item["line"][1]))])
    return situations


def talks():
    """The conversations of "Giao tiếp", with the name of each recording added."""
    rows = json.loads(TALKS.read_text())
    for row in rows:
        name_talk(row)
    return rows


def name_talk(row):
    for turn in row["turns"]:
        turn["clip"] = clip([(row["voice"], turn["say"][0])])
        for reply in turn["replies"]:
            reply["clip"] = clip([(row["reader"], reply["en"])])
    row["endClip"] = clip([(row["voice"], row["end"][0])])


def spoken_parts(case):
    """The messages of a case that are listened to."""
    return [case["brief"], *(clue for clue in case["clues"] if "lines" in clue), case["ending"]]


def cases():
    """The office mysteries of "Khám phá", with the name of each recording added."""
    rows = json.loads(CASES.read_text())
    for row in rows:
        for part in spoken_parts(row):
            part["clip"] = clip([line[:2] for line in part["lines"]])
        name_talk(row["call"])
        for word in row["words"]:
            word["clip"] = clip([(READER, word["en"])])
            word["exampleClip"] = clip([(READER, word["example"])])
    return rows


def whole(text):
    """The sentence without the brackets around the words to type."""
    return re.sub(r"[\[\]]", "", text)


def recordings():
    """{file name: [(voice, text), ...]} for everything the course can play."""
    found = {}
    for unit in course():
        for word in unit.get("words", []):
            found[word["clip"]] = [(READER, word["en"])]
            found[word["exampleClip"]] = [(READER, word["example"])]
        for group in heard(unit):
            found[group["clip"]] = [tuple(line[:2]) for line in group["lines"]]
        for line in unit.get("speak", []):
            found[line["clip"]] = [(READER, line["en"])]
    for situation in practice():
        use = situation["use"]
        found[use["clip"]] = [(use["voice"], use["en"])]
        for item in situation["items"]:
            if item["type"] == "talk":
                found[item["clip"]] = [tuple(line[:2]) for line in item["lines"]]
                for q in item["questions"]:
                    found[q["clip"]] = [tuple(item["lines"][q["line"]][:2])]
            else:
                found[item["clip"]] = [(item["line"][0], whole(item["line"][1]))]
    for case in cases():
        for word in case["words"]:
            found[word["clip"]] = [(READER, word["en"])]
            found[word["exampleClip"]] = [(READER, word["example"])]
        for part in spoken_parts(case):
            found[part["clip"]] = [tuple(line[:2]) for line in part["lines"]]
    for row in [*talks(), *(case["call"] for case in cases())]:
        found[row["endClip"]] = [(row["voice"], row["end"][0])]
        for turn in row["turns"]:
            found[turn["clip"]] = [(row["voice"], turn["say"][0])]
            for reply in turn["replies"]:
                found[reply["clip"]] = [(row["reader"], reply["en"])]
    return found


def spoken(text):
    # "A." before an answer is the letter, not the article.
    text = re.sub(r"^A\. ", "[A](/ˈA/). ", text)
    return text if text[-1] in ".!?" else text + "."


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--part", default="0/1")
    parser.add_argument("--list", action="store_true", help="only show the lines")
    args = parser.parse_args()
    part, parts = map(int, args.part.split("/"))
    rows = [(file, lines) for file, lines in recordings().items() if not (FOLDER / f"{file}.mp3").exists()][part::parts]
    if args.list:
        for file, lines in rows:
            print(file, " / ".join(text for _, text in lines), sep="\t")
        return

    from kokoro import KModel, KPipeline
    import numpy as np
    import soundfile as sf
    import torch
    torch.set_num_threads(2)
    model = KModel(repo_id="hexgrad/Kokoro-82M").eval()
    pipelines = {}
    FOLDER.mkdir(parents=True, exist_ok=True)
    for file, lines in rows:
        pieces = []
        for voice, text in lines:
            accent = voice[0]  # a for American, b for British
            if accent not in pipelines:
                pipelines[accent] = KPipeline(lang_code=accent, repo_id="hexgrad/Kokoro-82M", model=model)
            audio = np.concatenate([x.audio.numpy() for x in pipelines[accent](spoken(text), voice=voice, speed=.95)])
            loud = np.flatnonzero(np.abs(audio) > .003)
            if not len(loud):
                raise SystemExit(f"silent: {text}")
            audio = audio[max(0, loud[0] - RATE * 60 // 1000):loud[-1] + RATE * 100 // 1000].copy()
            fade = RATE * 20 // 1000
            audio[-fade:] *= np.linspace(1, 0, fade)
            pieces += [audio, np.zeros(RATE * 450 // 1000, dtype=audio.dtype)]
        audio = np.concatenate(pieces[:-1])
        path = FOLDER / f"{file}.mp3"
        temporary = path.with_suffix(".part")
        sf.write(temporary, audio, RATE, format="MP3")
        temporary.replace(path)
        print(f"ok\t{lines[0][1]}\t{len(audio) / RATE:.1f}", flush=True)


if __name__ == "__main__":
    main()
