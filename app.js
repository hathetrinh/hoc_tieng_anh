const main = document.querySelector('main'),
  box = document.querySelector('dialog');
const labels = ['Hôm nay', 'Lộ trình', 'Ôn tập', 'Tiến độ', 'Thử thách'];
let state;
let support = 'none';
function logAttempt(
  item,
  response,
  result,
  input,
  help = 'none',
  version = 1,
  fresh = isNewItem(item),
  parts,
  issue,
  warmup = false
) {
  const at = Date.now();
  const id =
    globalThis.crypto?.randomUUID?.() ??
    at.toString(36) + '-' + Math.random().toString(36).slice(2);
  state.attempts.push({
    id,
    at,
    item,
    version,
    response,
    input,
    support: help,
    fresh,
    ...(issue ? { issue } : {}),
    ...(warmup ? { warmup } : {}),
    ...(parts ? { parts } : {}),
    result,
    source: ['skipped', 'ungraded'].includes(result) ? 'none' : 'rules'
  });
}
let cardFresh = false;
function logCard(k, response, result, help, issue) {
  const card = cardsBySlot[k];
  logAttempt(
    card.id,
    response,
    result,
    'text',
    help,
    card.version,
    cardFresh,
    undefined,
    issue,
    warming && response !== 'order'
  );
  cardFresh = false;
}
let page = typeof pathways === 'undefined' ? 0 : 5,
  route,
  next;
const day = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((v) => String(v).padStart(2, '0'))
    .join('-');
};
function persist() {
  try {
    progress
      .write(state)
      .then((stored) => {
        if (stored) adoptProgress(stored);
        if (typeof account !== 'undefined') account.changed();
      })
      .catch(storageError);
  } catch {
    storageError();
  }
}
// Bring in progress saved elsewhere, but never while a lesson is open.
let incomingProgress;
function adoptProgress(incoming) {
  if (incoming)
    incomingProgress = incomingProgress
      ? mergeProgress(incomingProgress, incoming)
      : incoming;
  if (!incomingProgress || box.open) return;
  state = mergeProgress(state, incomingProgress);
  incomingProgress = undefined;
  render();
}
function save() {
  persist();
  render();
}
const button = (name, action, style = 'light') =>
  `<button class="${style}" onclick="${action}">${name}</button>`;
// Redrawing replaces the buttons, so a control is found again by its action.
const controlKey = (el) =>
  el?.getAttribute?.('onclick') ?? el?.getAttribute?.('onchange');
const focusLost = () =>
  Boolean(document.body) && document.activeElement === document.body;
function refocus(key) {
  if (!key || box.open || !focusLost()) return;
  const same = [
    ...document.querySelectorAll('nav button, main button, main select')
  ].find((el) => controlKey(el) === key);
  (
    same ?? document.querySelector('.hero .primary, nav .active')
  )?.focus({ preventScroll: true });
}
// Start where the learner acts, not on × where Enter would close the lesson.
// On a touch screen a focused field would bring up the keyboard over the question.
function focusStart() {
  const touch = globalThis.matchMedia?.('(pointer: coarse)').matches;
  const heading = box.querySelector?.('h2');
  const target =
    !touch && !box.querySelector?.('#claim')
      ? (box.querySelector?.('textarea, input[name=answer]') ??
        box.querySelector?.('.primary'))
      : null;
  heading?.setAttribute?.('tabindex', '-1');
  (target ?? heading)?.focus?.();
}
const keyHint = (key) => `<kbd class="keys">${key}</kbd>`;
const submitHint = () =>
  keyHint(
    (/Mac|iP/.test(globalThis.navigator?.platform) ? '⌘' : 'Ctrl') + ' Enter'
  );
