"""Build docs/tasks/TINH-TRANG.md from individual task files."""
import argparse
import re
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "docs/tasks"
OUTPUT = ROOT / "TINH-TRANG.md"
STATES = ("Sẵn sàng", "Đang làm", "Chờ nghiệm thu", "Bị chặn",
          "Chờ phụ thuộc", "Hoàn thành")


def build():
    rows = []
    handoffs = []
    counts = Counter()
    done = total = 0
    dates = []
    states = {}
    for path in sorted(ROOT.glob("[0-9]*.md")):
        text = path.read_text()
        task, title = text.splitlines()[0][2:].split(" — ", 1)
        fields = dict(re.findall(r"^\| ([^|]+?) \| ([^|]+?) \|$", text, re.M))
        state = fields["Trạng thái"]
        checks = re.findall(r"^- \[([ xX])\]", text, re.M)
        n = len(checks)
        k = n - checks.count(" ")
        progress = f"{k}/{n} · {k/n:.0%}" if n else ""
        if not n or state not in STATES or fields["Tiến độ"] != progress:
            raise ValueError(f"{task} cần kiểm tra trạng thái hoặc tiến độ {progress}")
        if state == "Hoàn thành" and (k < n or fields["Minh chứng nghiệm thu"] == "Chưa có"):
            raise ValueError(f"{task} thiếu điều kiện hoặc minh chứng")
        dep = fields["Phụ thuộc"]
        for previous in re.findall(r"\[(T\d+)\]", dep):
            if states[previous] != "Hoàn thành" and state not in ("Chờ phụ thuộc", "Bị chặn"):
                raise ValueError(f"{task} còn chờ {previous}")
        states[task] = state
        updated = fields["Cập nhật gần nhất"]
        dates.append(date.fromisoformat(updated))
        last = text.strip().splitlines()[-1].strip("|").split("|", 3)
        if [x.strip() for x in last[:3]] != [updated, state, f"{k}/{n}"]:
            raise ValueError(f"{task} cần đồng bộ nhật ký cuối")
        counts[state] += 1
        done += k
        total += n
        rows.append(" | ".join(["", f"[{task}]({path.name}) {title}", fields["Ưu tiên"],
                                state, progress, dep, fields["Phụ trách"], updated, ""]).strip())
        handoffs.append((task, last[3].strip(), fields["Bước tiếp theo"],
                     fields["Vướng mắc ngoài phụ thuộc"]))
    summary = " · ".join(f"{s} **{counts[s]}**" for s in STATES)
    lines = ["# Daylish — Tình trạng toàn bộ task", "",
             f"Cập nhật gần nhất **{max(dates)}** · [Quy trình cập nhật và review](README.md)", "",
             f"**{counts['Hoàn thành']}/{len(states)} task hoàn thành · {done}/{total} điều kiện đã xác nhận.**",
             "Tỷ lệ đo theo checklist mới, không biểu thị khối lượng code đã có hay thời gian còn lại.", "",
             summary, "", "## Tiến độ và phụ thuộc", "",
             "| Task | Ưu tiên | Trạng thái | Tiến độ | Phụ thuộc | Phụ trách | Cập nhật |",
             "|---|---|---|---|---|---|---|", *rows, "",
             "## Bàn giao công việc", "",
             "| Task | Nhật ký gần nhất | Bước tiếp theo | Vướng mắc khác |",
             "|---|---|---|---|", *(" | ".join(["", *row, ""]).strip() for row in handoffs),
             "", "Bảng được tạo bằng `python3 scripts/task_status.py`. Hãy sửa các file task gốc.", ""]
    return "\n".join(lines)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    report = build()
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text() != report:
            raise SystemExit("Cần chạy python3 scripts/task_status.py để đồng bộ bảng")
    else:
        OUTPUT.write_text(report)
