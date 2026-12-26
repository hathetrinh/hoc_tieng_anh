# Đăng nhập Google và đồng bộ tiến độ — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Người học đăng nhập Google để học tiếp trên máy khác. Tiến độ tự gộp, không đăng nhập vẫn học như cũ.

**Architecture:** Bản trên máy (IndexedDB) là bản chính, mỗi tài khoản một cơ sở dữ liệu. Một hàm gộp thuần dùng chung cho nhiều tab, nhiều máy, nhận tiến độ khách và nhập bản sao. Bộ đồng bộ tải, gộp, rồi ghi có điều kiện `revision` lên một hàng Supabase cho mỗi người.

**Tech Stack:** JS thuần (script toàn cục, không build), IndexedDB, supabase-js lưu trong repo, Postgres RLS, Node.js 24 `node:vm` + `node:assert`, Python 3.11+.

**Spec:** `docs/superpowers/specs/2026-12-26-google-login-sync-design.md`

## Global Constraints

- Không có bước build, không CDN, không `package.json`. Mã và comment tiếng Anh, giao diện và tài liệu tiếng Việt.
- `accountConfig` để trống `url` hoặc `key` thì tính năng tắt hoàn toàn: không giao diện, không tải SDK, không gọi mạng. Kế hoạch này **không** điền cấu hình thật.
- Tắt khi mở bằng `file:`, trong bản thử (`typeof pathways !== 'undefined'`), hoặc không có IndexedDB.
- Không gửi lên cloud: kho `memories`, dấu `memory.*`, lời đáp thô, tên. Không đưa khóa `secret`/`service_role` vào repo.
- Hồ sơ khách giữ nguyên tên `daylish-progress`, cách từ chối ghi đè theo `revision` và cách di chuyển `daylish1`/`daylish2`.
- Lỗi đồng bộ không gọi `storageError()` và không chặn bài học.
- Hoãn gửi 10 giây, tối đa 60 giây. Thử lại xung đột tối đa 3 lần. Snapshot tối đa 5 MB.
- Tệp chạy mới phải có trong `index.html`, `scripts/package_site.py` và các kiểm thử liệt kê script bằng tay (`tests/flow.cjs`). Tệp mà `progress.js` hoặc `app.js` luôn cần thì có cả trong `preview.html` và `scripts/package_preview.py` nếu gói chính chưa chép.
- Kiểm thử Node mới thêm vào danh sách trong `.github/workflows/pages.yml`.

## Review Focus

1. **Bấm hủy ở màn hình Google** (`?error=access_denied`): vẫn là khách, tiến độ nguyên vẹn, URL được dọn, có thông báo ngắn. → Task 6
2. **Supabase bị tạm dừng hoặc treo không trả lời:** sau 15 giây báo chưa đồng bộ được, bài học vẫn lưu, lượt đồng bộ sau vẫn chạy. → Task 4
3. **Bấm “Của tôi” hai lần hoặc ở hai tab:** không nhân đôi lượt, không mất bài Time Machine. → Task 3
4. **Bản tiến độ vượt 5 MB bị cloud từ chối:** hiện trạng thái lỗi, không gửi lặp liên tục, dữ liệu trên máy còn nguyên. → Task 4
5. **Email chứa ký tự HTML:** hiện như chữ thường, không chạy mã. → Task 6

## Tệp

| Tệp | Trách nhiệm |
|---|---|
| `src/merge.js` (mới) | `stamp`, `mergeProgress`, `addProgress`, `canonicalJson`. Không DOM, không mạng |
| `src/sync.js` (mới) | Vòng đồng bộ và lịch gửi, nhận `remote` từ ngoài |
| `src/account-config.js` (mới) | `accountConfig = { url: '', key: '' }` |
| `src/account.js` (mới) | Tải SDK, phiên đăng nhập, `remote` thật, giao diện tài khoản |
| `assets/vendor/supabase.js` (mới) | Bản trình duyệt cố định phiên bản |
| `supabase/schema.sql` (mới) | Bảng, RLS, `delete_account()` |
| `src/progress.js` | Định dạng, hồ sơ theo tài khoản, ghi có gộp, nhận tiến độ khách |
| `app.js` | `adoptProgress`, gọi `account` khi lưu và khởi động, khu vực Tài khoản |

