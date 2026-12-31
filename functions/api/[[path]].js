// e-Samsara API — single Cloudflare Pages Functions router for /api/*
// Auth: PBKDF2 password/PIN hashes in env secrets; HMAC-signed session cookie.
// Father role: read-only, forced to book 'father' (enforced here, server-side).
// Amounts are integer paise. Dates are YYYY-MM-DD. Deletes are soft.

const BOOKS = ['father', 'srikanth'];
const COOKIE = 'esamsara_session';
const SESSION_SECONDS = 12 * 60 * 60;
// Cloudflare Workers WebCrypto rejects PBKDF2 iterations above 100000.
const PBKDF2_ITERATIONS = 100000;
const RATE_LIMIT_FAILS = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

// ---------------------------------------------------------------- utilities
const nowISO = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extraHeaders },
  });
}
const err = (status, message) => json({ error: message }, status);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (m) => { throw new HttpError(400, m); };

const b64encode = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const b64decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64urlEncode = (bytes) => b64encode(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function b64urlDecode(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return b64decode(s);
}
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// ------------------------------------------------------- password hashing
// Stored format: pbkdf2$<iterations>$<saltB64>$<hashB64>  (SHA-256, 32 bytes)
async function hashSecret(secret, iterations = PBKDF2_ITERATIONS) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return `pbkdf2$${iterations}$${b64encode(salt)}$${b64encode(bits)}`;
}

async function verifySecret(secret, stored) {
  if (typeof secret !== 'string' || typeof stored !== 'string') return false;
  const parts = stored.trim().split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > 100000) return false;
  let salt, expected;
  try { salt = b64decode(parts[2]); expected = b64decode(parts[3]); } catch { return false; }
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, expected.length * 8);
  return timingSafeEqual(new Uint8Array(bits), expected);
}

// ------------------------------------------------------------- sessions
async function hmac(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message)));
}

async function signSession(sessionSecret, role) {
  const iat = Math.floor(Date.now() / 1000);
  const payload = { role, book: role === 'father' ? 'father' : null, iat, exp: iat + SESSION_SECONDS };
  const body = b64urlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = b64urlEncode(await hmac(sessionSecret, body));
  return `${body}.${sig}`;
}

async function verifySession(sessionSecret, token) {
  if (!token || typeof token !== 'string') return null;
  const dot = token.lastIndexOf('.');
  if (dot < 1) return null;
  const body = token.slice(0, dot);
  let givenSig;
  try { givenSig = b64urlDecode(token.slice(dot + 1)); } catch { return null; }
  const expectedSig = await hmac(sessionSecret, body);
  if (!timingSafeEqual(givenSig, expectedSig)) return null;
  let payload;
  try { payload = JSON.parse(new TextDecoder().decode(b64urlDecode(body))); } catch { return null; }
  if (!['admin', 'father'].includes(payload.role)) return null;
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
  return { role: payload.role, book: payload.role === 'father' ? 'father' : null };
}

function parseCookies(request) {
  const out = {};
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
const sessionCookie = (token) =>
  `${COOKIE}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_SECONDS}`;
const clearCookie = `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;

// ------------------------------------------------------------------- DB
// All SQL is kept to simple shapes: SELECT * ... WHERE col = ? [AND ...],
// INSERT with placeholders, UPDATE ... WHERE ..., DELETE ... WHERE ...
const all = async (db, sql, ...binds) => (await db.prepare(sql).bind(...binds).all()).results;
const first = async (db, sql, ...binds) => db.prepare(sql).bind(...binds).first();
const run = async (db, sql, ...binds) => db.prepare(sql).bind(...binds).run();

async function insertRow(db, table, row) {
  const cols = Object.keys(row);
  await run(db,
    `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
    ...cols.map((c) => row[c]));
  return row;
}

async function audit(db, actor, action, entity, entityId, bookId, before, after) {
  await insertRow(db, 'audit_log', {
    id: uuid(), book_id: bookId ?? null, actor, action, entity,
    entity_id: entityId ?? null,
    before_json: before == null ? null : JSON.stringify(before),
    after_json: after == null ? null : JSON.stringify(after),
    created_at: nowISO(),
  });
}

