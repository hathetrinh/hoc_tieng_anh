"""Compare prompt variants using versioned, local test cases."""
import argparse
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from src.tutor import server, skills


def cases(split):
    for line in (ROOT / "tests/tutor" / f"{split}.txt").read_text().splitlines():
        if line and not line.startswith("#"):
            group, status, text, *refs = line.split("|")
            yield group, status, text, refs or [text]


def score(reply, status, refs):
    text = reply["correction"]
    return {
        "context": reply["context"] == status,
        "sentence": text in refs if status != "language" else text == "",
    }


def run(model, version, split, output):
    server.MODEL = model
    rows = []
    for group, status, text, refs in cases(split):
        start = time.monotonic()
        try:
            reply = server.tutor(text, version)
            checks = score(reply, status, refs)
        except (OSError, KeyError, TypeError, ValueError) as error:
            reply = {"error": str(error)}
            checks = {"sentence": False, "context": False}
        row = dict(model=model, version=version, split=split, group=group, text=text,
                   expected=status, refs=refs, reply=reply, **checks,
                   seconds=round(time.monotonic() - start, 3))
        rows.append(row)
        print(json.dumps(row, ensure_ascii=False), file=output, flush=True)
    print(model, version, split, len(rows), "context", sum(r["context"] for r in rows),
          "sentence", sum(r["sentence"] for r in rows),
          "both", sum(r["sentence"] and r["context"] for r in rows), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--split", choices=["dev", "holdout", "stress"], default="dev")
    parser.add_argument("--versions", nargs="+", choices=list(skills.PROMPTS) + ["active"], default=["base", "review", "guided"])
    parser.add_argument("--models", nargs="+", choices=list(skills.ACTIVE), default=list(skills.ACTIVE))
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    with open(args.output, "w") as output:
        for model in args.models:
            for version in args.versions:
                run(model, skills.ACTIVE[model] if version == "active" else version, args.split, output)
