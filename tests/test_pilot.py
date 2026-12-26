import csv
import io
import unittest

from scripts.pilot import FIELDS, report


def sheet(*entries):
    stream = io.StringIO()
    writer = csv.DictWriter(stream, fieldnames=FIELDS)
    writer.writeheader()
    for i, entry in enumerate(entries):
        row = dict(code=f"P{i:04}", skill="speak", source="observer",
                   d1="90", first="fail", later="unknown", jo="unknown",
                   understood="?", distinguished="?", preserved="?")
        writer.writerow(row | entry)
    stream.seek(0)
    return stream


class PilotTest(unittest.TestCase):
    def test_denominators_and_transfer(self):
        data = report(sheet(*([dict(d7="60", later="pass", jo="fail")] * 4 +
                              [dict(d7="50", later="fail", jo="pass")] * 2 +
                              [{}, {}, {}, dict(d7="30", later="help"),
                               dict(first="pass"), dict(first="seen")])))
        self.assertIn("quay lại 7", data)
        self.assertIn("4/6 (66.7%)", data)
        self.assertIn("4/10 (40.0%)", data)
        self.assertIn("2/6 (33.3%)", data)
        self.assertNotIn("P0000", data)

    def test_separate_groups_and_empty(self):
        self.assertIn("Chưa có quan sát", report(sheet()))
        data = report(sheet({}, dict(source="self"), dict(skill="write", code="P0000")))
        self.assertEqual(data.count("## "), 3)
        self.assertNotIn("0/0", data)

    def test_bad_observations(self):
        for entry in [dict(code="P0000"), dict(later="pass"), dict(d2="-5"),
                      dict(source="other"), dict(first="")]:
            with self.assertRaises(ValueError):
                report(sheet({}, entry))