// ------------------------------------------------------------- validation
function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// Field spec: {type, required, values, min, max, maxLen, pattern, default}
const F = {
  accounts: {
    code: { type: 'string', required: true, maxLen: 20 },
    type: { type: 'enum', required: true, values: ['savings', 'fd', 'lic', 'postoffice', 'rd'] },
    name: { type: 'string', required: true, maxLen: 120 },
    institution: { type: 'string', maxLen: 120 },
    branch: { type: 'string', maxLen: 120 },
    last4: { type: 'last4' },
    nominee: { type: 'string', maxLen: 120 },
    opening_balance_paise: { type: 'int', min: 0, default: 0 },
    start_date: { type: 'date' },
    maturity_date: { type: 'date' },
    interest_rate: { type: 'number', min: 0, max: 100 },
    interest_payout: { type: 'enum', values: ['monthly', 'quarterly', 'yearly', 'maturity'] },
    maturity_amount_paise: { type: 'int', min: 0 },
    auto_renew: { type: 'bool', default: 0 },
    premium_amount_paise: { type: 'int', min: 0 },
    premium_due_date: { type: 'date' },
    premium_frequency: { type: 'enum', values: ['monthly', 'quarterly', 'half_yearly', 'yearly'] },
    sum_assured_paise: { type: 'int', min: 0 },
    rd_monthly_paise: { type: 'int', min: 0 },
    rd_due_day: { type: 'int', min: 1, max: 31 },
    notes: { type: 'string', maxLen: 1000 },
  },
  categories: {
    kind: { type: 'enum', required: true, values: ['income', 'expense'] },
    name: { type: 'string', required: true, maxLen: 120 },
    hidden: { type: 'bool', default: 0 },
  },
  entries: {
    date: { type: 'date', required: true },
    type: { type: 'enum', required: true, values: ['income', 'expense', 'transfer'] },
    amount_paise: { type: 'int', required: true, min: 1 },
    account_id: { type: 'string', required: true, maxLen: 64 },
    to_account_id: { type: 'string', maxLen: 64 },
    category_id: { type: 'string', maxLen: 64 },
    narration: { type: 'string', maxLen: 1000 },
  },
  persons: {
    name: { type: 'string', required: true, maxLen: 120 },
    phone: { type: 'string', maxLen: 30 },
    direction: { type: 'enum', required: true, values: ['receivable', 'payable'] },
    amount_paise: { type: 'int', required: true, min: 1 },
    date: { type: 'date', required: true },
    due_date: { type: 'date' },
    reason: { type: 'string', maxLen: 1000 },
  },
  settlements: {
    date: { type: 'date', required: true },
    amount_paise: { type: 'int', required: true, min: 1 },
    account_id: { type: 'string', required: true, maxLen: 64 },
    narration: { type: 'string', maxLen: 1000 },
  },
};
const ENTITIES = Object.keys(F);

function coerceField(name, spec, value) {
  if (value === undefined || value === null || value === '') {
    if (spec.required) bad(`${name} is required`);
    return spec.default !== undefined ? spec.default : null;
  }
  switch (spec.type) {
    case 'string': {
      const s = String(value).trim();
      if (spec.required && !s) bad(`${name} is required`);
      if (spec.maxLen && s.length > spec.maxLen) bad(`${name} is too long`);
      return s || null;
    }
    case 'enum':
      if (!spec.values.includes(value)) bad(`${name} must be one of: ${spec.values.join(', ')}`);
      return value;
    case 'int': {
      const n = typeof value === 'string' ? Number(value.trim()) : value;
      if (!Number.isInteger(n)) bad(`${name} must be a whole number (paise)`);
      if (spec.min !== undefined && n < spec.min) bad(`${name} must be at least ${spec.min}`);
      if (spec.max !== undefined && n > spec.max) bad(`${name} must be at most ${spec.max}`);
      return n;
    }
    case 'number': {
      const n = typeof value === 'string' ? Number(value.trim()) : value;
      if (typeof n !== 'number' || !Number.isFinite(n)) bad(`${name} must be a number`);
      if (spec.min !== undefined && n < spec.min) bad(`${name} must be at least ${spec.min}`);
      if (spec.max !== undefined && n > spec.max) bad(`${name} must be at most ${spec.max}`);
      return n;
    }
    case 'bool':
      if ([true, 1, '1', 'true', 'yes'].includes(value)) return 1;
      if ([false, 0, '0', 'false', 'no'].includes(value)) return 0;
      bad(`${name} must be true or false`);
      break;
    case 'date':
      if (!isValidDate(value)) bad(`${name} must be a valid YYYY-MM-DD date`);
      return value;
    case 'last4': {
      const s = String(value).trim().padStart(4, '0');
      if (!/^\d{4}$/.test(s)) bad(`${name} must be exactly the last 4 digits`);
      return s;
    }
    default: bad(`unknown field ${name}`);
  }
}

