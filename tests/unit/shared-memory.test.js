import { describe, it, expect } from "vitest";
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
    all() {
      return [...rows.values()];
    },
    get(_sql, params) {
      return rows.get(params[1]) || null;
    },
    run(sql, params) {
      if (sql.startsWith("DELETE")) {
        const had = rows.delete(params[1]);
        return { changes: had ? 1 : 0 };
      }
      rows.set(params[1], { key: params[1], value: params[2], updatedAt: params[3] });
      return { changes: 1 };
    },
  };
}

describe("shared memory", () => {
  it("rejects keys that are not plain identifiers", () => {
    expect(() => checkMemoryKey("../secret")).toThrow(/key/);
    expect(() => checkMemoryKey("")).toThrow(/key/);
    expect(checkMemoryKey("project.note:1")).toBe("project.note:1");
  });

  it("round-trips a note any tool can read back", async () => {
    const db = fakeDb();
    await putMemory(db, "current-task", { owner: "claude", text: "fix the router" });
    await putMemory(db, "current-task", { owner: "codex", text: "done" });

    const one = await getMemory(db, "current-task");
    expect(one.value).toEqual({ owner: "codex", text: "done" });

    const all = await listMemory(db);
    expect(all).toHaveLength(1);
    expect(all[0].key).toBe("current-task");

    expect(await deleteMemory(db, "current-task")).toBe(true);
    expect(await getMemory(db, "current-task")).toBeNull();
    expect(await deleteMemory(db, "current-task")).toBe(false);
  });

  it("refuses a value that is not JSON", async () => {
    await expect(putMemory(fakeDb(), "k", undefined)).rejects.toThrow(/JSON/);
  });
});