let opener;
function modal(title, html) {
  stopAudio();
  if (!box.open) opener = controlKey(document.activeElement);
  box.innerHTML = `<div class="row"><h2>${title}</h2>${button(
    '×',
    'closeDialog()'
  )}</div>${html}`;
  box.showModal();
  focusStart();
}
function settings() {
  const select = (name, key, items) =>
    `<label>${name}<select id="${key}">${items
      .map(
        (s, i) =>
          `<option value="${i}" ${
            state[key] === i ? 'selected' : ''
          }>${s}</option>`
      )
      .join('')}</select></label>`;
  modal(
    'Lộ trình của bạn',
    select('Mục tiêu', 'goal', [
      'Giao tiếp hằng ngày',
      'Du lịch',
      'Công việc'
    ]) +
      select('Cách luyện', 'hard', [
        'Mất gốc · Chọn câu đúng',
        'Nâng cao · Tự viết câu'
      ]) +
      button('Lưu lộ trình', 'applySettings()', 'primary')
  );
  box.querySelector?.('#goal')?.focus?.();
}
function applySettings() {
  for (const key of ['goal', 'hard'])
    state[key] = Number(document.getElementById(key).value);
  state.today = { ...todayPlan(), selected: 'course' };
  stamp('settings');
  stamp('today');
  page = 0;
  box.close();
  save();
}

const complete = (id) => [0, 1].every((k) => state.cards[id * 2 + k]);
const due = () =>
  Object.keys(state.cards)
    .map(Number)
    .filter((k) => state.cards[k].date <= day() && !deferred(cardsBySlot[k].id))
    .sort((a, b) => state.cards[a].date.localeCompare(state.cards[b].date));
// Use local calendar days so a clock change cannot break the streak.
function studyDays() {
  const today = day();
  return new Set(state.dates.filter((date) => date <= today));
}

function activityStats(dates = studyDays()) {
  const today = day();
  const start = dates.has(today) ? 0 : 1;
  let streak = 0;
  while (dates.has(day(-start - streak))) streak++;
  return { streak, xp: dates.size * 10 };
}

function activityBadges(dates) {
  const { streak, xp } = activityStats(dates);
  return `<div class="activity-badges">
    <span>🔥 ${streak ? streak + ' ngày liên tiếp' : 'Bắt đầu chuỗi'}</span>
    <span>✦ ${xp} XP</span>
  </div>`;
}

const tile = (icon, title, note, action) =>
  button(
    `<span aria-hidden="true">${icon}</span><span>${title}
        <small>${note}</small></span><span aria-hidden="true">→</span>`,
    action,
    'story-tile'
  );

// One suggestion below the hero: an unfinished story, else whatever the hero
// does not already offer. A review that is due takes this place.
function nextStep() {
  if (returnCards().length || reviewItems().some((row) => !deferred(row.item)))
    return '';
  const stage = (key) => state.stories?.[key]?.stage;
  const keys = Object.keys(adventures);
  const open = keys.find((key) => stage(key) > 0 && stage(key) < 6);
  const story = open ?? keys.find((key) => stage(key) !== 6);
  const lesson = todayPlan().selected === 'meet' && next != null;
  const suggestion =
    !open && lesson
      ? tile(
          lessons[next][0],
          lessons[next][1],
          `Bài 0${route.indexOf(next) + 1} · ${lessons[next][2]}`,
          'start(' + next + ')'
        )
      : story
        ? storyTile(story)
        : '';
  return `<section class="stories next-step"><div class="row"><h2>${
    suggestion ? 'Tiếp theo' : 'Muốn học thêm?'
  }</h2>${button('Xem lộ trình →', 'page=1;render();window.scrollTo(0,0)')}</div>
    ${suggestion}</section>`;
}

function foxReaction(mood, message) {
  return `<div class="reaction ${mood}">
    <span class="fox" aria-hidden="true"></span>
    <b>${message}</b>
  </div>`;
}

