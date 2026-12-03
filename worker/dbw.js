// D1 async adapter: mirrors the db.prepare().run/get/all shape used by the app.
export function makeDb(d1) {
  const clean = (args) => args.map((a) => (a === undefined ? null : a));
  return {
    run: async (sql, ...args) => {
      const r = await d1.prepare(sql).bind(...clean(args)).run();
      return { changes: r.meta.changes || 0, lastInsertRowid: r.meta.last_row_id };
    },
    get: async (sql, ...args) => {
      const row = await d1.prepare(sql).bind(...clean(args)).first();
      return row || null;
    },
    all: async (sql, ...args) => {
      const r = await d1.prepare(sql).bind(...clean(args)).all();
      return r.results || [];
    },
    exec: (sql) => d1.exec(sql),
  };
}
