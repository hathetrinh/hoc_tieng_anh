"""Full English-Vietnamese dictionary from Vietnamese Wiktionary (CC BY-SA 4.0).

    python3 scripts/build_dictionary.py raw-wiktextract-data.jsonl.gz cmudict.dict en_50k.txt

rebuilds the packed file from https://kaikki.org/viwiktionary/rawdata.html and
https://github.com/cmusphinx/cmudict, which supplies American pronunciations.
The ranks that put common words first come from
https://github.com/hermitdave/FrequencyWords (CC BY-SA 4.0).
build_lessons.py splits that file into one small script per first two letters,
so the page only loads the part it needs, from a server or from disk.
"""
import gzip
import hashlib
import json
import lzma
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
PACKED = ROOT / "assets/tutor/wiktionary-en-vi.txt.xz"
FAMILIES = ROOT / "assets/tutor/word-families.txt"  # from build_families.py
PARTS = {
    "noun": "n", "verb": "v", "adj": "a", "adv": "r", "pron": "o", "prep": "p",
    "conj": "c", "intj": "i", "det": "d", "article": "d", "num": "m", "contraction": "s",
    "abbrev": "b", "name": "e", "phrase": "h", "proverb": "h", "prefix": "f", "suffix": "f",
}
# A sense that only says "past form of go" becomes a link to go.
FORM = re.compile(
    r"^(?:\(.*?\)\s*)?(?:dạng|động từ|số nhiều|quá khứ|phân từ|so sánh)\b.*?"
    r"(?:số nhiều|quá khứ|phân từ|ngôi thứ|so sánh hơn|so sánh nhất|danh động từ)?.*?\bcủa ([a-z][a-z' -]*?)\.?$", re.I)
FORM_KIND = re.compile(r"số nhiều|quá khứ|phân từ|ngôi thứ|so sánh hơn|so sánh nhất", re.I)
WORD = re.compile(r"[a-z0-9][a-z0-9' .-]*", re.I)


VOWELS = dict(AA="ɑː", AE="æ", AH="ʌ", AO="ɔː", AW="aʊ", AY="aɪ", EH="e", ER="ɜːr", EY="eɪ",
              IH="ɪ", IY="iː", OW="oʊ", OY="ɔɪ", UH="ʊ", UW="uː")
CONSONANTS = dict(B="b", CH="tʃ", D="d", DH="ð", F="f", G="ɡ", HH="h", JH="dʒ", K="k", L="l",
                  M="m", N="n", NG="ŋ", P="p", R="r", S="s", SH="ʃ", T="t", TH="θ", V="v",
                  W="w", Y="j", Z="z", ZH="ʒ")
WEAK = dict(AH="ə", ER="ər", IY="i", UW="u")
ONSETS = set("pl pr bl br tr dr kl kr ɡl ɡr fl fr θr ʃr sp st sk sl sm sn sw tw kw "
             "pj bj kj fj mj hj vj spr str skr spl skw".split())


def to_ipa(sounds):
    """CMU sounds such as "M AA1 R K AH0 T" to "ˈmɑːrkət"."""
    syllables = sum(x[-1].isdigit() for x in sounds)
    out, waiting, first = [], [], True
    for i, sound in enumerate(sounds):
        if not sound[-1].isdigit():
            waiting.append(CONSONANTS[sound])
            continue
        name, stress = sound[:-1], sound[-1]
        vowel = WEAK.get(name, VOWELS[name]) if stress == "0" else VOWELS[name]
        if name == "IY" and stress == "2" and i == len(sounds) - 1:
            vowel = "i"
        # American "here" and "sure" have a short vowel before r.
        if name == "IY" and sounds[i + 1:i + 2] == ["R"]:
            vowel = "ɪ"
        mark = "ˈ" if stress == "1" else "ˌ" if stress == "2" and syllables > 3 else ""
        if mark and syllables > 1:
            size = len(waiting) if first else min(1, len(waiting))
            if not first:
                size = next((n for n in (3, 2) if len(waiting) >= n and "".join(waiting[-n:]) in ONSETS), size)
                if size == 1 and waiting[-1] == "ŋ":
                    size = 0
            waiting.insert(len(waiting) - size, mark)
        out += [*waiting, vowel]
        waiting, first = [], False
    return "".join(out + waiting)


def read_cmu(path):
    """Word to IPA. Words such as "live" get both readings, joined with a comma."""
    variants = {}
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        word, *sounds = line.split("#")[0].split() or [""]
        if sounds:
            word = word.split("(")[0]
            if word.startswith("un") and sounds[:2] == ["AH0", "N"] and word not in ("until", "unless", "unto"):
                sounds[0] = "AH2"
            variants.setdefault(word, []).append(sounds)
    found = {}
    for word, options in variants.items():
        readings = {}
        for sounds in options:
            vowels = [x for x in sounds if x[-1].isdigit()]
            # Small differences in weak vowels are not worth showing.
            strong = next(((i, x) for i, x in enumerate(vowels) if x[-1] == "1"), None)
            readings.setdefault(strong, to_ipa(sounds))
        found[word] = ", ".join(list(readings.values())[:2])
    return found


def clean(text):
    return " ".join(str(text).replace("|", "/").replace("’", "'").split())