Thứ tự script: `merge.js` ngay trước `progress.js`; `sync.js`, `account-config.js`, `account.js` ngay trước `app.js`.

## Chuẩn bị

Cây làm việc hiện có nhiều thay đổi chưa commit trong chính các tệp sẽ sửa. Trước Task 1, chủ dự án quyết định cách commit phần đó, rồi làm trên nhánh `google-login-sync`. Không gộp thay đổi cũ vào commit của các task.

Chạy toàn bộ kiểm thử (gọi là **SUITE** bên dưới):

```sh
python3 scripts/package_site.py
printf '%s\n' flow progress assessment today teacher meet pages adventure time-machine week activity pathways open-day merge profiles sync account | while read t; do [ -f tests/$t.cjs ] && echo tests/$t.cjs; done | xargs -P 4 -n 1 node
python3 -m unittest discover -s tests
python3 scripts/task_status.py --check
```

---

### Task 1: Dấu thời gian và định dạng bản lưu

**Files:** Create `src/merge.js`, `tests/merge.cjs` · Modify `src/progress.js` (`encode`, `decode`, `exportProgress`), `app.js` (`applySettings`), `src/today.js` (`changePlan`), `src/teacher.js` (`postpone`, `undoPostpone`), `src/adventure.js` (`replayStory`), `index.html`, `preview.html`, `scripts/package_site.py`, `tests/flow.cjs`, `.github/workflows/pages.yml`

**Interfaces — Produces:**
- `stamp(kind, key?)`: ghi `Date.now()` vào `state.stamps[kind]` (`settings`, `today`) hoặc `state.stamps[kind][key]` (`stories`, `deferred`).
- `state.stamps?: { settings?: ms, today?: ms, stories?: {[key]: ms}, deferred?: {[itemId]: ms} }`, `state.resetAt?: ms`.
- `progress.encode(state, target = 'local')`, `target` là `'local' | 'export' | 'cloud'`. `'export'` bỏ `resetAt`. `'cloud'` bỏ `seen['memory.*']`. `stamps` và `resetAt` nằm ở cấp ngoài cùng, cạnh `attempts`, và không ghi khi trống.
- `progress.decode(text)` trả lại hai trường này nếu có.

- [ ] **Step 1: Viết kiểm thử** trong `tests/merge.cjs`. Nạp script theo `index.html` như hàm `tab` của `tests/progress.cjs`. Các ca:

```js
// stamps_round_trip
run("state.stamps={settings:5,today:6,stories:{key:7},deferred:{'greet.morning':8}};state.resetAt=9");
assert.equal(run('progress.decode(progress.encode(state)).stamps.stories.key'), 7);
assert.equal(run('progress.decode(progress.encode(state)).resetAt'), 9);
// targets
run("state.seen={'memory.0':true,'greet.morning':true}");
assert.equal(JSON.parse(run("progress.encode(state,'export')")).resetAt, undefined);
assert.deepEqual(Object.keys(JSON.parse(run("progress.encode(state,'cloud')")).seen), ['greet.morning']);
assert.equal(JSON.parse(run('progress.encode(state)')).seen['memory.0'], true);
// strict validation
for (const bad of ["{other:1}", "{settings:-1}", "{settings:'5'}", "{stories:{nope:1}}", "{deferred:{nope:1}}"])
  assert.throws(() => run(`progress.encode({...state,stamps:${bad}})`));
assert.throws(() => run('progress.encode({...state,resetAt:1.5})'));
// write sites
run("state.stamps={};postpone('greet.morning')");
assert(run("state.stamps.deferred['greet.morning']") > 0);
run("delete state.stamps.deferred;undoPostpone('greet.morning')");
assert(run("state.stamps.deferred['greet.morning']") > 0);
run('changePlan({minutes:1})'); assert(run('state.stamps.today') > 0);
run("state.stories={key:{stage:6,misses:2}};replayStory('key')");
assert(run('state.stamps.stories.key') > 0);
```

  Thêm ca `applySettings` ghi cả `settings` và `today` (stub `document.getElementById`), và ca bản sao v2 cũ không có hai trường vẫn đọc được.
