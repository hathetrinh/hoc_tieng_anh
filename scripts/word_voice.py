"""Record the most common dictionary words with a local Kokoro voice.

    python scripts/word_voice.py [--part 0/4] [--limit 40] [--list] [word ...]

Writes audio/words/us-<word>.mp3 and skips files that exist; naming words records
them again. Needs Python 3.12 with kokoro 0.9.4, torch 2.7.1 and soundfile.
Parts can run side by side.

Kokoro blurs the edges of a word read alone ("fish" starts with v, "mouth" ends
with s), so each word is read at the end of a sentence and cut out. The colon
gives a silent pause to cut at; a comma does not.
"""
import argparse
from difflib import SequenceMatcher
import lzma
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "audio/words"
COUNT = 5000
RATE = 24000
# Two readings with different meanings or parts of speech. Both are recorded, in the order shown.
TWICE = set("""live lives read lead minute perfect present record wind project suspect contract subject object
progress desert refuse tear bow wound content conduct conflict permit protest produce increase rebel polish bass
resume contest insult transport compound addict reject combat""".split())
# The dictionary's pronunciation of these is unusual, so Kokoro reads them its own way.
KEEP = set("""yeah poor absolutely online overcome somewhat tissue good-looking ha-ha whew transplant backyard
underground essential essentially goddamn mouths""".split())
VOWEL = re.compile("[ɑæʌəɛeɪiɔʊuɜaoAIWOYᵊᵻɐ]")


def unpack():
    return lzma.decompress((ROOT / "assets/tutor/wiktionary-en-vi.txt.xz").read_bytes()).decode().splitlines()


def entries():
    """(word, title, readings) for the words worth recording, most common first."""
    ranked = []
    for line in unpack():
        if line[0] == " " or "=" in line.split("|")[0]:
            continue
        word, ipa, title, rank = (line.split("|") + [""] * 3)[:4]
        if rank:
            ranked.append((int(rank), word, title, ipa))
    found = {word: (title, ipa) for _, word, title, ipa in sorted(ranked)[:COUNT]}
    for line in (ROOT / "assets/tutor/lesson-words.txt").read_text().splitlines():
        if line and line[0] != " ":
            word, ipa = (line.split("|") + [""])[:2]
            found.setdefault(word.lower(), (word, ipa))
    for word, (title, ipa) in found.items():
        # Two letters are mostly fragments and abbreviations; the common real words are named.
        short = len(word) < 3 and word not in SHORT
        if short or not ipa or not re.fullmatch("[a-z]+(-[a-z]+)*", word):
            continue
        readings = list(dict.fromkeys(x.strip() for x in ipa.split(",")))
        yield word, title or word, readings


SHORT = set("a i to it of is in we me he my on do no be so go if up at oh as an us or by hi ah ha tv ow pa ad ex id ok".split())


def to_kokoro(ipa):
    """"ˈmɑːrkət" to Kokoro's symbols, which put the stress mark before the vowel."""
    for old, new in (("dʒ", "ʤ"), ("tʃ", "ʧ"), ("eɪ", "A"), ("aɪ", "I"), ("aʊ", "W"), ("oʊ", "O"), ("ɔɪ", "Y"),
                     ("ː", ""), ("r", "ɹ"), ("e", "ɛ")):
        ipa = ipa.replace(old, new)
    ipa = re.sub("([ˈˌ])([^ɑæʌəɛɪiɔʊuɜAIWOYˈˌ]*)", r"\2\1", ipa)
    if "ˈ" not in ipa:
        ipa = VOWEL.sub(lambda x: "ˈ" + x[0], ipa, count=1)
    return ipa


def rough(sounds):
    """Without stress and without differences that American speakers do not notice."""
    sounds = re.sub("[ˈˌ.]", "", sounds)
    for old, new in (("T", "t"), ("ɾ", "t"), ("ᵊ", "ə"), ("ᵻ", "ə"), ("ɐ", "ə"), ("ʌ", "ə"), ("ɜ", "ə"),
                     ("ɔ", "ɑ"), ("ɪ", "ə"), ("g", "ɡ")):
        sounds = sounds.replace(old, new)
    return sounds


