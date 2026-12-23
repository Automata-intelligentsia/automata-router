import assert from "node:assert/strict";
import {
  checkMemoryKey,
  deleteMemory,
  getMemory,
  listMemory,
  putMemory,
} from "../../src/lib/memory/sharedMemory.js";

function fakeDb() {
  const rows = new Map();
  return {
    all() { return [...rows.values()]; },
    get(_sql, params) { return rows.get(params[1]) || null; },
    run(sql, params) {
      if (sql.startsWith("DELETE")) {
        return { changes: rows.delete(params[1]) ? 1 : 0 };
      }
      rows.set(params[1], { key: params[1], value: params[2], updatedAt: params[3] });
      return { changes: 1 };
    },
  };
}

assert.throws(() => checkMemoryKey("../secret"), /key/);
assert.equal(checkMemoryKey("project.note:1"), "project.note:1");

const db = fakeDb();
await putMemory(db, "current-task", { owner: "claude", text: "fix the router" });
await putMemory(db, "current-task", { owner: "codex", text: "done" });
assert.deepEqual((await getMemory(db, "current-task")).value, { owner: "codex", text: "done" });
assert.equal((await listMemory(db)).length, 1);
assert.equal(await deleteMemory(db, "current-task"), true);
assert.equal(await getMemory(db, "current-task"), null);
await assert.rejects(putMemory(fakeDb(), "k", undefined), /JSON/);
console.log("shared memory checks passed");
