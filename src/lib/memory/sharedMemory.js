// Shared memory for every tool that already authenticates to the gateway.
// One namespace ("shared") so Claude Code, Codex, Cursor, and anything else
// pointed at this router read and write the same notes.
// ponytail: one namespace, add per-tool scopes if isolation is ever needed.

const SCOPE = "shared";
const MAX_KEY = 200;
const MAX_VALUE = 100_000;

function bad(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

export function checkMemoryKey(key) {
  if (typeof key !== "string" || !/^[A-Za-z0-9_.:-]{1,200}$/.test(key)) {
    throw bad("key must be 1-200 chars of letters, digits, _ . : -");
  }
  return key;
}

function encode(value) {
  const json = JSON.stringify(value);
  if (json === undefined) throw bad("value must be JSON");
  if (json.length > MAX_VALUE) throw bad(`value exceeds ${MAX_VALUE} bytes`);
  return json;
}

export async function searchMemory(db, query) {
  const terms = String(query || "").toLowerCase().split(/\s+/).filter((term) => term.length > 1);
  if (!terms.length) return listMemory(db);
  const rows = db.all(
    `SELECT key, value, updatedAt FROM sharedMemory WHERE scope = ? ORDER BY updatedAt DESC`,
    [SCOPE]
  );
  return rows
    .map((row) => ({ key: row.key, value: JSON.parse(row.value), updatedAt: row.updatedAt }))
    .map((item) => {
      const haystack = `${item.key} ${JSON.stringify(item.value)}`.toLowerCase();
      const score = terms.reduce((sum, term) => sum + (haystack.includes(term) ? 1 : 0), 0);
      return { ...item, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.updatedAt.localeCompare(a.updatedAt));
}

export async function listMemory(db) {
  return db.all(
    `SELECT key, value, updatedAt FROM sharedMemory WHERE scope = ? ORDER BY key`,
    [SCOPE]
  ).map((row) => ({ key: row.key, value: JSON.parse(row.value), updatedAt: row.updatedAt }));
}

export async function getMemory(db, key) {
  checkMemoryKey(key);
  const row = db.get(
    `SELECT key, value, updatedAt FROM sharedMemory WHERE scope = ? AND key = ?`,
    [SCOPE, key]
  );
  if (!row) return null;
  return { key: row.key, value: JSON.parse(row.value), updatedAt: row.updatedAt };
}

export async function putMemory(db, key, value) {
  checkMemoryKey(key);
  const json = encode(value);
  const now = new Date().toISOString();
  db.run(
    `INSERT INTO sharedMemory(scope, key, value, updatedAt) VALUES(?, ?, ?, ?)
     ON CONFLICT(scope, key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt`,
    [SCOPE, key, json, now]
  );
  return { key, value, updatedAt: now };
}

export async function deleteMemory(db, key) {
  checkMemoryKey(key);
  const res = db.run(`DELETE FROM sharedMemory WHERE scope = ? AND key = ?`, [SCOPE, key]);
  return (res?.changes ?? 0) > 0;
}

export { MAX_KEY, MAX_VALUE };