- [ ] **Step 2:** `node tests/merge.cjs` → FAIL vì chưa có `stamps`.
- [ ] **Step 3: Cài đặt** theo Interfaces. Giá trị thời gian hợp lệ theo cùng điều kiện với `attemptFields.at`. `deferred` nhận mã trong `allowed`, `stories` nhận khóa của `adventures`.
- [ ] **Step 4:** chạy SUITE → tất cả đạt.
- [ ] **Step 5:** `git commit -m "Record change times in progress snapshots"`

### Task 2: Hàm gộp

**Files:** Modify `src/merge.js`, `tests/merge.cjs`

**Interfaces — Consumes:** `state.stamps`, `state.resetAt` (Task 1); `cardsBySlot`, `attemptDay`. **Produces:**
- `mergeProgress(a, b) -> state`: nhận và trả trạng thái đã `decode` (`cards`, `studio` theo slot). Không sửa đầu vào. `dates` xếp tăng, `attempts` xếp theo `at` rồi `id`.
- `addProgress(account, extra) -> state` = `mergeProgress(account, {...extra, resetAt: account.resetAt})`.
- `canonicalJson(value) -> string`: JSON với khóa đối tượng đã sắp xếp.

- [ ] **Step 1: Viết kiểm thử.** Viết hàm dựng `attempt({id, at, item, result, ...})` hợp lệ. Mỗi ca kiểm tra thêm ba điều: `merge(a,b)` bằng `merge(b,a)`, `merge(merge(a,b),b)` bằng `merge(a,b)` (so bằng `canonicalJson`), và kết quả `encode` được.

| Ca | Đầu vào | Kết quả |
|---|---|---|
| lượt | a có id 1, 2; b có 2, 3 | 1, 2, 3 đúng thứ tự |
| thẻ, lượt mới thắng | a: level 3, lượt cuối `at` 100; b: level 0, lượt cuối 200 | level 0 của b |
| thẻ, bỏ qua `warmup` và `order` | b có lượt `warmup` ở 300, a có lượt thường ở 200 | thẻ của a |
| thẻ, không có lượt | ngày 2026-12-20 level 2; 2026-12-25 level 3 | 2026-12-20, level 2 |
| thẻ một bên | chỉ a có slot 5 | giữ |
| sổ lỗi | a có `errors.m0`; b có lượt `challenge.m0` đúng, mới hơn | không còn `m0` |
| sổ lỗi, sai sau đúng | lượt mới nhất sai | còn `m0` |
| điểm cao | `9/12` và `10/12` ở `repair` | `10/12` |
| truyện | stage 2 và 5, không có dấu chơi lại | stage 5 |
| truyện chơi lại | a stage 6; b stage 0, `stamps.stories.key` 50 | stage 0 |
| hủy hoãn | a hoãn, stamp 10; b không có mục, stamp 20 | không còn hoãn |
| cài đặt | goal 1 hard 0 stamp 10; goal 2 hard 1 stamp 5 | goal 1, hard 0 (đi cùng nhau, không trộn) |
| xóa | a `resetAt` 100 trống; b có lượt ở 50 và 150 | chỉ lượt 150, ngày, câu, đề và lỗi có lượt đó; bỏ `best`, `stories`, `hints`, `deferred` |
| xóa, dấu Time Machine | b có `seen['memory.0']` | vẫn còn |
| khôi phục | `addProgress(account resetAt 100, bản sao có lượt ở 50)` | giữ lượt 50, `resetAt` 100 |
| khôi phục rồi máy cũ quay lại | gộp kết quả trên với máy `resetAt` 0 | lượt 50 vẫn còn |
| bản sao có mốc xóa mới hơn | `addProgress(account có lượt 50, extra resetAt 999)` | lượt 50 vẫn còn |

