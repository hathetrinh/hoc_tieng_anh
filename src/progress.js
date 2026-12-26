const progress = (() => {
  const key = 'daylish1';
  const map = (value, valid) => value && typeof value === 'object' &&
    !Array.isArray(value) && Object.entries(value).every(([k, v]) => valid(k, v));
  const date = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
  const card = k => /^(?:[0-9]|1[0-9]|2[0-7])$/.test(k);
  const scores = { dict: 6, repair: 12, exam: 9, 0: 3, 1: 3, 2: 3, 3: 3 };
  function validate(data) {
    const fields = {
      goal: v => [0, 1, 2].includes(v),
      hard: v => [0, 1].includes(v),
      dates: v => Array.isArray(v) && v.every(date),
      cards: v => map(v, (k, c) => card(k) && map(c, name =>
        ['level', 'date'].includes(name)) && [0, 1, 2, 3, 4].includes(c.level) && date(c.date)),
      studio: v => map(v, (k, x) => card(k) && x === true),
      errors: v => map(v, (k, x) => Object.hasOwn(bank, k) && x === true),
      best: v => map(v, (k, x) => Object.hasOwn(scores, k) && typeof x === 'string' &&
        /^\d{1,2}\/\d{1,2}$/.test(x) && x === parseInt(x) + '/' + scores[k] &&
        parseInt(x) <= scores[k])
    };
    if (!map(data, (k, v) => Object.hasOwn(fields, k) && fields[k](v)) ||
        !['goal', 'hard', 'dates', 'cards'].every(k => Object.hasOwn(data, k)))
      throw new Error('Dữ liệu tiến độ không hợp lệ.');
    return data;
  }
  return {
    read: () => JSON.parse(localStorage.getItem(key) || 'null'),
    write: data => localStorage.setItem(key, JSON.stringify(data)),
    encode: data => JSON.stringify({ format: 'daylish', version: 1, data: validate(data) }),
    decode(text) {
      const backup = JSON.parse(text);
      if (backup?.format !== 'daylish' || backup.version !== 1)
        throw new Error('Sai định dạng hoặc phiên bản.');
      return validate(backup.data);
    }
  };
})();

function exportProgress() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([progress.encode(state)], { type: 'application/json' }));
  link.download = 'daylish-' + day() + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

async function importProgress(input) {
  const file = input.files[0];
  if (!file) return;
  input.value = '';
  const message = document.querySelector('#backup-status');
  try {
    if (file.size > 2000000) throw new Error();
    const data = progress.decode(await file.text());
    if (!message.isConnected || !confirm('Thay toàn bộ tiến độ trên trình duyệt này bằng ' +
        Object.keys(data.cards).length + ' câu đã học từ bản sao?')) return;
    progress.write(data);
    location.reload();
  } catch {
    message.textContent = 'Không thể nhập bản sao. Tiến độ cũ vẫn được giữ.';
  }
}
