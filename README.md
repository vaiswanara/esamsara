
# e-Samsara — backend (Cloudflare Pages + D1)


Household accounts app: two books (`father`, `srikanth`), admin password +
father 4-digit PIN (view-only, his book only). Static frontend goes in
`public/`; the API is one Pages Function: `functions/api/[[path]].js`.
Amounts are integer **paise** everywhere in the API. Dates `YYYY-MM-DD`.

> **Secrets rule: never paste a password, PIN, hash, or `SESSION_SECRET`
> into chat (WhatsApp/Muse/any AI), git, or a screenshot.** Type them only
> into your own terminal prompt or directly into the Cloudflare dashboard.
> If a secret ever passes through chat, treat it as leaked and rotate it.

## Layout...

```
schema.sql                  D1 schema (books seeded: father, srikanth)
functions/api/[[path]].js   single API router (/api/*)
tools/hash-secret.mjs       PBKDF2 hash generator (hidden prompt)
tests/backend.test.mjs      node:test suite with in-memory fake D1
wrangler.toml               Pages + D1 binding config (no secrets in it)
.dev.vars.example           local-dev secret names (placeholders only)
public/                     frontend static files (separate work)
```

## Deploy — guided steps

Do these in order, checking each step before the next. You need a free
Cloudflare account and Node.js on your computer.

### 1. Generate the three secrets (on your own computer)

```bash
cd app
node tools/hash-secret.mjs          # admin password -> hidden prompt, typed twice
node tools/hash-secret.mjs --pin    # father 4-digit PIN -> hidden prompt
node -e "console.log(crypto.randomBytes(32).toString('hex'))"   # SESSION_SECRET
```

Each prints one line. Keep them in your password manager until step 4.
Do **not** pass the password as a command argument (shell history) and do
not paste the outputs into chat.

Cloudflare Workers caps PBKDF2 at 100000 iterations; do not raise it.
Hash format: `pbkdf2$100000$<saltB64>$<hashB64>` (PBKDF2-HMAC-SHA256).

### 2. Create the D1 database

```bash
npx wrangler login                  # opens browser, you approve
npx wrangler d1 create e-samsara
```

Copy the printed `database_id` into `wrangler.toml`, replacing
`REPLACE_WITH_D1_DATABASE_ID`. (The id is not a secret.)

### 3. Create the tables

```bash
npx wrangler d1 execute e-samsara --remote --file=./schema.sql
```

### 4. Create the Pages project and set secrets + binding

Either connect the GitHub repo in the Cloudflare dashboard
(Workers & Pages → Create → Pages → Connect to Git; build output
directory `public`, no build command), or deploy directly:

```bash
npx wrangler pages deploy public --project-name esamsara
```

Then, in the dashboard for the `e-samsara` Pages project:

1. **Settings → Bindings → Add → D1 database**: variable name `DB`,
   database `e-samsara`. (If you deploy with wrangler, the binding in
   `wrangler.toml` is used instead.)
2. **Settings → Variables and Secrets → Add** (choose **Secret** /
   encrypted for each — never plain text):
   - `ADMIN_PASSWORD_HASH` = hash from step 1
   - `FATHER_PIN_HASH` = PIN hash from step 1
   - `SESSION_SECRET` = random hex from step 1

   Or from terminal (each command prompts; paste only into the prompt):
   ```bash
   npx wrangler pages secret put ADMIN_PASSWORD_HASH --project-name esamsara
   npx wrangler pages secret put FATHER_PIN_HASH --project-name esamsara
   npx wrangler pages secret put SESSION_SECRET --project-name esamsara
   ```
3. Redeploy once after adding binding/secrets so they take effect.

### 5. Check

Open the site, log in as admin, add one sample account, log out, log in
with father's PIN and confirm: only father's book, nothing editable.
Then delete the sample. Father's PIN can later be reset by admin inside
the app (`POST /api/settings/father-pin`); the reset PIN is stored hashed
in D1 and overrides `FATHER_PIN_HASH`.

## Local development

```bash
cp .dev.vars.example .dev.vars      # fill with locally generated hashes
npx wrangler d1 execute e-samsara --local --file=./schema.sql
npx wrangler pages dev public       # serves frontend + /api locally
node --test "tests/*.test.mjs"      # backend tests (fake D1, no network)
```

`.dev.vars` is gitignored. Never commit it, and never put real account
data (CSV exports/backups) in git — only sample data.

## API summary (JSON, session cookie)

| Endpoint | Who | Notes |
|---|---|---|
| `POST /api/login` `{role, secret}` | both | → `{role, book}`; admin book `null`, father `'father'`. 5 failed tries / 15 min per role+IP → 429 |
| `POST /api/logout`, `GET /api/me` | both | cookie: HttpOnly, Secure, SameSite=Lax, 12 h |
| `GET /api/state?book=` | both* | accounts (with `balance_paise`), categories, entries, persons (with `outstanding_paise`, `settlements`), audit (latest 200), batches, deleted |
| `POST/PUT/DELETE /api/accounts[/id]` | admin | same pattern: `categories`, `entries`, `persons` |
| `POST /api/persons/:id/settlements` | admin | partial settlement; cannot exceed outstanding |
| `DELETE /api/settlements/:id` | admin | soft delete |
| `POST /api/restore` `{entity, id}` | admin | undo a soft delete |
| `GET /api/report?book&from&to` | both* | totals, `byCategory`, entries in range |
| `POST /api/import` `{book, kind, rows}` | admin | kinds: accounts/categories/entries/persons; duplicates skipped + reported, errors per row, returns `batch_id`. Entries rows may use `account_code`/`to_account_code`/`category_name` (missing category auto-created in the batch) |
| `POST /api/import/:id/undo` | admin | soft-deletes the whole batch |
| `GET /api/export?book&kind` | both* | CSV download; kinds as import + `settlements` |
| `POST /api/settings/father-pin` `{pin}` | admin | 4 digits; stored hashed, overrides env |

\* Father is forced to `book=father` server-side whatever he requests, and
every non-GET request from father is refused (403). Enforcement is in the
API, not just hidden buttons.

Balances: opening balance ± income/expense ± transfers ± settlements
(receivable settled = money in, payable settled = money out). Borrowing /
lending itself is not income/expense. Every mutation writes an
`audit_log` row with before/after JSON; deletes are soft and restorable.

## Backup

Export each kind as CSV monthly (admin) and keep the files somewhere safe
outside git. D1 itself can also be exported:
`npx wrangler d1 export e-samsara --remote --output backup.sql`
(store that file privately — it contains all account details).
