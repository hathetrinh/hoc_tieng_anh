"""Summarize a voluntary Daylish week without publishing individual records."""
import argparse
import base64
import csv
import json
import re
from collections import defaultdict
from pathlib import Path

DAYS = [f"d{i}" for i in range(1, 8)]
FIELDS = ["code", "skill", "source", *DAYS, "first", "later", "jo",
          "stop", "rejected", "understood", "distinguished", "preserved"]
RESULTS = {"pass", "fail", "help", "seen", "unknown"}
CHECKS = FIELDS[-3:]


def read_sheet(stream):
    reader = csv.DictReader(stream, strict=True)
    if reader.fieldnames != FIELDS:
        raise ValueError("Sai tiêu đề phiếu")
    seen = set()
    for row in reader:
        code = row["code"]
        key = code, row["skill"]
        if (None in row or None in row.values() or key in seen
                or not re.fullmatch(r"P[0-9]{4}", code)
                or row["skill"] not in {"speak", "write"}
                or row["source"] not in {"self", "observer"}
                or any(row[k] not in RESULTS for k in ("first", "later", "jo"))
                or any(row[k] not in {"yes", "no", "?"} for k in CHECKS)
                or any(row[k] and not re.fullmatch(r"[1-9][0-9]{0,4}", row[k])
                       for k in DAYS)
                or not row["d1"]
                or (not row["d7"] and (row["later"], row["jo"]) != ("unknown", "unknown"))):
            raise ValueError(f"Dòng {reader.line_num} thiếu, trùng hoặc không hợp lệ")
        seen.add(key)
        yield row


def ratio(n, total):
    return f"{n}/{total} ({100*n/total:.1f}%)" if total else "chưa có mẫu"


def report(stream):
    groups = defaultdict(list)
    for row in read_sheet(stream):
        groups[row["skill"], row["source"]].append(row)
    lines = ["# T08 — Quan sát tuần đầu", ""]
    if not groups:
        lines.append("Chưa có quan sát.")
    for (skill, source), rows in sorted(groups.items()):
        initial = [r for r in rows if r["first"] == "fail"]
        returned = [r for r in initial if r["d7"]]
        tested = [r for r in returned if r["later"] in {"pass", "fail"}]
        passed = sum(r["later"] == "pass" for r in tested)
        transfer = [r for r in rows if r["jo"] in {"pass", "fail"}]
        lines.extend([
            f"## {skill} · {source} · {len(rows)} hồ sơ",
            "Số tham gia ngày 1–7 — " + ", ".join(
                str(sum(bool(r[d]) for r in rows)) for d in DAYS),
            f"- Chưa đạt đầu kỳ {len(initial)}, quay lại {len(returned)}, "
            f"đo lại độc lập {len(tested)}, đạt {passed}.",
            f"- Đạt trong số đo lại — {ratio(passed, len(tested))}",
            f"- Tiến bộ xác nhận trong nhóm ban đầu — {ratio(passed, len(initial))}",
            "- Jo riêng trên cả nhóm có lượt hợp lệ — " +
            ratio(sum(r["jo"] == "pass" for r in transfer), len(transfer)),
            f"- Có bỏ dở {sum(bool(r['stop']) for r in rows)}, "
            f"có câu bị từ chối cần duyệt {sum(bool(r['rejected']) for r in rows)}.",
        ])
        for key in CHECKS:
            lines.append(f"- {key} — " + ", ".join(
                f"{v} {sum(r[key] == v for r in rows)}" for v in ("yes", "no", "?")))
        lines.append("")
    lines.append("Chưa tự động mở T09. Đối chiếu biên bản trước khi kết luận.")
    return "\n".join(lines)


def make_form(rows):
    root = Path(__file__).resolve().parents[1]
    assets = root / "assets/assessment"
    source = root / "src/pilot"
    forms = json.loads((assets / "meet.json").read_text())["forms"]
    for form in forms:
        clip = (assets / f"meet-{form['id']}-cue.mp3").read_bytes()
        form["audio"] = "data:audio/mpeg;base64," + base64.b64encode(clip).decode()
    data = json.dumps(dict(fields=FIELDS, rows=rows, prompts=forms), ensure_ascii=False)
    template = (source / "form.html").read_text()
    return (template.replace("__PILOT_SCRIPT__", (source / "form.js").read_text())
            .replace("__PILOT_DATA__", data.replace("<", "\\u003c")))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sheet", type=Path, nargs="?")
    parser.add_argument("--form", action="store_true", help="Tạo phiếu ngoại tuyến")
    args = parser.parse_args()
    if args.form:
        try:
            records = []
            if args.sheet:
                with args.sheet.open(encoding="utf-8-sig", newline="") as stream:
                    records = list(read_sheet(stream))
            folder = Path(__file__).resolve().parents[1] / "pilot"
            folder.mkdir(exist_ok=True, mode=0o700)
            target = folder / "observer.html"
            target.write_text(make_form(records), encoding="utf-8")
            print(target)
        except (ValueError, csv.Error, OSError) as exc:
            parser.error(str(exc))
        raise SystemExit
    if args.sheet is None:
        print(",".join(FIELDS))
    else:
        try:
            with args.sheet.open(encoding="utf-8-sig", newline="") as stream:
                print(report(stream))
        except (ValueError, csv.Error, OSError) as exc:
            parser.error(str(exc))
