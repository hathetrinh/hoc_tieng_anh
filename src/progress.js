const progress = (() => {
  const preview = typeof pathways !== 'undefined';
  const prefix = preview ? 'preview-' : '';
  const key = prefix + 'daylish1';
  const map = (value, valid) =>
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.entries(value).every(([k, v]) => valid(k, v));
  const date = (s) =>
    typeof s === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s);
  const card = (k) => /^(?:[0-9]|1[0-9]|2[0-7])$/.test(k);
  const scores = { dict: 6, repair: 12, exam: 9, 0: 3, 1: 3, 2: 3, 3: 3 };
  function validate(data) {
    const fields = {
      ...(preview ? { pathways: pathways.valid } : {}),
      stories: (v) =>
        map(
          v,
          (key, record) =>
            Object.hasOwn(adventures, key) &&
            map(
              record,
              (k, n) =>
                Number.isSafeInteger(n) &&
                n >= 0 &&
                (k === 'misses' || (k === 'stage' && n < storyStages.length))
            ) &&
            Object.keys(record).length === 2
        ),
      deferred: (v) =>
        map(v, (item, until) => allowed.has(item) && date(until)),
      hints: (v) => map(v, (item, at) => byId.has(item) && date(at)),
      today: (v) =>
        map(v, (key, value) => {
          const choices = {
            selected: ['meet', 'course'],
            minutes: [1, 3],
            step: [0, 1, 2],
            stage: ['ready', 'speak', 'sample', 'write'],
            sample: [false, true],
            first: [
              'pending',
              'independent',
              'known',
              'assisted',
              'spoken',
              'unchecked'
            ]
          };
          return Object.hasOwn(choices, key) && choices[key].includes(value);
        }) &&
        Object.keys(v).length === 6 &&
        (v.step !== 2 || v.stage === 'ready'),
      goal: (v) => [0, 1, 2].includes(v),
      hard: (v) => [0, 1].includes(v),
      dates: (v) => Array.isArray(v) && v.every(date),
      cards: (v) =>
        map(
          v,
          (k, c) =>
            card(k) &&
            map(c, (name) => ['level', 'date'].includes(name)) &&
            [0, 1, 2, 3, 4].includes(c.level) &&
            date(c.date)
        ),
      studio: (v) => map(v, (k, x) => card(k) && x === true),
      errors: (v) => map(v, (k, x) => Object.hasOwn(bank, k) && x === true),
      best: (v) =>
        map(
          v,
          (k, x) =>
            Object.hasOwn(scores, k) &&
            typeof x === 'string' &&
            /^\d{1,2}\/\d{1,2}$/.test(x) &&
            x === parseInt(x) + '/' + scores[k] &&
            parseInt(x) <= scores[k]
        )
    };
    if (
      !map(data, (k, v) => Object.hasOwn(fields, k) && fields[k](v)) ||
      !['goal', 'hard', 'dates', 'cards'].every((k) => Object.hasOwn(data, k))
    )
      throw new Error('Dữ liệu tiến độ không hợp lệ.');
    return data;
  }
  const byId = new Map(cardsBySlot.map((row) => [row.id, row.slot]));
  const empty = () => ({
    goal: 0,
    hard: 0,
    dates: [],
    cards: {},
    attempts: []
  });
  const allowed = new Set([
    ...byId.keys(),
    ...Object.keys(adventures).map((key) => meetLesson.goal + '.' + key),
    meetLesson.goal + '.transfer',
    ...Object.keys(bank).map((k) => 'challenge.' + k),
    ...meetLesson.practice.map((turn) => meetLesson.goal + '.' + turn.id)
  ]);
  const outcomes = ['correct', 'incorrect', 'skipped', 'ungraded'];
  const time = (v) => Number.isSafeInteger(v) && v > 0 && v < 8640000000000000;
  const attemptFields = {
    id: (v) => typeof v === 'string' && /^[a-z0-9-]{8,80}$/i.test(v),
    at: time,
    item: (v) => allowed.has(v),
    version: (v) => Number.isSafeInteger(v) && v > 0,
    input: (v) => ['text', 'audio', 'mixed'].includes(v),
    response: (v) => ['choice', 'write', 'order', 'self'].includes(v),
    support: (v) => ['none', 'sample', 'hint', 'retry'].includes(v),
    fresh: (v) => typeof v === 'boolean',
    source: (v) => ['rules', 'none'].includes(v),
    result: (v) => outcomes.includes(v)
  };
  function validAttempts(rows) {
    return (
      Array.isArray(rows) &&
      rows.every(validRow) &&
      new Set(rows.map((row) => row.id)).size === rows.length
    );
  }
  function validRow(entry) {
    if (!entry || typeof entry !== 'object') return false;
    const { parts, issue, warmup, ...row } = entry;
    if (
      issue !== undefined &&
      (typeof issue !== 'string' || !Object.hasOwn(coaching, issue))
    )
      return false;
    if (warmup !== undefined && warmup !== true) return false;
    if (!allowed.has(row.item)) return false;
    if (parts !== undefined) {
      const keys =
        row.item === 'meet.exchange-names.welcome' ||
        Object.hasOwn(adventures, row.item.split('.')[2])
          ? ['introduce', 'ask']
          : ['introduce'];
      if (
        typeof row.item !== 'string' ||
        !row.item.startsWith('meet.') ||
        row.response !== 'write' ||
        !map(
          parts,
          (k, v) =>
            keys.includes(k) && ['correct', 'incorrect', 'ungraded'].includes(v)
        ) ||
        Object.keys(parts).length !== keys.length
      )
        return false;
    }
    return (
      map(
        row,
        (k, v) => Object.hasOwn(attemptFields, k) && attemptFields[k](v)
      ) && Object.keys(row).length === Object.keys(attemptFields).length
    );
  }

  // Numeric slots exist only in the v1 adapter and current UI.
  function translate(data, toIds) {
    const output = { ...data };
    for (const key of ['cards', 'studio']) {
      if (!Object.hasOwn(data, key)) continue;
      if (!map(data[key], (k) => (toIds ? card(k) : byId.has(k))))
        throw new Error('Mã câu không hợp lệ');
      output[key] = Object.fromEntries(
        Object.entries(data[key]).map(([k, v]) => [
          toIds ? cardsBySlot[k].id : byId.get(k),
          v
        ])
      );
    }
    return output;
  }
  const seenOnly = new Set(
    Object.keys(adventures).flatMap((key) =>
      [1, 2, 3, 4].map((i) => 'story.' + key + '.' + i)
    )
  );
  for (let i = 0; i < 10; i++) seenOnly.add('memory.' + i);
  const validSeen = (items) =>
    map(
      items,
      (key, value) => (allowed.has(key) || seenOnly.has(key)) && value === true
    );
  const validStamps = (stamps) =>
    map(stamps, (kind, value) =>
      ['settings', 'today'].includes(kind)
        ? time(value)
        : kind === 'stories'
          ? map(value, (k, at) => Object.hasOwn(adventures, k) && time(at))
          : kind === 'deferred' &&
            map(value, (item, at) => allowed.has(item) && time(at))
    );
  const validTimes = ({ stamps, resetAt }) =>
    (stamps === undefined || validStamps(stamps)) &&
    (resetAt === undefined || time(resetAt));
  // Optional top-level fields. Older app versions ignore them.
  const times = ({ stamps, resetAt }) => ({
    ...(stamps ? { stamps } : {}),
    ...(resetAt ? { resetAt } : {})
  });
  // target: 'local' keeps everything, 'export' is a backup file, 'cloud' is sync.
  function encode(state, target = 'local') {
    const { attempts, seen: known = {}, stamps, resetAt, ...data } = state;
    if (!validSeen(known)) throw new Error('Lịch sử tiếp xúc không hợp lệ');
    if (!validTimes({ stamps, resetAt }))
      throw new Error('Thời điểm thay đổi không hợp lệ');
    // Time Machine baselines belong to one device, and so do their prompts.
    const seen =
      target === 'cloud'
        ? Object.fromEntries(
            Object.entries(known).filter(([k]) => !k.startsWith('memory.'))
          )
        : known;
    if (!validAttempts(attempts)) throw new Error('Lịch sử không hợp lệ');
    return JSON.stringify({
      format: 'daylish',
      version: 2,
      data: translate(validate(data), true),
      attempts,
      seen,
      ...times({ stamps, resetAt: target === 'export' ? undefined : resetAt })
    });
  }
  function decode(text) {
    const backup = JSON.parse(text);
    if (backup?.format === 'daylish') {
      if (backup.version === 1)
        return { ...validate(backup.data), attempts: [] };
      if (
        backup.version === 2 &&
        validAttempts(backup.attempts) &&
        validSeen(backup.seen ?? {}) &&
        validTimes(backup)
      )
        return {
          ...validate(translate(backup.data, false)),
          attempts: backup.attempts,
          seen: backup.seen ?? {},
          ...times(backup)
        };
    }
    throw new Error('Sai định dạng hoặc phiên bản.');
  }

  const fallback = prefix + 'daylish2';
  let db,
    revision = 0;
  function legacy(old) {
    if (!map(old, () => true)) throw new Error('Dữ liệu cũ không hợp lệ');
    const { attempts, ...defaults } = empty();
    return { ...validate({ ...defaults, ...old }), attempts };
  }
  function localProfile() {
    const saved = localStorage.getItem(fallback);
    if (saved) return decode(saved);
    const raw = localStorage.getItem(key);
    if (!raw) return empty();
    return legacy(JSON.parse(raw));
  }
  const accountKey = 'daylish-account';
  const guestName = prefix + 'daylish-progress';
  // Accounts need IndexedDB, and the preview never signs in.
  function account() {
    if (preview || typeof indexedDB === 'undefined') return null;
    try {
      const { id, email } = JSON.parse(localStorage.getItem(accountKey));
      return /^[a-z0-9-]{1,64}$/i.test(id) && typeof email === 'string'
        ? { id, email }
        : null;
    } catch {
      return null;
    }
  }
  function setAccount(value) {
    if (value)
      localStorage.setItem(
        accountKey,
        JSON.stringify({ id: value.id, email: value.email })
      );
    else localStorage.removeItem(accountKey);
  }
  // The account whose database this tab opened. It never changes until reload.
  let owner = null;
  // Set when this tab could not read the stored profile, so it may replace it.
  let unreadable = false;

  function connect(name) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 2);
      request.onupgradeneeded = (event) => {
        if (event.oldVersion < 1) request.result.createObjectStore('profiles');
        if (event.oldVersion < 2)
          request.result.createObjectStore('memories', { keyPath: 'id' });
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () =>
        reject(new Error('Đóng các thẻ Daylish khác rồi tải lại.'));
      request.onsuccess = () => {
        const connection = request.result;
        connection.onversionchange = () => connection.close();
        resolve(connection);
      };
    });
  }
  async function open() {
    owner = account();
    db = await connect(guestName + (owner ? '-' + owner.id : ''));
  }
  // IndexedDB needs a moment to save, and a page that unloads first loses that
  // write. Keep a copy in localStorage, which is immediate, until it is stored.
  const tab = Date.now().toString(36) + Math.random().toString(36).slice(2);
  const unsavedKey = () =>
    prefix + 'daylish-unsaved' + (owner ? '-' + owner.id : '');
  function keepUnsaved(snapshot) {
    const name = unsavedKey();
    const copy = JSON.stringify({ tab, base: revision, snapshot });
    try {
      localStorage.setItem(name, copy);
    } catch {
      // Storage is full or blocked: the normal save still runs.
    }
    return () => {
      if (localStorage.getItem(name) === copy) localStorage.removeItem(name);
    };
  }
  // The copy left by an interrupted save, unless another tab saved after it.
  function takeUnsaved(record) {
    const text = localStorage.getItem(unsavedKey());
    if (!text) return null;
    localStorage.removeItem(unsavedKey());
    try {
      const copy = JSON.parse(text);
      const current =
        copy.base === record.revision || copy.tab === record.tab;
      if (!current || copy.snapshot === record.snapshot) return null;
      return encode(decode(copy.snapshot));
    } catch {
      return null;
    }
  }
  // Compare revisions inside the same transaction to avoid stale tab overwrites.
  // An account profile is merged with the stored copy instead of being rejected.
  function transaction(next, erase = false) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(
        erase ? ['profiles', 'memories'] : 'profiles',
        'readwrite'
      );
      const store = tx.objectStore('profiles');
      const request = store.get('current');
      let record,
        failure,
        changed = false;
      request.onsuccess = () => {
        try {
          record = request.result;
          const stored = record?.revision ?? 0;
          changed = stored !== revision;
          if (next && changed && !owner)
            throw new Error('Tiến độ đã thay đổi ở thẻ khác.');
          if (next || !record) {
            let snapshot = next || encode(owner ? empty() : localProfile());
            if (owner && next && record && !erase && !unreadable)
              snapshot = encode(
                mergeProgress(decode(record.snapshot), decode(next))
              );
            record = { revision: stored + 1, snapshot, tab };
            store.put(record, 'current');
            if (erase) tx.objectStore('memories').clear();
          }
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.onabort = () => reject(failure || tx.error);
      tx.oncomplete = () => {
        revision = record.revision;
        resolve({ snapshot: record.snapshot, changed, record });
      };
    });
  }
  async function read() {
    if (typeof indexedDB === 'undefined') return localProfile();
    await open();
    const { snapshot, record } = await transaction();
    let data;
    try {
      data = decode(snapshot);
    } catch (error) {
      unreadable = true;
      throw error;
    }
    const unsaved = takeUnsaved(record);
    if (!unsaved) return data;
    // If another tab saves first, its progress stays.
    await transaction(unsaved).catch(() => {});
    return stored();
  }
  // Resolves to the merged progress when another tab had saved in between.
  function write(data) {
    const snapshot = encode(data);
    if (!db && typeof indexedDB !== 'undefined')
      throw new Error('Chưa mở bộ nhớ');
    if (!db) {
      localStorage.setItem(fallback, snapshot);
      return Promise.resolve();
    }
    const settled = keepUnsaved(snapshot);
    return transaction(snapshot)
      .finally(settled)
      .then(({ snapshot, changed }) =>
        owner && changed ? decode(snapshot) : undefined
      );
  }
  async function clear() {
    localStorage.removeItem(unsavedKey());
    if (owner) {
      // Other devices use this time to drop what they still hold.
      await transaction(encode({ ...empty(), resetAt: Date.now() }), true);
      return;
    }
    if (db) await transaction(encode(empty()), true);
    else await write(empty());
    localStorage.removeItem(key);
    localStorage.removeItem(fallback);
  }
  // What the device holds now, including work saved by other tabs.
  async function stored() {
    return decode((await transaction()).snapshot);
  }
  function original() {
    if (owner) return null;
    const raw = localStorage.getItem(key);
    return raw ? encode(legacy(JSON.parse(raw))) : null;
  }
  // Private entries are stored separately from the portable progress snapshot.
  function memories(action = 'getAll', value) {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Cần IndexedDB để dùng Time Machine.'));
      const tx = db.transaction(
        'memories',
        action === 'getAll' ? 'readonly' : 'readwrite'
      );
      const store = tx.objectStore('memories');
      const request =
        action === 'getAll' ? store.getAll() : store[action](value);
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => resolve(request.result);
    });
  }

  // Read the guest profile and its private entries as one consistent copy.
  // With an expected copy, empty the profile only if it still matches.
  function guestCopy(connection, expected) {
    return new Promise((resolve, reject) => {
      const tx = connection.transaction(['profiles', 'memories'], 'readwrite');
      const profiles = tx.objectStore('profiles');
      const entries = tx.objectStore('memories');
      const profile = profiles.get('current');
      const rows = entries.getAll();
      let copy;
      rows.onsuccess = () => {
        copy = {
          revision: profile.result?.revision ?? 0,
          snapshot: profile.result?.snapshot,
          memories: rows.result
        };
        const ids = (list) => list.map((row) => row.id).join();
        if (
          !expected ||
          expected.revision !== copy.revision ||
          ids(expected.memories) !== ids(copy.memories)
        )
          return;
        profiles.put(
          { revision: copy.revision + 1, snapshot: encode(empty()) },
          'current'
        );
        entries.clear();
        copy = null;
      };
      tx.onabort = () => reject(tx.error);
      // null means the expected copy was emptied.
      tx.oncomplete = () => resolve(copy);
    });
  }
  function summary({ revision, snapshot, memories }) {
    const data = snapshot ? decode(snapshot) : empty();
    if (
      !data.dates.length &&
      !data.attempts.length &&
      !Object.keys(data.cards).length &&
      !memories.length
    )
      return null;
    return {
      days: new Set(data.dates).size,
      attempts: data.attempts.length,
      memories: memories.length,
      revision
    };
  }
  async function guest() {
    const connection = await connect(guestName);
    try {
      return summary(await guestCopy(connection));
    } finally {
      connection.close();
    }
  }
  // Copy first and empty the guest profile last. Repeating any part is safe
  // because attempts and private entries keep their identifiers.
  async function claimGuest() {
    if (!owner) throw new Error('Chưa đăng nhập');
    const connection = await connect(guestName);
    try {
      let copy = await guestCopy(connection);
      while (copy && summary(copy)) {
        await claimCopy(copy);
        copy = await guestCopy(connection, copy);
      }
    } finally {
      connection.close();
    }
    localStorage.removeItem(key);
    localStorage.removeItem(fallback);
    return decode((await transaction()).snapshot);
  }
  function claimCopy({ snapshot, memories }) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['profiles', 'memories'], 'readwrite');
      const profiles = tx.objectStore('profiles');
      const request = profiles.get('current');
      let failure;
      request.onsuccess = () => {
        try {
          const { revision, snapshot: current } = request.result;
          if (snapshot)
            profiles.put(
              {
                revision: revision + 1,
                snapshot: encode(addProgress(decode(current), decode(snapshot)))
              },
              'current'
            );
          for (const row of memories) tx.objectStore('memories').put(row);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.onabort = () => reject(failure || tx.error);
      tx.oncomplete = () => resolve();
    });
  }
  function removeAccount(id) {
    if (owner?.id === id) db?.close();
    return new Promise((resolve, reject) => {
      // Other tabs close on versionchange, so a blocked request still finishes.
      const request = indexedDB.deleteDatabase(guestName + '-' + id);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const keys = Array.from({ length: localStorage.length }, (_, i) =>
          localStorage.key(i)
        );
        for (const name of keys)
          if (name.startsWith('daylish-') && name.endsWith('-' + id))
            localStorage.removeItem(name);
        resolve();
      };
    });
  }
  return {
    read,
    write,
    stored,
    encode,
    decode,
    clear,
    original,
    memories,
    account,
    owner: () => owner,
    setAccount,
    guest,
    claimGuest,
    removeAccount
  };
})();

