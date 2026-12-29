"""Record the sentences of the dictionary and the reading practice, with a local Kokoro voice.

    python scripts/line_voice.py [--part 0/4] [--limit 40] [--list] [text ...]

Writes audio/lines/us-<hash>.mp3 and skips files that exist; giving part of a
sentence records it again. Needs the same packages as word_voice.py.
"""
import argparse
import json
from pathlib import Path
import re

try:
    from .word_voice import RATE, entries, unpack
except ImportError:
    from word_voice import RATE, entries, unpack

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "audio/lines"
# Kokoro picks the other reading of a word here. Its own phonemes say which one is meant.
SPOKEN = {
    "I read before bed.": "I [read](/ɹˈid/) before bed.",
    "minute details": "[minute](/mInˈut/) details",
    "to protest one's innocence": "to [protest](/pɹətˈɛst/) one's innocence",
    "a reward equal to desert": "a reward equal to [desert](/dəzˈɜɹt/)",
    "deeply read in literature": "deeply [read](/ɹˈɛd/) in literature",
}


def name(text):
    """FNV-1a, 32 bits. lineName in demo.js must give the same result."""
    value = 0x811C9DC5
    for letter in text.lower():
        value = (value ^ ord(letter)) * 0x01000193 & 0xFFFFFFFF
    return f"{value:08x}"


def examples(lines, wanted=None):
    """The first example of each part of speech: only those have a listen button."""
    word, seen = None, set()
    for line in lines:
        if line[:1] != " ":
            word, seen = line.split("|")[0], set()
            continue
        part, _, _, example = (line[1:].split("|") + [""] * 3)[:4]
        if part not in seen and (wanted is None or word in wanted):
            yield example
        seen.add(part)


def lines():
    """Every sentence to record, without repeats."""
    curated = {}
    for file in ("words.json", "demo-words.json"):
        curated.update(json.loads((ROOT / "assets/tutor" / file).read_text()))
    found = [sense.get("example", "") for word in curated.values() for sense in word["senses"]]
    found += [x["en"] for x in json.loads((ROOT / "assets/tutor/workspace-v8.json").read_text())]
    found += [x["en"] for x in json.loads((ROOT / "assets/tutor/read-aloud.json").read_text())]
    lesson = (ROOT / "assets/tutor/lesson-words.txt").read_text().splitlines()
    # In the lesson words every meaning has its own tab.
    found += [(line.split("|") + [""] * 4)[3] for line in lesson if line[:1] == " "]
    found += examples(unpack(), {word for word, _, _ in entries()})
    unique = {}
    for text in found:
        text = text.strip()
        # Leave out notes such as "(to be) in love/hate" and anything too long for one breath.
        if " " in text and len(text) <= 160 and re.fullmatch(r"[A-Za-z0-9 ,.'!?;:\"-]+", text):
            other = unique.setdefault(name(text), text)
            if other.lower() != text.lower():
                raise ValueError(f"same name: {other} / {text}")
    return list(unique.values())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--part", default="0/1")
    parser.add_argument("--limit", type=int)
    parser.add_argument("--list", action="store_true", help="only show the sentences")
    parser.add_argument("texts", nargs="*")
    args = parser.parse_args()
    part, parts = map(int, args.part.split("/"))
    rows = [x for x in lines() if not args.texts or any(t in x for t in args.texts)][:args.limit][part::parts]
    if args.list:
        for text in rows:
            print(name(text), text, sep="\t")
        return

    from kokoro import KPipeline
    import numpy as np
    import soundfile as sf
    import torch
    torch.set_num_threads(2)
    pipeline = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M", device="cpu")
    FOLDER.mkdir(parents=True, exist_ok=True)
    for text in rows:
        path = FOLDER / f"us-{name(text)}.mp3"
        if path.exists() and not args.texts:
            continue
        # Without a full stop the last sound is blurred.
        spoken = SPOKEN.get(text, text)
        spoken = spoken if text[-1] in ".!?" else spoken.rstrip(",;:") + "."
        audio = np.concatenate([x.audio.numpy() for x in pipeline(spoken, voice="af_heart", speed=.94)])
        loud = np.flatnonzero(np.abs(audio) > .003)
        if not len(loud):
            print(f"SKIPPED\t{text}\tsilent", flush=True)
            continue
        audio = audio[max(0, loud[0] - RATE * 60 // 1000):loud[-1] + RATE * 100 // 1000].copy()
        fade = RATE * 20 // 1000
        audio[-fade:] *= np.linspace(1, 0, fade)
        temporary = path.with_suffix(".part")
        sf.write(temporary, audio, RATE, format="MP3")
        temporary.replace(path)
        print(f"ok\t{text}\t{len(audio) / RATE:.2f}", flush=True)


if __name__ == "__main__":
    main()