- [ ] **Step 2:** chạy → FAIL `mergeProgress is not defined`.
- [ ] **Step 3: Cài đặt** đúng bảng quy tắc trong spec. Lọc theo `resetAt` trước khi gộp, chỉ với bên có mốc nhỏ hơn. Ngày của lượt lấy bằng `attemptDay`.
- [ ] **Step 4:** SUITE đạt.
- [ ] **Step 5:** `git commit -m "Add deterministic progress merge"`

### Task 3: Hồ sơ theo tài khoản

**Files:** Modify `src/progress.js`, `app.js` (`persist`, `box.onclose`), `tests/memory-database.cjs`, `.github/workflows/pages.yml` · Create `tests/profiles.cjs`

**Interfaces — Consumes:** `mergeProgress`, `addProgress`. **Produces:**
- localStorage `daylish-account` = `{"id","email"}`. `progress.account() -> {id, email} | null` (luôn `null` trong bản thử, khi không có IndexedDB, hoặc khi giá trị hỏng). `progress.setAccount(value | null)`.
- `progress.read()` mở `daylish-progress-<id>` khi có tài khoản. Hồ sơ tài khoản mới bắt đầu **trống**, không đọc `daylish1`/`daylish2`; `original()` trả `null`; `clear()` không xóa hai khóa đó.
- `progress.write(state) -> Promise<state | undefined>`. Khách: như cũ. Tài khoản: trong cùng giao dịch, gộp với bản đang lưu rồi ghi, không từ chối theo `revision`; trả về trạng thái đã gộp nếu tab khác đã ghi từ lần đọc trước.
- `progress.clear()` cho tài khoản ghi hồ sơ trống với `resetAt = Date.now()` và không gộp.
- `progress.guest() -> Promise<{days, attempts, memories, revision} | null>`: `null` khi hồ sơ khách không có ngày học, lượt hoặc bài Time Machine.
- `progress.claimGuest() -> Promise<state>`: chép bài Time Machine bằng `put` theo `id`, gộp bằng `addProgress`, rồi mới làm trống hồ sơ khách. Chỉ làm trống nếu `revision` của khách chưa đổi từ lúc đọc, nếu đổi thì làm lại từ đầu. Xóa luôn `daylish1`/`daylish2`.
- `progress.removeAccount(id) -> Promise<void>`: đóng kết nối, xóa cơ sở dữ liệu của tài khoản và các khóa localStorage kết thúc bằng `-<id>`.
- `adoptProgress(incoming)` trong `app.js`: `state = mergeProgress(state, incoming)` rồi `render()`. Nếu `box.open`, giữ lại và chạy trong `box.onclose`. `persist()` gọi hàm này khi `write` trả về trạng thái.

- [ ] **Step 1: Mở rộng bộ giả lập** trong `tests/memory-database.cjs`: nhiều cơ sở dữ liệu theo tên, `put` cho `memories`, `deleteDatabase`. Giữ cách gọi `memoryDatabase()` hiện tại để các kiểm thử cũ không đổi.
- [ ] **Step 2: Viết kiểm thử** `tests/profiles.cjs`:
  - `accounts_are_isolated`: khách, tài khoản A và B trên cùng máy không thấy lượt và bài Time Machine của nhau.
  - `new_account_ignores_legacy_storage`: có `daylish1` thì hồ sơ A vẫn trống.
  - `two_tabs_keep_both_attempts`: hai tab của A cùng ghi, bản lưu có cả hai lượt, không gọi `storageError`. Tab ghi sau nhận trạng thái gộp.
  - `guest_tabs_still_reject`: ca từ chối cũ của khách vẫn đúng.
  - `adopt_waits_for_dialog`: `box.open = true` thì `state` chưa đổi; gọi `box.onclose()` sau khi đóng thì đổi.
  - `claim_moves_guest`: lượt và bài Time Machine sang A, khách trống, `progress.guest()` trả `null`.
  - `claim_survives_interruption`: lỗi khi làm trống khách, chạy lại, không trùng lượt hoặc bài.
  - `claim_twice` **(Review Focus 3)**: hai tab gọi `claimGuest()` cùng lúc, số lượt và bài đúng bằng ban đầu.
  - `claim_retries_when_guest_changes`: khách có lượt mới giữa lúc chuyển, lượt đó không mất.
  - `clear_sets_reset`: `clear()` của A rồi `write` từ tab còn dữ liệu cũ, dữ liệu cũ không trở lại.
  - `remove_account_keeps_guest`.
