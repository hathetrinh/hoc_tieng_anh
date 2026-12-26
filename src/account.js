// The cloud side of createSync, on top of the progress table.
function createRemote(client, userId) {
  async function ask(query) {
    let reply;
    try {
      reply = await query(client.from('progress'));
    } catch (cause) {
      throw Object.assign(new Error('Không kết nối được', { cause }), {
        kind: 'offline'
      });
    }
    const { data, error, status } = reply;
    if (!error) return data;
    // 42501: no valid session. 23503: the account no longer exists.
    const kind =
      status === 0
        ? 'offline'
        : status === 401 || ['42501', '23503'].includes(error.code)
          ? 'auth'
          : 'other';
    throw Object.assign(new Error(error.message), { kind, code: error.code });
  }
  return {
    fetch: () =>
      ask((table) =>
        table.select('snapshot,revision').eq('user_id', userId).maybeSingle()
      ),
    async insert(snapshot) {
      try {
        await ask((table) => table.insert({ user_id: userId, snapshot }));
        return true;
      } catch (error) {
        if (error.code === '23505') return false;
        throw error;
      }
    },
    async update(snapshot, revision) {
      const rows = await ask((table) =>
        table
          .update({
            snapshot,
            revision: revision + 1,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)
          .eq('revision', revision)
          .select('revision')
      );
      return rows.length > 0;
    }
  };
}

// Reject when a service or the browser gives no answer.
function within(promise, limit = 15000) {
  let timer;
  const expired = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(Object.assign(new Error('Không có trả lời'), { kind: 'silent' })),
      limit
    );
  });
  return Promise.race([promise, expired]).finally(() => clearTimeout(timer));
}

// Load the vendored library only for people who sign in.
let clientReady;
function loadClient() {
  const loaded = () =>
    new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'assets/vendor/supabase.js';
      script.onload = resolve;
      script.onerror = () => reject(new Error('Không tải được thư viện'));
      document.head.append(script);
    });
  clientReady ??= within(loaded()).then(() =>
    supabase.createClient(accountConfig.url, accountConfig.key, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
        storageKey: 'daylish-auth'
      }
    })
  );
  // A failed download can be tried again.
  clientReady.catch(() => (clientReady = undefined));
  return clientReady;
}

