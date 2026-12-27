import json
import sys
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.nano import wire

TIMES = ("past", "habit", "present", "future", "opinion")
QUESTIONS = json.loads((ROOT / "scripts/nano/questions.json").read_text())


class WireTest(unittest.TestCase):
    def test_questions(self):
        self.assertEqual(Counter(q["time"] for q in QUESTIONS), dict.fromkeys(TIMES, 6))
        self.assertEqual(Counter(q["time"] for q in QUESTIONS if q["split"] == "test"),
                         dict.fromkeys(TIMES, 1))
        self.assertEqual(len({q["id"] for q in QUESTIONS}), 30)
        first = next(q for q in QUESTIONS if q["id"] == "yesterday")
        self.assertEqual((first["question"], first["split"]), ("What did you do yesterday?", "train"))

    def test_learner_text_cannot_break_the_format(self):
        self.assertEqual(wire.clean("I like\ntea | milk."), "I like tea / milk.")
        user = wire.messages("Q?", "habit", "I like\ntea | milk.")[1]["content"]
        self.assertEqual(user, "Question: Q?\nTime: habit\nAnswer: I like tea / milk.")

    def test_round_trip(self):
        line = wire.encode("fit", "tense", "I went home.")
        self.assertEqual(line, "fit|tense|I went home.")
        self.assertEqual(wire.decode(line, "I go home."),
                         dict(context="fit", kind="tense", correction="I went home."))

    def test_malformed_output_keeps_the_answer(self):
        for bad in ("", "fit|tense", "past|tense|I went.", "fit|magic|I went.", "fit|none|"):
            with self.subTest(bad=bad):
                self.assertEqual(wire.decode(bad, "I go."),
                                 dict(context="unsure", kind="none", correction="I go."))

    def test_unrelated_and_unsure_never_rewrite(self):
        self.assertEqual(wire.decode("unrelated|tense|The sky was blue.", "The sky is blue.")["correction"],
                         "The sky is blue.")


if __name__ == "__main__":
    unittest.main()
