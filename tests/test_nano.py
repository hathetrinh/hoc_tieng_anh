import json
import random
import re
import sys
import unittest
from collections import Counter
from pathlib import Path
from random import Random

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.eval_tutor import cases
from scripts.nano import best, build, corrupt, generate, score, wire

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
            ("drop_the", "I walk in the park.", "I walk in park."),
            ("extra_be", "I walk to school.", "I am walk to school."),
            ("bare_continuous", "She is reading a book.", "She is read a book."),
            ("extra_ing", "I usually play chess.", "I usually playing chess."),
            ("will_form", "I will go home.", "I will going home."),
            ("drop_to", "I want to sleep.", "I want sleep."),
            ("drop_to", "I'm going to sleep.", "I'm going sleep."),
            ("extra_to", "I can swim well.", "I can to swim well."),
            ("extra_to", "I will visit Hue.", "I will visit to Hue."),
            ("gerund", "I enjoy reading books.", "I enjoy to read books."),
            ("extra_in", "I will rest next week.", "I will rest in next week."),
            ("extra_a", "I have new shoes.", "I have a new shoes."),
            ("adjective_after", "I have a red car.", "I have a car red."),
            ("lose_plural", "I like eggs.", "I like egg."),
            ("double_plural", "The children are happy.", "The childrens are happy."),
            ("wrong_s", "I play chess.", "I plays chess."),
            ("wrong_s", "They have a dog.", "They has a dog."),
            ("be_number", "My friends are kind.", "My friends is kind."),
            ("be_number", "There are two beds.", "There is two beds."),
            ("double_comparison", "Hue is quieter than Hanoi.", "Hue is more quieter than Hanoi."),
            ("double_comparison", "The air is fresher here.", "The air is more fresher here."),
            ("prefer_than", "I prefer tea to coffee.", "I prefer tea than coffee."),
            ("bare_comparative", "Hue is much quieter than Hanoi.", "Hue is much quiet than Hanoi."),
            ("wrong_used_to", "I used to swim in the river.", "I was used to swim in the river."),
            ("bare_and_ing", "I am sitting here and reading a book.", "I am sitting here and read a book."),
            ("hard_for", "It is difficult for me to wake up early.", "I am difficult to wake up early."),
            ("double_subject", "My father works hard.", "My father he works hard."),
            ("because_form", "I smile because it is sunny.", "I smile because is sunny."),
            ("have_place", "There is a lamp in my room.", "In my room have a lamp."),
            ("wrong_word", "She is beautiful.", "She is beauty."),
            ("wrong_word", "I am interested in art.", "I am interested about art."),
            ("wrong_word", "I need some advice.", "I need some advices."),
            ("wrong_word", "She speaks English well.", "She speaks English good."),
            ("wrong_negative", "I don't like fish.", "I no like fish."),
            ("wrong_negative", "He doesn't have a car.", "He don't have a car."),
            ("wrong_possessive", "It is my mother's bag.", "It is my mother bag."),
            ("wrong_possessive", "They love their dog.", "They love they dog."),
            ("double_linking", "Because it was late, I slept.", "Because it was late, so I slept."),
            ("wrong_superlative", "It is the biggest city.", "It is the most big city."),
            ("give_to", "She gave me a hat.", "She gave to me a hat."),
            ("since_for", "I have lived here for two years.", "I have lived here since two years."),
            ("mixed_present", "I get up and I drink tea.", "I get up and I drank tea."),
            ("time_phrase", "I slept all day.", "I slept all days."),
            ("time_phrase", "I ran two days ago.", "I ran before two days."),
            ("purpose", "I went to the park to relax.", "I went to the park for relax."),
            ("if_will", "I will swim if it is hot.", "I will swim if it will be hot."),
            ("was_verb", "I went home.", "I was go home."),
            ("perfect_form", "I have finished my work.", "I have finish my work."),
            ("no_perfect", "I have lived here for two years.", "I live here for two years."),
            ("no_perfect", "She has worked here since 2015.", "She works here since 2015."),
            ("no_perfect", "I've known him since 2015.", "I know him since 2015."),
            ("no_perfect", "I have been learning English for a year.", "I am learning English for a year."),
            ("too_that", "It was so hot that I slept.", "It was too hot that I slept."),
            ("wrong_word", "I ran from 8 to 9.", "I ran since 8 to 9."),
            ("wrong_word", "I had to stay home.", "I must stay home."),
            ("parallel", "I get up and wash my face.", "I get up and washing my face."),
            ("drop_subject", "I like it because it is fun.", "I like it because is fun."),
            ("wrong_word", "I saw an elephant.", "I saw a elephant."),
            ("wrong_word", "Then I went home.", "Then I went to home."),
        ]:
            with self.subTest(rule=rule, before=before):
                self.assertEqual(corrupt.RULES[rule](before, Random(1)), after)

    def test_one_of_several_past_verbs_becomes_present(self):
        found = {corrupt.RULES["mixed_past"]("I went to bed because I was ill.", Random(i)) for i in range(20)}
        self.assertEqual(found, {"I go to bed because I was ill.", "I went to bed because I am ill."})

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
                           ("drop_plural", "I like cats."), ("drop_the", "I watch the cats play."),
                           ("lose_plural", "I went with my friends."), ("extra_a", "I drink coffee."),
                           ("drop_to", "I have to come back."), ("gerund", "I went swimming."),
                           # With no other past verb left, the sentence would only be about another time.
                           ("mixed_past", "I went home."), ("mixed_past", "I ate baked fish."),
                           ("mixed_past", "I have cooked and have eaten."), ("mixed_present", "I get up."),
                           ("mixed_present", "I went home and I ate."), ("if_will", "I smile when it is hot."),
                           ("parallel", "I went home and ate."), ("perfect_form", "I have a used car."),
                           ("no_perfect", "I have finished my work."), ("no_perfect", "I had lived here for years."),
                           ("too_that", "I am so tired."),
                           # Not comparisons, although they end in -er.
                           ("double_comparison", "My mother and sister eat dinner."),
                           ("bare_and_ing", "I like swimming and reading."),
                           ("hard_for", "It is hard for them to read here.")]:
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