function storageError() {
  const alert = document.querySelector('#storage-error');
  alert.hidden = false;
  alert.textContent =
    'Không thể đọc hoặc lưu tiến độ. Đóng các thẻ Daylish khác, kiểm tra bộ nhớ rồi tải lại. Dữ liệu mới có thể chưa được lưu.';
}

async function clearProgress() {
  const what =
    'Xóa toàn bộ lịch sử, lịch ôn, bài viết và bản thu Time Machine trên trình duyệt này';
  if (
    !confirm(
      progress.owner()
        ? what +
            ', cùng tiến độ trong tài khoản? Bản trên tài khoản sẽ được xóa khi có mạng. Bài Time Machine trên máy khác không bị xóa.'
        : what + '?'
    )
  )
    return;
  try {
    await progress.clear();
    // The cloud still has the old copy until the next sync.
    if (progress.owner()) account.changed();
    location.reload();
  } catch {
    storageError();
  }
}

function changeHistory(filter, offset = 0) {
  const target = document.querySelector('#history-list');
  target.innerHTML = historyList(filter, offset);
  target.querySelector('p').focus();
}

function historyList(filter = '', offset = 0) {
  const labels = {
    correct: 'Đúng',
    incorrect: 'Sai',
    skipped: 'Bỏ qua',
    ungraded: 'Chưa chấm'
  };
  const modes = {
    choice: 'Chọn',
    write: 'Viết',
    order: 'Ghép',
    self: 'Tự luyện'
  };
  const help = {
    none: '',
    sample: ' · Đã xem mẫu',
    hint: ' · Có gợi ý',
    retry: ' · Thử lại'
  };
  const matches = filter
    ? state.attempts.filter((row) => row.result === filter)
    : state.attempts;
  const size = 20;
  const end = matches.length - offset;
  const rows = matches
    .slice(Math.max(0, end - size), end)
    .reverse()
    .map((row) => {
      const card = cardsBySlot.find((c) => c.id === row.item);
      const title =
        card?.en ??
        bank[row.item.split('.')[1]]?.title ??
        adventures[row.item.split('.')[2]]?.title ??
        'Làm quen';
      const detail = evidence(row, state.attempts);
      const parts = Object.entries(row.parts ?? {})
        .map(
          ([part, result]) =>
            (part === 'ask' ? 'Hỏi tên' : 'Giới thiệu') + ' · ' + labels[result]
        )
        .join(' / ');
      return `<li>${title}${parts ? '<br><small>' + parts + '</small>' : ''}<br><small>${new Date(row.at).toLocaleString('vi-VN')} · ${modes[row.response]} · ${labels[row.result]}${help[row.support]} · ${row.fresh ? 'Lần đầu' : 'Luyện lại'}${detail ? ' · ' + detail : ''}</small></li>`;
    });
  const nav = (label, next) =>
    button(label, `changeHistory(document.querySelector('#history-filter').value,${next})`);
  return `<p tabindex="-1" role="status">${matches.length
    ? `Lượt ${offset + 1}–${offset + rows.length} trong ${matches.length} · Mới nhất trước`
    : 'Chưa có lượt phù hợp.'}</p>
    <ol start="${offset + 1}">${rows.join('')}</ol>
    <div class="history-nav">
    ${offset ? nav('← Mới hơn', offset - size) : ''}
    ${end > size ? nav('Cũ hơn →', offset + size) : ''}
    </div>`;
}

