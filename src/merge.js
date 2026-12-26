// Record when a value was changed on purpose, so a merge can tell an undo or a
// replay from a device that is simply behind.
function stamp(kind, key) {
  const stamps = (state.stamps ??= {});
  if (key === undefined) stamps[kind] = Date.now();
  else (stamps[kind] ??= {})[key] = Date.now();
}

// JSON with sorted keys, so equal progress always compares equal.
function canonicalJson(value) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v
  );
}

// Warm-ups and word puzzles never change the review schedule.
const schedules = (row) => !row.warmup && row.response !== 'order';

function latestAttempt(rows, matches = () => true) {
  return rows.reduce(
    (last, row) =>
      matches(row) &&
      (!last || row.at > last.at || (row.at === last.at && row.id > last.id))
        ? row
        : last,
    undefined
  );
}

// Reduce a device that missed a reset to what it did after that reset.
function sinceReset(data, resetAt) {
  const attempts = data.attempts.filter((row) => row.at > resetAt);
  const days = new Set(attempts.map((row) => attemptDay(row.at)));
  const items = new Set(attempts.map((row) => row.item));
  const scheduled = new Set(attempts.filter(schedules).map((row) => row.item));
  const puzzles = new Set(
    attempts.filter((row) => row.response === 'order').map((row) => row.item)
  );
  const keep = (group = {}, wanted) =>
    Object.fromEntries(Object.entries(group).filter(([key]) => wanted(key)));
  const { settings = 0, today = 0 } = data.stamps ?? {};
  return {
    attempts,
    resetAt,
    dates: data.dates.filter((date) => days.has(date)),
    cards: keep(data.cards, (k) => scheduled.has(cardsBySlot[k].id)),
    studio: keep(data.studio, (k) => puzzles.has(cardsBySlot[k].id)),
    errors: keep(data.errors, (k) => items.has('challenge.' + k)),
    // Time Machine entries stay on the device, so their prompts stay known.
    seen: keep(data.seen, (k) => k.startsWith('memory.') || items.has(k)),
    ...(settings > resetAt ? { goal: data.goal, hard: data.hard } : {}),
    ...(today > resetAt ? { today: data.today } : {}),
    stamps: {
      ...(settings > resetAt ? { settings } : {}),
      ...(today > resetAt ? { today } : {})
    }
  };
}

// Combine two copies of the same learner's progress. Pure, and independent of
// argument order. The rules are listed in the account sync design document.
function mergeProgress(a, b) {
  const resetAt = Math.max(a.resetAt ?? 0, b.resetAt ?? 0);
  [a, b] = [a, b].map((data) =>
    (data.resetAt ?? 0) < resetAt ? sinceReset(data, resetAt) : data
  );
  const byKey = (left = {}, right = {}, pick) =>
    Object.fromEntries(
      [...new Set([...Object.keys(left), ...Object.keys(right)])]
        .map((key) => {
          const [x, y] = [left[key], right[key]];
          return [key, x === undefined ? y : y === undefined ? x : pick(x, y, key)];
        })
        .filter(([, value]) => value !== undefined)
    );
  const later = (x, y) => (x > y ? x : y);
  const attempts = [
    ...new Map([...a.attempts, ...b.attempts].map((row) => [row.id, row])).values()
  ].sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1));

  const practised = (data, k) =>
    latestAttempt(
      data.attempts,
      (row) => row.item === cardsBySlot[k].id && schedules(row)
    )?.at ?? 0;
  const cards = byKey(a.cards, b.cards, (x, y, k) => {
    const lead = practised(a, k) - practised(b, k);
    if (lead) return lead > 0 ? x : y;
    if (x.date !== y.date) return x.date < y.date ? x : y;
    return x.level < y.level ? x : y;
  });
  const errors = Object.fromEntries(
    Object.entries({ ...a.errors, ...b.errors }).filter(
      ([id]) =>
        latestAttempt(attempts, (row) => row.item === 'challenge.' + id)
          ?.result !== 'correct'
    )
  );

  const since = (data, kind, key) =>
    (key === undefined ? data.stamps?.[kind] : data.stamps?.[kind]?.[key]) ?? 0;
  // The latest deliberate change wins, then the device used most recently.
  const choose = (kind, read) => {
    const [x, y] = [read(a), read(b)];
    if (x === undefined || y === undefined) return x ?? y;
    const lead =
      since(a, kind) - since(b, kind) ||
      (latestAttempt(a.attempts)?.at ?? 0) - (latestAttempt(b.attempts)?.at ?? 0);
    if (lead) return lead > 0 ? x : y;
    return canonicalJson(x) > canonicalJson(y) ? x : y;
  };
  const settings = choose('settings', ({ goal, hard }) =>
    goal === undefined ? undefined : { goal, hard }
  );
  const today = choose('today', (data) => data.today);

  const stories = byKey(a.stories, b.stories, (x, y, key) => {
    const lead =
      since(a, 'stories', key) - since(b, 'stories', key) ||
      x.stage - y.stage ||
      x.misses - y.misses;
    return lead > 0 ? x : y;
  });
  const deferred = {};
  for (const key of Object.keys({ ...a.deferred, ...b.deferred })) {
    const [x, y] = [a.deferred?.[key], b.deferred?.[key]];
    const lead = since(a, 'deferred', key) - since(b, 'deferred', key);
    const date = lead ? (lead > 0 ? x : y) : later(x ?? '', y ?? '');
    if (date) deferred[key] = date;
  }
  const stamps = byKey(a.stamps, b.stamps, (x, y) =>
    typeof x === 'number' ? later(x, y) : byKey(x, y, later)
  );
  const optional = {
    studio: { ...a.studio, ...b.studio },
    errors,
    best: byKey(a.best, b.best, (x, y) => (parseInt(x) > parseInt(y) ? x : y)),
    stories,
    hints: byKey(a.hints, b.hints, later),
    deferred,
    stamps
  };
  return {
    ...settings,
    dates: [...new Set([...a.dates, ...b.dates])].sort(),
    cards,
    attempts,
    seen: { ...a.seen, ...b.seen },
    ...(today ? { today } : {}),
    ...(resetAt ? { resetAt } : {}),
    ...Object.fromEntries(
      Object.entries(optional).filter(([, value]) => Object.keys(value).length)
    )
  };
}

// Add a guest profile or a backup on purpose. Its own reset time is ignored and
// the account's reset does not discard it.
function addProgress(account, extra) {
  return mergeProgress(account, { ...extra, resetAt: account.resetAt });
}