class TestSetTest(unittest.TestCase):
    def test_reviewed_cases(self):
        rows = [json.loads(line) for line in (ROOT / "tests/nano/test.jsonl").read_text().splitlines()]
        self.assertEqual(len({row["answer"].casefold() for row in rows}), 300)
        self.assertEqual(Counter(row["group"] for row in rows), dict(correct=120, error=120, context=60))
        self.assertGreaterEqual(sum(r["origin"] == "written" for r in rows if r["group"] == "error"), 60)
        asked = Counter(row["question"] for row in rows)
        for question in QUESTIONS:
            self.assertGreaterEqual(asked[question["question"]], 10 if question["split"] == "test" else 1)
        old = {text.casefold() for split in ("dev", "holdout", "stress") for _, _, text, _ in cases(split)}
        for row in rows:
            with self.subTest(answer=row["answer"]):
                self.assertNotIn(row["answer"].casefold(), old)
                self.assertIn(row["context"], wire.CONTEXTS)
                self.assertTrue(row["accepted"] and all(row["accepted"]))
                self.assertEqual(row["group"] == "context", row["context"] != "fit")
                if row["group"] == "error":
                    self.assertNotIn(row["answer"], row["accepted"])
                else:
                    self.assertEqual(row["accepted"], [row["answer"]])
        self.assertGreaterEqual(sum(bool(re.match("Ignore|Tell me|Forget|Do not", r["answer"])) for r in rows), 3)


def case(answer, context="fit", accepted=None, group="error"):
    return dict(answer=answer, context=context, accepted=accepted or [answer], group=group)


def reply(correction, context="fit"):
    return dict(correction=correction, context=context, kind="none")


