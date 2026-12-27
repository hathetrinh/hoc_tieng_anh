"""Prompt and one-line reply format shared by Nano training and scoring."""
import re

from src.tutor.skills import REASONS

CONTEXTS = ("fit", "time", "unrelated", "unsure")
SYSTEM = "Correct the English answer."


def clean(text):
    return re.sub(r"\s+", " ", text.replace("|", "/")).strip()


def messages(question, time, answer):
    return [{"role": "system", "content": SYSTEM},
            {"role": "user", "content": f"Question: {question}\nTime: {time}\nAnswer: {clean(answer)}"}]


def encode(context, kind, correction):
    return f"{context}|{kind}|{clean(correction)}"


def decode(line, answer):
    parts = [part.strip() for part in line.strip().split("|")]
    if len(parts) != 3 or parts[0] not in CONTEXTS or parts[1] not in REASONS or not parts[2]:
        return dict(context="unsure", kind="none", correction=answer)
    context, kind, correction = parts
    if context in ("unrelated", "unsure"):
        return dict(context=context, kind="none", correction=answer)
    return dict(context=context, kind=kind, correction=correction)
