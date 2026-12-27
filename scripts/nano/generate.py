"""Ask the teacher model for training sentences and keep those it approves on a second look."""
import argparse
from collections import Counter
import json
from pathlib import Path
import random
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from scripts.nano import wire
from src.tutor import server, skills

QUESTIONS = [q for q in json.loads((ROOT / "scripts/nano/questions.json").read_text())
             if q["split"] == "train"]
PEOPLE = ["a high school student", "an office worker", "a mother of two", "a retired teacher", "a farmer",
          "a nurse", "a taxi driver", "a university student", "a shop owner", "a cook", "an engineer",
          "a football fan", "a shy person", "someone who loves animals", "someone who is very busy"]
SHAPES = ["very short sentences of 3 to 6 words", "sentences with because, so or but",
          "sentences about other people (my mother, my friend, he, she, they)", "negative sentences",
          "sentences with numbers, times or places", "two short sentences in each answer",
          "sentences with objects that need a, an or the", "varied sentence openings",
          "sentences with am, is, are, was or were where natural"]
# Words and patterns that learners often get wrong. The teacher uses them correctly and corrupt.py breaks them.
FOCUS = ["beautiful", "healthy", "dangerous", "important", "peaceful", "convenient", "bored", "tired", "interesting",
         "exciting", "relaxing", "interested in", "good at", "good for", "bad for", "afraid of", "proud of", "depends on",
         "married to", "different from", "similar to", "famous for", "full of", "close to", "arrive at", "on foot",
         "by bus", "look after", "look at", "wait for", "think about", "advice", "information", "money", "traffic",
         "much time", "much money", "a lot of", "a few", "well", "carefully", "quickly", "easily", "regularly", "hard",
         "tall", "tell", "speak English", "take photos", "make friends", "do my homework", "have a party", "borrow",
         "teach", "other people", "every day", "too noisy", "so happy", "each other", "would like to", "let me",
         "helps me", "makes me", "years old", "one of my friends", "his", "her", "their", "our", "them", "us",
         "my mother's", "my friend's", "free time", "part-time job", "don't", "doesn't", "didn't", "am not", "never",
         "Because (first word), then a comma", "Although (first word), then a comma", "the biggest", "the best",
         "the most beautiful", "taller than", "more expensive than", "gave me", "told me", "for two years",
         "very much", "there are many", "my friends and I", "as well as", "want to", "decided to", "enjoy ...ing"]
LIST = {"type": "object", "properties": {"answers": {
    "type": "array", "minItems": 10, "maxItems": 10, "items": {"type": "string"}}}, "required": ["answers"]}
CHECK = {"type": "object", "properties": {"checks": {"type": "array", "items": {
    "type": "object", "properties": {
        "corrected": {"type": "string"},
        "context": {"type": "string", "enum": ["fit", "time", "unrelated"]}},
    "required": ["corrected", "context"]}}}, "required": ["checks"]}
RULES = """You check answers to the question: {question}
For every numbered answer return corrected and context, in the same order.
corrected: copy the answer exactly if it is grammatical, natural English. Otherwise fix it.
context: fit = it answers the question. {time}
unrelated = it does not answer the question at all."""
TIME = {"past": "time = it tells an activity, but in the present or future instead of the past.",
        "habit": "time = it tells one past or future event instead of a habit.",
        "present": "time = it tells a past or future activity instead of the present.",
        "future": "time = it tells a past or present activity instead of the future.",
        "opinion": "Never use time for this question."}
WRONG = {"past": ["what they do every day", "what they are doing now", "what they will do next week"],
         "habit": ["one thing they did in the past", "one thing they will do in the future"],
         "present": ["something they did in the past", "something they will do in the future"],
         "future": ["something they already did in the past", "what they do every day"]}
# Wrong-time answers to these questions must stay on this topic. Other questions accept any activity.
ABOUT = {"dinner": "eating dinner or other meals", "holiday": "holidays and trips",
         "childhood": "hobbies, games and play", "work": "how they travel to work or school",
         "family": "their mother or their father", "exercise": "exercise and sport",
         "wearing": "the clothes they wear, wore or will wear", "learning": "learning a skill or a subject",
         "job": "a job they have or had", "trip": "travel to cities or countries"}
NO_TIME = {"room", "friend"}  # A wrong time cannot be told apart from another topic here.
TOPICS = ["the weather", "a cat", "a phone", "mathematics", "a bridge", "shoes", "a bank", "the ocean",
          "a neighbor", "a broken chair", "the price of milk", "a famous singer", "a hospital", "trees"]


def call(model, prompt, schema, temperature, seed, limit=900):
    body = json.dumps({"model": model, "stream": False, "think": False, "format": schema,
                       "options": {"temperature": temperature, "seed": seed, "num_predict": limit,
                                   "num_ctx": 4096},
                       "messages": [{"role": "user", "content": prompt}]}).encode()
    with server.urlopen("http://127.0.0.1:11434/api/chat", body, timeout=300) as response:
        return json.loads(json.load(response)["message"]["content"])


