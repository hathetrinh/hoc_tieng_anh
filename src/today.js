// Only the checkpoint is persisted. Never store a draft, alias or recording.
function todayPlan() {
  return (
    state.today ?? {
      selected:
        state.goal === 1 || Object.keys(state.cards).length ? 'course' : 'meet',
      minutes: 3,
      step: 0,
      stage: 'ready',
      sample: false,
      first: 'pending'
    }
  );
}

function changePlan(changes) {
  state.today = { ...todayPlan(), ...changes };
  stamp('today');
  save();
}

const firstLabels = {
  pending: 'Chưa có lần tự thử',
  independent: 'Đã lưu mốc viết trước khi xem mẫu',
  assisted: 'Đã xem mẫu · chưa có mốc độc lập',
  known: 'Đã gặp câu hỏi · chỉ tính luyện tập',
  spoken: 'Đã tự nói · chưa đánh giá độ rõ',
  unchecked: 'Lời đáp đầu cần tự đối chiếu'
};

function resumeNotice(plan) {
  const steps = {
    write: 'Viết lời đáp',
    speak: 'Nghe và tự đáp',
    sample: 'Đối chiếu với mẫu'
  };
  if (!steps[plan.stage]) return '';
  const detail = {
    write: 'Nhập lại tên và lời đáp khi quay lại.',
    speak: 'Bản thu tạm không được giữ.',
    sample: 'Xem lại mẫu không tạo lượt mới.'
  };
  return `<div class="resume-notice"><b>Tiếp tục ở bước ${steps[plan.stage]}</b>
    <small>${detail[plan.stage]}</small></div>`;
}

function pauseToday() {
  const draft = box.querySelector('textarea[name="answer"]');
  if (
    draft?.value.trim() &&
    !confirm(
      'Tạm dừng sẽ bỏ lời đáp đang viết. Bạn có thể quay lại câu hỏi này sau.'
    )
  )
    return;
  box.close();
}

function todayHero(courseHero) {
  const plan = todayPlan();
  if (plan.selected === 'course') return courseHero;
  const finished = plan.step === meetLesson.practice.length;
  const resume = !finished && (plan.step > 0 || plan.stage !== 'ready');
  const reason = finished
    ? 'Bạn đã luyện hai cách làm quen. Hãy thử dùng tên khác hoặc đổi sang bài theo lộ trình.'
    : plan.step === 1
      ? 'Lần này người kia đã nói tên. Thử đáp sao cho tự nhiên.'
      : 'Ngày đầu gặp đồng nghiệp, hãy giới thiệu mình và hỏi tên người kia.';
  const count = Math.min(plan.minutes === 1 ? 1 : 2, 2 - plan.step);
  return `<div class="hero daily">
    <div class="daily-copy">
      <em>KHỞI ĐỘNG · ${finished ? 'ĐÃ LUYỆN XONG' : 'LƯỢT ' + (plan.step + 1) + ' / 2'}</em>
      <h1>${plan.step === 1 ? 'Chào đồng nghiệp mới' : 'Làm quen bằng tiếng Anh'}</h1>
      ${resumeNotice(plan) || '<p>' + reason + '</p>'}
      ${
        finished
          ? ''
          : `<label class="duration">Thời gian
        <select onchange="changePlan({minutes:Number(this.value)})">
          ${[1, 3].map((n) => `<option value="${n}" ${plan.minutes === n ? 'selected' : ''}>${n} phút</option>`).join('')}
        </select> · ${count} tình huống</label>`
      }
      <div class="daily-actions">
        ${button(finished ? 'Luyện lại' : resume ? 'Tiếp tục →' : 'Bắt đầu →', 'startToday()', 'primary')}
        ${button('Đổi bài', "changePlan({selected:'course'})", 'light')}
      </div>
      ${plan.first === 'pending' ? '' : '<small>' + firstLabels[plan.first] + '</small>'}
    </div></div>`;
}

function startToday() {
  if (todayPlan().step === 2)
    changePlan({ step: 0, stage: 'ready', sample: false });
  const plan = todayPlan();
  meetFresh = undefined;
  if (plan.stage === 'write') return todayWrite();
  if (plan.stage === 'speak') return todaySpeak();
  if (plan.stage === 'sample') return todaySample();
  modal(
    'Bạn muốn bắt đầu thế nào?',
    `
    <p>Chọn một tên bất kỳ. Mục tiêu là để cả hai biết tên nhau.</p>
    <div class="daily-options">
      ${button('Tự thử · Nghe và nói', 'todaySpeak()', 'primary')}
      ${button('Tự thử · Đọc và viết', 'todayWrite()')}
      ${button('Nghe mẫu trước', 'todaySample(true)')}
    </div>
    <p><small>Xem mẫu trước vẫn được luyện tiếp. Lượt có mẫu sẽ không dùng làm mốc độc lập.</small></p>`
  );
  // Otherwise focus lands on ×, where Enter closes the dialog.
  box.querySelector('.daily-options button')?.focus();
}

