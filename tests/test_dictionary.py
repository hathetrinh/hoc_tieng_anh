import sys
import unittest
from pathlib import Path
from unittest.mock import Mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.tutor.dictionary import WORDS, lookup, parse_lookup


class DictionaryTest(unittest.TestCase):
    def test_local_entries_need_no_inference(self):
        for word in WORDS:
            entry = lookup(word.upper(), "", self.fail)
            self.assertEqual(entry["source"], "local")
            for sense in entry["senses"]:
                for field in ("part", "meaning", "definition", "example", "translation"):
                    self.assertTrue(sense[field].strip(), (word, field))
                self.assertIn(word, sense["example"].lower())
                self.assertFalse(set(sense["synonyms"]) & set(sense["antonyms"]))

    def test_context(self):
        self.assertIn("say", lookup("drunk", "He got drunk.", self.fail)["meaning"])
        self.assertIn("uống", lookup("drunk", "I have drunk tea.", self.fail)["meaning"])

    def test_input(self):
        for body in ('{}', 'null', '{"word":"<b>"}', '{"word":"  "}', '{"word":"cat","context":4}'):
            with self.assertRaises(ValueError):
                parse_lookup(body)
        self.assertEqual(parse_lookup('{"word":" go   to school "}'), ("go to school", ""))

    def test_relations_belong_to_the_sense(self):
        senses = lookup("light", "", self.fail)["senses"]
        self.assertEqual([s["antonyms"][0] for s in senses], ["darkness", "heavy", "extinguish"])
        self.assertEqual(len({s["example"] for s in senses}), 3)
        self.assertEqual(lookup("book", "Please book a room.", self.fail)["part"], "Động từ")
        self.assertEqual(lookup("book", "", self.fail)["part"], "Danh từ")

    def test_ai_is_labelled(self):
        sense = dict(part="Danh từ", meaning="quả dưa", definition="A large, juicy fruit.",
                     example="I ate a melon.", translation="Tôi đã ăn một quả dưa.",
                     synonyms=["melon", "none"], antonyms=[])
        ask = Mock(return_value={"senses": [sense]})
        entry = lookup("melon", "I ate a melon.", ask)
        self.assertEqual(entry["source"], "ai")
        self.assertEqual(entry["synonyms"], [])
        self.assertIn("I ate a melon.", ask.call_args.args[0])
        sense["example"] = "I ate a pear."
        self.assertEqual(lookup("melon", "", ask)["source"], "missing")

    def test_lite_recovers_from_empty_or_truncated_answer(self):
        from unittest.mock import patch
        from src.tutor import server
        fallback = dict(part_of_speech="adjective", vietnamese="lớn",
                        english_definition="Large in size.", english_example="It is big.",
                        vietnamese_example="Nó rất lớn.", synonyms=["large"], antonyms=["small"])
        for bad in ({"senses": []}, ValueError("Incomplete JSON")):
            with patch.object(server, "MODEL", "qwen3:0.6b"), patch.object(
                    server, "ask_model", side_effect=[bad, fallback]) as ask:
                self.assertEqual(server.dictionary_entry("big", "")["meaning"], "lớn")
                self.assertEqual(ask.call_args.kwargs["model"], "qwen3:4b")
                self.assertEqual(server.MODEL, "qwen3:0.6b")
                self.assertEqual(server.dictionary_entry("light", "")["source"], "local")
                self.assertEqual(ask.call_count, 2)
