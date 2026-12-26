import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import task_status


class TaskStatusTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        self.task = root / "01-test.md"
        self.text = """# T01 — Test
| Trạng thái | Sẵn sàng |
| Tiến độ | 0/1 · 0% |
| Phụ thuộc | Không |
| Cập nhật gần nhất | 2026-12-25 |
| Ưu tiên | P0 |
| Phụ trách | A |
| Bước tiếp theo | Test |
| Vướng mắc ngoài phụ thuộc | Không |
- [ ] Test
| 2026-12-25 | Sẵn sàng | 0/1 | Review |
"""
        self.enterContext(patch.object(task_status, "ROOT", root))

    def test_report_includes_handoff(self):
        self.task.write_text(self.text)
        self.assertIn("| T01 | Review | Test | Không |", task_status.build())

    def test_stale_count(self):
        self.task.write_text(self.text.replace("[ ]", "[x]"))
        with self.assertRaises(ValueError):
            task_status.build()

    def test_stale_log(self):
        self.task.write_text(self.text.replace("0/1 | Review", "1/1 | Review"))
        with self.assertRaises(ValueError):
            task_status.build()