- [ ] **Step 3:** chạy → FAIL. **Step 4:** cài đặt theo Interfaces. **Step 5:** SUITE đạt.
- [ ] **Step 6:** `git commit -m "Keep a separate local profile per account"`

### Task 4: Vòng đồng bộ

**Files:** Create `src/sync.js`, `tests/sync.cjs` · Modify `index.html`, `scripts/package_site.py`, `.github/workflows/pages.yml`

**Interfaces — Consumes:** `mergeProgress`, `canonicalJson`, `progress.encode/decode/write`. **Produces:**
- `remote`: `{ fetch(): Promise<{snapshot: object, revision: number} | null>, insert(snapshot): Promise<boolean>, update(snapshot, revision): Promise<boolean> }`. `false` nghĩa là máy khác đã ghi trước. Lỗi ném ra có `kind`: `'offline' | 'auth' | 'other'`.
- `createSync({ remote, getState, adopt, onStatus, pending, timers = globalThis, limit = 15000 })`, trong đó `pending` là `{get(): boolean, set(boolean)}`. Trả về `{ changed(), run(): Promise<status>, stop() }`.
- Trạng thái: `{ name: 'syncing' | 'synced' | 'offline' | 'signin' | 'update' | 'error', at?: ms }`. `offline` ← `offline`; `signin` ← `auth`; `update` ← cloud không `decode` được; `error` ← còn lại, hết giờ, hoặc xung đột quá 3 lần.
- `changed()`: đặt `pending`, chạy sau 10 giây yên lặng, muộn nhất 60 giây từ thay đổi đầu tiên. `run()` khi đang chạy trả về cùng promise, và chạy thêm đúng một lượt nếu có `changed()` xen giữa.

- [ ] **Step 1: Viết kiểm thử** với `remote` và đồng hồ giả, hai máy là hai ngữ cảnh `vm` dùng chung một `remote`:
  - `two_devices_converge`: mỗi máy học một câu, đồng bộ A, B, A thì `canonicalJson(encode(state,'cloud'))` giống nhau và đủ lượt.
  - `conflict_retries`: `update` trả `false` hai lần rồi `true`, kết quả `synced`; ba lần `false` → `error`, `pending` vẫn `true`.
  - `first_insert_race`: `insert` trả `false` thì tải lại rồi gộp.
  - `no_upload_when_equal`: chạy lần hai không gọi `insert`/`update`, kể cả khi cloud trả khóa JSON khác thứ tự.
  - `bad_cloud_is_untouched`: snapshot hỏng hoặc `version: 99` → `update`, không ghi máy, không ghi cloud.
  - `offline_and_auth`: đúng trạng thái, `pending` giữ nguyên.
  - `hung_request` **(Review Focus 2)**: `fetch` không bao giờ xong, sau 15000 ms → `error`, lần `run()` sau vẫn chạy. Kết quả về muộn của lượt cũ bị bỏ qua.
  - `rejected_size` **(Review Focus 4)**: `update` ném `other` → `error`, không tự gửi lại cho tới `changed()` hoặc `run()` tiếp theo, `state` không đổi.
  - `debounce`: thay đổi mỗi 5 giây thì gửi ở giây 60; một thay đổi thì gửi ở giây 10.
  - `reset_propagates`: A xóa toàn bộ khi mất mạng, B còn dữ liệu cũ, sau đồng bộ cả hai trống.
  - `payload_is_private`: sau khi viết lời đáp và tên bí mật, lưu một bài Time Machine, nội dung gửi không chứa các chuỗi đó và không có `memory.`.