// Validate + whitelist fields for an entity. `base` = existing row on update.
function sanitize(entity, input, base = null) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) bad('body must be an object');
  const out = {};
  for (const [name, spec] of Object.entries(F[entity])) {
    const value = name in input ? input[name] : (base ? base[name] : undefined);
    out[name] = coerceField(name, spec, value);
  }
  return out;
}

function resolveBook(session, requested) {
  if (session.role === 'father') return 'father'; // forced, whatever was asked
  const book = requested || 'father';
  if (!BOOKS.includes(book)) bad(`book must be one of: ${BOOKS.join(', ')}`);
  return book;
}

// ------------------------------------------------------------ domain logic
async function bookRows(db, table, book, includeDeleted = false) {
  const rows = await all(db, `SELECT * FROM ${table} WHERE book_id = ?`, book);
  return includeDeleted ? rows : rows.filter((r) => !r.deleted_at);
}
const byDateDesc = (a, b) =>
  (b.date || '').localeCompare(a.date || '') || (b.created_at || '').localeCompare(a.created_at || '');

function computeBalances(accounts, entries, persons, settlements) {
  const balance = new Map(accounts.map((a) => [a.id, a.opening_balance_paise || 0]));
  for (const e of entries) {
    if (e.type === 'income') balance.set(e.account_id, (balance.get(e.account_id) ?? 0) + e.amount_paise);
    else if (e.type === 'expense') balance.set(e.account_id, (balance.get(e.account_id) ?? 0) - e.amount_paise);
    else if (e.type === 'transfer') {
      balance.set(e.account_id, (balance.get(e.account_id) ?? 0) - e.amount_paise);
      if (e.to_account_id) balance.set(e.to_account_id, (balance.get(e.to_account_id) ?? 0) + e.amount_paise);
    }
  }
  const direction = new Map(persons.map((p) => [p.id, p.direction]));
  for (const s of settlements) {
    // Receivable settled = money received (+). Payable settled = money paid (-).
    const sign = direction.get(s.person_id) === 'payable' ? -1 : 1;
    balance.set(s.account_id, (balance.get(s.account_id) ?? 0) + sign * s.amount_paise);
  }
  return balance;
}

async function loadBook(db, book) {
  const [accounts, categories, entries, persons, settlements] = await Promise.all([
    bookRows(db, 'accounts', book), bookRows(db, 'categories', book),
    bookRows(db, 'entries', book), bookRows(db, 'persons', book),
    bookRows(db, 'settlements', book),
  ]);
  const balances = computeBalances(accounts, entries, persons, settlements);
  const settledByPerson = new Map();
  for (const s of settlements) {
    if (!settledByPerson.has(s.person_id)) settledByPerson.set(s.person_id, []);
    settledByPerson.get(s.person_id).push(s);
  }
  return {
    accounts: accounts
      .map((a) => ({ ...a, balance_paise: balances.get(a.id) ?? a.opening_balance_paise ?? 0 }))
      .sort((a, b) => a.code.localeCompare(b.code)),
    categories: categories.sort((a, b) =>
      a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)),
    entries: entries.sort(byDateDesc),
    persons: persons.map((p) => {
      const own = (settledByPerson.get(p.id) || []).sort(byDateDesc);
      const settled = own.reduce((sum, s) => sum + s.amount_paise, 0);
      return { ...p, settlements: own, settled_paise: settled, outstanding_paise: p.amount_paise - settled };
    }).sort(byDateDesc),
    settlements,
  };
}

async function requireRef(db, table, id, book, label) {
  const row = await first(db, `SELECT * FROM ${table} WHERE id = ?`, id);
  if (!row || row.deleted_at || row.book_id !== book) bad(`${label} not found in this book`);
  return row;
}