function todaySpeak() {
  changePlan({ stage: 'speak' });
  const turn = meetLesson.practice[state.today.step];
  modal(
    'Nghe và tự đáp',
    `
    <p>Hãy nói tên bạn chọn. Nếu chưa biết tên người kia, hãy hỏi lại.</p>
    ${button('▶ Nghe đồng nghiệp', "hearMeet('" + turn.id + "')")}
    <div class="bubble">
      ${button('● Thu âm tùy chọn', 'record(this)')}
      <audio id="preview" hidden controls></audio>
      <small>Tối đa 12 giây. Bản thu sẽ bị xóa khi rời lượt.</small>
      <p id="audio" role="status"></p>
    </div>
    ${button('Đã tự nói · Đối chiếu', 'todaySample(false,true)', 'primary')}
    ${button('Chuyển sang viết', 'todayWrite()')}
    ${button('Xem mẫu trước', 'todaySample(true)')}
    ${button('Tạm dừng', 'pauseToday()')}`
  );
}

function todaySample(play = false, spoke = false) {
  const plan = todayPlan();
  const turn = meetLesson.practice[plan.step];
  const item = meetLesson.goal + '.' + turn.id;
  const fresh = expose(item);
  if (plan.stage !== 'sample') {
    logAttempt(
      item,
      'self',
      'ungraded',
      spoke ? 'audio' : 'mixed',
      spoke && !plan.sample ? 'none' : 'sample',
      meetLesson.version,
      meetFresh ?? fresh
    );
  }
  const first =
    plan.first === 'pending' ? (spoke ? 'spoken' : 'assisted') : plan.first;
  changePlan({ stage: 'sample', sample: true, first });
  modal(
    'Đối chiếu với mẫu',
    `
    <p>${spoke ? 'Hãy so sánh lời bạn vừa nói với ví dụ dưới đây.' : 'Ví dụ dùng tên Linh. Thay bằng tên bạn chọn khi tự đáp.'}</p>
    <div class="bubble" lang="en">${turn.cue}</div>
    <div class="bubble mine" lang="en">${turn.sample}</div>
    <p>${turn.tip}</p>
    ${button('▶ Nghe câu hỏi', "playTrack('" + turn.id + "-cue',1,'meet')")}
    ${button('▶ Nghe mẫu', "playTrack('" + turn.id + "-sample',1,'meet')")}
    <p id="audio" role="status"></p>
    <div class="daily-options">
      ${button('Ẩn mẫu và tự viết', 'todayWrite()', 'primary')}
      ${button('Ẩn mẫu và tự nói', 'todaySpeak()')}
      ${button('Kết thúc lượt này', 'finishTodayTurn()')}
      ${button('Tạm dừng', 'pauseToday()')}
    </div>`
  );
  meetFresh = undefined;
  if (play) playTrack(turn.id + '-sample', 1, 'meet');
}

function todayWrite() {
  const plan = todayPlan();
  changePlan({ stage: 'write' });
  writeMeet(plan.step, plan.sample, true);
}

// Called before the attempt and checkpoint are committed together.
function todayResult(result) {
  const plan = state.today;
  if (plan.first === 'pending') {
    plan.first =
      writing.help !== 'none'
        ? 'assisted'
        : !writing.fresh
          ? 'known'
          : result === 'ungraded'
            ? 'unchecked'
            : 'independent';
  }
  if (result === 'ungraded') plan.sample = true;
  stamp('today');
  if (result === 'correct') advanceToday();
}

function advanceToday() {
  const plan = state.today;
  plan.step++;
  plan.stage = 'ready';
  plan.sample = false;
  stamp('today');
  if (!state.dates.includes(day())) state.dates.push(day());
}

function todayNext() {
  const plan = state.today;
  return (
    `<p><small>${firstLabels[plan.first]}</small></p>` +
    (plan.step < 2 && plan.minutes === 3
      ? button('Gặp người tiếp theo →', 'startToday()', 'primary')
      : button('Hoàn tất', 'box.close()', 'primary'))
  );
}

function finishTodayTurn() {
  advanceToday();
  save();
  modal('Đã luyện xong lượt này', todayNext());
}
