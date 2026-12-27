"""Ask the teacher to retype correct sentences the way Vietnamese learners do. The original is the correction."""
import argparse
import difflib
import json
from pathlib import Path
import random
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from scripts.nano import corrupt, generate, score, wire

HABITS = ["a verb form that Vietnamese does not have", "a missing or extra small word", "word order copied from Vietnamese",
          "a noun with the wrong number", "a wrong preposition", "a word of the wrong type, such as a noun for an adjective",
          "a missing verb be", "a wrong form after another verb", "a wrong word with a similar meaning", "a typing slip",
          "a missing or wrong article", "a verb that does not match its subject", "a wrong pronoun or possessive",
          "a wrong negative", "a wrong way to compare", "a wrong linking word", "a word translated directly from Vietnamese"]
LIST = {"type": "object", "properties": {"items": {"type": "array", "items": {
    "type": "object", "properties": {"typed": {"type": "string"}, "kind": {
        "type": "string", "enum": [kind for kind in wire.REASONS if kind != "none"]}},
    "required": ["typed", "kind"]}}}, "required": ["items"]}
CHECK = {"type": "object", "properties": {"corrected": {"type": "array", "items": {"type": "string"}}},
         "required": ["corrected"]}


def keep(row, typed, corrected):
    """typed must really be wrong, stay close to the original and keep its facts and time."""
    good = row["answer"]
    if score.canonical(typed) == score.canonical(good) or score.canonical(corrected) == score.canonical(typed):
        return False
    if (wire.clean(typed) != typed or not re.fullmatch(r"[A-Za-z][A-Za-z0-9 ,.'!?:-]+", typed)
            or score.facts(typed) != score.facts(good)):
        return False
    a, b = good.lower().split(), typed.lower().split()
    changed = sum(max(j - i, l - k) for tag, i, j, k, l in difflib.SequenceMatcher(None, a, b, False).get_opcodes()
                  if tag != "equal")
    if changed > max(2, len(a) // 2):
        return False
    past = r"\b(?:did|didn't|was|were|wasn't|weren't|had)\b|ed\b"
    is_past = lambda text: bool(corrupt.past_verbs(text) or re.search(past, text))
    # Without a time word, a present verb in a past answer is a wrong time and not a mistake.
    return bool(re.search(corrupt.MARKER, good, re.I)) or is_past(good) == is_past(typed)


def batch(model, rows, rng):
    listing = "\n".join(f"{i}. {row['answer']}" for i, row in enumerate(rows, 1))
    prompt = (f"These {len(rows)} sentences are correct. Retype each one the way a Vietnamese A1-B1 learner could write "
              f"it, with {rng.choice(['1 mistake', '1 or 2 mistakes', '2 or 3 mistakes'])}. "
              f"Prefer: {'; '.join(rng.sample(HABITS, 4))}. The mistakes must be realistic and clearly wrong in English. "
              "Keep every name and number, and keep the meaning clear so that a teacher would restore the original "
              "sentence. kind is the main mistake. Same order, one item for each sentence.\n\n" + listing)
    items = generate.call(model, prompt, LIST, 0.8, rng.randrange(1 << 30), 1200)["items"]
    if len(items) != len(rows):
        return []
    typed = [item["typed"].replace("’", "'").strip() for item in items]
    listing = "\n".join(f"{i}. {text}" for i, text in enumerate(typed, 1))
    fixed = generate.call(model, "Correct each sentence. Copy it exactly if it is already grammatical, natural English. "
                          f"Same order.\n\n{listing}", CHECK, 0, 1, 1200)["corrected"]
    if len(fixed) != len(rows):
        return []
    return [dict(row, answer=text, kind=item["kind"], source="error")
            for row, text, item, back in zip(rows, typed, items, fixed) if keep(row, text, back)]


def main(args):
    path = Path(args.output)
    made = [json.loads(line) for line in path.read_text().splitlines()] if path.exists() else []
    seen = {row["answer"].casefold() for row in made}
    rows = [json.loads(line) for name in ("correct", "context")
            for line in (ROOT / f"nano-work/{name}.jsonl").read_text().splitlines()]
    rows = [row for row in rows if row["context"] in ("fit", "time")]
    rng = random.Random(f"mistakes-{len(made)}")
    rng.shuffle(rows)
    count = len(made)
    with path.open("a") as output:
        for start in range(0, len(rows) - 9, 10):
            if count >= args.count:
                break
            try:
                found = batch(args.model, rows[start:start + 10], rng)
            except (OSError, ValueError, KeyError, TypeError) as error:
                print("skipped:", error, flush=True)
                continue
            for row in found:
                if row["answer"].casefold() not in seen:
                    seen.add(row["answer"].casefold())
                    count += 1
                    print(json.dumps(row), file=output, flush=True)
            print("kept", count, "from", start + 10, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=2400)
    parser.add_argument("--model", default="qwen3:14b")
    parser.add_argument("--output", default=str(ROOT / "nano-work/mistakes.jsonl"))
    main(parser.parse_args())