// Cross-field + reference checks that sanitize() cannot do alone.
async function validateRefs(db, entity, data, book, selfId = null) {
  if (entity === 'accounts') {
    const others = (await bookRows(db, 'accounts', book))
      .filter((a) => a.id !== selfId);
    if (others.some((a) => a.code.toLowerCase() === data.code.toLowerCase()))
      throw new HttpError(409, `account code ${data.code} already exists in this book`);
  }
  if (entity === 'categories') {
    const others = (await bookRows(db, 'categories', book)).filter((c) => c.id !== selfId);
    if (others.some((c) => c.kind === data.kind && c.name.toLowerCase() === data.name.toLowerCase()))
      throw new HttpError(409, `category ${data.name} already exists`);
  }
  if (entity === 'entries') {
    await requireRef(db, 'accounts', data.account_id, book, 'account');
    if (data.type === 'transfer') {
      if (!data.to_account_id) bad('to_account_id is required for a transfer');
      if (data.to_account_id === data.account_id) bad('transfer needs two different accounts');
      await requireRef(db, 'accounts', data.to_account_id, book, 'to account');
      data.category_id = null;
    } else {
      data.to_account_id = null;
      if (!data.category_id) bad('category_id is required for income/expense');
      const cat = await requireRef(db, 'categories', data.category_id, book, 'category');
      if (cat.kind !== data.type) bad(`category kind must match entry type (${data.type})`);
    }
  }
  if (entity === 'settlements') {
    await requireRef(db, 'accounts', data.account_id, book, 'account');
  }
}

async function createEntity(db, actor, entity, book, input, batchId = null) {
  const data = sanitize(entity, input);
  await validateRefs(db, entity, data, book);
  const ts = nowISO();
  const row = { id: uuid(), book_id: book, ...data, batch_id: batchId, deleted_at: null, created_at: ts, updated_at: ts };
  await insertRow(db, entity, row);
  await audit(db, actor, 'create', entity, row.id, book, null, row);
  return row;
}

async function getEntity(db, entity, id) {
  const row = await first(db, `SELECT * FROM ${entity} WHERE id = ?`, id);
  if (!row) throw new HttpError(404, `${entity.slice(0, -1)} not found`);
  return row;
}

