import re
import unittest

from scripts import web_report


class ReportTest(unittest.TestCase):
    def test_totals_match_tracker(self):
        report = web_report.render()
        tracker = web_report.task_status.build()
        counts = re.search(r'(\d+/\d+) task hoàn thành · (\d+/\d+) điều kiện', tracker)
        for value in counts.groups():
            self.assertIn(f'<strong>{value}</strong>', report)
        self.assertEqual(set(re.findall(r'<article id="(T\d+)"', report)),
                         set(web_report.BRIEFS))
        self.assertNotIn('{{', report)
        self.assertNotIn('assets/assessment', report)
        self.assertNotIn('localStorage', report)
