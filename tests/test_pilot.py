import csv
import io
import json
import subprocess
from pathlib import Path
import unittest

from scripts.pilot import FIELDS, make_form, read_sheet, report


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

    def test_private_form_and_csv_round_trip(self):
        note = 'Lượt 1, "xin chào" </script><script>alert(1)</script>'
        rows = list(read_sheet(sheet(dict(stop=note, rejected="=1+1"))))
        html = make_form(rows)
        self.assertNotIn(note, html)
        self.assertEqual(html.count("data:audio/mpeg;base64,"), 3)
        self.assertNotIn("https://", html)
        data = html.split("const pilot = ", 1)[1].split(";\n</script>", 1)[0]
        self.assertEqual(json.loads(data)["rows"], rows)
        script = Path("src/pilot/form.js").read_text()
        script += "\nconst data = JSON.parse(require('fs').readFileSync(0, 'utf8'));"
        script += "process.stdout.write(exportSheet(data.fields, data.rows));"
        result = subprocess.run(["node", "-e", script], input=data, text=True,
                                capture_output=True, check=True)
        saved = list(read_sheet(io.StringIO(result.stdout)))
        self.assertEqual(saved[0]["stop"], note)
        self.assertEqual(saved[0]["rejected"], "'=1+1")
        self.assertIn("speak · observer", report(io.StringIO(result.stdout)))
