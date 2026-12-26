// Calendar days follow the learner's local clock, like the existing card schedule.
function attemptDay(at) {
  const d = new Date(at);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-');
}

const coaching = {
  origin: 'Lần trước bạn nói quê quán khi được hỏi tên. Hãy nghe kỹ từ “name”.',
  verb: 'Lần trước câu giới thiệu thiếu động từ. Thử lại với câu đầy đủ.',
  ask: 'Bạn đã giới thiệu mình. Lần này hãy hỏi tên người kia nữa.',
  question: 'Lần trước bạn hỏi quê quán. Hãy thử hỏi tên thay vì hỏi nơi ở.',
  name: 'Lần trước bạn chưa nói tên. Hãy giới thiệu mình trước.',
  hint: 'Bạn đã dùng gợi ý. Thử nhớ lại trước khi xem mẫu.',
  retry: 'Câu này từng cần thử lại. Hôm nay bạn thử tự đáp nhé.',
  model: 'Bạn đã xem mẫu. Hôm nay thử viết lại bằng tên bạn chọn.'
};

function modelFeedback(k, answer) {
  const words = norm(answer);
  if (k === 2 && /^(i am|i'm|i) from /.test(words))
    return [
      'origin',
      'Bạn vừa nói quê quán. Đề này yêu cầu giới thiệu tên Anna.'
    ];
  if (k === 2 && words === 'my name anna')
    return [
      'verb',
      'Bạn đã nói đúng tên. Thêm “is” sau “My name” để câu đầy đủ.'
    ];
  if (k === 3 && words === 'i from vietnam')
    return ['verb', 'Sau “I” cần động từ “am” trước “from”.'];
  if (k === 2 && ["i'm anna", 'i am anna', "my name's anna"].includes(words))
    return [
      'retry',
      'Câu này dùng được khi giao tiếp. Bài nhớ mẫu yêu cầu bắt đầu bằng “My name is”.'
    ];
  return ['retry', 'Chưa khớp mẫu câu. Thử lại hoặc xem gợi ý rồi tự nhớ lại.'];
}

function deferred(item) {
  return state.deferred?.[item] === day();
}

function postpone(item) {
  state.deferred ??= {};
  state.deferred[item] = day();
  stamp('deferred', item);
  save();
}

function undoPostpone(item) {
  delete state.deferred[item];
  stamp('deferred', item);
  save();
}

function reviewItems() {
  const pending = new Map();
  for (const row of state.attempts) {
    if (
      row.item.startsWith('challenge.') ||
      row.response === 'order' ||
      row.warmup
    )
      continue;
    const date = attemptDay(row.at);
    const previous = pending.get(row.item);
    const issue =
      row.issue ||
      (row.support === 'hint'
        ? 'hint'
        : row.result === 'incorrect'
          ? row.parts?.ask === 'incorrect'
            ? 'ask'
            : 'retry'
          : row.item.startsWith('meet.') && row.support === 'sample'
            ? 'model'
            : null);
    if (issue) {
      // Keep the most specific diagnosis when a learner retries with help.
      const reason =
        previous?.date === date && ['hint', 'model', 'retry'].includes(issue)
          ? previous.issue
          : issue;
      pending.set(row.item, { date, issue: reason });
    } else if (
      row.result === 'correct' &&
      row.support === 'none' &&
      previous?.date < date
    ) {
      pending.delete(row.item);
    }
  }
  for (const [item, date] of Object.entries(state.hints ?? {})) {
    if (
      !pending.has(item) &&
      !state.attempts.some(
        (row) =>
          row.item === item &&
          !row.warmup &&
          row.response !== 'order' &&
          row.result === 'correct' &&
          row.support === 'none' &&
          attemptDay(row.at) > date
      )
    )
      pending.set(item, { date, issue: 'hint' });
  }
  const items = [];
  for (const [item, { date, issue }] of pending) {
    if (date < day()) items.push({ item, issue, date });
  }
  for (const k of due()) {
    const item = cardsBySlot[k].id;
    if (!items.some((row) => row.item === item))
      items.push({ item, date: state.cards[k].date });
  }
  return items.sort(
    (a, b) =>
      Number(!a.issue) - Number(!b.issue) || a.date.localeCompare(b.date)
  );
}

function reviewAction(item) {
  const card = cardsBySlot.find((c) => c.id === item);
  if (card) return practice(card.slot);
  const key = item.split('.')[2];
  if (Object.hasOwn(adventures, key)) return storyGreeting(key, true);
  const index = [...meetLesson.practice, meetLesson.transfer].findIndex(
    (turn) => meetLesson.goal + '.' + turn.id === item
  );
  if (index < 0) return;
  meetFresh = undefined;
  writeMeet(index);
}

function reviewExplanation({ item, issue }) {
  const card = cardsBySlot.find((c) => c.id === item);
  const lesson = card && Math.floor(card.slot / 2);
  const reason = issue
    ? coaching[issue]
    : 'Đã đến ngày ôn theo lịch của câu này.';
  const title = card
    ? lessons[lesson][1]
    : (adventures[item.split('.')[2]]?.title ?? 'Làm quen với đồng nghiệp');
  const other =
    card && !route.includes(lesson)
      ? ' Câu này thuộc ' +
        (lesson >= 7 ? 'Công việc' : 'Giao tiếp và Du lịch') +
        '. Đổi lộ trình vẫn giữ lịch ôn cũ.'
      : '';
  return `<h3>${title}</h3><p>${reason}${other}</p>`;
}

function returnCards() {
  const cutoff = day(-7);
  const recent =
    state.dates.some((d) => d > cutoff) ||
    state.attempts.some((row) => attemptDay(row.at) > cutoff);
  if (recent || !state.dates.length) return [];
  return Object.keys(state.cards)
    .map(Number)
    .filter((k) => !deferred(cardsBySlot[k].id))
    .sort((a, b) => state.cards[a].date.localeCompare(state.cards[b].date))
    .slice(0, 5);
}

function startWarmup() {
  const keys = returnCards();
  if (keys.length) begin(keys, true, true);
  else render();
}

function teacherPanel() {
  const warm = returnCards();
  const items = reviewItems();
  const task = items.find((row) => !deferred(row.item));
  const postponed = items.filter((row) => deferred(row.item));
  let content = '';
  if (warm.length) {
    content = `<h3>Bắt nhịp sau một tuần nghỉ</h3>
      <p>Khoảng 3 phút với ${warm.length} câu quen thuộc. Lượt này giữ nguyên lịch ôn và độ khó.</p>
      ${button('Bắt nhịp →', 'startWarmup()', 'primary')}`;
  } else if (task) {
    content =
      reviewExplanation(task) +
      button('Ôn ngay', "reviewAction('" + task.item + "')", 'primary') +
      button('Để ngày mai', "postpone('" + task.item + "')");
  }
  if (postponed.length) {
    content +=
      `<details><summary>Đã hoãn đến ngày mai (${postponed.length})</summary>` +
      postponed
        .map(
          (row) =>
            reviewExplanation(row) +
            button('Đưa lại vào hôm nay', "undoPostpone('" + row.item + "')")
        )
        .join('') +
      '</details>';
  }
  return content
    ? `<section class="teacher"><em>GỢI Ý ÔN TẬP</em>${content}</section>`
    : '';
}
