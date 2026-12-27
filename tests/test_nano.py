import json
import sys
import unittest
from collections import Counter
from pathlib import Path
from random import Random

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.nano import corrupt, wire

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


class CorruptTest(unittest.TestCase):
    def test_each_rule(self):
        for rule, before, after in [
            ("drop_article", "I bought a book.", "I bought book."),
            ("extra_article", "I stayed at home.", "I stayed at the home."),
            ("base_verb", "I went home yesterday.", "I go home yesterday."),
            ("regularized", "I went home.", "I goed home."),
            ("did_past", "I didn't go home.", "I didn't went home."),
            ("third_person", "She goes to school.", "She go to school."),
            ("third_person", "My mother always watches TV.", "My mother always watch TV."),
            ("drop_be", "I am tired.", "I tired."),
            ("drop_be", "They're reading.", "They reading."),
            ("drop_plural", "I have two cats.", "I have two cat."),
            ("wrong_preposition", "I rest on Sunday.", "I rest in Sunday."),
            ("drop_preposition", "I listen to music.", "I listen music."),
            ("move_adverb", "I like coffee very much.", "I very like coffee."),
            ("move_adverb", "I went home yesterday.", "I yesterday went home."),
        ]:
            with self.subTest(rule=rule, before=before):
                self.assertEqual(corrupt.RULES[rule](before, Random(1)), after)

    def test_misspelling(self):
        broken = corrupt.RULES["misspell"]("I met Jennifer yesterday.", Random(3))
        self.assertIn("I met Jennifer ", broken)
        self.assertNotIn("yesterday", broken)
        self.assertIsNone(corrupt.RULES["misspell"]("I ate rice.", Random(1)))

    def test_sentences_that_would_stay_correct_are_skipped(self):
        for rule, text in [("base_verb", "I had had lunch."), ("base_verb", "I was reading a book."),
                           # Without a past marker this is a time error, which must not be rewritten.
                           ("base_verb", "I went to work."), ("drop_article", "I like the dogs."),
                           ("did_past", "I didn't put it there."), ("third_person", "I go home."),
                           ("drop_plural", "I like cats.")]:
            with self.subTest(rule=rule, text=text):
                self.assertIsNone(corrupt.RULES[rule](text, Random(1)))

    def test_corrupt_is_repeatable_and_changes_the_sentence(self):
        text = "Yesterday I went to a big market with two friends."
        for count in (1, 2, 3):
            broken, kind = corrupt.corrupt(text, Random(count), count)
            self.assertEqual((broken, kind), corrupt.corrupt(text, Random(count), count))
            self.assertNotEqual(broken, text)
            self.assertIn(kind, wire.REASONS)
        self.assertIsNone(corrupt.corrupt("Yes.", Random(1), 1))


if __name__ == "__main__":
    unittest.main()
