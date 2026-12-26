import unittest

from scripts.build_lessons import course_data, ordered


class LessonTests(unittest.TestCase):
    def test_audio_slots_match_lesson_pairs(self):
        topics, cards = course_data()
        self.assertEqual(len(topics), 14)
        self.assertEqual([card['slot'] for card in cards], list(range(28)))
        self.assertEqual(cards[0]['id'], 'greet.morning')
        self.assertEqual(cards[1]['id'], 'greet.meet')
        for card in cards:
            self.assertIn(card['id'].split('.')[0], topics)

    def test_slot_order_is_independent_of_file_order(self):
        rows = [{'slot': 0}, {'slot': 1}]
        self.assertEqual(ordered(reversed(rows)), rows)

    def test_duplicate_or_missing_slots_are_rejected(self):
        for slots in ([0, 0], [0, 2], [1], []):
            with self.subTest(slots=slots), self.assertRaises(ValueError):
                ordered({'slot': slot} for slot in slots)
