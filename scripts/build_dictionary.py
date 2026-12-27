"""Full English-Vietnamese dictionary from Vietnamese Wiktionary (CC BY-SA 4.0).

    python3 scripts/build_dictionary.py raw-wiktextract-data.jsonl.gz

rebuilds the packed file from https://kaikki.org/viwiktionary/rawdata.html.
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


def clean(text):
    return " ".join(str(text).replace("|", "/").replace("’", "'").split())


def pronunciation(entry):
    for sound in entry.get("sounds", []):
        text = sound.get("ipa", "")
        # Skip respellings such as "ûr′lē".
        if text and (text.startswith("/") or re.search("[ˈˌəɪæɑʊɛɔʃθðŋʒʌɜ]", text)) and not re.search("[′ʹāēīōūûĭĕŏ͞]", text):
            return clean(text.strip("/[] ").replace(".", "").replace("ɹ", "r"))
    return ""


def pack(source):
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
                gloss = clean((sense.get("glosses") or [""])[-1]).rstrip(".").strip()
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
            out.append(f"{word}|{entry['ipa']}|{title}".rstrip("|") if title else f"{word}|{entry['ipa']}")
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
    digest = hashlib.sha256(source + Path(__file__).read_bytes()).hexdigest()
    if stamp.exists() and stamp.read_text().split("\n")[-1] == digest:
        return
    parts, current = {}, None
    for line in lzma.decompress(source).decode().splitlines():
        if line[0] != " ":
            current = parts.setdefault(part_name(re.split(r"[|=]", line, maxsplit=1)[0]), [])
        current.append(line)
    folder.mkdir(exist_ok=True)
    for old in folder.glob("*.js"):
        old.unlink()
    for name, lines in parts.items():
        text = json.dumps("\n".join(lines), ensure_ascii=False)
        (folder / f"{name}.js").write_text(f'addWords("{name}",{text})\n')
    stamp.write_text("English-Vietnamese entries from Vietnamese Wiktionary contributors, "
                     "https://vi.wiktionary.org, extracted by https://kaikki.org, shortened for Daylish.\n"
                     "Licence: CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/\n" + digest)


if __name__ == "__main__":
    text = pack(sys.argv[1])
    heads = [x for x in text.splitlines() if x[0] != " "]
    print(len(heads), "entries,", sum("=" in x.split("|")[0] for x in heads), "forms,", len(text.encode()), "->", PACKED.stat().st_size)
    split()