def time_rule(question):
    rule = TIME[question["time"]]
    about = ABOUT.get(question["id"])
    return f"{rule} It must still be about {about}; otherwise it is unrelated." if about else rule


def jobs(kind):
    contexts = ["fit"] if kind in ("correct", "focus") else ["time", "unrelated"]
    return [(q, c) for q in QUESTIONS for c in contexts
            if not (c == "time" and (q["time"] == "opinion" or q["id"] in NO_TIME))]


def write_prompt(question, context, rng, focus=False):
    person, shape = rng.choice(PEOPLE), rng.choice(SHAPES)
    if focus:
        shape = "sentences that each use one of these: " + "; ".join(rng.sample(FOCUS, 5))
    if context == "fit":
        task = f'Write 10 different answers to the question "{question["question"]}" by {person}.'
    elif context == "time":
        about = ABOUT.get(question["id"])
        about = f" Every sentence must be about {about}." if about else ""
        task = (f'Ignore the time in the question "{question["question"]}". Write 10 sentences in which {person} '
                f'tells {rng.choice(WRONG[question["time"]])}.{about} Do not mention the question.')
    else:
        task = (f'Write 10 plain statements about {" or ".join(rng.sample(TOPICS, 3))}. They must not be an '
                f'answer to the question "{question["question"]}".')
    return (f"{task}\nUse correct, natural, simple English for A1-B1 learners. Prefer {shape}. "
            "Each item is one answer of 3 to 16 words with final punctuation. No numbering, no quotes, "
            "no repeated ideas.")


# "I don't walk, I ride my bike." is a common comma splice that the teacher lets through.
SPLICE = r"^(?:I|We|They|He|She|It|My \w+) [^,]*, (?:I|we|they|he|she|it)\b[^,]*$"


def usable(text):
    return (not re.search(SPLICE, text) and 3 <= len(text.split()) <= 18 and re.fullmatch(r"[A-Z][A-Za-z0-9 ,.'!?:-]+[.!?]", text)
            and skills.normalize(text) == text and wire.clean(text) == text)


def batch(model, question, context, rng, focus=False):
    """Return the approved sentences and how many were rejected."""
    seed = rng.randrange(1 << 30)
    answers = call(model, write_prompt(question, context, rng, focus), LIST, 0.8, seed)["answers"]
    answers = [text.replace("’", "'").strip() for text in answers]
    answers = list(dict.fromkeys(text for text in answers if usable(text)))
    if not answers:
        return [], 10
    prompt = RULES.format(question=question["question"], time=time_rule(question))
    listing = "\n".join(f"{i}. {text}" for i, text in enumerate(answers, 1))
    checks = call(model, f"{prompt}\n\n{listing}", CHECK, 0, 1)["checks"]
    if len(checks) != len(answers):
        return [], 10
    kept = [text for text, check in zip(answers, checks)
            if check["corrected"].strip() == text and check["context"] == context]
    return kept, 10 - len(kept)


def main(args):
    path = Path(args.output)
    path.parent.mkdir(exist_ok=True)
    rows = [json.loads(line) for line in path.read_text().splitlines()] if path.exists() else []
    seen, have = {row["answer"].casefold() for row in rows}, Counter(
        (row["question_id"], row["context"]) for row in rows)
    todo_jobs = jobs(args.kind)
    per_job, rejected, misses = -(-args.count // len(todo_jobs)), 0, Counter()
    rng = random.Random(f"{args.kind}-{len(rows)}")
    with path.open("a") as output:
        while todo := [job for job in todo_jobs if have[job[0]["id"], job[1]] < per_job and misses[job[0]["id"], job[1]] < 12]:
            for question, context in todo:
                key = question["id"], context
                try:
                    kept, bad = batch(args.model, question, context, rng, args.kind == "focus")
                except (OSError, ValueError, KeyError, TypeError) as error:
                    print("skipped:", error, flush=True)
                    kept, bad = [], 10
                fresh = [text for text in kept if text.casefold() not in seen]
                misses[key] = misses[key] + 1 if len(fresh) < 2 else 0
                rejected += bad + len(kept) - len(fresh)
                for text in fresh[:per_job - have[key]]:
                    seen.add(text.casefold())
                    have[key] += 1
                    row = dict(id=f"{question['id']}-{args.kind if args.kind == 'focus' else context}-{have[key]}", question_id=question["id"], answer=text,
                               context=context, correction=text, kind="none", source="context" if args.kind == "context" else "correct")
                    print(json.dumps(row), file=output, flush=True)
            print("kept", sum(have.values()), "of", per_job * len(todo_jobs), "rejected", rejected, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--kind", choices=["correct", "context", "focus"], required=True)
    parser.add_argument("--count", type=int, required=True)
    parser.add_argument("--model", default="qwen3:14b")
    parser.add_argument("--output", required=True)
    main(parser.parse_args())
