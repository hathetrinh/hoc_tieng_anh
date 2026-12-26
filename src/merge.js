// Record when a value was changed on purpose, so a merge can tell an undo or a
// replay from a device that is simply behind.
function stamp(kind, key) {
  const stamps = (state.stamps ??= {});
  if (key === undefined) stamps[kind] = Date.now();
  else (stamps[kind] ??= {})[key] = Date.now();
}
