"""Print the saved step with the lowest validation loss in an mlx-lm training log."""
import re
import sys


def best(log, every=200):
    """Accepts the plain log (Iter 200: Val loss 0.08) and the terminal table (200 val 0.08)."""
    text = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", log)
    found = re.findall(r"^\s*(?:Iter\s+)?(\d+):?\s+val(?:\s+loss)?\s+([\d.]+\d)", text, re.M | re.I)
    saved = [(float(loss), int(step)) for step, loss in found if int(step) and int(step) % every == 0]
    if not saved:
        raise SystemExit("No validation loss found in the log")
    return min(saved)[1]


if __name__ == "__main__":
    print(f"{best(open(sys.argv[1]).read()):07d}")