function render() {
  const key = controlKey(document.activeElement);
  renderPage();
  refocus(key);
}
function renderPage() {
  route = [
    [0, 1, 2, 3, 4, 5, 6],
    [6, 4, 5, 2, 3, 0, 1],
    [7, 8, 9, 10, 11, 12, 13]
  ][state.goal];
  next = route.find((id) => !complete(id));
  const count = route.filter(complete).length;
  document.querySelector('nav').innerHTML = labels
    .map((s, i) =>
      `<button class="${page === i ? 'active' : ''}" ${
        page === i ? 'aria-current="page"' : ''
      } onclick="page=${i};render()">${s}</button>`
    )
    .join('');
  if (typeof pathways !== 'undefined' && pathways.render(page)) return;
  if (page === 4) {
    main.innerHTML = challengeHub();
    return;
  }
  const list = route.map((id, i) => {
    const [icon, title, goal] = lessons[id];
    const finished = complete(id);
    const begun = state.cards[id * 2] || state.cards[id * 2 + 1];
    return button(
      `<i>${icon}</i><span><small>Bài 0${i + 1} · ${
        finished ? 'Đã học' : id === next ? (begun ? 'Đang học' : 'Tiếp theo') : goal
      }</small>${title}</span>${finished ? '✓' : id === next ? '▶' : '›'}`,
      'start(' + id + ')',
      'item ' + (id === next ? 'current' : finished ? 'completed' : '')
    );
  });
  const dates = studyDays();
  const monday = (new Date().getDay() + 6) % 7;
  const week = Array.from(
    { length: 7 },
    (_, i) =>
      `<small class="${i === monday ? 'today' : ''}">${
        i === 6 ? 'CN' : 'T' + (i + 2)
      }<b class="${dates.has(day(i - monday)) ? 'done' : ''}">${
        dates.has(day(i - monday)) ? '✓' : '·'
      }</b></small>`
  ).join('');
  const learned = Object.keys(state.cards).map(Number);
  const waiting = due().length;
  const review = !learned.length
    ? `<h2>⚡ Ôn nhanh</h2><p>Chưa có câu nào để ôn. Học bài đầu tiên trước nhé.</p>${button('Học bài đầu tiên', 'start(next)', 'primary')}`
    : `<h2>⚡ Ôn nhanh</h2><p>${
        waiting
          ? waiting + ' câu trong lịch ôn cơ bản đến hạn hôm nay.'
          : 'Hôm nay chưa có câu cần ôn.'
      }</p>${button(
        waiting ? 'Luyện 1 câu →' : 'Luyện thêm 1 câu',
        'quick()',
        waiting ? 'primary' : 'light'
      )}`;
  const daysStudied = Array.from({ length: 7 }, (_, i) =>
    dates.has(day(i - monday))
  ).filter(Boolean).length;
  // Zeros say nothing to a new learner, so the first visit gets a quiet card.
  const weekly = !dates.size
    ? `<section class="weekly fresh">
    <h2>Tuần này của bạn</h2>
    <p>Học xong câu đầu tiên để đánh dấu hôm nay.</p>
    <div class="week">${week}</div>
  </section>`
    : `<section class="weekly">
    <em>NHỊP HỌC</em>
    <h2>Tuần này của bạn</h2>
    <div class="day-count"><b>${daysStudied}</b> / 7 ngày học</div>
    ${activityBadges(dates)}
    <div class="week">${week}</div>
    <div class="row"><small>Lộ trình hiện tại</small><b>${count}/7 bài</b></div>
    <progress aria-label="Bài đã hoàn thành" max="7" value="${count}"></progress>
  </section>`;
  const dashboard = `<aside><section class="lab"><em>LUYỆN HỘI THOẠI</em><h2>Phòng nhập vai</h2><p>Nghe, thu âm và ghép câu trả lời.</p><select aria-label="Chọn tình huống" id="scene">${route
    .map(
      (id) =>
        `<option value="${id * 2}" ${id === next ? 'selected' : ''}>${
          lessons[id][1]
        } · ${[0, 1].filter((n) => state.studio?.[id * 2 + n]).length}/2</option>`
    )
    .join('')}</select>${button(
    '▶ Vào luyện nói',
    "studio(+document.querySelector('#scene').value)",
    'primary'
  )}${button('Làm quen với đồng nghiệp', 'meet()')}</section>${weekly}${learned.length ? `<section>${review}</section>` : ''}</aside>`;
  const path = `<section class="journey"><em>HÀNH TRÌNH · ${count}/7 BÀI</em><div class="row"><h2>${
    ['Giao tiếp hằng ngày', 'Du lịch', 'Công việc'][state.goal]
  }</h2>${button('Tùy chỉnh', 'settings()')}</div>
    <div class="route-map">${list.join('')}</div>
    <small class="destination">${count === 7 ? '🏁 Đã hoàn thành lộ trình' : '🏁 Đích đến · ' + (7 - count) + ' bài còn lại'}</small></section>`;
  const hero = todayHero(`<div class="hero"><em>✦ &nbsp; ${
    next == null ? 'HOÀN THÀNH' : 'BÀI 0' + (route.indexOf(next) + 1) + ' / 07'
  } &nbsp; · &nbsp; ${state.hard ? 'TỰ VIẾT' : 'CƠ BẢN'}</em>
  <h1>${next == null ? 'Bạn đã về đích!' : lessons[next][1]}</h1>
  <p>${
    next == null ? 'Cùng ôn lại những câu đã học.' : lessons[next][2] + '.'
  }<br>2 mẫu câu · Khoảng 3 phút</p>
  ${button(
    next == null ? 'Ôn lại →' : 'Bắt đầu học &nbsp; →',
    next == null ? 'quick()' : 'start(next)',
    'primary'
  )} ${button('Đổi bài · Làm quen', "changePlan({selected:'meet'})", 'light')}</div>`);
  main.innerHTML =
    page < 2
      ? page
        ? `<br><div class="grid">${path}${dashboard}</div>` + storyPanel()
        : (typeof guidedWeek === 'undefined' ? '' : guidedWeek.home() + '<h2 class="more-practice">Luyện thêm theo lộ trình</h2>') +
          `<div class="grid overview">${hero}${weekly}</div>` +
          teacherPanel() +
          nextStep()
      : '<br><section>' +
        (page === 2
          ? (typeof spacedReview === 'undefined' ? '' : spacedReview.panel(false)) +
            teacherPanel() +
            review +
            due()
              .map((k) => button(phrase(k, 1), 'practice(' + k + ')', 'item'))
              .join('')
          : (typeof account === 'undefined' ? '' : account.panel()) +
            `<div class="activity-summary"><em>NHỊP HỌC CỦA BẠN</em>
            ${activityBadges(dates)}
            <small>Mỗi ngày học được ghi nhận một lần, cộng 10 XP. Nghỉ một ngày sẽ ngắt chuỗi, XP vẫn được giữ.</small></div>
            <h2>Bây giờ mình có thể…</h2><p>${dates.size} ngày học · ${
              learned.length
            } câu đã luyện · ${
              Object.keys(state.studio || {}).length
            } lượt ghép đúng</p>` +
            `<div class="machine-banner"><em>TIME MACHINE</em>
              <h3>Nghe và đọc lại chính mình</h3>
              <p>So sánh lời giới thiệu ở ngày 1, 7, 30, 60 và 90. Chỉ lưu khi bạn chọn.</p>
              ${button('Mở Time Machine', 'openMachine()', 'primary')}</div>` +
            (typeof spacedReview === 'undefined' ? '' : spacedReview.stats()) +
            historyView() +
            `<h3>Sao lưu tiến độ</h3>
            <p>${typeof account !== 'undefined' && account.user() ? 'Tiến độ đồng bộ với tài khoản của bạn.' : 'Tiến độ chỉ lưu trên trình duyệt này. Tải bản sao trước khi đổi thiết bị.'} Tệp không chứa bài viết, bản thu Time Machine, kết quả đầu vào hay lịch ôn tuần đầu.</p>
            <button class="light" onclick="exportProgress()">Tải bản sao</button>
            <button class="light" onclick="document.getElementById('backup-file').click()">Nhập bản sao</button>
            <input hidden id="backup-file" type="file" accept=".json" onchange="importProgress(this)">
            <p id="backup-status" role="status"></p>` +
            lessons
              .filter((_, id) => complete(id))
              .map((l) => '<p>✓ ' + l[2] + '</p>')
              .join('') +
            (learned.length
              ? learned
                  .map((k) =>
                    button(
                      phrase(k) + ' · ' + phrase(k, 1),
                      'practice(' + k + ')',
                      'item'
                    )
                  )
                  .join('')
              : button('Học bài đầu tiên', 'start(next)'))) +
        '</section>';
}
const phrase = (k, v = 0) => lessons[Math.floor(k / 2)][3 + 2 * (k % 2) + v];
let queue,
  index,
  missed,
  revealed,
  warming = false;