def stressed(sounds):
    """Which vowel carries the main stress; None when there is no single answer."""
    return len(VOWEL.findall(sounds.split("ˈ")[0])) if sounds.count("ˈ") == 1 else None


def agrees(spoken, wanted):
    a, b = stressed(spoken), stressed(wanted)
    same_stress = a is None or b is None or a == b
    return same_stress and SequenceMatcher(None, rough(spoken), rough(wanted), False).ratio() >= .8


def sentence(text):
    return f"Listen to this word: {text}."


def texts(pipeline, word, title, readings):
    """What to read out, and whether the dictionary's pronunciation had to be forced."""
    spell = [f"[{word}](/{to_kokoro(x)}/)" for x in readings]
    if word in TWICE and len(readings) > 1:
        return spell, False
    for text in dict.fromkeys((title if title[1:].islower() else word, word, title)):
        if word in KEEP:
            return [text], False
        spoken = pipeline.g2p(sentence(text))[0].split()[-1]
        if any(agrees(spoken, to_kokoro(x)) for x in readings):
            return [text], False
    return spell[:1], True


def pause_end(levels, silent=.003):
    """Where the longest silence ends. A later, shorter one is inside the word: "b" and "th" start quietly."""
    best, start = (0, None), None
    for i, level in enumerate([*levels, 1]):
        if level < silent:
            start = i if start is None else start
        elif start is not None:
            best, start = max(best, (i - start, i), key=lambda x: x[0]), None
    if best[1] is None:
        raise ValueError("no pause before the word")
    return best[1]


def cut(result):
    """The last word: 60 ms before it, 150 ms after it, and a short fade out."""
    import numpy as np
    audio = result.audio.numpy()
    start = [x for x in result.tokens if re.search("[a-z]", x.text, re.I)][-1].start_ts
    step = RATE // 100
    first = int((start - .3) * 100)
    levels = [np.abs(audio[i * step:(i + 1) * step]).max() for i in range(first, int((start + .1) * 100))]
    # The pause is silent, so 60 ms of it can stay in front of the word.
    audio = audio[(first + pause_end(levels)) * step - RATE * 60 // 1000:]
    loud = np.flatnonzero(np.abs(audio) > .01)
    if not len(loud):
        raise ValueError("silent")
    audio = audio[:loud[-1] + RATE * 150 // 1000].copy()
    fade = RATE * 20 // 1000
    audio[-fade:] *= np.linspace(1, 0, fade)
    return audio


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--part", default="0/1")
    parser.add_argument("--limit", type=int)
    parser.add_argument("--list", action="store_true", help="only show the words")
    parser.add_argument("words", nargs="*")
    args = parser.parse_args()
    part, parts = map(int, args.part.split("/"))
    rows = [x for x in entries() if not args.words or x[0] in args.words][:args.limit][part::parts]
    if args.list:
        for word, title, readings in rows:
            print(word, title, *readings, sep="\t")
        return

    from kokoro import KPipeline
    import numpy as np
    import soundfile as sf
    import torch
    torch.set_num_threads(2)
    pipeline = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M", device="cpu")
    FOLDER.mkdir(parents=True, exist_ok=True)
    for word, title, readings in rows:
        path = FOLDER / f"us-{word}.mp3"  # The prefix also keeps "con" and "aux" valid on Windows.
        if path.exists() and not args.words:
            continue
        spoken, forced = texts(pipeline, word, title, readings)
        try:
            clips = [cut(next(iter(pipeline(sentence(x), voice="af_heart", speed=.94)))) for x in spoken]
        except (ValueError, StopIteration, IndexError, TypeError) as error:
            print(f"SKIPPED\t{word}\t{error}", flush=True)
            continue
        gap = np.zeros(RATE * 3 // 10, clips[0].dtype)
        audio = clips[0] if len(clips) == 1 else np.concatenate([clips[0], gap, clips[1]])
        temporary = path.with_suffix(".part")
        sf.write(temporary, audio, RATE, format="MP3")
        temporary.replace(path)
        print(f"{'FORCED' if forced else 'ok'}\t{word}\t{' '.join(spoken)}\t{readings[0]}\t{len(audio) / RATE:.2f}", flush=True)


if __name__ == "__main__":
    main()