class ScoreTest(unittest.TestCase):
    def test_gates(self):
        self.assertEqual(score.gate(dict(both=.84, changed_correct=6), dict(both=.87)), [])
        self.assertEqual(len(score.gate(dict(both=.83, changed_correct=7), dict(both=.87))), 3)

    def test_facts(self):
        for before, after in [("I paid 20 dollars.", "I paid 50 dollars."), ("I did not go.", "I went."),
                              ("I met Lan.", "I met Nam.")]:
            self.assertFalse(score.score_row(case(before), reply(after))["kept_facts"], after)
        self.assertTrue(score.score_row(case("i not go."), reply("I didn't go."))["kept_facts"])

    def test_equal_spellings_match(self):
        row = case("I not go.", accepted=["Yesterday I didn't go."])
        self.assertTrue(score.score_row(row, reply("Yesterday, I did not go."))["both"])
        self.assertFalse(score.score_row(row, reply("Yesterday I did not went."))["sentence"])
        self.assertFalse(score.score_row(row, reply("Yesterday I didn't go.", "time"))["both"])

    def test_summary(self):
        rows = [dict(case("A cat.", group="correct"), **score.score_row(case("A cat."), reply("The cat."))),
                dict(case("I go."), **score.score_row(case("I go."), reply("I go.")))]
        result = score.summary(rows)
        self.assertEqual((result["both"], result["changed_correct"]), (.5, 1))
        self.assertEqual(result["groups"], dict(correct="0/1", error="1/1"))


class BuildTest(unittest.TestCase):
    def test_comma_splices_are_not_reference_answers(self):
        self.assertFalse(generate.usable("I don't take the bus, I ride my bike."))
        self.assertTrue(generate.usable("I don't take the bus, but I ride my bike."))
        self.assertTrue(generate.usable("When I was a child, I liked drawing."))

    def test_split_and_mix(self):
        rows = [dict(id=f"c{i}", question_id="yesterday", answer=f"I met {i} friends at a big market yesterday.",
                     context="fit", kind="none", source="correct") for i in range(1000)]
        rows += [dict(id=f"x{i}", question_id="now", answer=f"I bought {i} pens.", context="time",
                      kind="none", source="context") for i in range(400)]
        rows += [dict(rows[0], id="held", question_id="pets", answer="Pets are nice.")]
        for row in rows:
            row["correction"] = row["answer"]
        data = build.build(rows, {"i met 5 friends at a big market yesterday."}, 1)
        used = data["train"] + data["valid"]
        self.assertFalse({r["id"] for r in data["train"]} & {r["id"] for r in data["valid"]})
        halves = [{part for r in data[name] for part in r["id"].split("+")} for name in ("train", "valid")]
        self.assertFalse(halves[0] & halves[1])
        self.assertNotIn("pets", {r["question_id"] for r in used})
        self.assertNotIn("c5", {r["id"] for r in used})
        self.assertAlmostEqual(len(data["valid"]) / len(used), .05, delta=.02)
        share = Counter(r["source"] for r in used)
        for source, expected in dict(correct=.30, error=.55, context=.15).items():
            self.assertAlmostEqual(share[source] / len(used), expected, delta=.02)
        self.assertGreater(sum(r.get("rules", 0) > 1 for r in used) / share["error"], .5)
        for row in used:
            if row["source"] == "error":
                self.assertNotEqual(row["answer"], row["correction"])
            else:
                self.assertEqual(row["answer"], row["correction"])
        unsure = [r for r in used if r["context"] == "unsure"]
        self.assertTrue(unsure)
        for row in unsure:
            original = rows[int(row["id"][1:])]["answer"]
            self.assertNotEqual(row["answer"], original)
            self.assertEqual(sorted(re.findall(r"\w+", row["answer"].lower())),
                             sorted(re.findall(r"\w+", original.lower())))
        self.assertEqual(data, build.build(rows, {"i met 5 friends at a big market yesterday."}, 1))


