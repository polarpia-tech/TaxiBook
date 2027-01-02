import assert from 'node:assert/strict';
import { createPostgresStore } from '../lib/postgres-store.js';

// Minimal SQL double implementing only the adapter's statements, with unique
// primary-key semantics. It verifies adapter behaviour without a live database.
function fakeSql() {
  const rows = new Map();
  const calls = [];
  const sql = async () => { throw new Error('tagged template not used in fake'); };
  sql.query = async (text, params = []) => {
    calls.push(text);
    if (/CREATE TABLE|CREATE INDEX/.test(text)) return [];
    if (/SELECT 1/.test(text)) return [{ ok: 1 }];
    if (/WHERE path LIKE/.test(text)) {
      const prefix = params[0].replace(/%$/, '').replace(/\\([\\%_])/g, '$1');
      return [...rows.entries()].filter(([p]) => p.startsWith(prefix)).sort()
        .map(([path, value]) => ({ path, value: JSON.parse(JSON.stringify(value)) }));
    }
    if (/WHERE path =/.test(text)) {
      return rows.has(params[0]) ? [{ value: JSON.parse(JSON.stringify(rows.get(params[0]))) }] : [];
    }
    if (/ON CONFLICT \(path\) DO UPDATE/.test(text)) {
      rows.set(params[0], JSON.parse(params[1])); return [];
    }
    if (/ON CONFLICT \(path\) DO NOTHING/.test(text)) {
      if (rows.has(params[0])) return [];
      rows.set(params[0], JSON.parse(params[1])); return [{ path: params[0] }];
    }
    if (/INSERT INTO schichtklar_records/.test(text)) {
      if (rows.has(params[0])) throw Object.assign(new Error('duplicate key value violates unique constraint'), { code: '23505' });
      rows.set(params[0], JSON.parse(params[1])); return [{ path: params[0] }];
    }
    throw new Error('unexpected SQL: ' + text);
  };
  return { sql, rows, calls };
}

const { sql, rows } = fakeSql();
const store = createPostgresStore({ sql });
assert.equal(await store.health(), true);
await store.write('sp1/shop/a/000001.json', { id: 'a', version: 1 }, { overwrite: false });
await assert.rejects(() => store.write('sp1/shop/a/000001.json', { id: 'a' }, { overwrite: false }), /exists/);
await store.write('sp1/token/hash.json', { userId: 'u1' }, { overwrite: true });
await store.write('sp1/token/hash.json', { userId: 'u2' }, { overwrite: true });
assert.deepEqual(await store.read('sp1/token/hash.json'), { userId: 'u2' });
assert.equal(await store.read('sp1/token/missing.json'), null);
const listed = await store.list('sp1/shop/');
assert.equal(listed.length, 1);
assert.equal(listed[0].value.version, 1);
// repeated reads/writes + atomic claim semantics
for (let i = 0; i < 25; i++) {
  await store.writeVersionAtomic(`sp1/claim/x-${i}.json`, { i }, `sp1/shift/s/x/${String(i).padStart(6, '0')}.json`, { i });
  assert.equal((await store.read(`sp1/shift/s/x/${String(i).padStart(6, '0')}.json`)).i, i);
}
await assert.rejects(
  () => store.writeVersionAtomic('sp1/claim/x-0.json', { i: 0 }, 'sp1/shift/s/x/000099.json', { i: 99 }),
  /exists/,
);
assert.equal(rows.has('sp1/shift/s/x/000099.json'), false, 'failed claim must not write record in fake sequential path check');
// DB errors propagate (never silent empty state)
const bad = createPostgresStore({ sql: Object.assign(async () => {}, { query: async () => { throw new Error('db down'); } }) });
await assert.rejects(() => bad.read('sp1/shop/'), /db down/);
assert.throws(() => createPostgresStore({}), /database_unavailable/);
console.log('postgres store tests passed', { records: rows.size });
