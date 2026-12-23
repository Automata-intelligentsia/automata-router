"use client";

import { useEffect, useState } from "react";
import { Card, Button, Input } from "@/shared/components";

export default function MemoryPage() {
  const [items, setItems] = useState([]);
  const [keyName, setKeyName] = useState("");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/dashboard/memory");
    const data = await res.json();
    if (res.ok) setItems(data.data || []);
    else setError(data.error?.message || "Could not load memory");
  }

  useEffect(() => { load(); }, []);

  async function save(event) {
    event.preventDefault();
    setError("");
    let parsed = value;
    try { parsed = JSON.parse(value); } catch { /* plain text is stored as a string */ }
    const res = await fetch("/api/dashboard/memory", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: keyName, value: parsed }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error?.message || "Save failed"); return; }
    setKeyName("");
    setValue("");
    load();
  }

  async function remove(key) {
    await fetch(`/api/dashboard/memory?key=${encodeURIComponent(key)}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="p-6 max-w-3xl flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold text-text-main">Shared memory</h1>
        <p className="text-text-muted text-sm">Notes every tool on this router can read and write. Tools use the same gateway API key at /v1/memory.</p>
      </div>
      <Card>
        <form onSubmit={save} className="flex flex-col gap-3">
          <Input label="Key" value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="current-task" required />
          <Input label="Value" value={value} onChange={(e) => setValue(e.target.value)} placeholder='{"owner":"claude","text":"fix the router"}' required />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button type="submit" variant="primary">Save</Button>
        </form>
      </Card>
      {items.map((item) => (
        <Card key={item.key}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-text-main">{item.key}</p>
              <pre className="text-xs text-text-muted whitespace-pre-wrap mt-1">{JSON.stringify(item.value, null, 2)}</pre>
            </div>
            <Button variant="danger" size="sm" onClick={() => remove(item.key)}>Delete</Button>
          </div>
        </Card>
      ))}
      {items.length === 0 && <p className="text-sm text-text-muted">No notes yet.</p>}
    </div>
  );
}