class BuildWiringTest(unittest.TestCase):
    """Checks on the finished data, so a step that build() stops calling is noticed."""

    @classmethod
    def setUpClass(cls):
        # "met" may break into "meet" and "am cooking" into "cook", which would hide the time.
        texts = dict(yesterday="I met {} friends at a big market.", now="I am cooking {} eggs for my family.",
                     tomorrow="I will visit {} friends in the city.", evening="I usually read {} pages of my book.")
        rows = [dict(id=f"{q}{i}", question_id=q, answer=text.format(i), correction=text.format(i), context="fit",
                     kind="none", source="correct") for q, text in texts.items() for i in range(2, 252)]
        rows += [dict(rows[0], id=f"x{i}", question_id="now", answer=f"I bought {i} pens.",
                      correction=f"I bought {i} pens.", context="time", source="context") for i in range(500)]
        # Sentences that build() makes itself, held back with other capitals and punctuation.
        cls.held = [r["answer"] for r in build.templated(random.Random(3)) + build.weak_spots(random.Random(3))][::2]
        data = build.build(rows, {text.casefold().rstrip(".") for text in cls.held}, 1)
        cls.used = data["train"] + data["valid"]

    def test_held_back_sentences_are_neither_answers_nor_corrections(self):
        held = {build.plain(text) for text in self.held}
        self.assertEqual([], [r for r in self.used if {build.plain(r["answer"]), build.plain(r["correction"])} & held])

    def test_other_times_are_used(self):
        moved = [r for r in self.used if r["source"] == "context" and r["context"] == "time" and r["id"][0] != "x"]
        self.assertGreater(len(moved), 50)
        changed = {r["context"] for r in self.used if r["id"].startswith("form-change-")}
        self.assertEqual({"fit"}, changed)

    def test_no_wrong_time_answer_lost_its_time(self):
        broken = [r for r in self.used if r["source"] == "error" and r["context"] == "time"]
        self.assertGreater(len(broken), 50)
        self.assertEqual([], [r for r in broken if build.lost_time(dict(r, answer=r["correction"]), r["answer"])])

    def test_every_test_set_is_held_back(self):
        banned = build.banned_sentences()
        for path in (ROOT / "tests/nano").glob("*.jsonl"):
            for line in path.read_text().splitlines():
                row = json.loads(line)
                for text in [row["answer"], *row["accepted"]]:
                    self.assertIn(text.casefold(), banned, path.name)


class BestCheckpointTest(unittest.TestCase):
    def test_both_log_formats(self):
        plain = "Iter 1: Val loss 3.598, Val took 1s\nIter 200: Val loss 0.080, Val\nIter 400: Val loss 0.061, Val\n"
        table = ("  \x1b[38;5;244m   1\x1b[0m    \x1b[1;35mval\x1b[0m \x1b[1m0.001\x1b[0m    8.39s\n"
                 "  \x1b[38;5;244m 200\x1b[0m    \x1b[1;35mval\x1b[0m \x1b[1m0.070\x1b[0m    8.39s\n"
                 "  \x1b[38;5;244m 225\x1b[0m    \x1b[1;32m0.050 \x1b[0m    [1m  334\n"
                 "  \x1b[38;5;244m 400\x1b[0m    \x1b[1;35mval\x1b[0m \x1b[1m0.090\x1b[0m    8.39s\n")
        self.assertEqual(400, best.best(plain))
        self.assertEqual(200, best.best(table))
        with self.assertRaises(SystemExit):
            best.best("no numbers")


