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

// Load the vendored library only for people who sign in.
let clientReady;
function loadClient() {
  clientReady ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'assets/vendor/supabase.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Không tải được thư viện'));
    document.head.append(script);
  }).then(() =>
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

  const enabled = () =>
    Boolean(accountConfig.url && accountConfig.key) &&
    typeof pathways === 'undefined' &&
    typeof indexedDB !== 'undefined' &&
    typeof location !== 'undefined' &&
    /^https?:$/.test(location.protocol);
  const user = () => (enabled() ? progress.account() : null);
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  const escape = (text) => text.replace(/[&<>"]/g, (c) => entities[c]);
  const key = (name) => 'daylish-' + name + '-' + user().id;
  const pending = {
    get: () => localStorage.getItem(key('pending')) !== null,
    set: (value) =>
      value
        ? localStorage.setItem(key('pending'), '1')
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

  const claimQuestion = () =>
    `<p>Máy này có tiến độ ${question.days} ngày học chưa thuộc tài khoản nào. Đây là của bạn?</p>
      ${button('Của tôi', 'account.claim(true)', 'primary')}
      ${button('Không phải', 'account.claim(false)')}`;

  function content() {
    const message = notice ? `<p role="status">${notice}</p>` : '';
    const me = user();
    if (!me)
      return `<h3>Học tiếp trên máy khác</h3>
        <p>Tiến độ được lưu vào tài khoản của bạn. Bài viết và bản thu Time Machine ở lại máy này.</p>
        ${message}
        ${button('Lưu tiến độ với Google', 'account.signIn()', 'primary')}
        <details><summary>Dữ liệu gì được lưu?</summary>
          <p>Email, tên và ảnh đại diện từ Google, cùng tiến độ học của bạn. Lời đáp bạn viết trong bài không được gửi đi.</p>
          <p>Dữ liệu nằm trên máy chủ của Supabase. Người quản trị Daylish có thể truy cập dữ liệu này.</p>
          <p>Bạn có thể xóa tiến độ hoặc xóa tài khoản bất cứ lúc nào trong trang Tiến độ.</p></details>`;
    return `<h3>${escape(me.email)}</h3>
      ${message}
      ${question ? claimQuestion() : ''}
      ${status ? `<p role="status">${describe(status)}</p>` : ''}
      ${
        status?.name === 'signin'
          ? button('Đăng nhập lại', 'account.signIn()', 'primary')
          : question
            ? ''
            : button('Đồng bộ ngay', 'account.syncNow()')
      }`;
  }
  const panel = () =>
    enabled() ? `<div id="account" class="account-panel">${content()}</div>` : '';
  function refresh() {
    const target = document.querySelector('#account');
    if (target) target.innerHTML = content();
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
    show('Đang mở Google…');
    try {
      const client = await loadClient();
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo:
            location.origin + location.pathname.replace(/index\.html$/, ''),
          // Let people on a shared computer pick their own account.
          queryParams: { prompt: 'select_account' }
        }
      });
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
      ({ session } = (await client.auth.getSession()).data);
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
    if (!user() || question) return;
    if (!sync) {
      showStatus({ name: 'syncing' });
      let client;
      try {
        client = await loadClient();
      } catch {
        return showStatus({ name: 'offline' });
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
      return false;
    question = guest;
    refresh();
    if (!box.open) modal('Tiến độ trên máy này', claimQuestion());
    return true;
  }

  async function claim(yes) {
    if (!question || claiming) return;
    claiming = true;
    notice = undefined;
    try {
      if (yes) {
        const merged = await progress.claimGuest();
        question = undefined;
        box.close();
        adoptProgress(merged);
      } else {
        localStorage.setItem(key('declined'), String(question.revision));
        question = undefined;
        box.close();
      }
    } catch {
      box.close();
      return show('Chưa chuyển được. Tiến độ vẫn còn trên máy này. Hãy thử lại.');
    } finally {
      claiming = false;
    }
    refresh();
    await syncNow();
  }

  async function start() {
    if (!enabled()) return;
    addEventListener('storage', (event) => {
      if (event.key === 'daylish-account') location.reload();
    });
    const { search, hash } = new URL(location.href);
    const [query, fragment] = [search, hash].map(
      (text) => new URLSearchParams(text.slice(1))
    );
    if (query.has('code') && (await finishSignIn())) return;
    if (query.has('error') || fragment.has('error')) {
      history.replaceState(null, '', location.pathname);
      notice = 'Bạn chưa đăng nhập. Tiến độ vẫn ở trên máy này.';
    }
    if (notice) {
      page = 3;
      render();
    }
    if (!user()) return;
    addEventListener('online', syncNow);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'hidden' || pending.get()) syncNow();
    });
    if (!(await askAboutGuest())) await syncNow();
  }

  return { enabled, user, start, changed, panel, signIn, claim, syncNow, describe };
})();
