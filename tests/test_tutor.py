import json
import os
import sys
import unittest
from http.client import HTTPConnection
from pathlib import Path
from threading import Thread
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.tutor import server, skills
from scripts.eval_tutor import cases, score


ENGLISH = ("i yesterday went to hotel", "yesterday i go not to schools",
           "I am learning English.", "i do some drunk yesteday")
OTHER = ("tôi đang hát", "toi dang hat", "I đang hát", "Je chante.")


class PracticeTest(unittest.TestCase):
    def test_every_english_answer_reaches_model(self):
        for sentence in ENGLISH:
            with (self.subTest(sentence=sentence),
                  patch.object(server, "is_english", return_value=True),
                  patch.object(server, "ask_model") as ask):
                ask.return_value = dict(context="unsure", correction=sentence, kind="none")
                result = server.tutor(sentence)
                ask.assert_called_once()
                self.assertEqual(ask.call_args.args[0], skills.normalize(sentence))
                self.assertIn(skills.QUESTION, ask.call_args.args[1])
                self.assertEqual(result["original"], sentence)
                self.assertEqual(result["context"], "unsure")

    def test_change_coordinates(self):
        text = "i yesterday went to hotel"
        target = "I went to a hotel yesterday."
        changes = skills.edits(text, target, "none")
        self.assertCountEqual([change["title"] for change in changes],
                              ["Viết hoa", "Mạo từ", "Trật tự từ", "Dấu câu"])
        for change in changes:
            self.assertEqual(text[slice(*change["original"])], change["before"])
            self.assertEqual(target[slice(*change["correction"])], change["after"])
            self.assertTrue(change["reason"])

    def test_shared_edit_cases(self):
        """tests/nano-grade.cjs checks the browser version on the same file."""
        cases = json.loads((Path(__file__).parent / "nano/edits.json").read_text())
        for case in cases:
            with self.subTest(source=case["source"]):
                changes = skills.edits(case["source"], case["target"], case["kind"])
                self.assertEqual([[c["original"], c["before"], c["after"], c["title"], c["reason"]]
                                  for c in changes], case["edits"])

    def test_language_feedback(self):
        with (patch.object(server, "is_english", return_value=False),
              patch.object(server, "ask_model") as ask):
            for text in OTHER:
                self.assertEqual(server.tutor(text)["context"], "language")
            ask.assert_not_called()

    @unittest.skipUnless(sys.platform == "darwin", "Language detection uses macOS osascript")
    def test_language_detector(self):
        for text in (*ENGLISH, "I live in Hà Nội."):
            with self.subTest(text=text):
                self.assertTrue(server.is_english(text))
        for text in OTHER:
            with self.subTest(text=text):
                self.assertFalse(server.is_english(text))

    def test_guardrails(self):
        for before, after in [("I did not run.", "I ran."),
                              ("I bought two pens.", "I bought a pen."),
                              ("I paid 20 dollars.", "I paid 50 dollars."),
                              ("I walked.", "I walked. /no_think")]:
            self.assertFalse(skills.safe_suggestion(before, after))

    def test_natural_answer(self):
        sentence = "I was reading."
        result = skills.grade(sentence, lambda *_: dict(
            correction=sentence, context="past", kind="none"))
        self.assertEqual(result["edits"], [])

    def test_no_fabricated_correction(self):
        text = "I did not cook."
        result = skills.grade(text, lambda *_: dict(
            correction="I cooked.", context="past", kind="tense"))
        self.assertEqual(result["correction"], text)
        self.assertEqual(result["context"], "unsure")

    def test_references_are_disjoint(self):
        stored = set()
        for split in ("dev", "holdout", "stress"):
            for _, status, text, refs in cases(split):
                self.assertNotIn(text.casefold(), stored)
                stored.add(text.casefold())
                self.assertIn(status, ["past", "time", "unrelated", "language", "unsure"])
                self.assertTrue(all(refs))
        self.assertGreaterEqual(len(stored), 120)

    def test_context_and_correction_scored_independently(self):
        reply = dict(correction="I stayed home.", context="time")
        self.assertEqual(score(reply, "past", ["I stayed at home.", "I stayed home."]),
                         dict(context=False, sentence=True))
        reply.update(correction="I ate dinner.", context="past")
        self.assertEqual(score(reply, "past", ["I stayed home."]),
                         dict(context=True, sentence=False))

    @unittest.skipUnless(os.getenv("TEST_OLLAMA"), "Requires both Qwen models")
    def test_models(self):
        for model in skills.ACTIVE:
            with self.subTest(model=model), patch.object(server, "MODEL", model):
                reply = server.tutor("I goed to the park yesterday.")
                self.assertIn("went", reply["correction"])
                self.assertTrue(reply["edits"])

    def test_only_authorized_nonblank_input_reaches_model(self):
        with server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler) as http:
            Thread(target=http.serve_forever, daemon=True).start()
            try:
                with patch.object(server, "tutor", return_value={"context": "past"}) as model:
                    auth = {"Authorization": f"Bearer {server.TOKEN}"}
                    for headers, body, status in [
                        ({}, "Hello", 403), (auth, " ", 400), (auth, "Hello", 200)
                    ]:
                        client = HTTPConnection(*http.server_address, timeout=3)
                        client.request("POST", "/practice", body, headers)
                        response = client.getresponse()
                        self.assertEqual(response.status, status)
                        if status == 200:
                            self.assertEqual(json.load(response)["context"], "past")
                        client.close()
                    model.assert_called_once_with("Hello")
            finally:
                http.shutdown()


if __name__ == "__main__":
    unittest.main()
