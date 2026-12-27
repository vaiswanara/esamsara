// Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequest, _test } from '../functions/api/[[path]].js';

// ------------------------------------------------------------ fake D1
// Implements prepare/bind/all/first/run for the simple SQL shapes the
// router uses: SELECT * ... WHERE col = ? [AND col IS NULL] [ORDER BY..]
// [LIMIT n], INSERT with placeholders, UPDATE ... WHERE ..., DELETE ...
class FakeD1 {
  constructor() { this.tables = {}; }
  table(name) { return (this.tables[name] ??= []); }
  prepare(sql) {
    const db = this;
    let binds = [];
    const stmt = {
      bind(...args) { binds = args; return stmt; },
      async all() { return { results: db.exec(sql, binds) ?? [] }; },
      async first() { const r = db.exec(sql, binds); return Array.isArray(r) ? (r[0] ?? null) : null; },
      async run() { db.exec(sql, binds); return { success: true }; },
    };
    return stmt;
  }
  where(rows, clause, binds, offset) {
    if (!clause) return rows;
    let i = offset;
    for (const cond of clause.split(/\s+AND\s+/i)) {
      const c = cond.trim();
      let m;
      if ((m = c.match(/^(\w+) = \?$/))) { const v = binds[i++]; rows = rows.filter((r) => r[m[1]] === v); }
      else if ((m = c.match(/^(\w+) = (\d+)$/))) rows = rows.filter((r) => r[m[1]] === Number(m[2]));
      else if ((m = c.match(/^(\w+) IS NULL$/))) rows = rows.filter((r) => r[m[1]] == null);
      else if ((m = c.match(/^(\w+) IS NOT NULL$/))) rows = rows.filter((r) => r[m[1]] != null);
      else throw new Error(`fake D1: unsupported WHERE condition: ${c}`);
    }
    return rows;
  }
  exec(sql, binds) {
    sql = sql.replace(/\s+/g, ' ').trim();
    let m;
    if ((m = sql.match(/^SELECT \* FROM (\w+)(?: WHERE (.+?))?(?: ORDER BY ([\w, ]+?))?(?: LIMIT (\d+))?$/i))) {
      let rows = this.where([...this.table(m[1])], m[2], binds, 0);
      if (m[3]) {
        const keys = m[3].split(',').map((k) => k.trim().split(/\s+/));
        rows.sort((a, b) => {
          for (const [col, dir] of keys) {
            const cmp = String(a[col] ?? '').localeCompare(String(b[col] ?? ''));
            if (cmp) return /^desc$/i.test(dir || '') ? -cmp : cmp;
          }
          return 0;
        });
      }
      if (m[4]) rows = rows.slice(0, Number(m[4]));
      return rows.map((r) => ({ ...r }));
    }
    if ((m = sql.match(/^INSERT INTO (\w+) \(([\w, ]+)\) VALUES \(([\?, ]+)\)(?: ON CONFLICT\((\w+)\) DO UPDATE SET (\w+) = excluded\.(\w+))?$/i))) {
      const cols = m[2].split(',').map((c) => c.trim());
      const row = Object.fromEntries(cols.map((c, i) => [c, binds[i]]));
      const table = this.table(m[1]);
      if (m[4]) {
        const existing = table.find((r) => r[m[4]] === row[m[4]]);
        if (existing) { existing[m[5]] = row[m[6]]; return; }
      }
      table.push(row);
      return;
    }
    if ((m = sql.match(/^UPDATE (\w+) SET (.+?) WHERE (.+)$/i))) {
      const assigns = m[2].split(',').map((a) => a.trim());
      let bi = 0;
      const setters = assigns.map((a) => {
        let am;
        if ((am = a.match(/^(\w+) = \?$/))) return [am[1], binds[bi++]];
        if ((am = a.match(/^(\w+) = NULL$/i))) return [am[1], null];
        throw new Error(`fake D1: unsupported SET: ${a}`);
      });
      for (const row of this.where(this.table(m[1]), m[3], binds, bi))
        for (const [col, v] of setters) row[col] = v;
      return;
    }
    if ((m = sql.match(/^DELETE FROM (\w+) WHERE (.+)$/i))) {
      const doomed = new Set(this.where([...this.table(m[1])], m[2], binds, 0));
      this.tables[m[1]] = this.table(m[1]).filter((r) => !doomed.has(r));
      return;
    }
    throw new Error(`fake D1: unsupported SQL: ${sql}`);
  }
}