- [ ] **Step 2:** chạy → FAIL. **Step 3:** cài đặt đúng bốn bước trong spec. Gửi `JSON.parse(progress.encode(merged, 'cloud'))`. **Step 4:** SUITE đạt.
- [ ] **Step 5:** `git commit -m "Add progress sync engine"`

### Task 5: Supabase và kết nối thật

**Files:** Create `supabase/schema.sql`, `src/account-config.js`, `src/account.js`, `assets/vendor/supabase.js`, `docs/account.md`, `tests/account.cjs` · Modify `index.html`, `scripts/package_site.py`, `.github/workflows/pages.yml`

**Interfaces — Consumes:** hợp đồng `remote` (Task 4). **Produces:** `createRemote(client, userId) -> remote`; `loadClient() -> Promise<client>` (chèn thẻ script một lần, gọi `supabase.createClient`); hàm SQL `delete_account()`.

- [ ] **Step 1: Viết `supabase/schema.sql`** đúng nội dung:

```sql
create table public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  snapshot jsonb not null check (octet_length(snapshot::text) <= 5242880),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
revoke all on public.progress from anon, authenticated;
grant select, insert, update on public.progress to authenticated;
create policy "read own" on public.progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "insert own" on public.progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "update own" on public.progress for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
```

- [ ] **Step 2: Lấy SDK.** Tải gói `@supabase/supabase-js` 2.x ổn định mới nhất vào thư mục tạm mới và trống, xác nhận tệp bản trình duyệt trong gói tạo biến toàn cục `supabase` có `createClient`. Chép vào `assets/vendor/supabase.js`, ghi phiên bản, nguồn, giấy phép và SHA-256 trong `docs/account.md`. Cần mạng tới npm; máy hiện dùng registry nội bộ và lần thử gần nhất không kết nối được. Nếu vẫn không được, dừng và hỏi chủ dự án, không thay bằng CDN.
- [ ] **Step 3: Viết kiểm thử** `tests/account.cjs` với client giả:
  - `remote.fetch()` chọn `snapshot, revision` theo `user_id`, không có hàng → `null`.
  - `insert` gặp mã `23505` → `false`. `update` lọc cả `user_id` và `revision`, ghi `revision + 1` cùng `updated_at`, không có hàng trả về → `false`.
  - Lỗi mạng → `offline`; 401 hoặc phiên thiếu → `auth`; mã `23514` (quá cỡ) → `other`.
  - `vendor_exposes_client`: chạy `assets/vendor/supabase.js` trong `vm`, `supabase.createClient` là hàm.
  - `config_is_safe`: `accountConfig` trống, hoặc `key` bắt đầu bằng `sb_publishable_`, hoặc là JWT có `role` là `anon`.
- [ ] **Step 4:** chạy → FAIL. **Step 5:** cài đặt. Tùy chọn client: `flowType: 'pkce'`, `detectSessionInUrl: true`, `persistSession: true`, `autoRefreshToken: true`, `storageKey: 'daylish-auth'`.
- [ ] **Step 6: Viết `docs/account.md`** từng bước cho chủ dự án: tạo project, chạy SQL, tạo OAuth client Google với redirect `https://<ref>.supabase.co/auth/v1/callback`, xuất bản màn hình đồng ý, đặt Site URL và danh sách chuyển hướng gồm `https://hathetrinh.github.io/hoc_tieng_anh/`, `http://127.0.0.1:8080/`, `http://127.0.0.1:8080/daylish/`, rồi điền config. Kèm danh sách kiểm tra RLS bằng hai tài khoản và `anon`, và cách kiểm tra trên hai thiết bị thật.
- [ ] **Step 7:** SUITE đạt. `git commit -m "Add Supabase schema and progress adapter"`

### Task 6: Đăng nhập và khu vực Tài khoản