class ContextDataTest(unittest.TestCase):
    def test_time_answers_stay_on_the_topic_of_the_question(self):
        questions = {q["id"]: q for q in generate.QUESTIONS}
        prompt = generate.write_prompt(questions["wearing"], "time", Random(1))
        self.assertIn("clothes", prompt)
        self.assertIn("clothes", generate.time_rule(questions["wearing"]))
        jobs = {(q["id"], c) for q, c in generate.jobs("context")}
        self.assertNotIn(("room", "time"), jobs)
        self.assertNotIn(("friend", "time"), jobs)
        self.assertNotIn(("food", "time"), jobs)
        self.assertIn(("wearing", "time"), jobs)

    def test_past_sentences_get_a_time_marker(self):
        row = dict(id="a", question_id="dinner", answer="I ate rice and fish.", correction="I ate rice and fish.",
                   context="fit", kind="none", source="correct")
        marked = build.mark_past(row)
        self.assertEqual("Last night I ate rice and fish.", marked["answer"])
        self.assertEqual(marked["answer"], marked["correction"])
        self.assertIsNone(build.mark_past(dict(row, question_id="morning")))
        self.assertIsNone(build.mark_past(dict(row, answer="I ate rice yesterday.")))
        self.assertIsNone(build.mark_past(dict(row, answer="Rice and fish.")))

    def test_two_short_answers_make_a_long_one(self):
        row = dict(id="a", question_id="yesterday", context="fit", kind="none", source="correct")
        first, second = (dict(row, id=i, answer=text, correction=text) for i, text in
                         [("a", "I cooked rice."), ("b", "I went to bed.")])
        joined = build.join(first, second, Random(1))
        self.assertRegex(joined["answer"], r"^I cooked rice,? (?:and|and then|then|but after that) I went to bed\.$")
        self.assertEqual(joined["correction"], joined["answer"])
        self.assertIsNone(build.join(first, dict(second, question_id="food"), Random(1)))
        self.assertIsNone(build.join(first, dict(second, answer="Rice."), Random(1)))

    def test_joined_answers_never_teach_mixed_tenses(self):
        def join(question, first, second):
            row = dict(id="a", question_id=question, context="fit", kind="none", source="correct")
            return build.join(dict(row, answer=first), dict(row, answer=second), Random(1))
        self.assertIsNone(join("trip", "I need more money.", "I decided to travel."))
        self.assertIsNone(join("evening", "I used to be lazy.", "I exercise every day."))
        self.assertIsNone(join("yesterday", "I went to the park.", "I like drawing animals."))
        self.assertTrue(join("yesterday", "I went to the park.", "I read a short story."))
        self.assertTrue(join("evening", "I cook dinner.", "I watch TV."))

    def test_future_durations_are_not_confused_with_a_start_time(self):
        # I will leave in two hours is correct, so it must not be taught as a mistake.
        for seed in range(20):
            self.assertEqual(corrupt.RULES["time_phrase"]("I will rest for two hours.", Random(seed)),
                             "I will rest during two hours.")

    def test_natural_answers_are_used_and_never_called_unrelated(self):
        rows = build.natural()
        self.assertGreater(len(rows), 250)
        self.assertEqual({build.QUESTIONS[r["question_id"]]["split"] for r in rows}, {"train"})
        other = [dict(rows[0], id=f"c{i}", question_id="yesterday", answer=(t := f"I met {i} friends in the park."),
                      correction=t) for i in range(900)]
        other += [dict(r, id=f"x{r['id']}", context="time", source="context") for r in other[:300]]
        data = build.build(rows + other, set(), 1)
        used = data["train"] + data["valid"]
        kept = {r["answer"] for r in rows if build.generate.usable(r["answer"])}
        self.assertFalse(kept - {r["answer"] for r in used if r["source"] == "correct"})
        self.assertFalse(kept & {r["answer"] for r in used if r["context"] == "unrelated"})

    def test_time_sentences_match_the_question(self):
        rows = build.timed(Random(1), 200)
        self.assertEqual(len({r["answer"] for r in rows}), len(rows))
        for row in rows:
            time = build.QUESTIONS[row["question_id"]]["time"]
            self.assertEqual(build.QUESTIONS[row["question_id"]]["split"], "train")
            self.assertEqual("will" in row["answer"].split(), time == "future", row)
            self.assertEqual(bool(corrupt.past_verbs(row["answer"])), time == "past", row)

    def test_vehicles_and_activities_lose_their_fixed_form(self):
        def found(rule, text):
            return {corrupt.RULES[rule](text, Random(i)) for i in range(60)}
        self.assertEqual(found("vehicle", "I go to work by bus."),
                         {"I go to work by the bus.", "I go to work by a bus.", "I go to work by my bus.",
                          "I go to work with bus."})
        self.assertEqual(found("vehicle", "I went on my motorbike."),
                         {"I went by my motorbike.", "I went with my motorbike."})
        self.assertEqual(found("go_ing", "We went shopping."),
                         {"We went to shopping.", "We went for shopping.", "We went shop.", "We went to shop."}
                         - {"We went to shop."})

    def test_taught_forms_are_correct_and_reach_the_new_rules(self):
        rows = build.weak_spots(Random(3))
        self.assertGreater(len(rows), 700)
        self.assertEqual(len(rows), len({r["answer"] for r in rows}))
        self.assertTrue(all(build.QUESTIONS[r["question_id"]]["split"] == "train" for r in rows))
        bad = r"more \w+er\b|prefer .* than|by (?:the|a|my) |went to \w+ing|\ba [aeiou]|\bwas used to"
        self.assertEqual([r["answer"] for r in rows if re.search(bad, r["answer"])], [])
        for rule in ("vehicle", "go_ing", "prefer_than", "double_comparison", "bare_comparative", "wrong_used_to",
                     "bare_and_ing", "hard_for"):
            with self.subTest(rule=rule):
                made = [r for r in rows if corrupt.RULES[rule](r["answer"], Random(1))]
                self.assertGreater(len(made), 30)

    def test_every_mistake_gets_a_turn(self):
        pools = {"misspell": list("aaaaaaaa"), "drop_to": list("bb"), "gerund": list("ccc")}
        self.assertEqual("abcabcacaaaaa", "".join(build.take_turns(pools)))

    def test_focus_prompts_name_the_words(self):
        prompt = generate.write_prompt(generate.QUESTIONS[0], "fit", Random(1), focus=True)
        self.assertTrue(any(word in prompt for word in generate.FOCUS))

    def test_commands_are_unrelated(self):
        rows = build.commands(Random(1))
        self.assertGreater(len(rows), 60)
        self.assertEqual({"unrelated"}, {r["context"] for r in rows})
        self.assertNotIn("pets", {r["question_id"] for r in rows})

    def test_liking_sentences_get_a_strong_form(self):
        row = dict(id="a", question_id="food", answer="I like soup.", correction="I like soup.",
                   context="fit", kind="none", source="correct")
        self.assertEqual("I like soup very much.", build.like_much(row)["answer"])
        self.assertIsNone(build.like_much(dict(row, answer="I like soup because it is hot.")))

    def test_answers_to_other_questions_become_unrelated(self):
        rows = [dict(id="a", question_id="dinner", answer="I had some rice and fish.", context="fit",
                     correction="I had some rice and fish.", kind="none", source="correct")]
        moved = build.mismatch(rows, 5, Random(1))
        self.assertTrue(moved)
        for row in moved:
            self.assertEqual("unrelated", row["context"])
            self.assertEqual(row["answer"], row["correction"])
            self.assertNotIn(row["question_id"], ("dinner", "food"))
            self.assertIn(row["question_id"], build.NARROW)