async function updateEntity(db, actor, entity, id, input) {
  const before = await getEntity(db, entity, id);
  if (before.deleted_at) throw new HttpError(400, 'cannot edit a deleted record; restore it first');
  if (input.book !== undefined || input.book_id !== undefined) {
    const wanted = input.book ?? input.book_id;
    if (wanted !== before.book_id) bad('book cannot be changed');
  }
  const data = sanitize(entity, input, before);
  await validateRefs(db, entity, data, before.book_id, id);
  const after = { ...before, ...data, updated_at: nowISO() };
  const cols = [...Object.keys(F[entity]), 'updated_at'];
  await run(db,
    `UPDATE ${entity} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
    ...cols.map((c) => after[c]), id);
  await audit(db, actor, 'update', entity, id, before.book_id, before, after);
  return after;
}

async function softDelete(db, actor, entity, id) {
  const before = await getEntity(db, entity, id);
  if (before.deleted_at) throw new HttpError(400, 'already deleted');
  const ts = nowISO();
  await run(db, `UPDATE ${entity} SET deleted_at = ?, updated_at = ? WHERE id = ?`, ts, ts, id);
  const after = { ...before, deleted_at: ts, updated_at: ts };
  await audit(db, actor, 'delete', entity, id, before.book_id, before, after);
  return after;
}

async function restoreEntity(db, actor, entity, id) {
  const before = await getEntity(db, entity, id);
  if (!before.deleted_at) throw new HttpError(400, 'record is not deleted');
  const ts = nowISO();
  await run(db, `UPDATE ${entity} SET deleted_at = NULL, updated_at = ? WHERE id = ?`, ts, id);
  const after = { ...before, deleted_at: null, updated_at: ts };
  await audit(db, actor, 'restore', entity, id, before.book_id, before, after);
  return after;
}

// --------------------------------------------------------------------- CSV
function csvEscape(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function toCSV(rows, columns) {
  const lines = [columns.join(',')];
  for (const r of rows) lines.push(columns.map((c) => csvEscape(r[c])).join(','));
  return lines.join('\r\n') + '\r\n';
}

async function exportCSV(db, book, kind) {
  const data = await loadBook(db, book);
  const accountCode = new Map(data.accounts.map((a) => [a.id, a.code]));
  const categoryName = new Map(data.categories.map((c) => [c.id, c.name]));
  const personName = new Map(data.persons.map((p) => [p.id, p.name]));
  const cols = {
    accounts: ['code', 'type', 'name', 'institution', 'branch', 'last4', 'nominee',
      'opening_balance_paise', 'balance_paise', 'start_date', 'maturity_date', 'interest_rate',
      'interest_payout', 'maturity_amount_paise', 'auto_renew', 'premium_amount_paise',
      'premium_due_date', 'premium_frequency', 'sum_assured_paise', 'rd_monthly_paise',
      'rd_due_day', 'notes'],
    categories: ['kind', 'name', 'hidden'],
    entries: ['date', 'type', 'amount_paise', 'account_code', 'to_account_code',
      'category_name', 'narration'],
    persons: ['name', 'phone', 'direction', 'amount_paise', 'outstanding_paise',
      'date', 'due_date', 'reason'],
    settlements: ['person_name', 'date', 'amount_paise', 'account_code', 'narration'],
  };
  if (!cols[kind]) bad('kind must be one of: accounts, categories, entries, persons, settlements');
  let rows = data[kind];
  if (kind === 'entries') rows = rows.map((e) => ({
    ...e, account_code: accountCode.get(e.account_id) || '',
    to_account_code: e.to_account_id ? accountCode.get(e.to_account_id) || '' : '',
    category_name: e.category_id ? categoryName.get(e.category_id) || '' : '',
  }));
  if (kind === 'settlements') rows = rows.map((s) => ({
    ...s, person_name: personName.get(s.person_id) || '',
    account_code: accountCode.get(s.account_id) || '',
  }));
  return toCSV(rows, cols[kind]);
}

// ------------------------------------------------------------------ import
const IMPORT_KINDS = ['accounts', 'categories', 'entries', 'persons'];

function duplicateKey(kind, d) {
  const norm = (s) => String(s ?? '').trim().toLowerCase();
  if (kind === 'accounts') return norm(d.code);
  if (kind === 'categories') return `${d.kind}|${norm(d.name)}`;
  if (kind === 'entries')
    return [d.date, d.type, d.amount_paise, d.account_id, norm(d.narration)].join('|');
  if (kind === 'persons') return [norm(d.name), d.direction, d.amount_paise, d.date].join('|');
  return '';
}

async function importRows(db, actor, book, kind, rows) {
  if (!IMPORT_KINDS.includes(kind)) bad(`kind must be one of: ${IMPORT_KINDS.join(', ')}`);
  if (!Array.isArray(rows) || rows.length === 0) bad('rows must be a non-empty array');
  if (rows.length > 1000) bad('at most 1000 rows per import');

  const accounts = await bookRows(db, 'accounts', book);
  const categories = await bookRows(db, 'categories', book);
  const accountByCode = new Map(accounts.map((a) => [a.code.toLowerCase(), a]));
  const categoryByKindName = new Map(
    categories.map((c) => [`${c.kind}|${c.name.toLowerCase()}`, c]));

  const existing = await bookRows(db, kind, book);
  const seen = new Set(existing.map((r) => duplicateKey(kind, r)));

  const batchId = uuid();
  const inserted = [], skipped = [], errors = [];
  let batchCreated = false;
  const ensureBatch = async () => {
    if (batchCreated) return;
    await insertRow(db, 'import_batches', {
      id: batchId, book_id: book, kind, created_at: nowISO(), undone_at: null, row_count: 0,
    });
    batchCreated = true;
  };

  for (let i = 0; i < rows.length; i++) {
    try {
      const input = { ...(rows[i] || {}) };
      // Friendly CSV references for entries: account_code / category_name.
      if (kind === 'entries') {
        if (!input.account_id && input.account_code) {
          const acc = accountByCode.get(String(input.account_code).trim().toLowerCase());
          if (!acc) bad(`unknown account_code ${input.account_code}`);
          input.account_id = acc.id;
        }
        if (!input.to_account_id && input.to_account_code) {
          const acc = accountByCode.get(String(input.to_account_code).trim().toLowerCase());
          if (!acc) bad(`unknown to_account_code ${input.to_account_code}`);
          input.to_account_id = acc.id;
        }
        if (!input.category_id && input.category_name && input.type !== 'transfer') {
          const key = `${input.type}|${String(input.category_name).trim().toLowerCase()}`;
          let cat = categoryByKindName.get(key);
          if (!cat) { // auto-create, tagged with this batch so undo removes it too
            await ensureBatch();
            cat = await createEntity(db, actor, 'categories', book,
              { kind: input.type, name: String(input.category_name).trim() }, batchId);
            categoryByKindName.set(key, cat);
          }
          input.category_id = cat.id;
        }
      }
      const data = sanitize(kind, input);
      const key = duplicateKey(kind, data);
      if (seen.has(key)) { skipped.push({ index: i, reason: 'duplicate' }); continue; }
      await ensureBatch();
      const row = await createEntity(db, actor, kind, book, input, batchId);
      seen.add(key);
      inserted.push(row.id);
    } catch (e) {
      if (e instanceof HttpError && e.status === 409) skipped.push({ index: i, reason: e.message });
      else errors.push({ index: i, error: e.message || 'invalid row' });
    }
  }

  if (batchCreated) {
    await run(db, 'UPDATE import_batches SET row_count = ? WHERE id = ?', inserted.length, batchId);
    await audit(db, actor, 'import', 'import_batches', batchId, book, null,
      { kind, inserted: inserted.length, skipped: skipped.length, errors: errors.length });
  }
  return {
    batch_id: batchCreated ? batchId : null, book, kind,
    inserted: inserted.length, inserted_ids: inserted, skipped, errors,
  };
}

async function undoImport(db, actor, batchId) {
  const batch = await first(db, 'SELECT * FROM import_batches WHERE id = ?', batchId);
  if (!batch) throw new HttpError(404, 'import batch not found');
  if (batch.undone_at) throw new HttpError(400, 'import already undone');
  let removed = 0;
  for (const entity of [...IMPORT_KINDS, 'settlements']) {
    const rows = (await all(db, `SELECT * FROM ${entity} WHERE batch_id = ?`, batchId))
      .filter((r) => !r.deleted_at);
    for (const row of rows) { await softDelete(db, actor, entity, row.id); removed++; }
  }
  const ts = nowISO();
  await run(db, 'UPDATE import_batches SET undone_at = ? WHERE id = ?', ts, batchId);
  await audit(db, actor, 'import_undo', 'import_batches', batchId, batch.book_id,
    batch, { ...batch, undone_at: ts, rows_removed: removed });
  return { batch_id: batchId, undone_at: ts, rows_removed: removed };
}

// -------------------------------------------------------------------- auth
async function sha256Hex(s) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function handleLogin(db, env, request, body) {
  const role = body.role;
  if (!['admin', 'father'].includes(role)) bad("role must be 'admin' or 'father'");
  if (typeof body.secret !== 'string' || !body.secret) bad('secret is required');

  const ip = request.headers.get('cf-connecting-ip')
    || (request.headers.get('x-forwarded-for') || '').split(',')[0].trim()
    || 'unknown';
  const ipHash = await sha256Hex(ip);
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  const attempts = await all(db,
    'SELECT * FROM login_attempts WHERE role = ? AND ip_hash = ?', role, ipHash);
  const recentFails = attempts.filter((a) => !a.success && a.created_at >= windowStart).length;
  if (recentFails >= RATE_LIMIT_FAILS)
    return err(429, 'too many failed attempts; try again in 15 minutes');

  let storedHash = null;
  if (role === 'admin') {
    storedHash = env.ADMIN_PASSWORD_HASH;
  } else {
    const setting = await first(db, 'SELECT * FROM settings WHERE key = ?', 'father_pin_hash');
    storedHash = (setting && setting.value) || env.FATHER_PIN_HASH;
  }
  if (!storedHash) return err(500, 'login is not configured (missing secret hash)');

  const ok = await verifySecret(body.secret, storedHash);
  await insertRow(db, 'login_attempts', {
    id: uuid(), role, ip_hash: ipHash, success: ok ? 1 : 0, created_at: nowISO(),
  });
  if (!ok) return err(401, 'incorrect password/PIN');

  await run(db,
    'DELETE FROM login_attempts WHERE role = ? AND ip_hash = ? AND success = 0', role, ipHash);
  const token = await signSession(env.SESSION_SECRET.trim(), role);
  return json(
    { role, book: role === 'father' ? 'father' : null },
    200, { 'set-cookie': sessionCookie(token) });
}

// ------------------------------------------------------------------ router
async function readBody(request) {
  const text = await request.text();
  if (!text) return {};
  try { return JSON.parse(text); } catch { bad('body must be valid JSON'); }
}

async function route(context) {
  const { request, env } = context;
  const db = env.DB;
  if (!db) return err(500, 'D1 binding DB is not configured');
  if (!env.SESSION_SECRET) return err(500, 'SESSION_SECRET is not configured');

  const url = new URL(request.url);
  const seg = url.pathname.split('/').filter(Boolean); // ['api', ...]
  if (seg[0] !== 'api') return err(404, 'not found');
  const parts = seg.slice(1);
  const method = request.method.toUpperCase();

  // Public endpoints
  if (parts.length === 1 && parts[0] === 'login') {
    if (method !== 'POST') return err(405, 'method not allowed');
    return handleLogin(db, env, request, await readBody(request));
  }
  if (parts.length === 1 && parts[0] === 'logout') {
    if (method !== 'POST') return err(405, 'method not allowed');
    return json({ ok: true }, 200, { 'set-cookie': clearCookie });
  }

  const session = await verifySession(env.SESSION_SECRET.trim(), parseCookies(request)[COOKIE]);
  if (!session) return err(401, 'login required');
  const actor = session.role;

  // Father: read-only. Everything except GET (and logout above) is refused.
  if (session.role === 'father' && method !== 'GET')
    return err(403, 'father account is view-only');

  if (parts.length === 1 && parts[0] === 'me' && method === 'GET')
    return json({ role: session.role, book: session.book });

  if (parts.length === 1 && parts[0] === 'state' && method === 'GET') {
    const book = resolveBook(session, url.searchParams.get('book'));
    const data = await loadBook(db, book);
    const auditRows = (await all(db,
      'SELECT * FROM audit_log WHERE book_id = ? ORDER BY created_at DESC LIMIT 200', book))
      .map((a) => ({
        ...a,
        before: a.before_json ? safeParse(a.before_json) : null,
        after: a.after_json ? safeParse(a.after_json) : null,
      }));
    const batches = await all(db,
      'SELECT * FROM import_batches WHERE book_id = ? ORDER BY created_at DESC LIMIT 100', book);
    const deleted = {};
    for (const entity of ENTITIES)
      deleted[entity] = (await bookRows(db, entity, book, true)).filter((r) => r.deleted_at);
    return json({
      book, accounts: data.accounts, categories: data.categories,
      entries: data.entries, persons: data.persons,
      audit: auditRows, batches, deleted,
    });
  }

  if (parts.length === 1 && parts[0] === 'report' && method === 'GET') {
    const book = resolveBook(session, url.searchParams.get('book'));
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    if (!isValidDate(from) || !isValidDate(to)) bad('from and to must be YYYY-MM-DD dates');
    if (from > to) bad('from must be on or before to');
    const data = await loadBook(db, book);
    const entries = data.entries.filter((e) => e.date >= from && e.date <= to);
    const catName = new Map(data.categories.map((c) => [c.id, c.name]));
    const totals = { income_paise: 0, expense_paise: 0, transfer_paise: 0, net_paise: 0 };
    const byCat = new Map();
    for (const e of entries) {
      if (e.type === 'income') totals.income_paise += e.amount_paise;
      else if (e.type === 'expense') totals.expense_paise += e.amount_paise;
      else totals.transfer_paise += e.amount_paise;
      if (e.category_id) {
        const cur = byCat.get(e.category_id) || {
          category_id: e.category_id, name: catName.get(e.category_id) || '(deleted)',
          kind: e.type, total_paise: 0, count: 0,
        };
        cur.total_paise += e.amount_paise; cur.count++;
        byCat.set(e.category_id, cur);
      }
    }
    totals.net_paise = totals.income_paise - totals.expense_paise;
    return json({
      book, from, to, totals, entries,
      byCategory: [...byCat.values()].sort((a, b) => b.total_paise - a.total_paise),
    });
  }

  if (parts.length === 1 && parts[0] === 'export' && method === 'GET') {
    const book = resolveBook(session, url.searchParams.get('book'));
    const kind = url.searchParams.get('kind') || 'entries';
    const csv = await exportCSV(db, book, kind);
    return new Response(csv, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="e-samsara-${book}-${kind}.csv"`,
        'cache-control': 'no-store',
      },
    });
  }

  // Admin-only from here (father non-GET already refused; settings is POST).
  if (parts.length === 2 && parts[0] === 'settings' && parts[1] === 'father-pin') {
    if (method !== 'POST') return err(405, 'method not allowed');
    if (session.role !== 'admin') return err(403, 'admin only');
    const body = await readBody(request);
    if (typeof body.pin !== 'string' || !/^\d{4}$/.test(body.pin))
      bad('pin must be exactly 4 digits');
    const hash = await hashSecret(body.pin);
    await run(db,
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      'father_pin_hash', hash);
    // Never write the PIN or its hash into the audit log.
    await audit(db, actor, 'father_pin_reset', 'settings', 'father_pin_hash', 'father',
      null, { father_pin: 'reset' });
    return json({ ok: true });
  }

  if (parts.length === 1 && parts[0] === 'restore') {
    if (method !== 'POST') return err(405, 'method not allowed');
    const body = await readBody(request);
    if (!ENTITIES.includes(body.entity)) bad(`entity must be one of: ${ENTITIES.join(', ')}`);
    if (!body.id) bad('id is required');
    return json(await restoreEntity(db, actor, body.entity, body.id));
  }

  if (parts.length === 1 && parts[0] === 'import') {
    if (method !== 'POST') return err(405, 'method not allowed');
    const body = await readBody(request);
    const book = resolveBook(session, body.book || body.book_id);
    return json(await importRows(db, actor, book, body.kind, body.rows));
  }
  if (parts.length === 3 && parts[0] === 'import' && parts[2] === 'undo') {
    if (method !== 'POST') return err(405, 'method not allowed');
    return json(await undoImport(db, actor, decodeURIComponent(parts[1])));
  }

  // Settlements: create under a person, delete by id.
  if (parts.length === 3 && parts[0] === 'persons' && parts[2] === 'settlements') {
    if (method !== 'POST') return err(405, 'method not allowed');
    const person = await getEntity(db, 'persons', decodeURIComponent(parts[1]));
    if (person.deleted_at) bad('person is deleted');
    const body = await readBody(request);
    const data = sanitize('settlements', body);
    await validateRefs(db, 'settlements', data, person.book_id);
    const existing = (await all(db,
      'SELECT * FROM settlements WHERE person_id = ?', person.id)).filter((s) => !s.deleted_at);
    const settled = existing.reduce((sum, s) => sum + s.amount_paise, 0);
    if (data.amount_paise > person.amount_paise - settled)
      bad('settlement is more than the outstanding amount');
    const ts = nowISO();
    const row = {
      id: uuid(), person_id: person.id, book_id: person.book_id, ...data,
      batch_id: null, deleted_at: null, created_at: ts, updated_at: ts,
    };
    await insertRow(db, 'settlements', row);
    await audit(db, actor, 'create', 'settlements', row.id, person.book_id, null, row);
    return json(row, 201);
  }
  if (parts.length === 2 && parts[0] === 'settlements') {
    if (method !== 'DELETE') return err(405, 'method not allowed');
    return json(await softDelete(db, actor, 'settlements', decodeURIComponent(parts[1])));
  }

  // Generic CRUD for accounts / categories / entries / persons
  if (parts.length >= 1 && parts.length <= 2 && IMPORT_KINDS.includes(parts[0])) {
    const entity = parts[0];
    if (parts.length === 1) {
      if (method === 'GET') {
        const book = resolveBook(session, url.searchParams.get('book'));
        const data = await loadBook(db, book);
        return json({ book, [entity]: data[entity] });
      }
      if (method === 'POST') {
        const body = await readBody(request);
        const book = resolveBook(session, body.book || body.book_id);
        return json(await createEntity(db, actor, entity, book, body), 201);
      }
      return err(405, 'method not allowed');
    }
    const id = decodeURIComponent(parts[1]);
    if (method === 'PUT' || method === 'PATCH')
      return json(await updateEntity(db, actor, entity, id, await readBody(request)));
    if (method === 'DELETE')
      return json(await softDelete(db, actor, entity, id));
    if (method === 'GET') {
      const row = await getEntity(db, entity, id);
      if (session.role === 'father' && row.book_id !== 'father')
        return err(403, 'father account can only view his own book');
      return json(row);
    }
    return err(405, 'method not allowed');
  }

  return err(404, 'not found');
}

function safeParse(s) { try { return JSON.parse(s); } catch { return null; } }

export async function onRequest(context) {
  try {
    return await route(context);
  } catch (e) {
    if (e instanceof HttpError) return err(e.status, e.message);
    console.error(e);
    return err(500, 'internal error');
  }
}

// Exported for unit tests and tools/hash-secret.mjs (not used by Pages).
export const _test = {
  hashSecret, verifySecret, signSession, verifySession, parseCookies,
  isValidDate, sanitize, csvEscape, toCSV, computeBalances, duplicateKey,
  PBKDF2_ITERATIONS, SESSION_SECONDS,
};