**Files:** Modify `src/account.js`, `app.js` (`persist`, `render`, `startApp`), `style.css`, `tests/account.cjs`

**Interfaces — Consumes:** Task 3, 4, 5. **Produces:** `account` với `enabled()`, `start()`, `changed()`, `panel() -> html`, `signIn()`, `claim(yes)`, `syncNow()`. `app.js` luôn gọi qua `typeof account !== 'undefined'`.

- `start()` chạy sau `render()` đầu tiên. Không làm gì nếu tắt. Chỉ tải SDK khi URL có `code`, hoặc đã có `progress.account()`.
- Quay về từ Google: lấy phiên, `setAccount({id, email})`, dọn URL bằng `history.replaceState`, tải lại trang. `redirectTo` là `location.origin + location.pathname` đã bỏ `index.html`.
- Sau khi tải lại: nếu `progress.guest()` khác `null` và `revision` khác giá trị `daylish-declined-<id>`, hỏi trước rồi mới đồng bộ. “Không phải” lưu `revision` vào khóa đó.
- Đồng bộ khi `start`, `online`, `visibilitychange` sang hiện, và sau `changed()`. Khi trang ẩn thì cố gửi ngay phần đang chờ. `pending` lưu ở `daylish-pending-<id>`.
- Sự kiện `storage` của khóa `daylish-account` làm tab tải lại.
- Câu chữ: “Học tiếp trên máy khác”, “Lưu tiến độ với Google”, “Dữ liệu gì được lưu?”, “Đồng bộ ngay”, “Đang đồng bộ…”, “Đã đồng bộ lúc HH:MM”, “Chưa có mạng · Đã lưu trên máy này”, “Cần đăng nhập lại”, “Tải lại trang để cập nhật Daylish rồi đồng bộ tiếp”, “Chưa đồng bộ được · Đã lưu trên máy này”. Câu hỏi: “Máy này có tiến độ N ngày học chưa thuộc tài khoản nào. Đây là của bạn?” với hai nút “Của tôi”, “Không phải”.
- “Dữ liệu gì được lưu?” nêu đủ năm ý trong spec.

- [ ] **Step 1: Viết kiểm thử:**
  - `disabled_is_silent`: config trống, `file:`, bản thử, không IndexedDB: `panel()` là chuỗi rỗng, không chèn script, không mạng.
  - `signed_out_loads_nothing`: có config, là khách, không có `code`: có nút đăng nhập nhưng chưa tải SDK.
  - `callback_switches_profile`, `offline_start_opens_account`: mất mạng vẫn mở đúng tiến độ tài khoản, trạng thái `offline`.
  - `cancelled_consent` **(Review Focus 1)**: vẫn là khách, tiến độ không đổi, URL sạch, có “Bạn chưa đăng nhập. Tiến độ vẫn ở trên máy này.”
  - `escapes_email` **(Review Focus 5)**: email `"<img src=x onerror=alert(1)>"@x.vn` không tạo thẻ trong `panel()`.
  - `declined_is_remembered`: chỉ hỏi lại khi `revision` khách đổi.
  - `claim_before_sync`: không gọi mạng trước khi trả lời.
  - `status_copy`: sáu trạng thái ra đúng câu chữ.
  - `lesson_survives_sync_failure`: `remote` luôn lỗi, trả lời một câu, tải lại vẫn còn và `#storage-error` vẫn ẩn.
- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. Khu vực nằm đầu trang Tiến độ. Câu “Tiến độ chỉ lưu trên trình duyệt này” chỉ hiện với khách.
- [ ] **Step 4:** SUITE đạt. Mở app bằng máy chủ cục bộ với config giả, xem khu vực ở 375 px và 1280 px, rồi trả config về trống.
- [ ] **Step 5:** `git commit -m "Add Google sign-in and account panel"`

### Task 7: Đăng xuất, nhập bản sao, xóa

**Files:** Modify `src/account.js`, `src/progress.js` (`importProgress`, `clearProgress`), `tests/account.cjs`