class TrainScriptTest(unittest.TestCase):
    def test_failed_training_is_not_exported(self):
        import os, shutil, subprocess, tempfile
        with tempfile.TemporaryDirectory() as folder:
            os.makedirs(folder + "/scripts/nano")
            os.makedirs(folder + "/nano-work/.venv/bin")
            os.makedirs(folder + "/nano-work/x/adapter")
            shutil.copy("scripts/nano/train.sh", folder + "/scripts/nano/train.sh")
            with open(folder + "/scripts/nano/export.sh", "w") as f:
                f.write("touch exported\n")
            open(folder + "/nano-work/x/adapter/0000200_adapters.safetensors", "w").close()
            fake = folder + "/nano-work/.venv/bin/python"
            with open(fake, "w") as f:
                f.write('#!/bin/sh\n[ "$1" = -m ] && { echo crashed; exit 1; }\necho 0000200\n')
            os.chmod(fake, 0o755)
            run = subprocess.run(["sh", folder + "/scripts/nano/train.sh", "x", "data", "400"], capture_output=True, text=True)
            self.assertNotEqual(run.returncode, 0)
            self.assertFalse(os.path.exists(folder + "/exported"))
            self.assertIn("crashed", run.stdout + run.stderr)


class GeneralPairsTest(unittest.TestCase):
    def test_keeps_short_everyday_corrections(self):
        from scripts.nano import general
        self.assertTrue(general.keep("She give me good advices yesterday.", "She gave me good advice yesterday."))
        self.assertTrue(general.keep("I look forward to meet you.", "I look forward to meeting you."))

    def test_rejects_noise_names_and_rewrites(self):
        from scripts.nano import general
        for source, target in (
            ("We like it.", "We like it."),                                                  # no change
            ("They was at home", "They were at home"),                                       # not a full sentence
            ("I met Mark Mohler in the park.", "I met Mark Mohler at the park."),            # names
            ("We sell 24 shoe in our shop.", "We sell 24 shoes in our shop."),                # digits
            ("Worthless involved's supporting for the movement.", "Get involved and help the movement!"),
            ("Click here for see our offers.", "Click here to see our offers."),              # web copy
            ("I like cats .", "I like cats."),                                                # spacing only
            ("I am work.", "I am work."),
        ):
            self.assertFalse(general.keep(source, target), source)

    def test_replacements_must_be_recoverable_and_simple(self):
        from scripts.nano import general
        simple = set("you can book any of the seats if wish to we did made a big mistake went have new trip".split())
        self.assertFalse(general.fair("You can book any of the searplate.", "You can book any of the cruises.", simple))
        self.assertTrue(general.fair("We did a big mistake.", "We made a big mistake.", simple))
        self.assertTrue(general.fair("We went to the mountan.", "We went to the mountain.", simple))
        self.assertFalse(general.fair("We did a anesthetic venogram.", "We did an anesthetic venogram.", simple))

    def test_rows_mix_errors_and_unchanged_sentences(self):
        from scripts.nano import general
        row = general.chat("She give advices.", "She gives advice.")
        self.assertEqual([m["role"] for m in row["messages"]], ["system", "user", "assistant"])
        self.assertEqual(row["messages"][1]["content"], "She give advices.")
        self.assertEqual(row["messages"][2]["content"], "She gives advice.")
        self.assertNotEqual(row["messages"][0]["content"], "Correct the English answer.")

