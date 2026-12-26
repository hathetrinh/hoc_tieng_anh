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