**Interfaces — Consumes:** Task 3–6. **Produces:** `account.signOut(remove: boolean)`, `account.deleteAccount()`.

- [ ] **Step 1: Viết kiểm thử:**
  - `sign_out_keeps_data`: về khách; đăng nhập lại thấy lượt và Time Machine.
  - `sign_out_removes_data`: hộp thoại nêu số bài Time Machine; nếu còn `pending` thì nêu “Còn tiến độ chưa đồng bộ”; sau đó cơ sở dữ liệu tài khoản không còn, khách còn nguyên.
  - `sign_out_offline`: vẫn đăng xuất được. Phiên `daylish-auth` trên máy bị xóa.
  - `import_merges_for_account`: lượt cũ và lượt trong tệp đều còn; `resetAt` trong tệp bị bỏ qua. Khách vẫn thay thế như cũ, và `resetAt` trong tệp cũng bị bỏ.
  - `import_restores_after_clear`: xóa toàn bộ, nhập bản sao, đồng bộ với máy khác, dữ liệu vẫn còn.
  - `clear_offline_reaches_cloud`: thông báo “Bản trên tài khoản sẽ được xóa khi có mạng”, lần đồng bộ sau cloud trống.
  - `delete_account`: gọi `rpc('delete_account')`, thành công mới xóa dữ liệu trên máy. Lỗi hoặc mất mạng thì không xóa gì.
  - `deleted_elsewhere`: trạng thái “Cần đăng nhập lại” kèm “Tải bản sao” và “Xóa khỏi máy này”.
- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. Đăng xuất: đồng bộ lần cuối có giới hạn 15 giây, `auth.signOut({ scope: 'local' })`, `setAccount(null)`, tải lại. Các câu xác nhận nhập và xóa nêu đúng phạm vi: máy này, tài khoản, Time Machine trên máy khác không bị xóa.
- [ ] **Step 4:** SUITE đạt. **Step 5:** `git commit -m "Handle sign-out, restore and account deletion"`

### Task 8: Tài liệu và theo dõi

**Files:** Create `docs/tasks/13-tai-khoan.md` · Modify `scripts/web_report.py`, `docs/tasks/TINH-TRANG.md` (tạo bằng lệnh), `docs/progress.md`, `docs/development.md`, `docs/pilot.md`, `README.md`, `CLAUDE.md`

- [ ] **Step 1:** Thêm T13 theo mẫu các tệp task: P1, “Đang làm”, phụ thuộc T02. Bốn điều kiện: gộp và hồ sơ có kiểm thử; đồng bộ và riêng tư có kiểm thử; RLS đã kiểm tra trên project thử nghiệm; đăng nhập và gộp đã kiểm tra trên máy tính và điện thoại thật. Chỉ đánh dấu hai điều kiện đầu.
- [ ] **Step 2:** Thêm T13 vào `BRIEFS` và xếp nhóm `core` trong `scripts/web_report.py`. Chạy `python3 scripts/task_status.py`.
- [ ] **Step 3:** Cập nhật tài liệu: hồ sơ theo tài khoản, `stamps`, `resetAt`, quy tắc gộp (dẫn về spec), lệnh kiểm thử mới. `docs/pilot.md` ghi người tham gia T08 học không đăng nhập. `CLAUDE.md` nêu trường mới cần quy tắc trong `mergeProgress`, thao tác hạ hoặc xóa giá trị cần `stamp`.
- [ ] **Step 4:** SUITE đạt, `python3 scripts/package_preview.py` chạy được. Khi cài được jsdom và Playwright, chạy `history-dom`, `preview-dom`, `smoke`, `pilot-browser`; nếu không, ghi rõ là chưa chạy.
- [ ] **Step 5:** `git commit -m "Document accounts and progress sync"`

## Sau kế hoạch này

Chủ dự án làm theo `docs/account.md`, kiểm tra RLS và hai thiết bị thật, rồi mới điền `src/account-config.js` trong một thay đổi riêng. Đó là lúc tính năng xuất hiện với người học.
