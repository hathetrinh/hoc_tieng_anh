function exportSheet(fields, rows) {
  const quote = (value) => {
    const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return (
    [
      fields.join(','),
      ...rows.map((row) => fields.map((k) => quote(row[k])).join(','))
    ].join('\r\n') + '\r\n'
  );
}

function startForm({ fields, rows, prompts }) {
  const el = (id) => document.getElementById(id);
  const form = document.querySelector('form');
  const field = (key) => form.elements.namedItem(key);
  const status = (text) => {
    el('status').textContent = text;
  };
  const records = el('records');
  let selected = -1;
  let dirty = false;
  let pending = false;
  let interval = null;
  let started;
  let audio;

  for (let n = 1; n <= 7; n++) {
    el('day').add(new Option('Ngày ' + n, n));
    el('times').insertAdjacentHTML(
      'beforeend',
      `<label>Ngày ${n}<input name="d${n}" type="number" min="1" max="86400" ${n === 1 ? 'required' : ''}></label>`
    );
  }
  function choices(group, key, title, options) {
    const label = document.createElement('label');
    label.textContent = title;
    const select = document.createElement('select');
    select.name = key;
    for (const [value, text] of Object.entries(options))
      select.add(new Option(text, value));
    label.append(select);
    el(group).append(label);
  }
  for (const [key, title] of Object.entries({
    first: 'Ngày 1',
    later: 'Ngày 7 · Trực tiếp',
    jo: 'Ngày 7 · Vận dụng'
  })) {
    choices('grades', key, title, {
      unknown: 'Chưa đo',
      pass: 'Đạt',
      fail: 'Chưa đạt',
      help: 'Có trợ giúp',
      seen: 'Đã gặp đề'
    });
  }
  for (const [key, title] of Object.entries({
    understood: 'Hiểu kết quả',
    distinguished: 'Phân biệt vận dụng',
    preserved: 'Giữ đúng tiến độ'
  })) {
    choices('checks', key, title, { '?': 'Chưa rõ', yes: 'Có', no: 'Không' });
  }

  function showDay() {
    audio?.pause();
    el('cue').textContent = '';
    const area = el('prompts');
    area.textContent = '';
    for (const prompt of prompts.filter(
      (p) => p.day === Number(el('day').value)
    )) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = prompt.id === 'jo' ? 'Đề vận dụng' : 'Đề trực tiếp';
      btn.onclick = async () => {
        audio?.pause();
        el('cue').textContent = '';
        if (field('skill').value === 'write')
          el('cue').textContent = prompt.cue;
        else {
          audio = new Audio(prompt.audio);
          try {
            await audio.play();
          } catch {
            status('Không phát được đề. Kiểm tra âm thanh trước khi chấm.');
          }
        }
      };
      area.append(btn);
    }
    if (!area.childElementCount)
      area.textContent = 'Hôm nay chỉ luyện tập. Không mở đề đánh giá.';
  }
  el('day').onchange = showDay;
  field('skill').onchange = showDay;
  function refresh(index) {
    selected = index;
    records.replaceChildren(new Option('Thêm hồ sơ', '-1'));
    rows.forEach((row, i) =>
      records.add(new Option(row.code + ' · ' + row.skill, i))
    );
    records.value = String(index);
    form.reset();
    if (rows[index]) for (const k of fields) field(k).value = rows[index][k];
    el('remove').disabled = index < 0;
    el('download').disabled = !rows.length;
    dirty = false;
    showDay();
  }
  form.oninput = () => {
    dirty = true;
  };
  records.onchange = () => {
    if (dirty && !confirm('Bỏ các thay đổi chưa ghi?'))
      records.value = String(selected);
    else refresh(Number(records.value));
  };
  el('clock').onclick = () => {
    const running = interval !== null;
    const target = field('d' + el('day').value);
    if (running) {
      clearInterval(interval);
      interval = null;
      target.value =
        Number(target.value) +
        Math.max(1, Math.ceil((performance.now() - started) / 1000));
      dirty = true;
      el('timer').textContent = 'Đã cộng vào buổi học';
    } else {
      started = performance.now();
      const tick = () => {
        const seconds = Math.ceil((performance.now() - started) / 1000);
        el('timer').textContent = seconds + ' giây';
      };
      tick();
      interval = setInterval(tick, 200);
    }
    el('clock').textContent = running ? 'Bắt đầu đo' : 'Dừng đo';
    records.disabled = el('day').disabled = el('save').disabled = !running;
    el('remove').disabled = !running || selected < 0;
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    if (interval !== null) return;
    const row = Object.fromEntries(fields.map((k) => [k, field(k).value]));
    for (let n = 1; n <= 7; n++) {
      if (row['d' + n]) row['d' + n] = String(Number(row['d' + n]));
    }
    if (!row.d7 && (row.later !== 'unknown' || row.jo !== 'unknown'))
      return status('Điền thời lượng ngày 7 trước khi ghi kết quả.');
    if (
      rows.some(
        (r, i) => i !== selected && r.code === row.code && r.skill === row.skill
      )
    )
      return status('Đã có mã và kỹ năng này. Chọn hồ sơ để cập nhật.');
    const index = selected < 0 ? rows.length : selected;
    rows[index] = row;
    pending = true;
    refresh(index);
    status('Đã ghi trong bộ nhớ. Tải CSV trước khi đóng phiếu.');
  };
  el('remove').onclick = () => {
    if (selected < 0 || !confirm('Xóa hồ sơ này khỏi nhóm đang mở?')) return;
    rows.splice(selected, 1);
    pending = true;
    refresh(-1);
    el('download').disabled = false;
    status('Đã xóa trong bộ nhớ. Tải lại CSV và xóa các bản cũ.');
  };
  el('download').onclick = () => {
    if (dirty || interval !== null)
      return status('Dừng đo và ghi thay đổi trước khi tải.');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([exportSheet(fields, rows)], { type: 'text/csv;charset=utf-8' })
    );
    link.download = 'week.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    pending = false;
    status('Kiểm tra tệp đã tải trước khi đóng phiếu.');
  };
  window.onbeforeunload = (event) => {
    if (dirty || pending || interval !== null) {
      event.preventDefault();
      event.returnValue = true;
    }
  };
  refresh(-1);
}

if (typeof document !== 'undefined') startForm(pilot);