function historyView() {
  let legacy = '';
  try {
    if (progress.original())
      legacy =
        '<button class="light" onclick="exportProgress(true)">Tải bản trước chuyển đổi</button>';
  } catch {
    // A damaged legacy copy must not block access to current progress.
  }
  return `<details><summary>Lịch sử luyện tập (${state.attempts.length})</summary>
    <label>Lọc theo kết quả
    <select id="history-filter" onchange="changeHistory(this.value)">
      <option value="">Tất cả</option>
      <option value="correct">Đúng</option>
      <option value="incorrect">Sai</option>
      <option value="skipped">Bỏ qua</option>
      <option value="ungraded">Chưa chấm</option>
    </select></label>
    <div id="history-list">${historyList()}</div>${legacy}
    <button class="light" onclick="clearProgress()">Xóa toàn bộ tiến độ</button></details>`;
}

function exportProgress(old = false) {
  let text;
  try {
    text = old ? progress.original() : progress.encode(state, 'export');
    if (!text) throw new Error();
  } catch {
    document.querySelector('#backup-status').textContent =
      'Không tìm thấy bản lưu hợp lệ.';
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([text], { type: 'application/json' })
  );
  link.download =
    (old ? 'daylish-truoc-chuyen-doi-' : 'daylish-') + day() + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

// Replacing would be undone by the next sync, so an account adds the backup.
async function importIntoAccount(data, message) {
  if (
    !message.isConnected ||
    !confirm(
      'Thêm ' +
        Object.keys(data.cards).length +
        ' câu đã học từ bản sao vào tài khoản? Tiến độ hiện có vẫn được giữ.'
    )
  )
    return;
  // Without state, this repairs a profile that could not be read.
  if (state) {
    // Know about a reset on another device first, or it would drop this data.
    if ((await account.syncNow())?.name !== 'synced') {
      message.textContent =
        'Cần có mạng để thêm bản sao vào tài khoản. Tiến độ cũ vẫn được giữ.';
      return;
    }
    data = addProgress(state, data);
  }
  await progress.write(data);
  account.changed();
  location.reload();
}

async function importProgress(input) {
  const file = input.files[0];
  if (!file) return;
  input.value = '';
  const message = document.querySelector('#backup-status');
  try {
    const data = progress.decode(await file.text());
    // A backup never carries the reset time of the profile it came from.
    delete data.resetAt;
    if (progress.owner()) return await importIntoAccount(data, message);
    if (
      !message.isConnected ||
      !confirm(
        'Thay toàn bộ tiến độ trên trình duyệt này bằng ' +
          Object.keys(data.cards).length +
          ' câu đã học từ bản sao? Bài viết và bản thu Time Machine hiện có vẫn được giữ.'
      )
    )
      return;
    // Imports keep local Time Machine entries, including their prompt history.
    for (const key of Object.keys(state?.seen ?? {})) {
      if (key.startsWith('memory.')) {
        data.seen ??= {};
        data.seen[key] = true;
      }
    }
    await progress.write(data);
    location.reload();
  } catch {
    message.textContent = 'Không thể nhập bản sao. Tiến độ cũ vẫn được giữ.';
  }
}
