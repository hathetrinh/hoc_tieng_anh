import json
import re
import unittest

from scripts.course_voice import FOLDER, LESSONS, cases, clip, course, practice, recordings, spoken, talks


def questions(unit):
    if "more" in unit:
        yield from questions(unit["more"])
    yield from unit.get("vocabulary", [])
    for topic in unit["grammar"]:
        yield from topic["questions"]
    for group in unit["listening"]:
        yield from group["questions"]
    yield from unit["reading"]["questions"]


class CourseTest(unittest.TestCase):
    def test_every_line_is_recorded(self):
        # Extra files would be published without being played.
        self.assertEqual({x.stem for x in FOLDER.glob("*.mp3")}, set(recordings()))

    def test_a_new_voice_or_text_needs_a_new_recording(self):
        self.assertNotEqual(clip([("af_heart", "Hello.")]), clip([("bf_emma", "Hello.")]))
        self.assertNotEqual(clip([("af_heart", "Hello.")]), clip([("af_heart", "Hello!")]))
        self.assertEqual(spoken("A. It's here."), "[A](/ˈA/). It's here.")
        self.assertEqual(spoken("A sales representative"), "A sales representative.")

    def test_questions(self):
        units = course()
        self.assertEqual(units[0]["id"], "test")
        ids = []
        for unit in units:
            answers = []
            for q in questions(unit):
                ids.append(q["id"])
                self.assertTrue(q["id"].startswith(unit["id"] + "-"), q["id"])
                self.assertIn(len(q["options"]), (3, 4), q["id"])
                self.assertEqual(len(set(q["options"])), len(q["options"]), q["id"])
                self.assertIn(q["answer"], range(len(q["options"])), q["id"])
                self.assertTrue(q["q"] and q["why"], q["id"])
                if len(q["options"]) == 4:
                    answers.append(q["answer"])
            for topic in unit["grammar"]:
                for q in topic["questions"]:
                    self.assertEqual(q["q"].count("___"), 1, q["id"])
                    self.assertTrue(q["vi"], q["id"])
            # No position is right much more often than the others.
            counts = [answers.count(x) for x in range(4)]
            self.assertLessEqual(max(counts) - min(counts), 3, (unit["id"], counts))
            ids += [word["id"] for word in unit.get("words", [])]
            for text in (unit["reading"], unit["reading"].get("second")):
                if text:
                    self.assertEqual(len(text["text"]), len(text["vi"]))
        self.assertEqual(len(ids), len(set(ids)))

    def test_lessons(self):
        test, *lessons = course()
        self.assertEqual(len(list(questions(test))), 33)
        self.assertEqual(len(list(questions(test["more"]))), 8)
        self.assertEqual([unit["id"] for unit in lessons], [f"{x + 1:02}" for x in range(len(lessons))])
        for unit in lessons:
            if unit.get("check"):
                self.assertEqual(int(unit["id"]) % 7, 0)
                self.assertEqual(len(list(questions(unit))), 22)
                continue
            self.assertIn(len(unit["words"]), range(12, 17))
            self.assertIn(sum(len(x["questions"]) for x in unit["grammar"]), range(8, 13))
            self.assertIn(sum(len(x["questions"]) for x in unit["listening"]), range(8, 11))
            # Two related texts come with more questions, some of which need both.
            self.assertEqual(len(unit["reading"]["questions"]), 6 if "second" in unit["reading"] else 4)
            for word in unit["words"]:
                # The learner meets the word in its example before choosing a meaning.
                # The same words are left out of it when the learner types them.
                self.assertRegex(word["example"], re.compile(r"\b" + word["en"] + "[a-z]*", re.I), word["id"])
            meanings = [word["vi"] for word in unit["words"]]
            self.assertEqual(len(set(meanings)), len(meanings))
            self.assertGreaterEqual(len(unit["write"]), 2)
            self.assertLessEqual({x["time"] for x in unit["write"]}, {"past", "habit", "future"})
            for line in unit["speak"]:
                self.assertEqual(len(line["sounds"].split(" ")), len(line["en"].split(" ")), line["en"])

    def test_the_plan_names_every_day(self):
        plan = json.loads((LESSONS.parent / "plan.json").read_text())
        self.assertEqual(len(plan), 30)
        for unit in course()[1:]:
            self.assertEqual(plan[int(unit["id"]) - 1]["title"], unit["title"])

    def test_listening_practice(self):
        ids = []
        answers = {3: [], 4: []}
        for situation in practice():
            asked = []
            for item in situation["items"]:
                if item["type"] == "type":
                    asked.append(item)
                    self.assertIn(len(re.findall(r"\[[a-z]+\]", item["line"][1])), (2, 3), item["id"])
                    continue
                for q in item.get("questions", [item]):
                    asked.append(q)
                    self.assertEqual(len(set(q["options"])), 4 if item["type"] == "talk" else 3, q["id"])
                    self.assertTrue(q["why"])
                    answers[len(q["options"])].append(q["answer"])
            # Every situation asks for the same, so its result means the same.
            self.assertEqual(len(asked), 8, situation["id"])
            self.assertEqual({x["type"] for x in situation["items"]}, {"ask", "same", "talk", "type"})
            ids += [x["id"] for x in asked]
        self.assertEqual(len(ids), len(set(ids)))
        for size, found in answers.items():
            counts = [found.count(x) for x in range(size)]
            self.assertLessEqual(max(counts) - min(counts), 3, (size, counts))