const account = (() => {
  let sync, question, status, notice, claiming;
  // busy: what is being waited for, so nothing else can be started meanwhile.
  // broken: the stored profile cannot be read. stuck: it could not be removed.
  let busy, broken, stuck;

  const enabled = () =>
    Boolean(accountConfig.url && accountConfig.key) &&
    typeof pathways === 'undefined' &&
    typeof indexedDB !== 'undefined' &&
    typeof location !== 'undefined' &&
    /^https?:$/.test(location.protocol);
  // The account whose profile this tab opened, not the one chosen since.
  const user = () => (enabled() ? progress.owner() : null);
  // True, after asking for a reload, when another tab changed the account.
  function moved() {
    if (progress.account()?.id === progress.owner()?.id) return false;
    location.reload();
    return true;
  }
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  const escape = (text) => text.replace(/[&<>"]/g, (c) => entities[c]);
  const key = (name) => 'daylish-' + name + '-' + user().id;
  const pending = {
    get: () => localStorage.getItem(key('pending')),
    set: (value) =>
      value
        ? localStorage.setItem(
            key('pending'),
            Date.now() + '-' + Math.random().toString(36).slice(2)
          )
        : localStorage.removeItem(key('pending'))
  };

  function describe({ name, at }) {
    const time = () => {
      const date = new Date(at);
      return [date.getHours(), date.getMinutes()]
        .map((n) => String(n).padStart(2, '0'))
        .join(':');
    };
    return {
      syncing: () => 'Đang đồng bộ…',
      synced: () => 'Đã đồng bộ lúc ' + time(),
      offline: () => 'Chưa có mạng · Đã lưu trên máy này',
      signin: () => 'Cần đăng nhập lại',
      update: () => 'Tải lại trang để cập nhật Daylish rồi đồng bộ tiếp',
      error: () => 'Chưa đồng bộ được · Đã lưu trên máy này'
    }[name]();
  }

  const message = () => (notice ? `<p role="status">${notice}</p>` : '');
  const claimQuestion = () =>
    claiming
      ? '<p role="status">Đang chuyển tiến độ…</p>'
      : `${message()}<p>Máy này có tiến độ ${question.days} ngày học chưa thuộc tài khoản nào. Đây là của bạn?</p>
      ${button('Của tôi', 'account.claim(true)', 'primary')}
      ${button('Không phải', 'account.claim(false)')}`;

  function content() {
    const me = user();
    if (!me)
      return `<h3>Học tiếp trên máy khác</h3>
        <p>Tiến độ được lưu vào tài khoản của bạn. Bài viết và bản thu Time Machine ở lại máy này.</p>
        ${message()}
        ${button('Lưu tiến độ với Google', 'account.signIn()', 'primary')}
        <details><summary>Dữ liệu gì được lưu?</summary>
          <p>Email, tên và ảnh đại diện từ Google, cùng tiến độ học của bạn. Lời đáp bạn viết trong bài không được gửi đi.</p>
          <p>Dữ liệu nằm trên máy chủ của Supabase. Người quản trị Daylish có thể truy cập dữ liệu này.</p>
          <p>Bạn có thể xóa tiến độ hoặc xóa tài khoản bất cứ lúc nào trong trang Tiến độ.</p></details>`;
    const title = `<h3>${escape(me.email)}</h3>`;
    if (busy) return `${title}<p role="status">${busy}</p>`;
    if (stuck)
      return `${title}${message()}
        ${button('Thử xóa lại', 'account.removeData()', 'primary')}`;
    if (broken)
      return `${title}
        <p>Không đọc được bản lưu trên máy này. Bạn có thể lấy lại bản đã đồng bộ. Bài Time Machine không bị đổi.</p>
        ${message()}
        ${button('Tải lại từ tài khoản', 'account.recover()', 'primary')}
        ${status?.name === 'signin' ? button('Đăng nhập lại', 'account.signIn()') : ''}
        ${button('Đăng xuất', 'account.askSignOut()')}`;
    return `${title}
      ${question ? claimQuestion() : message()}
      ${status ? `<p role="status">${describe(status)}</p>` : ''}
      ${
        status?.name === 'signin'
          ? button('Đăng nhập lại', 'account.signIn()', 'primary') +
            button('Tải bản sao', 'exportProgress()') +
            button('Xóa khỏi máy này', 'account.signOut(true)')
          : button('Đồng bộ ngay', 'account.syncNow()') +
            button('Đăng xuất', 'account.askSignOut()') +
            button('Xóa tài khoản', 'account.deleteAccount()')
      }`;
  }
  const panel = () =>
    enabled() ? `<div id="account" class="account-panel">${content()}</div>` : '';
  function refresh() {
    const target = document.querySelector('#account');
    if (target) target.innerHTML = content();
    const dialog = document.querySelector('#claim');
    if (dialog && question) dialog.innerHTML = claimQuestion();
    const leaving = document.querySelector('#leave');
    if (leaving && busy) leaving.innerHTML = `<p role="status">${busy}</p>`;
  }
  function wait(text) {
    busy = text;
    if (text) notice = undefined;
    refresh();
  }
  function show(text) {
    notice = text;
    refresh();
  }
  function showStatus(value) {
    status = value;
    refresh();
  }

  async function signIn() {
    if (busy) return;
    show('Đang mở Google…');
    try {
      const client = await loadClient();
      const redirectTo =
        location.origin + location.pathname.replace(/index\.html$/, '');
      // Let people on a shared computer pick their own account.
      const queryParams = { prompt: 'select_account' };
      const { error } = await within(
        client.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo, queryParams }
        })
      );
      if (error) throw error;
    } catch {
      show('Không đăng nhập được. Kiểm tra mạng rồi thử lại.');
    }
  }

  // Google returned here. Open the account profile with a fresh page load.
  async function finishSignIn() {
    let session;
    try {
      const client = await loadClient();
      ({ session } = (await within(client.auth.getSession())).data);
    } catch {
      // Reported below, like an expired code.
    }
    history.replaceState(null, '', location.pathname);
    if (!session) {
      notice = 'Không đăng nhập được. Kiểm tra mạng rồi thử lại.';
      return false;
    }
    progress.setAccount({
      id: session.user.id,
      email: session.user.email ?? ''
    });
    location.reload();
    return true;
  }

  async function syncNow() {
    if (!enabled() || moved() || !user()) return;
    if (!sync) {
      showStatus({ name: 'syncing' });
      let client;
      try {
        client = await loadClient();
      } catch {
        showStatus({ name: 'offline' });
        return status;
      }
      sync ??= createSync({
        remote: createRemote(client, user().id),
        getState: () => state,
        adopt: adoptProgress,
        onStatus: showStatus,
        pending
      });
    }
    return sync.run();
  }

  function changed() {
    if (!user()) return;
    if (sync) sync.changed();
    else pending.set(true);
  }

  // Guest progress on this device may belong to someone else, so ask first.
  async function askAboutGuest() {
    let guest = null;
    try {
      guest = await progress.guest();
    } catch {
      // An unreadable guest profile stays where it is.
    }
    if (!guest || localStorage.getItem(key('declined')) === String(guest.revision))
      return;
    question = guest;
    refresh();
    if (!box.open)
      modal('Tiến độ trên máy này', `<div id="claim">${claimQuestion()}</div>`);
  }

  // A lesson may be open instead when the answer came from the panel.
  function closeQuestion() {
    if (document.querySelector('#claim')) box.close();
  }

  async function claim(yes) {
    if (!question || claiming || busy) return;
    claiming = true;
    notice = undefined;
    refresh();
    let problem;
    try {
      if (yes) {
        // Know about a reset on another device first. Otherwise the next sync
        // would drop the older progress that is about to move.
        if ((await syncNow())?.name !== 'synced')
          problem = 'Cần có mạng để chuyển tiến độ. Dữ liệu vẫn còn trên máy này.';
        else {
          const merged = await progress.claimGuest();
          // The guest copy is gone, so this must reach the cloud.
          changed();
          question = undefined;
          closeQuestion();
          adoptProgress(merged);
        }
      } else {
        localStorage.setItem(key('declined'), String(question.revision));
        question = undefined;
        closeQuestion();
      }
    } catch {
      problem = 'Chưa chuyển được. Tiến độ vẫn còn trên máy này. Hãy thử lại.';
    }
    claiming = false;
    show(problem);
    if (!problem) await syncNow();
  }

  async function askSignOut() {
    if (busy) return;
    let length = 0;
    try {
      ({ length } = await progress.memories());
    } catch {
      // Leaving must stay possible when the storage cannot be read.
    }
    modal(
      'Đăng xuất',
      `<div id="leave">${pending.get() && !broken ? '<p><b>Còn tiến độ chưa đồng bộ.</b> Daylish sẽ thử gửi trước khi đăng xuất.</p>' : ''}
      <p>Giữ lại thì lần sau đăng nhập trên máy này bạn sẽ thấy cả bài Time Machine. Dữ liệu vẫn nằm trong trình duyệt.</p>
      ${button('Giữ trên máy này', 'account.signOut(false)', 'primary')}
      <p>Trên máy dùng chung, hãy xóa.${length ? ` ${length} bài Time Machine chỉ có trên máy này sẽ mất hẳn.` : ''}</p>
      ${button('Xóa khỏi máy này', 'account.signOut(true)')}</div>`
    );
  }

  // Leave the account on this device, even when the network does not answer.
  async function leave(remove) {
    sync?.stop();
    try {
      const client = await loadClient();
      await within(client.auth.signOut({ scope: 'local' }));
    } catch {
      // The local session is removed below.
    }
    for (const name of ['', '-code-verifier', '-user'])
      localStorage.removeItem('daylish-auth' + name);
    if (remove) return removeData();
    progress.setAccount(null);
    location.reload();
  }

  // The account stays selected until its data is gone, so a failed removal can
  // be repeated, even after a reload.
  async function removeData() {
    if (!user()) return;
    wait('Đang xóa dữ liệu khỏi máy này…');
    try {
      await within(progress.removeAccount(user().id));
    } catch {
      stuck = true;
      notice =
        'Chưa xóa được dữ liệu. Tiến độ và bài Time Machine vẫn còn trên máy này. Đóng các thẻ Daylish khác rồi thử lại.';
      stopWaiting();
      return;
    }
    progress.setAccount(null);
    location.reload();
  }

  // Closing the dialog brings the learner back to the panel and its message.
  function stopWaiting() {
    busy = undefined;
    if (document.querySelector('#leave')) box.close();
    refresh();
  }

  async function signOut(remove) {
    if (busy) return;
    if (
      remove &&
      !confirm(
        'Xóa tiến độ, bài viết và bản thu của tài khoản này khỏi máy? Phần chưa đồng bộ và bài Time Machine sẽ mất hẳn.'
      )
    )
      return;
    if (moved()) return;
    wait('Đang đăng xuất…');
    // One run may miss work saved while it was under way.
    let result;
    for (let round = 0; round < 3 && !broken; round++) {
      result = await syncNow();
      if (result?.name !== 'synced' || !pending.get()) break;
    }
    const sent = result?.name === 'synced' && !pending.get();
    if (
      remove &&
      !sent &&
      !confirm(
        'Chưa gửi được tiến độ mới nhất lên tài khoản. Nếu xóa bây giờ, phần đó sẽ mất hẳn. Vẫn xóa?'
      )
    )
      return stopWaiting();
    await leave(remove);
  }

  async function deleteAccount() {
    if (busy || moved() || !user()) return;
    if (
      !confirm(
        'Xóa hẳn tài khoản, tiến độ trên máy chủ và mọi bài của tài khoản này trên máy? Không thể hoàn tác. Hãy tải bản sao trước nếu cần.'
      )
    )
      return;
    wait('Đang xóa tài khoản…');
    try {
      const client = await loadClient();
      const { data } = await within(client.auth.getSession());
      if (data.session?.user.id !== user().id) throw new Error('Sai tài khoản');
      const { error } = await within(client.rpc('delete_account'));
      if (error) throw error;
    } catch (error) {
      busy = undefined;
      // Without an answer the account may or may not be gone. Repeating is safe.
      return show(
        error.kind === 'silent'
          ? 'Chưa xác nhận được việc xóa tài khoản. Kiểm tra mạng rồi thử lại.'
          : 'Chưa xóa được tài khoản. Kiểm tra mạng hoặc đăng nhập lại rồi thử lại.'
      );
    }
    await leave(true);
  }

  // Replace a profile that cannot be read with the copy in the cloud.
  async function recover() {
    if (busy || !broken || moved()) return;
    if (
      !confirm(
        'Thay bản lưu bị lỗi trên máy này bằng bản trên tài khoản? Phần học chưa đồng bộ sẽ mất. Bài Time Machine không bị đổi.'
      )
    )
      return;
    status = undefined;
    wait('Đang tải lại từ tài khoản…');
    const problem = await restore();
    if (!problem) return location.reload();
    busy = undefined;
    show(problem);
  }
  // Resolves to what went wrong, if anything.
  async function restore() {
    let row, data;
    try {
      const client = await loadClient();
      row = await within(createRemote(client, user().id).fetch());
    } catch (error) {
      if (error.kind !== 'auth')
        return 'Chưa tải được bản trên tài khoản. Kiểm tra mạng rồi thử lại.';
      status = { name: 'signin' };
      return 'Hãy đăng nhập lại để tải bản trên tài khoản.';
    }
    if (!row)
      return 'Tài khoản chưa có bản lưu nào. Bạn có thể dùng tệp sao lưu.';
    try {
      data = progress.decode(JSON.stringify(row.snapshot));
    } catch {
      return 'Tải lại trang để cập nhật Daylish rồi thử lại.';
    }
    try {
      // Another tab may have repaired the profile already.
      await progress.stored();
      return;
    } catch {
      // Still unreadable.
    }
    try {
      await progress.write(data);
    } catch {
      return 'Không lưu được vào máy này. Đóng các thẻ Daylish khác rồi tải lại trang.';
    }
  }

  // Shown instead of the app when the stored profile cannot be read.
  function repairPanel() {
    broken = true;
    return user() ? panel() : '';
  }

  // Called before the profile is opened, so no account change is missed.
  function watch() {
    if (!enabled()) return;
    addEventListener('storage', (event) => {
      if (event.key === 'daylish-account') location.reload();
    });
    addEventListener('pageshow', (event) => {
      if (event.persisted) moved();
    });
  }

  async function start() {
    if (!enabled() || moved()) return;
    const { search, hash } = new URL(location.href);
    const [query, fragment] = [search, hash].map(
      (text) => new URLSearchParams(text.slice(1))
    );
    if (query.has('code') && (await finishSignIn())) return;
    if (query.has('error') || fragment.has('error')) {
      history.replaceState(null, '', location.pathname);
      notice = 'Bạn chưa đăng nhập. Tiến độ vẫn ở trên máy này.';
    }
    if (broken) return refresh();
    if (notice) {
      page = 3;
      render();
    }
    if (!user()) return;
    addEventListener('online', syncNow);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'hidden' || pending.get()) syncNow();
    });
    await askAboutGuest();
    await syncNow();
  }

  return {
    enabled,
    user,
    watch,
    start,
    changed,
    panel,
    describe,
    signIn,
    claim,
    syncNow,
    askSignOut,
    signOut,
    removeData,
    deleteAccount,
    recover,
    repairPanel
  };
})();
