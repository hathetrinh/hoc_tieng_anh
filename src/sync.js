// Keep one account's progress equal on this device and in the cloud.
// remote: fetch() → { snapshot, revision } | null, insert(snapshot) → boolean,
// update(snapshot, revision) → boolean. false means another device saved first.
// pending: get() → a mark that differs for every set(true), or null.
function createSync({
  remote,
  getState,
  adopt,
  onStatus,
  pending,
  // Wrapped, because browsers reject timers called as methods of this object.
  timers = {
    setTimeout: (run, ms) => setTimeout(run, ms),
    clearTimeout: (timer) => clearTimeout(timer),
    now: () => Date.now()
  },
  limit = 15000
}) {
  const quiet = 10000;
  const longest = 60000;
  const failures = { offline: 'offline', auth: 'signin' };
  let changes = 0;
  let firstChange, timer, running, again;
  let session = 0;

  const comparable = (data) =>
    canonicalJson(JSON.parse(progress.encode(data, 'cloud')));

  const same = (a, b) =>
    canonicalJson(JSON.parse(progress.encode(a))) ===
    canonicalJson(JSON.parse(progress.encode(b)));

  // Every await is followed by a check, so a run that timed out stops there.
  async function exchange(alive) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const row = await remote.fetch();
      alive();
      let cloud;
      try {
        cloud = row && progress.decode(JSON.stringify(row.snapshot));
      } catch {
        // Damaged, or written by a newer version. Leave both copies alone.
        return 'update';
      }
      // Other tabs may have saved work that this one does not show yet.
      const stored = await progress.stored();
      alive();
      const local = mergeProgress(getState(), stored);
      let merged = mergeProgress(local, cloud ?? local);
      if (!same(stored, merged)) {
        merged = (await progress.write(merged)) ?? merged;
        alive();
      }
      if (!same(getState(), merged)) adopt(merged);
      if (cloud && comparable(mergeProgress(cloud, cloud)) === comparable(merged))
        return 'synced';
      const snapshot = JSON.parse(progress.encode(merged, 'cloud'));
      const saved = row
        ? await remote.update(snapshot, row.revision)
        : await remote.insert(snapshot);
      alive();
      if (saved) return 'synced';
    }
    return 'error';
  }

  async function start() {
    const id = ++session;
    const seen = changes;
    const mark = pending.get();
    let expiry;
    onStatus({ name: 'syncing' });
    const expired = new Promise((_, reject) => {
      expiry = timers.setTimeout(() => reject(new Error('timeout')), limit);
    });
    let name;
    try {
      name = await Promise.race([
        exchange(() => {
          if (id !== session) throw new Error('stopped');
        }),
        expired
      ]);
    } catch (error) {
      name = failures[error.kind] ?? 'error';
    }
    timers.clearTimeout(expiry);
    const status = { name, at: timers.now() };
    // Invalidate late replies, unless stop() already did.
    if (id !== session) return status;
    session++;
    // Another tab marks its own work, which this run may have missed.
    if (name === 'synced' && seen === changes && pending.get() === mark) {
      pending.set(false);
      cancel();
    }
    onStatus(status);
    return status;
  }

  function cancel() {
    timers.clearTimeout(timer);
    timer = firstChange = undefined;
  }

  function run() {
    running ??= start().finally(() => {
      running = undefined;
      if (again) {
        again = false;
        run();
      }
    });
    return running;
  }

  function changed() {
    changes++;
    pending.set(true);
    const now = timers.now();
    firstChange ??= now;
    timers.clearTimeout(timer);
    timer = timers.setTimeout(
      () => {
        cancel();
        if (running) again = true;
        else run();
      },
      Math.min(quiet, firstChange + longest - now)
    );
  }

  function stop() {
    session++;
    again = false;
    cancel();
  }

  return { changed, run, stop };
}
