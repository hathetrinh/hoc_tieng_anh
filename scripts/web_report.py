"""Render a public project overview without private notes or assessment prompts."""
from datetime import date
from html import escape
from pathlib import Path
import re

if __package__:
    from . import task_status
else:
    import task_status

# Public descriptions deliberately exclude assessment material and internal logs.
BRIEFS = {
    'T00': ('Nền tảng GitHub Pages', 'Đã có gói web tĩnh và kiểm tra tự động sau khi triển khai.', 'Thử trên điện thoại và máy tính qua HTTPS. Từ chối mic, học bằng cách viết, chuyển bản sao giữa hai hồ sơ và thử tệp lỗi.'),
    'T01': ('Bài làm quen', 'Có hai tình huống hội thoại, bộ tiêu chí chấm và 9 tệp âm thanh.', 'Nghe duyệt 9 tệp ở tốc độ thường. Kiểm tra tên riêng, độ khó và phản hồi với câu trả lời ngắn.'),
    'T02': ('Lịch sử và dữ liệu', 'Lưu từng lần thử, lọc lịch sử, sao lưu và khôi phục. Đã thử chống ghi trùng, hủy xóa và xóa trên dữ liệu mô phỏng.', 'Theo dõi kiểm thử hồi quy khi thay đổi cách lưu trữ.'),
    'T03': ('Đánh giá theo ý', 'Chấm riêng từng ý giao tiếp và ghi nhận đề đã gặp, lượt có gợi ý và lượt tự làm.', 'Sau khi duyệt T01, thử các cách trả lời hợp lệ trên trình duyệt.'),
    'T04': ('Hôm nay', 'Người học chọn thời lượng, chuyển giữa nói và viết, tạm dừng rồi quay lại đúng bước.', 'Dừng giữa bài, tải lại, đổi thời lượng và tiếp tục trên cả điện thoại lẫn máy tính.'),
    'T05': ('Gia sư và ôn tập', 'Đề xuất ôn theo lỗi, cho hoãn bài và có bài bắt nhịp khi nghỉ lâu.', 'Thử luồng nhận gợi ý, hoãn và quay lại sau khi T03 và T04 được nghiệm thu.'),
    'T06': ('Truyện tương tác', 'Hai câu chuyện cho phép nghe manh mối, chọn nhân vật và kể lại bằng tiếng Anh.', 'Nghe duyệt hai nhánh truyện và kiểm tra tiếp tục từ tin nhắn đang dở.'),
    'T07': ('Time Machine', 'Người học chủ động lưu và so sánh hai bài viết hoặc hai bản thu. Nội dung riêng không nằm trong bản sao tiến độ.', 'Trên thiết bị thật, thu âm, lưu, tải lại, phát lại rồi xóa. Kiểm tra cả trường hợp không cấp quyền mic.'),
    'T08': ('Thử nghiệm 7 ngày', 'Đã mô phỏng một tuần, có phiếu quan sát ngoại tuyến và công cụ tổng hợp CSV.', 'Sau nghiệm thu bản chính, quan sát nhóm tự nguyện trong 7 ngày. Đo riêng khả năng tự làm và vận dụng rồi quyết định có mở rộng hay cần sửa.'),
    'T09': ('Gọi và đổi món', 'Có bài gọi đồ uống, đổi món, nhắc ôn và truyện tại quán. Hai lộ trình dùng chung một mục tiêu.', 'Chờ kết luận T08 cho phép mở rộng rồi thử trọn vòng học với nhóm người học.'),
    'T10': ('Lộ trình và phòng kỹ năng', 'Bản thử có 10 chặng, 8 phòng luyện và nhiệm vụ tự đánh giá. Các phòng dùng chung ngân hàng 28 câu.', 'Sau T09, đối chiếu lời thoại với âm thanh và thử từng phòng trên thiết bị.'),
    'T11': ('Cá nhân hóa', 'Có gợi ý theo kỹ năng, thời gian và lịch sử luyện, báo cáo 7 ngày và đối chiếu mốc 30, 60, 90 ngày.', 'Kiểm chứng đề xuất với người học sau T09. Dữ liệu hiện chỉ đại diện cho từng hồ sơ cục bộ.'),
    'T12': ('Thư viện khám phá', 'Có hai truyện nhiều tập, câu đố và lưu cụm từ. Các mốc theo dõi mới được thử bằng dữ liệu giả lập.', 'Theo dõi tự quay lại, kiểm tra ghi nhớ sau 7 ngày, vận dụng sau 30 ngày và phỏng vấn sau 6 tháng.'),
    'T13': ('Đăng nhập và đồng bộ', 'Đã có mã đăng nhập Google, tự gộp tiến độ giữa các máy và tách hồ sơ trên máy dùng chung. Tính năng đang tắt.', 'Kết nối dịch vụ lưu trữ, kiểm tra quyền truy cập rồi thử trên máy tính và điện thoại thật trước khi bật.')
}


def render():
    task_status.build()  # Validate checkboxes, dependencies and log dates first.
    cards = []
    dates = []
    passed = total = closed = 0
    for path in sorted(task_status.ROOT.glob('[0-9]*.md')):
        text = path.read_text()
        key = text.split()[1]
        title, done, todo = BRIEFS[key]
        fields = dict(re.findall(r'^\| ([^|]+?) \| ([^|]+?) \|$', text, re.M))
        dates.append(date.fromisoformat(fields['Cập nhật gần nhất']))
        checks = re.findall(r'^- \[([ xX])\]', text, re.M)
        count = len(checks) - checks.count(' ')
        status = fields['Trạng thái']
        final = status == 'Hoàn thành'
        passed += count
        total += len(checks)
        closed += final
        group = 'core' if key < 'T08' or key == 'T13' else 'pilot' if key == 'T08' else 'preview'
        label = {'core': 'Bản chính', 'pilot': 'Thử nghiệm', 'preview': 'Bản thử riêng'}[group]
        cards.append(f'''<article id="{key}" data-group="{group}" data-done="{int(final)}">
          <div class="row"><span>{key} · {label}</span><b>{count}/{len(checks)} tiêu chí</b></div>
          <h3>{escape(title)}</h3><p>{escape(done)}</p>
          <div class="next"><strong>{escape(status)}</strong><p>{escape(todo)}</p></div>
        </article>''')
    template = Path(__file__).with_name('web_report.html').read_text()
    values = dict(cards=''.join(cards), passed=passed, total=total, left=total-passed,
                  percent=round(100*passed/total), closed=closed, tasks=len(cards),
                  updated=max(dates).strftime('%d/%m/%Y'))
    for key, value in values.items():
        template = template.replace('{{' + key + '}}', str(value))
    return template