// ------------------------------------------------------------ harness
async function setup() {
  const env = {
    DB: new FakeD1(),
    SESSION_SECRET: 'test-session-secret',
    ADMIN_PASSWORD_HASH: await _test.hashSecret('admin-pass-123', 1000),
    FATHER_PIN_HASH: await _test.hashSecret('4321', 1000),
  };
  const call = async (method, path, { body, cookie, ip = '1.2.3.4' } = {}) => {
    const res = await onRequest({
      request: new Request(`http://localhost${path}`, {
        method,
        headers: {
          'content-type': 'application/json',
          'cf-connecting-ip': ip,
          ...(cookie ? { cookie } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      env,
    });
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { /* CSV */ }
    const setCookie = res.headers.get('set-cookie');
    return { status: res.status, data, text, cookie: setCookie ? setCookie.split(';')[0] : cookie };
  };
  const login = async (role, secret) => call('POST', '/api/login', { body: { role, secret } });
  return { env, call, login };
}

async function seedBook(call, cookie, book = 'father') {
  const acc = (await call('POST', '/api/accounts', {
    cookie, body: { book, code: 'SB001', type: 'savings', name: 'Savings', opening_balance_paise: 100000 },
  })).data;
  const acc2 = (await call('POST', '/api/accounts', {
    cookie, body: { book, code: 'FD001', type: 'fd', name: 'FD', opening_balance_paise: 500000 },
  })).data;
  const inc = (await call('POST', '/api/categories', {
    cookie, body: { book, kind: 'income', name: 'Pension' },
  })).data;
  const exp = (await call('POST', '/api/categories', {
    cookie, body: { book, kind: 'expense', name: 'Groceries' },
  })).data;
  return { acc, acc2, inc, exp };
}

// ------------------------------------------------------------ unit tests
test('hash/verify roundtrip and format', async () => {
  const h = await _test.hashSecret('secret-123', 1000);
  assert.match(h, /^pbkdf2\$1000\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  assert.equal(await _test.verifySecret('secret-123', h), true);
  assert.equal(await _test.verifySecret('wrong', h), false);
  assert.equal(await _test.verifySecret('secret-123', 'garbage'), false);
  // Windows copy/paste whitespace around the stored hash must not break login.
  assert.equal(await _test.verifySecret('secret-123', `  ${h}\r\n`), true);
  // Cloudflare Workers WebCrypto rejects PBKDF2 iterations above 100000.
  assert.ok(_test.PBKDF2_ITERATIONS <= 100000);
});

test('session sign/verify, tamper and wrong secret rejected', async () => {
  const token = await _test.signSession('s1', 'father');
  assert.deepEqual(await _test.verifySession('s1', token), { role: 'father', book: 'father' });
  assert.equal(await _test.verifySession('other', token), null);
  assert.equal(await _test.verifySession('s1', token + 'x'), null);
  assert.equal(await _test.verifySession('s1', ''), null);
});

test('date validation', () => {
  assert.equal(_test.isValidDate('2027-01-01'), true);
  assert.equal(_test.isValidDate('2027-02-30'), false);
  assert.equal(_test.isValidDate('01/01/2027'), false);
});

// ------------------------------------------------------------ API tests
test('login, me, logout; wrong secret 401; unauthenticated 401', async () => {
  const { call, login } = await setup();
  assert.equal((await call('GET', '/api/me')).status, 401);
  assert.equal((await login('admin', 'nope')).status, 401);
  const ok = await login('admin', 'admin-pass-123');
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.data, { role: 'admin', book: null });
  assert.match(ok.cookie, /^esamsara_session=/);
  assert.deepEqual((await call('GET', '/api/me', { cookie: ok.cookie })).data,
    { role: 'admin', book: null });
  const father = await login('father', '4321');
  assert.deepEqual(father.data, { role: 'father', book: 'father' });
  assert.equal((await call('POST', '/api/logout', { cookie: ok.cookie })).status, 200);
});

test('login rate limit: 5 fails then 429 even with correct secret', async () => {
  const { login } = await setup();
  for (let i = 0; i < 5; i++) assert.equal((await login('father', '0000')).status, 401);
  assert.equal((await login('father', '4321')).status, 429);
});

test('admin CRUD, balances, transfer, person settlement, audit, delete/restore', async () => {
  const { call, login } = await setup();
  const { cookie } = await login('admin', 'admin-pass-123');
  const { acc, acc2, inc, exp } = await seedBook(call, cookie);

  const e1 = await call('POST', '/api/entries', {
    cookie, body: { book: 'father', date: '2027-01-05', type: 'income', amount_paise: 20000, account_id: acc.id, category_id: inc.id, narration: 'Pension, Jan' },
  });
  assert.equal(e1.status, 201);
  await call('POST', '/api/entries', {
    cookie, body: { book: 'father', date: '2027-01-06', type: 'expense', amount_paise: 5000, account_id: acc.id, category_id: exp.id },
  });
  await call('POST', '/api/entries', {
    cookie, body: { book: 'father', date: '2027-01-07', type: 'transfer', amount_paise: 10000, account_id: acc.id, to_account_id: acc2.id },
  });

  // validation
  assert.equal((await call('POST', '/api/entries', {
    cookie, body: { book: 'father', date: '2027-01-07', type: 'income', amount_paise: 0, account_id: acc.id, category_id: inc.id },
  })).status, 400);
  assert.equal((await call('POST', '/api/entries', {
    cookie, body: { book: 'father', date: '2027-13-01', type: 'income', amount_paise: 100, account_id: acc.id, category_id: inc.id },
  })).status, 400);
  assert.equal((await call('POST', '/api/entries', {
    cookie, body: { book: 'father', date: '2027-01-07', type: 'transfer', amount_paise: 100, account_id: acc.id, to_account_id: acc.id },
  })).status, 400);
  assert.equal((await call('POST', '/api/entries', { // category kind mismatch
    cookie, body: { book: 'father', date: '2027-01-07', type: 'income', amount_paise: 100, account_id: acc.id, category_id: exp.id },
  })).status, 400);
  assert.equal((await call('POST', '/api/accounts', { // duplicate code
    cookie, body: { book: 'father', code: 'sb001', type: 'savings', name: 'Dup' },
  })).status, 409);

  // person receivable + partial settlement moves account balance
  const person = (await call('POST', '/api/persons', {
    cookie, body: { book: 'father', name: 'Ravi', direction: 'receivable', amount_paise: 30000, date: '2027-01-02' },
  })).data;
  const settle = await call('POST', `/api/persons/${person.id}/settlements`, {
    cookie, body: { date: '2027-01-10', amount_paise: 12000, account_id: acc.id },
  });
  assert.equal(settle.status, 201);
  assert.equal((await call('POST', `/api/persons/${person.id}/settlements`, { // over-settle
    cookie, body: { date: '2027-01-11', amount_paise: 99999, account_id: acc.id },
  })).status, 400);

  let state = (await call('GET', '/api/state?book=father', { cookie })).data;
  const sb = state.accounts.find((a) => a.code === 'SB001');
  const fd = state.accounts.find((a) => a.code === 'FD001');
  assert.equal(sb.balance_paise, 100000 + 20000 - 5000 - 10000 + 12000);
  assert.equal(fd.balance_paise, 500000 + 10000);
  assert.equal(state.persons[0].outstanding_paise, 18000);
  assert.equal(state.persons[0].settlements.length, 1);
  assert.ok(state.audit.length >= 8);
  assert.ok(state.audit.every((a) => a.actor === 'admin'));

  // update + soft delete + restore
  const upd = await call('PUT', `/api/entries/${e1.data.id}`, {
    cookie, body: { amount_paise: 21000 },
  });
  assert.equal(upd.data.amount_paise, 21000);
  assert.equal((await call('DELETE', `/api/entries/${e1.data.id}`, { cookie })).status, 200);
  state = (await call('GET', '/api/state?book=father', { cookie })).data;
  assert.equal(state.entries.some((e) => e.id === e1.data.id), false);
  assert.equal(state.deleted.entries.some((e) => e.id === e1.data.id), true);
  assert.equal((await call('POST', '/api/restore', {
    cookie, body: { entity: 'entries', id: e1.data.id },
  })).status, 200);
  state = (await call('GET', '/api/state?book=father', { cookie })).data;
  assert.equal(state.entries.some((e) => e.id === e1.data.id), true);

  // delete settlement restores outstanding
  await call('DELETE', `/api/settlements/${settle.data.id}`, { cookie });
  state = (await call('GET', '/api/state?book=father', { cookie })).data;
  assert.equal(state.persons[0].outstanding_paise, 30000);
});

test('father: forced book, view-only, no settings/import', async () => {
  const { call, login } = await setup();
  const admin = await login('admin', 'admin-pass-123');
  await seedBook(call, admin.cookie, 'father');
  await seedBook(call, admin.cookie, 'srikanth');
  const father = await login('father', '4321');

  const state = (await call('GET', '/api/state?book=srikanth', { cookie: father.cookie })).data;
  assert.equal(state.book, 'father');
  assert.ok(state.accounts.every((a) => a.book_id === 'father'));
  assert.equal((await call('POST', '/api/entries', {
    cookie: father.cookie, body: { book: 'father', date: '2027-01-01', type: 'income', amount_paise: 100, account_id: 'x', category_id: 'y' },
  })).status, 403);
  assert.equal((await call('POST', '/api/settings/father-pin', {
    cookie: father.cookie, body: { pin: '9999' },
  })).status, 403);
  assert.equal((await call('POST', '/api/import', {
    cookie: father.cookie, body: { book: 'father', kind: 'entries', rows: [{ date: '2027-01-01' }] },
  })).status, 403);
  const report = (await call('GET', '/api/report?book=srikanth&from=2027-01-01&to=2027-01-31',
    { cookie: father.cookie })).data;
  assert.equal(report.book, 'father');
  const csv = await call('GET', '/api/export?book=srikanth&kind=accounts', { cookie: father.cookie });
  assert.match(csv.text, /SB001/);
});

test('report totals and byCategory', async () => {
  const { call, login } = await setup();
  const { cookie } = await login('admin', 'admin-pass-123');
  const { acc, inc, exp } = await seedBook(call, cookie);
  for (const [date, type, amount, cat] of [
    ['2027-01-05', 'income', 20000, inc], ['2027-01-06', 'expense', 5000, exp],
    ['2027-02-01', 'income', 99900, inc],
  ]) await call('POST', '/api/entries', {
    cookie, body: { book: 'father', date, type, amount_paise: amount, account_id: acc.id, category_id: cat.id },
  });
  const r = (await call('GET', '/api/report?book=father&from=2027-01-01&to=2027-01-31', { cookie })).data;
  assert.deepEqual(r.totals, { income_paise: 20000, expense_paise: 5000, transfer_paise: 0, net_paise: 15000 });
  assert.equal(r.byCategory.length, 2);
  assert.equal(r.entries.length, 2);
  assert.equal((await call('GET', '/api/report?book=father&from=2027-02-01&to=2027-01-01', { cookie })).status, 400);
});

test('import with duplicates/errors, export CSV, undo batch', async () => {
  const { call, login } = await setup();
  const { cookie } = await login('admin', 'admin-pass-123');
  await seedBook(call, cookie);
  const rows = [
    { date: '2027-01-05', type: 'income', amount_paise: '20000', account_code: 'SB001', category_name: 'Pension', narration: 'Pension, Jan' },
    { date: '2027-01-05', type: 'income', amount_paise: 20000, account_code: 'SB001', category_name: 'Pension', narration: 'Pension, Jan' }, // duplicate in batch
    { date: 'bad', type: 'income', amount_paise: 100, account_code: 'SB001', category_name: 'Pension' },
    { date: '2027-01-06', type: 'expense', amount_paise: 3000, account_code: 'SB001', category_name: 'NewCat', narration: 'x' }, // auto category
  ];
  const imp = (await call('POST', '/api/import', {
    cookie, body: { book: 'father', kind: 'entries', rows },
  })).data;
  assert.equal(imp.inserted, 2);
  assert.equal(imp.skipped.length, 1);
  assert.equal(imp.errors.length, 1);
  assert.ok(imp.batch_id);

  // re-import same rows: all valid ones now duplicates
  const again = (await call('POST', '/api/import', {
    cookie, body: { book: 'father', kind: 'entries', rows: [rows[0]] },
  })).data;
  assert.equal(again.inserted, 0);
  assert.equal(again.skipped.length, 1);

  const csv = await call('GET', '/api/export?book=father&kind=entries', { cookie });
  assert.match(csv.text, /^date,type,amount_paise,account_code/);
  assert.match(csv.text, /"Pension, Jan"/); // CSV escaping

  const undo = (await call('POST', `/api/import/${imp.batch_id}/undo`, { cookie })).data;
  assert.equal(undo.rows_removed, 3); // 2 entries + auto-created category
  const state = (await call('GET', '/api/state?book=father', { cookie })).data;
  assert.equal(state.entries.length, 0);
  assert.equal(state.categories.some((c) => c.name === 'NewCat'), false);
  assert.equal((await call('POST', `/api/import/${imp.batch_id}/undo`, { cookie })).status, 400);
});

test('father PIN reset by admin overrides env PIN', async () => {
  const { call, login } = await setup();
  const admin = await login('admin', 'admin-pass-123');
  assert.equal((await call('POST', '/api/settings/father-pin', {
    cookie: admin.cookie, body: { pin: '12' },
  })).status, 400);
  assert.equal((await call('POST', '/api/settings/father-pin', {
    cookie: admin.cookie, body: { pin: '9876' },
  })).status, 200);
  assert.equal((await login('father', '4321')).status, 401);
  assert.equal((await login('father', '9876')).status, 200);
});
