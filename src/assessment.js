// Track exposure independently of answers. Equivalent prompts share a history.
function relatedItems(item) {
  if (['introduce.name', 'meet.exchange-names.welcome'].includes(item))
    return ['introduce.name', 'meet.exchange-names.welcome'];
  const match = /^challenge\.([md])(\d+)$/.exec(item);
  if (!match) return [item];
  const turn = match[1] === 'm' ? +match[2] : Math.floor((+match[2] - 56) / 2);
  return [
    'challenge.m' + turn,
    'challenge.d' + (56 + turn * 2),
    'challenge.d' + (57 + turn * 2)
  ];
}

function isNewItem(item) {
  return relatedItems(item).every((key) => {
    const card = cardsBySlot.find((c) => c.id === key);
    return (
      !state.seen?.[key] &&
      !state.attempts.some((a) => a.item === key) &&
      !(card && (state.cards[card.slot] || state.studio?.[card.slot])) &&
      !state.errors?.[key.split('.')[1]]
    );
  });
}

function expose(item) {
  const fresh = isNewItem(item);
  state.seen ??= {};
  if (!state.seen[item]) {
    state.seen[item] = true;
    persist();
  }
  return fresh;
}

function evidence(row, history) {
  if (row.result !== 'correct' || row.source !== 'rules') return '';
  if (row.warmup) return 'Bắt nhịp';
  if (row.response === 'choice') return 'Nhận ra đáp án';
  if (row.response === 'order') return 'Ghép đúng thứ tự';
  if (row.response !== 'write') return '';
  if (row.support !== 'none') return 'Viết có hỗ trợ';
  if (
    history.some(
      (old) =>
        old.item === row.item &&
        old.at < row.at &&
        attemptDay(old.at) === attemptDay(row.at) &&
        (old.support === 'sample' ||
          old.support === 'hint' ||
          old.result === 'ungraded')
    )
  )
    return 'Luyện lại sau khi xem mẫu';
  if (row.item.startsWith('challenge.')) return 'Viết đúng đáp án';
  const meet = row.item.startsWith('meet.');
  if (meet && row.fresh && row.item.endsWith('.transfer'))
    return 'Vận dụng khi viết';
  const retained = history.some(
    (old) =>
      old.item === row.item &&
      old.version === row.version &&
      old.input === row.input &&
      old.response === 'write' &&
      old.result === 'correct' &&
      old.source === 'rules' &&
      row.at - old.at >= 86400000
  );
  if (retained) return 'Còn nhớ khi viết sau ít nhất 24 giờ';
  return meet ? 'Tự viết đúng ý' : 'Tự nhớ mẫu khi viết';
}

function assessIntroduction(turn, alias, text) {
  const clean = (value) =>
    value
      .normalize('NFC')
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/[,.!?;:]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  const name = clean(alias);
  let answer = clean(text);
  if (!name || !answer) return null;
  const speaker = turn.speaker ? clean(turn.speaker) : '';
  const greeting = /^(hi|hello|hey|good morning|good afternoon|good evening) /;
  if (greeting.test(answer)) {
    answer = answer.replace(greeting, '');
    if (speaker && answer.startsWith(speaker + ' '))
      answer = answer.slice(speaker.length + 1);
    else if (answer === speaker) answer = '';
  }
  const ask = [
    "what's your name",
    'what is your name',
    'and you',
    'how about you',
    "what's yours",
    'what about you',
    'what should i call you',
    'may i ask your name'
  ];
  const question = ask.find((q) => answer === q || answer.endsWith(' ' + q));
  const place = answer.endsWith('where are you from');
  const suffix = question || (place ? 'where are you from' : '');
  if (suffix) answer = answer.slice(0, -suffix.length).trim();
  const closing = ' nice to meet you';
  if (speaker && answer.endsWith(closing + ' ' + speaker))
    answer = answer.slice(0, -(closing.length + 1 + speaker.length));
  else if (answer.endsWith(closing))
    answer = answer.slice(0, -closing.length);
  const missingVerb = answer === 'my name ' + name;
  const introduced =
    missingVerb ||
    ['', "i'm ", 'i am ', 'my name is ', "my name's ", 'you can call me '].some(
      (prefix) => answer === prefix + name
    );
  const feedback = [];
  const parts = {};
  if (introduced) {
    parts.introduce = 'correct';
    feedback.push(
      missingVerb
        ? 'Đã rõ tên. Thêm is sau My name để câu đầy đủ.'
        : 'Bạn đã giới thiệu tên mình.'
    );
  } else if (/^(i am|i'm|i) from /.test(answer) || !answer) {
    parts.introduce = 'incorrect';
    feedback.push(
      answer
        ? 'Bạn vừa nói quê quán. Thử nói tên mình.'
        : 'Bạn còn thiếu phần giới thiệu tên.'
    );
  } else {
    parts.introduce = 'ungraded';
    feedback.push(
      'Chưa nhận diện được cách giới thiệu này. Kiểm tra tên đã chọn và đối chiếu với mẫu.'
    );
  }
  if (turn.required.includes('ask')) {
    parts.ask = question
      ? 'correct'
      : place || introduced
        ? 'incorrect'
        : 'ungraded';
    feedback.push(
      question
        ? 'Bạn đã hỏi tên người kia.'
        : place
          ? 'Bạn vừa hỏi quê quán. Hãy hỏi tên.'
          : introduced
            ? 'Người kia chưa xưng tên. Bạn cần hỏi tên họ nữa.'
            : 'Hãy tự đối chiếu phần hỏi tên.'
    );
  } else if (question) {
    feedback.push(
      'Người kia đã xưng tên, bạn có thể chào thêm thay vì hỏi lại.'
    );
  }
  const results = Object.values(parts);
  const result = results.includes('incorrect')
    ? 'incorrect'
    : results.includes('ungraded')
      ? 'ungraded'
      : 'correct';
  const issue = missingVerb
    ? 'verb'
    : parts.introduce === 'incorrect'
      ? answer
        ? 'origin'
        : 'name'
      : parts.ask === 'incorrect'
        ? place
          ? 'question'
          : 'ask'
        : undefined;
  return { result, parts, feedback, issue };
}
