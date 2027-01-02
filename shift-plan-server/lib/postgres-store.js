// SchichtKlar Postgres storage adapter (Neon serverless HTTP driver).
// Records keep the core's immutable path/version semantics, but every path is a
// primary key in Postgres: claims are atomic unique inserts, prefix reads are
// indexed SQL queries, and database errors propagate instead of becoming
// empty state.
import { neon } from '@neondatabase/serverless';

const existsError = () => Object.assign(new Error('exists'), { code: 'exists' });
const escapeLike = (s) => String(s).replace(/[\\%_]/g, '\\$&');

export function createPostgresStore({ databaseUrl, sql: injectedSql } = {}) {
  const sql = injectedSql || (databaseUrl ? neon(databaseUrl) : null);
  if (!sql) throw Object.assign(new Error('database_unavailable'), { code: 'database_unavailable', status: 503 });
  let ready = null;

  async function ensureSchema() {
    if (!ready) {
      ready = (async () => {
        await sql.query(`CREATE TABLE IF NOT EXISTS schichtklar_records (
          path text PRIMARY KEY,
          value jsonb NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        )`);
        await sql.query(`CREATE INDEX IF NOT EXISTS schichtklar_records_path_prefix_idx
          ON schichtklar_records (path text_pattern_ops)`);
      })().catch((e) => { ready = null; throw e; });
    }
    return ready;
  }

  async function health() {
    await ensureSchema();
    const rows = await sql.query('SELECT 1 AS ok');
    if (!rows?.[0] || Number(rows[0].ok) !== 1) {
      throw Object.assign(new Error('database_unavailable'), { code: 'database_unavailable', status: 503 });
    }
    return true;
  }

  async function list(prefix) {
    await ensureSchema();
    const rows = await sql.query(
      `SELECT path, value FROM schichtklar_records
       WHERE path LIKE $1 ESCAPE '\\' ORDER BY path`,
      [`${escapeLike(prefix)}%`],
    );
    return rows.map((r) => ({ pathname: r.path, value: r.value }));
  }

  async function read(path) {
    await ensureSchema();
    const rows = await sql.query('SELECT value FROM schichtklar_records WHERE path = $1', [path]);
    return rows.length ? rows[0].value : null;
  }

  async function write(path, value, { overwrite = false } = {}) {
    await ensureSchema();
    const json = JSON.stringify(value);
    if (overwrite) {
      await sql.query(
        `INSERT INTO schichtklar_records (path, value) VALUES ($1, $2::jsonb)
         ON CONFLICT (path) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
        [path, json],
      );
      return { pathname: path };
    }
    const rows = await sql.query(
      `INSERT INTO schichtklar_records (path, value) VALUES ($1, $2::jsonb)
       ON CONFLICT (path) DO NOTHING RETURNING path`,
      [path, json],
    );
    if (!rows.length) throw existsError();
    return { pathname: path };
  }

  // Atomically claim a record version and write it in one Postgres transaction.
  // If either insert conflicts, the whole transaction rolls back.
  async function writeVersionAtomic(claimPath, claimValue, path, value) {
    await ensureSchema();
    const insert = (p, v) => sql.query(
      `INSERT INTO schichtklar_records (path, value) VALUES ($1, $2::jsonb) RETURNING path`,
      [p, JSON.stringify(v)],
    );
    try {
      if (typeof sql.transaction === 'function') {
        const claimJson = JSON.stringify(claimValue);
        const valueJson = JSON.stringify(value);
        await sql.transaction([
          sql`INSERT INTO schichtklar_records (path, value) VALUES (${claimPath}, ${claimJson}::jsonb) RETURNING path`,
          sql`INSERT INTO schichtklar_records (path, value) VALUES (${path}, ${valueJson}::jsonb) RETURNING path`,
        ]);
      } else {
        // Test doubles / non-Neon clients: sequential unique inserts still keep
        // claim semantics; production uses sql.transaction above.
        await insert(claimPath, claimValue);
        await insert(path, value);
      }
    } catch (e) {
      if (e?.code === '23505' || /duplicate key|unique constraint/i.test(String(e?.message || e))) throw existsError();
      throw e;
    }
    return { pathname: path };
  }

  return { list, read, write, writeVersionAtomic, health, ensureSchema };
}
