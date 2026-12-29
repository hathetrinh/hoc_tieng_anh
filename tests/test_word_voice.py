import json
import unittest

from scripts.build_tutor_demo import ROOT, recorded_words
from scripts.line_voice import examples, lines, name
from scripts.word_voice import agrees, entries, pause_end, to_kokoro


class WordVoiceTest(unittest.TestCase):
    def test_cut_keeps_a_quiet_first_sound(self):
        # "bicycle": the pause, a soft "b", a short silence, then the vowel.
        levels = [.2, .1] + [0] * 18 + [.02, .04, .01] + [0, .001] + [.3] * 5
        self.assertEqual(pause_end(levels), 20)

    def test_no_pause(self):
        with self.assertRaises(ValueError):
            pause_end([.2, .1, .3])

    def test_pronunciation(self):
        self.assertEqual(to_kokoro("ˈmɑːrkət"), "mˈɑɹkət")
        self.assertEqual(to_kokoro("dʒɑːb"), "ʤˈɑb")
        self.assertTrue(agrees("kˈʌmfəɹTəbᵊl.", to_kokoro("ˈkʌmftərbəl")))
        # The noun and the verb differ only in stress.
        self.assertFalse(agrees("ˈɪnvˌIt", to_kokoro("ɪnˈvaɪt")))

    def test_words(self):
        words = {word: readings for word, _, readings in entries()}
        self.assertGreater(len(words), 4500)
        self.assertEqual(words["live"], ["laɪv", "lɪv"])
        self.assertNotIn("st", words)

    def test_levels(self):
        common, middle, rest = (set(x.split()) for x in recorded_words().split("|"))
        self.assertTrue({"light", "his", "table"} <= common)
        self.assertGreater(len(middle), 1000)
        self.assertIn("podcast", rest)
        self.assertFalse(common & middle or middle & rest or common & rest)

    def test_lines(self):
        self.assertEqual(name("a"), "e40c292c")  # published FNV-1a value
        found = lines()
        self.assertGreater(len(found), 3000)
        self.assertIn("The room was full of light.", found)
        self.assertEqual(len({name(x) for x in found}), len(found))

    def test_reading_practice_is_recorded(self):
        rows = json.loads((ROOT / "assets/tutor/read-aloud.json").read_text())
        self.assertEqual(len({x["en"] for x in rows}), 30)
        for row in rows:
            self.assertTrue(4 <= len(row["en"].split()) <= 8 and row["vi"] and row["tip"], row)
            self.assertTrue((ROOT / f"audio/lines/us-{name(row['en'])}.mp3").exists(), row["en"])

    def test_first_example_of_each_part(self):
        rows = ["go|x", " v|đi||to go|đi", " v|chạy||it goes|chạy", " n|lượt||my go|lượt", "am|x", " v|là||I am|tôi"]
        self.assertEqual(list(examples(rows, {"go"})), ["to go", "my go"])


if __name__ == "__main__":
    unittest.main()