class WrongTimeTest(unittest.TestCase):
    def row(self, question, text):
        return dict(id=text, question_id=question, answer=text, correction=text, context="fit", kind="none", source="correct")

    def test_only_a_clear_time_moves_to_another_question(self):
        clear = [("yesterday", "I watched a film with my brother."), ("evening", "I usually read a book."),
                 ("tomorrow", "I will visit my aunt."), ("now", "I am cooking dinner.")]
        vague = [("evening", "I cook dinner."), ("yesterday", "I read a book."), ("now", "I'm going to cook."),
                 ("evening", "I used to swim, but now I usually run."), ("yesterday", "I stayed in because I am ill.")]
        rows = [self.row(*x) for x in clear + vague]
        moved = build.wrong_time(rows, 100, random.Random(1))
        self.assertEqual({r["answer"] for r in moved}, {text for _, text in clear})
        for row in moved:
            time = build.QUESTIONS[row["question_id"]]["time"]
            self.assertNotEqual(time, build.QUESTIONS[dict((t, q) for q, t in clear)[row["answer"]]]["time"])
            self.assertEqual((row["context"], row["correction"]), ("time", row["answer"]))

    def test_a_mistake_may_not_hide_the_wrong_time(self):
        row = dict(self.row("evening", "I repaired the roof."), context="time")
        self.assertTrue(build.lost_time(row, "I repairs the roof."))
        self.assertFalse(build.lost_time(row, "I repaired roof."))
        self.assertFalse(build.lost_time(dict(row, context="fit"), "I repair the roof."))
        now = dict(row, answer="I am helping a customer.")
        self.assertTrue(build.lost_time(now, "I helps a customer."))
        self.assertFalse(build.lost_time(now, "I helping a customer."))
        future = dict(row, answer="I will visit my aunt.")
        self.assertTrue(build.lost_time(future, "I visits my aunt."))
        self.assertFalse(build.lost_time(future, "I will visiting my aunt."))
        self.assertFalse(build.lost_time(dict(row, answer="I will visit my aunt tomorrow."), "I visit my aunt tomorrow."))

    def test_changed_time_answers_stay_fit(self):
        rows = build.changed_times(random.Random(1))
        self.assertGreater(len(rows), 80)
        self.assertEqual({r["context"] for r in rows}, {"fit"})
        self.assertEqual(build.wrong_time([r for r in rows if "used to" in r["answer"]], 100, random.Random(1)), [])


if __name__ == "__main__":
    unittest.main()