class TalksTest(unittest.TestCase):
    def test_conversations(self):
        for row in talks():
            self.assertEqual(len(row["turns"]), 5, row["id"])
            self.assertNotEqual(row["voice"], row["reader"])
            for turn in row["turns"]:
                replies = turn["replies"]
                self.assertEqual(len(replies), 3)
                self.assertIn(sum("why" not in x for x in replies), (1, 2))
                self.assertEqual(len({x["vi"] for x in replies}), 3)  # Enough to choose by meaning.
                for reply in replies:
                    # One group of sounds per word, so a changed sentence needs new sounds.
                    self.assertEqual(len(reply["sounds"].split()), len(reply["en"].split()), reply["en"])

    def test_cases(self):
        taught = {word["en"] for unit in course() for word in unit.get("words", [])}
        for case in cases():
            clues = {clue["id"]: clue for clue in case["clues"]}
            self.assertEqual(len(clues), len(case["clues"]))
            for q in [*case["clues"], case["verdict"]]:
                self.assertEqual(len(q["options"]), len(q["whys"]), q["q"])
                self.assertEqual(len(set(q["options"])), len(q["options"]), q["q"])
                self.assertEqual(q["whys"].count(""), 1, q["q"])  # Every wrong option is explained.
            self.assertEqual(case["verdict"]["whys"][case["verdict"]["answer"]], "")
            for clue in clues.values():
                self.assertTrue(clue["fact"])
                if "parts" in clue:
                    self.assertEqual(len(clue["vi"]), sum(len(part["text"]) for part in clue["parts"]))
            # An explanation quotes only what a clue really says.
            said = json.dumps(case["clues"] + [case["call"]], ensure_ascii=False).lower()
            for q in [*case["clues"], case["verdict"]]:
                for why in q["whys"]:
                    for quote in re.findall("“([^”]+)”", why):
                        self.assertIn(quote.strip("….").lower(), said.replace("“", "").replace("”", ""), quote)
            proof = case["proof"]
            self.assertLessEqual({proof["must"], *proof["other"], case["call"]["after"]}, set(clues))
            self.assertNotIn(proof["must"], proof["other"])
            call = case["call"]
            self.assertNotEqual(call["voice"], call["reader"])
            for turn in call["turns"]:
                self.assertIn(sum("why" not in x for x in turn["replies"]), (1, 2))
                for reply in turn["replies"]:
                    self.assertEqual(len(reply["sounds"].split()), len(reply["en"].split()), reply["en"])
            self.assertLessEqual({x["time"] for x in case["write"]}, {"past", "habit", "future"})
            for word in case["words"]:
                self.assertNotIn(word["en"], taught)
                self.assertRegex(word["example"], re.compile(r"\b" + word["en"] + "[a-z]*", re.I))


class KeysTest(unittest.TestCase):
    def check(self, q, source):
        text = (q["why"] + " " + source).lower()
        self.assertTrue(q["keys"], q["id"])
        for key in q["keys"]:
            self.assertRegex(text, r"(?<!\w)" + re.escape(key.lower()) + r"(?!\w)", q["id"])
        # A sentence that is mostly marked shows nothing.
        marked = sum(len(key) for key in q["keys"] if key.lower() in q["why"].lower())
        self.assertLess(marked, len(q["why"]) * 0.75, q["id"])
        self.assertTrue(any(key.lower() in q["why"].lower() for key in q["keys"]), q["id"])

    def test_every_explanation_marks_what_decides_the_answer(self):
        for unit in course():
            source = json.dumps(unit, ensure_ascii=False)
            for q in questions(unit):
                self.check(q, source + q["q"].replace("___", q["options"][q["answer"]]))
        for situation in practice():
            source = json.dumps(situation, ensure_ascii=False)
            for item in situation["items"]:
                if item["type"] != "type":
                    for q in item.get("questions", [item]):
                        self.check(q, source)


if __name__ == "__main__":
    unittest.main()