def pronunciation(entry):
    for sound in entry.get("sounds", []):
        text = sound.get("ipa", "")
        # Skip respellings such as "ûr′lē".
        if text and (text.startswith("/") or re.search("[ˈˌəɪæɑʊɛɔʃθðŋʒʌɜ]", text)) and not re.search("[′ʹāēīōūûĭĕŏ͞]", text):
            return clean(text.strip("/[] ").replace(".", "").replace("ɹ", "r"))
    return ""


def spoken(word, listed, cmu):
    if word in cmu:
        return cmu[word]
    pieces = re.split("[ -]", word)
    if listed or not all(x in cmu for x in pieces):
        return listed
    return " ".join(cmu[x].split(",")[0] for x in pieces)


# Common in film subtitles, but not what someone typing "fu" for "full" should see first.
UNRANKED = re.compile(r"fuck|shit|bitch|cunt|pussy|whore|slut|nigg|faggot|^(ass|asses|asshole|cock|dick|tits)$")


def read_ranks(path):
    words = [line.split()[0] for line in Path(path).read_text(encoding="utf-8").splitlines()]
    return {word: i for i, word in enumerate(words, 1) if not UNRANKED.search(word)}


def pack(source, cmudict, frequency):
    ranks = read_ranks(frequency)
    cmu = read_cmu(cmudict)
    entries = {}
    with gzip.open(source, "rt") as lines:
        for line in lines:
            if '"lang_code": "en"' not in line:
                continue
            item = json.loads(line)
            title = clean(item["word"])
            if item.get("lang_code") != "en" or not WORD.fullmatch(title) or len(title) > 60:
                continue
            entry = entries.setdefault(title.lower(), {"title": title, "ipa": "", "senses": [], "forms": []})
            entry["ipa"] = entry["ipa"] or pronunciation(item)
            for sense in item["senses"]:
                # Some glosses start with the comma that followed a removed label.
                gloss = clean((sense.get("glosses") or [""])[-1]).rstrip(".").lstrip(",;:.) ").strip()
                if not gloss:
                    continue
                form = FORM_KIND.search(gloss) and FORM.match(gloss)
                if form:
                    entry["forms"].append(form[1].strip().lower())
                example = next(((clean(x["text"]), clean(x["translation"])) for x in sense.get("examples", [])
                                if x.get("text") and x.get("translation")), ("", ""))
                row = "|".join((PARTS.get(item.get("pos"), "u"), gloss, "", *example)).rstrip("|")
                if row not in entry["senses"]:
                    entry["senses"].append(row)
    out = []
    for word, entry in sorted(entries.items()):
        base = entry["forms"][0] if entry["forms"] else ""
        if base and len(entry["forms"]) >= len(entry["senses"]) and base != word and base in entries:
            out.append(f"{word}={base}")
        elif entry["senses"]:
            title = entry["title"] if entry["title"] != word else ""
            ipa = spoken(word, entry["ipa"], cmu)
            out.append(f"{word}|{ipa}|{title}|{ranks.get(word, '')}".rstrip("|") if title or word in ranks else f"{word}|{ipa}")
            out.extend(" " + row for row in entry["senses"])
    text = "\n".join(out) + "\n"
    PACKED.write_bytes(lzma.compress(text.encode(), preset=9 | lzma.PRESET_EXTREME))
    return text


def part_name(word):
    """File for a word: its first two letters, with _ for anything else."""
    return re.sub("[^a-z]", "_", word[:2].ljust(2, "_"))


def split(folder=ROOT / "dictionary"):
    stamp = folder / "source.txt"
    source = PACKED.read_bytes()
    digest = hashlib.sha256(source + FAMILIES.read_bytes() + Path(__file__).read_bytes()).hexdigest()
    if stamp.exists() and stamp.read_text().split("\n")[-1] == digest:
        return
    parts, current = {}, None
    for line in lzma.decompress(source).decode().splitlines():
        if line[0] != " ":
            current = parts.setdefault(part_name(re.split(r"[|=]", line, maxsplit=1)[0]), [])
        current.append(line)
    # A family goes into the file of each of its words, so any of them can show it.
    related = {}
    for row in FAMILIES.read_text().splitlines():
        for name in {part_name(word) for word in row.split()}:
            related.setdefault(name, []).append(row)
    folder.mkdir(exist_ok=True)
    for old in folder.glob("*.js"):
        old.unlink()
    for name, lines in parts.items():
        text = json.dumps("\n".join(lines), ensure_ascii=False)
        rows = json.dumps("\n".join(related.get(name, [])))
        (folder / f"{name}.js").write_text(f'addWords("{name}",{text},{rows})\n')
    stamp.write_text("English-Vietnamese entries from Vietnamese Wiktionary contributors, "
                     "https://vi.wiktionary.org, extracted by https://kaikki.org, shortened for Daylish.\n"
                     "Word ranks from https://github.com/hermitdave/FrequencyWords.\n"
                     "Licence: CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/\n"
                     "Word families selected from https://github.com/kbatsuren/MorphyNet, with additions.\n"
                     "Licence: CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/\n" + digest)


if __name__ == "__main__":
    text = pack(*sys.argv[1:4])
    heads = [x for x in text.splitlines() if x[0] != " "]
    print(len(heads), "entries,", sum("=" in x.split("|")[0] for x in heads), "forms,", len(text.encode()), "->", PACKED.stat().st_size)
    split()
