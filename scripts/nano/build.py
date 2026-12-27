"""Mix teacher sentences and learner errors into MLX chat files."""
import json
from pathlib import Path
import random
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from scripts.eval_tutor import cases
from scripts.nano import corrupt, generate, wire

QUESTIONS = {q["id"]: q for q in json.loads((ROOT / "scripts/nano/questions.json").read_text())}


def banned_sentences():
    texts = [json.loads(line) for line in (ROOT / "tests/nano/test.jsonl").read_text().splitlines()]
    found = {text for row in texts for text in [row["answer"], *row["accepted"]]}
    found |= {text for split in ("dev", "holdout", "stress") for _, _, answer, refs in cases(split)
              for text in [answer, *refs]}
    return {text.casefold() for text in found}


def scramble(row, rng):
    """Word salad whose meaning cannot be recovered with confidence."""
    words = re.findall(r"[\w']+", row["answer"].lower())
    rng.shuffle(words)
    text = " ".join(words)
    text = text[:1].upper() + text[1:] + "."
    return dict(row, answer=text, correction=text, context="unsure", kind="none", source="context")


# Narrow questions by topic. An answer to one topic does not answer a question from another.
NARROW = {"dinner": "food", "food": "food", "holiday": "travel", "trip": "travel", "city": "travel",
          "season": "travel", "work": "work", "job": "work", "learning": "work", "english": "work",
          "exercise": "work", "room": "room", "wearing": "clothes", "phones": "phones"}


def mismatch(rows, count, rng):
    """Pair good answers with a question about another topic, so topic words alone do not decide."""
    pool = [r for r in rows if r["question_id"] in NARROW and len(r["answer"].split()) >= 5]
    moved = []
    for row in rng.sample(pool, min(count, len(pool))):
        others = [q for q, topic in NARROW.items() if topic != NARROW[row["question_id"]]]
        moved.append(dict(row, question_id=rng.choice(others), context="unrelated", source="context"))
    return moved


OPENERS = {"yesterday": "Yesterday", "weekend": "Last weekend", "dinner": "Last night"}


def mark_past(row):
    """Name the time in a past answer. Only then is a present verb a mistake and not another time."""
    text = row["answer"]
    opener = OPENERS.get(row["question_id"])
    if (not opener or re.search(corrupt.MARKER, text, re.I) or len(corrupt.past_verbs(text)) != 1
            or not re.match(r"I [a-z]+ ", text)):
        return None
    text = f"{opener} {text}"
    return dict(row, answer=text, correction=text)


def cap_spelling(rows, size):
    """Put at most 20% spelling mistakes in the first size rows."""
    spelling = [r for r in rows if r["kind"] == "spelling"]
    other = [r for r in rows if r["kind"] != "spelling"]
    cut = min(len(spelling), round(size * .2))
    return spelling[:cut] + other + spelling[cut:]


def build(rows, banned, seed):
    rng = random.Random(seed)
    rows = [row for row in rows if QUESTIONS[row["question_id"]]["split"] == "train"
            and row["answer"].casefold() not in banned and generate.usable(row["answer"])]
    rng.shuffle(rows)
    corrupt.KNOWN |= {word for row in rows for word in re.findall(r"[a-z]{4,}", row["answer"].lower())}
    rows += [marked for row in rows if row["source"] == "correct" and (marked := mark_past(row))]
    rng.shuffle(rows)
    pools = dict(correct=[r for r in rows if r["source"] == "correct"], error=[],
                 context=[r for r in rows if r["source"] == "context"])
    salad = [r for r in pools["correct"] if len(r["answer"].split()) >= 6]
    pools["context"] += [scramble(r, rng) for r in salad[:len(pools["context"]) // 4]]
    pools["context"] += mismatch(pools["correct"], len(pools["context"]) // 4, rng)
    rng.shuffle(pools["context"])
    seen = set(banned)
    for repeat in range(6):  # A sentence may be broken in up to six ways.
        # Time answers can contain mistakes too. Their correction keeps the tense.
        for row in pools["correct"] + [r for r in pools["context"] if r["context"] == "time"]:
            broken = corrupt.corrupt(row["answer"], rng, rng.choice([1, 1, 1, 2, 2, 3]))
            if broken and broken[0].casefold() not in seen:
                seen.add(broken[0].casefold())
                pools["error"].append(dict(row, answer=broken[0], kind=broken[1], source="error"))
    share = dict(correct=.35, error=.45, context=.20)
    size = min(8000, *(int(len(pools[name]) / part) for name, part in share.items()))
    pools["error"] = cap_spelling(pools["error"], round(size * share["error"]))
    ids = sorted({row["id"] for row in rows})
    rng.shuffle(ids)
    valid = set(ids[:round(len(ids) * .05)])
    data = dict(train=[], valid=[])
    for name, part in share.items():
        for row in pools[name][:round(size * part)]:
            data["valid" if row["id"] in valid else "train"].append(row)
    for part in data.values():
        rng.shuffle(part)
    return data


def chat(row):
    question = QUESTIONS[row["question_id"]]
    return {"messages": [*wire.messages(question["question"], question["time"], row["answer"]),
                         {"role": "assistant", "content":
                          wire.encode(row["context"], row["kind"], row["correction"])}]}


if __name__ == "__main__":
    rows = [json.loads(line) for name in ("correct", "context")
            for line in (ROOT / f"nano-work/{name}.jsonl").read_text().splitlines()]
    folder = ROOT / "nano-work/data"
    folder.mkdir(exist_ok=True)
    for name, part in build(rows, banned_sentences(), 7).items():
        (folder / f"{name}.jsonl").write_text(
            "".join(json.dumps(chat(row), ensure_ascii=False) + "\n" for row in part))
        print(name, len(part))
