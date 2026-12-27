"""Stream part of C4_200M and keep short, everyday correction pairs for the first training stage.

Edits: C4_200M (Stahlberg and Kumar, 2021), CC BY 4.0. Sentences: C4, ODC-BY and Common Crawl terms.
The 15 GB archive is never downloaded whole: shards are read with HTTP range requests.
"""
import argparse
import difflib
import io
import json
import random
import re
import sys
import urllib.request
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from scripts.nano.build import banned_sentences

URL = "https://huggingface.co/datasets/liweili/c4_200m/resolve/1b0382449b4273d9de8e6d6ad15ca6873884758a/data.zip"
SYSTEM = "Correct the English sentence."
PEOPLE = re.compile(r"\b(i|my|me|we|our|us|he|she|his|her|him|they|their|them|you|your|it|there|people|friends?|family)\b", re.I)
WEB = re.compile(
    r"\b(click|website|site|blog|posts?|page|download|subscribe|e-?mail|online|cookies?|privacy|browser|login|links?|"
    r"comments?|customers?|clients?|products?|services?|shipping|orders?|sale|sex\w*|porn\w*|casino|bet|kill\w*|"
    r"rape\w*|drugs?|god|jesus|lord)\b", re.I)
PLAIN = re.compile(r"[A-Z][A-Za-z',; -]*[.!?]")


def words(text):
    return re.findall(r"[a-z']+", text.lower())


def keep(source, target):
    a, b = words(source), words(target)
    if a == b or not (4 <= len(b) <= 18 and 3 <= len(a) <= 20):
        return False
    if not PLAIN.fullmatch(target) or not re.fullmatch(r"[A-Za-z',;.!? -]+", source):
        return False
    # A capital inside the sentence is nearly always a name.
    if any(w[0].isupper() and not re.match(r"I\b", w) for w in target.split()[1:]):
        return False
    if not PEOPLE.search(target) or WEB.search(target) or WEB.search(source):
        return False
    changed = sum(max(i2 - i1, j2 - j1) for tag, i1, i2, j1, j2
                  in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if tag != "equal")
    return changed <= 3 and changed / len(b) <= 0.4


def simple_words():
    """The words our own A1-B1 sentences use."""
    found = set()
    for name in ("correct", "focus", "context"):
        for line in open(f"nano-work/{name}.jsonl"):
            found.update(words(json.loads(line)["answer"]))
    return found


def fair(source, target, simple):
    """Every new word is common or close to a word it replaces, and at most one word is hard."""
    a, b = words(source), words(target)
    if sum(w not in simple for w in b) > 1:
        return False
    old = set(a) - set(b)
    return all(w in simple or difflib.get_close_matches(w, old, 1, 0.7) for w in set(b) - set(a))


def chat(source, target):
    return {"messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": source},
                         {"role": "assistant", "content": target}]}


class Remote(io.RawIOBase):
    """A read-only file over HTTP range requests."""

    def __init__(self, url):
        self.url, self.at = url, 0
        with urllib.request.urlopen(urllib.request.Request(url, headers={"Range": "bytes=0-0"}), timeout=60) as reply:
            self.size = int(reply.headers["Content-Range"].split("/")[1])

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, offset, whence=0):
        self.at = {0: 0, 1: self.at, 2: self.size}[whence] + offset
        return self.at

    def readinto(self, buffer):
        if self.at >= self.size:
            return 0
        end = min(self.at + len(buffer), self.size) - 1
        for attempt in range(5):
            try:
                request = urllib.request.Request(self.url, headers={"Range": f"bytes={self.at}-{end}"})
                with urllib.request.urlopen(request, timeout=60) as reply:
                    if reply.status != 206:
                        raise OSError(f"no range support: {reply.status}")
                    data = reply.read()
                break
            except OSError:
                if attempt == 4:
                    raise
        buffer[:len(data)] = data
        self.at += len(data)
        return len(data)


def pairs(shard):
    archive = zipfile.ZipFile(io.BufferedReader(Remote(URL), 1 << 23))
    member = sorted(archive.namelist())[shard]
    for line in io.TextIOWrapper(archive.open(member), encoding="utf-8", errors="replace"):
        fields = line.rstrip("\n").split("\t")
        if len(fields) == 2:
            yield fields[0].strip(), fields[1].strip()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=120000)
    parser.add_argument("--shard", type=int, default=0)
    parser.add_argument("--output", default="nano-work/general")
    options = parser.parse_args()
    banned, simple, seen, rows, read = banned_sentences(), simple_words(), set(), [], 0
    for source, target in pairs(options.shard):
        read += 1
        if read % 500000 == 0:
            print("read", read, "kept", len(rows), flush=True)
        key = " ".join(words(target))
        if key in seen or not keep(source, target) or not fair(source, target, simple):
            continue
        if source.casefold() in banned or target.casefold() in banned:
            continue
        seen.add(key)
        # One in four stays correct, so the model also learns to leave good sentences alone.
        rows.append(chat(target if len(rows) % 4 == 3 else source, target))
        if len(rows) == options.count:
            break
    random.Random(7).shuffle(rows)
    folder = Path(options.output)
    folder.mkdir(parents=True, exist_ok=True)
    for name, part in (("valid", rows[:1000]), ("train", rows[1000:])):
        with open(folder / f"{name}.jsonl", "w") as f:
            f.writelines(json.dumps(row, ensure_ascii=False) + "\n" for row in part)
        print(name, len(part))
    print("read", read)


if __name__ == "__main__":
    main()