function start(id) {
  const keys = [2 * id, 2 * id + 1];
  begin(complete(id) ? keys : keys.filter((k) => !state.cards[k]));
}
function practice(k) {
  if (k == null)
    return modal(
      'Đã hoãn ôn',
      '<p>Bạn có thể đưa câu đã hoãn trở lại trong mục Ôn tập.</p>'
    );
  begin([k], true);
}
// Review only what has been learned: due first, then the next one scheduled.
function quick() {
  const learned = Object.keys(state.cards).map(Number);
  if (!learned.length) return start(next);
  practice(
    due()[0] ??
      learned
        .filter((k) => !deferred(cardsBySlot[k].id))
        .sort((a, b) =>
          state.cards[a].date.localeCompare(state.cards[b].date)
        )[0]
  );
}
function begin(keys, quiz = false, warmup = false) {
  warming = warmup;
  queue = keys;
  index = 0;
  missed = false;
  support = 'none';
  quiz ? ask() : study();
}
let player,
  recorder,
  recordingURL,
  session = 0;
function stopAudio() {
  session++;
  releaseMemories();
  if (player) {
    player.pause();
    player = null;
  }
  if (recorder?.state === 'recording') recorder.stop();
  recorder = null;
  if (recordingURL) URL.revokeObjectURL(recordingURL);
  recordingURL = null;
}
// Writing or a recording that closing would throw away.
function unsavedWork() {
  if (recorder?.state === 'recording') return true;
  if (box.querySelector('#memory-rating') && memoryDraft?.content) return true;
  return [...box.querySelectorAll('textarea')].some(
    (field) =>
      field.value.trim() && !field.form?.querySelector('.primary:disabled')
  );
}
function closeDialog() {
  if (box.querySelector('#today-switch:not([hidden])')) return pauseToday();
  if (
    unsavedWork() &&
    !confirm('Đóng sẽ bỏ phần bạn đang làm dở và chưa lưu. Bạn vẫn muốn đóng?')
  )
    return;
  box.close();
}
box.oncancel = (event) => {
  if (event.target !== box) return;
  event.preventDefault();
  closeDialog();
};
box.onkeydown = (event) => {
  const { key, target } = event;
  if (event.isComposing) return;
  const mod = event.metaKey || event.ctrlKey;
  if (key === 'Escape') {
    // The browser lets a second Esc close the dialog without a cancel event.
    event.preventDefault();
    if (!event.repeat) closeDialog();
  } else if (key === 'Enter' && event.repeat && !target.matches('textarea')) {
    // Holding Enter must not run through the next steps.
    event.preventDefault();
  } else if (key === 'Enter' && mod && target.form) {
    event.preventDefault();
    if (!event.repeat) target.form.requestSubmit();
  } else if (
    /^[1-9]$/.test(key) &&
    !mod &&
    !event.altKey &&
    !event.repeat &&
    !target.matches('input, textarea, select')
  ) {
    box.querySelectorAll('.choice')[key - 1]?.click();
  }
};
box.onclose = () => {
  // A close event may arrive after the user has opened another turn.
  if (box.open) return;
  stopAudio();
  if (box.querySelector?.('.meet-response')) box.replaceChildren();
  adoptProgress();
  refocus(opener);
};
function playTrack(id, rate = 1, lang = 'kok', onPlay) {
  if (lang === 'kok' && id < 28) support = 'sample';
  if (player) player.pause();
  document.querySelector('#preview')?.pause();
  const clip = (player = new Audio('audio/' + lang + '-' + id + '.mp3'));
  clip.playbackRate = rate;
  clip.preservesPitch = true;
  clip
    .play()
    .then(onPlay)
    .catch(() => {
      if (player === clip)
        document
          .querySelector('#audio')
          ?.replaceChildren('Không mở được âm thanh. Kiểm tra thư mục audio.');
    });
}
function extraVoice(k) {
  return [0, 1, 3, 17, 22, 25, 26].includes(k)
    ? button('VieNeu · thử', 'playTrack(' + k + ",1,'vie')")
    : '';
}
function study() {
  support = 'sample';
  const k = queue[index];
  expose(cardsBySlot[k].id);
  modal(
    'Nghe và nói theo',
    `
    <em>CÂU ${(k % 2) + 1}/2 · ${lessons[Math.floor(k / 2)][1]}</em>
    <div class="bubble"><small>Người đối diện</small><h3>${
      cues[k]
    }</h3>${button('▶ Nghe lời thoại', 'playTrack(' + (28 + k) + ')')}</div>
    <div class="bubble mine"><small>Bạn đáp</small><h2>${phrase(
      k
    )}</h2><p>${phrase(k, 1)}</p>
    ${button('▶ Nghe mẫu', 'playTrack(' + k + ')')} ${button(
      '0.8×',
      'playTrack(' + k + ',.8)'
    )} ${extraVoice(k)}</div>
    <p id="audio"></p>
    ${button('Thử trí nhớ →', 'ask()', 'primary')} ${button(
      'Nhập vai',
      'studio(' + k + ')'
    )}`
  );
}
async function record(btn, onClip) {
  if (recorder?.state === 'recording') {
    recorder.stop();
    return;
  }
  const token = session;
  btn.disabled = true;
  try {
    if (!window.MediaRecorder) throw Error();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const release = () => stream.getTracks().forEach((track) => track.stop());
    if (token !== session) {
      release();
      return;
    }
    if (player) player.pause();
    const preview = document.querySelector('#preview');
    preview.pause();
    const chunks = [];
    let mic;
    try {
      mic = recorder = new MediaRecorder(stream);
      mic.start();
    } catch (e) {
      release();
      throw e;
    }
    mic.ondataavailable = (e) => chunks.push(e.data);
    mic.onstop = () => {
      release();
      if (session !== token) return;
      if (recordingURL) URL.revokeObjectURL(recordingURL);
      const blob = new Blob(chunks, { type: mic.mimeType });
      if (onClip) onClip(blob);
      preview.src = recordingURL = URL.createObjectURL(blob);
      preview.hidden = false;
      btn.textContent = '● Thu lại';
    };
    btn.textContent = '■ Dừng thu';
    setTimeout(() => {
      if (mic.state === 'recording') mic.stop();
    }, 12000);
  } catch {
    if (session === token)
      document.querySelector('#audio').textContent =
        'Không mở được mic. Bạn vẫn có thể tự nói hoặc chuyển sang viết nếu có tùy chọn này.';
  } finally {
    btn.disabled = false;
  }
}
function studio(k) {
  expose(cardsBySlot[k].id);
  support = 'none';
  modal(
    'Phòng nhập vai',
    `
  <em>${lessons[Math.floor(k / 2)][1]} · LƯỢT ${(k % 2) + 1}/2</em>
  <div class="bubble"><small>01 · Nghe người đối diện</small>
  <div>${button('▶ Nghe lời thoại', 'playTrack(' + (28 + k) + ')')} ${button(
    '0.8×',
    'playTrack(' + (28 + k) + ',.8)'
  )}</div>
  <details><summary>Xem lời thoại</summary>${cues[k]}</details></div>
  <div class="bubble mine"><small>02 · Nói câu đáp bằng tiếng Anh</small><h3>${phrase(
    k,
    1
  )}</h3>
  ${button('● Thu âm', 'record(this)')} ${button(
    '▶ Tiếng Việt',
    'playTrack(' + k + ",1,'vi')"
  )}
  <audio id="preview" hidden controls></audio><small>Tối đa 12 giây · Xóa khi rời lượt này</small></div>
  <div id="audio"></div>
  <details ontoggle="if(this.open) support='sample'"><summary>03 · So sánh với câu mẫu</summary><h3>${phrase(
    k
  )}</h3>${button('▶ Nghe mẫu', 'playTrack(' + k + ')')} ${button(
    '0.8×',
    'playTrack(' + k + ',.8)'
  )}</details>
  ${button('Ghép câu →', 'puzzle(' + k + ')', 'primary')}`
  );
}
let order, chosen;
function puzzle(k) {
  cardFresh = expose(cardsBySlot[k].id);
  const words = phrase(k).split(' ');
  order = words.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.every((n, i) => n === i)) order.reverse();
  chosen = [];
  modal(
    'Ghép câu đáp',
    `<h3>${phrase(k, 1)}</h3>${button(
      '▶ Nghe lại',
      'playTrack(' + k + ')'
    )}<div id="audio"></div>
  <div id="slots" class="bubble mine"></div><div id="bank"></div><p id="result" aria-live="polite"></p>`
  );
  drawWords(k);
}
function drawWords(k) {
  const words = phrase(k).split(' ');
  document.querySelector('#slots').innerHTML =
    chosen
      .map((n, i) =>
        button(words[n], 'chosen.splice(' + i + ',1);drawWords(' + k + ')')
      )
      .join(' ') || 'Chạm từng từ để ghép câu';
  document.querySelector('#bank').innerHTML = order
    .filter((n) => !chosen.includes(n))
    .map((n) => button(words[n], 'chosen.push(' + n + ');drawWords(' + k + ')'))
    .join(' ');
  checkWords(k, words);
  box.querySelector?.('#bank button, #result button')?.focus?.();
}
function checkWords(k, words) {
  const result = document.querySelector('#result');
  result.innerHTML = 'Chạm từ đã chọn để bỏ.';
  if (chosen.length !== words.length) return;
  const matches = chosen.map((n) => words[n]).join(' ') === phrase(k);
  logCard(k, 'order', matches ? 'correct' : 'incorrect', support);
  if (support === 'none') support = 'retry';
  if (!matches) {
    save();
    result.innerHTML =
      'Thử đổi thứ tự nhé! ' + button('Làm lại', 'puzzle(' + k + ')');
    return;
  }
  state.studio ??= {};
  state.studio[k] = true;
  if (!state.dates.includes(day())) state.dates.push(day());
  save();
  result.innerHTML =
    '✓ Ghép đúng! ' +
    (k % 2
      ? button('Hoàn tất', 'box.close()', 'primary')
      : button('Lượt tiếp →', 'studio(' + (k + 1) + ')', 'primary'));
}
function ask() {
  revealed = false;
  const k = queue[index],
    options = [k, (k + 1) % 28, (k + 5) % 28];
  if (state.hints?.[cardsBySlot[k].id] === day()) {
    support = 'hint';
    missed = true;
  }
  cardFresh = expose(cardsBySlot[k].id);
  if (!state.hard) options.forEach((n) => expose(cardsBySlot[n].id));
  options.unshift(...options.splice(Math.floor(Math.random() * 3)));
  modal(
    state.hard ? 'Viết đúng mẫu đã học' : 'Chọn câu đúng nghĩa',
    (warming ? `<em>BẮT NHỊP · ${index + 1}/${queue.length}</em>` : '') +
      `<h3>${phrase(k, 1)}</h3>` +
      (state.hard
        ? '<form onsubmit="event.preventDefault();if(this.isConnected)check(this.elements.answer.value)"><input name="answer" required placeholder="Viết bằng tiếng Anh" autocomplete="off"><button class="primary">Kiểm tra</button></form>'
        : options
            .map((n) => button(phrase(n), 'if(this.isConnected)check(phrase(' + n + '))', 'choice'))
            .join('')) +
      '<p id="feedback" role="status"></p>' +
      button('Xem gợi ý', 'hint()')
  );
  box
    .querySelectorAll?.('.choice')
    .forEach((choice, i) => choice.setAttribute('aria-keyshortcuts', i + 1));
}
function hint() {
  support = 'hint';
  missed = revealed = true;
  if (!warming) {
    state.hints ??= {};
    state.hints[cardsBySlot[queue[index]].id] = day();
    persist();
  }
  document.querySelector('#feedback').className = '';
  document.querySelector('#feedback').innerHTML =
    phrase(queue[index]) +
    '<br>' +
    button('Ẩn mẫu và thử lại', 'retryHidden()');
}
function retryHidden() {
  ask();
  document.querySelector('#feedback').textContent =
    'Mẫu đã ẩn. Thử tự nhớ lại để xem bạn còn cần gợi ý ở đâu.';
}
function check(answer) {
  const k = queue[index];
  if (k == null) return;
  const clean = (s) =>
    s
      .toLowerCase()
      .replace(/[.,!?‘’']/g, '')
      .trim()
      .replace(/\s+/g, ' ');
  const matches = clean(answer) === clean(phrase(k));
  const [issue, feedback] = matches ? [] : modelFeedback(k, answer);
  logCard(
    k,
    state.hard ? 'write' : 'choice',
    matches ? 'correct' : 'incorrect',
    support,
    issue
  );
  if (!matches) {
    if (support === 'none') support = 'retry';
    save();
    missed = true;
    // Matching on the text also keeps a second click from adding another mark.
    if (!state.hard)
      [...(box.querySelectorAll?.('.choice') ?? [])]
        .find((choice) => choice.textContent === answer)
        ?.prepend('× ');
    const panel = document.querySelector('#feedback');
    panel.textContent = feedback;
    panel.className = 'retry-note';
    return;
  }
  if (revealed) {
    save();
    retryHidden();
    return;
  }
  if (warming) {
    if (!state.dates.includes(day())) state.dates.push(day());
    save();
    index++;
    missed = false;
    support = 'none';
    if (index < queue.length) return ask();
    warming = false;
    return modal(
      'Đã bắt nhịp',
      `<p>Bạn vừa luyện ${queue.length} câu. Lịch ôn và độ khó vẫn giữ nguyên.</p>` +
        button('Hoàn tất', 'box.close()', 'primary')
    );
  }
  const lesson = Math.floor(k / 2);
  const wasComplete = complete(lesson);
  const old = state.cards[k];
  if (missed || !old || old.date <= day()) {
    const level = missed || !old ? 0 : Math.min(old.level + 1, 4);
    state.cards[k] = { level, date: day([1, 3, 7, 14, 30][level]) };
  }
  if (!state.dates.includes(day())) state.dates.push(day());
  save();
  missed = false;
  index++;
  const justCompleted = !wasComplete && complete(lesson);
  modal(
    'Chính xác!',
    foxReaction(
      justCompleted ? 'celebrate' : 'happy',
      justCompleted
        ? 'Hoàn thành bài ' + lessons[lesson][1] + '!'
        : 'Bạn đã nhớ đúng mẫu câu!'
    ) +
    `<h3>${phrase(k)}</h3><p>${phrase(k, 1)}</p><p>Ôn lại ngày ${state.cards[
      k
    ].date
      .split('-')
      .reverse()
      .join('/')}</p>` +
      (index < queue.length
        ? button('Câu tiếp theo →', 'study()', 'primary')
        : button('Hoàn tất', 'box.close()', 'primary'))
  );
}
async function startApp() {
  if (typeof account !== 'undefined') account.watch();
  try {
    state = await progress.read();
  } catch {
    storageError();
    main.innerHTML = `<section><h2>Khôi phục tiến độ</h2>
      <p>Nếu bản lưu bị lỗi, chọn một tệp sao lưu Daylish để thay thế.</p>
      <input type="file" accept=".json" onchange="importProgress(this)">
      <p id="backup-status" role="status"></p>
      ${typeof account !== 'undefined' ? account.repairPanel() : ''}</section>`;
    if (typeof account !== 'undefined') await account.start();
    return;
  }
  document.querySelector('#settings').onclick = settings;
  const studyLink = document.querySelector('.study-link');
  if (studyLink && typeof window !== 'undefined' && typeof pathways === 'undefined') {
    studyLink.onclick = () => {
      studyLink.href = 'self-study.html?from=' + page + '&offset=' + Math.max(0, Math.round(window.scrollY));
    };
    const origin = /^\?studyReturn=([0-4])&offset=(\d+)$/.exec(window.location?.search ?? "");
    if (origin) {
      page = Number(origin[1]);
      window.requestAnimationFrame(() => window.scrollTo(0, Number(origin[2])));
    }
  }
  render();
  if (typeof account !== 'undefined') await account.start();
}
startApp();
