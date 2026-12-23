"use client";

import { useEffect, useState } from "react";
import { Card, Button, Input } from "@/shared/components";
import { TASKS } from "@/lib/routing/taskRouter";

const FIELDS = [...TASKS, { id: "general", label: "General" }];

export default function TaskRoutingPage() {
  const [routes, setRoutes] = useState({});
  const [drafts, setDrafts] = useState({});
  const [sample, setSample] = useState("refactor this python function");
  const [decision, setDecision] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard/task-routes").then((r) => r.json()).then((d) => setRoutes(d.routes || {}));
  }, []);

  function add(task) {
    const model = (drafts[task] || "").trim();
    if (!model) return;
    setRoutes((prev) => ({ ...prev, [task]: [...(prev[task] || []), model] }));
    setDrafts((prev) => ({ ...prev, [task]: "" }));
  }

  function remove(task, index) {
    setRoutes((prev) => ({ ...prev, [task]: (prev[task] || []).filter((_, i) => i !== index) }));
  }

  async function save() {
    setError("");
    const res = await fetch("/api/dashboard/task-routes", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ routes }),
    });
    if (!res.ok) setError("Save failed");
  }

  async function preview(event) {
    event.preventDefault();
    const res = await fetch("/api/dashboard/task-routes/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: sample, routes }),
    });
    setDecision(await res.json());
  }

  return (
    <div className="p-6 max-w-3xl flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold text-text-main">Task routing</h1>
        <p className="text-text-muted text-sm">The first model is used. The rest take over when that account hits its quota. A request that matches nothing uses General.</p>
      </div>
      {FIELDS.map((field) => (
        <Card key={field.id}>
          <p className="font-semibold text-text-main mb-2">{field.label}</p>
          <ol className="flex flex-col gap-1 mb-3">
            {(routes[field.id] || []).map((model, index) => (
              <li key={`${model}-${index}`} className="flex items-center justify-between text-sm">
                <span className="text-text-main">{index + 1}. {model}</span>
                <Button size="xs" variant="ghost" onClick={() => remove(field.id, index)}>Remove</Button>
              </li>
            ))}
          </ol>
          <div className="flex gap-2">
            <Input value={drafts[field.id] || ""} onChange={(e) => setDrafts({ ...drafts, [field.id]: e.target.value })} placeholder="cc/claude-opus" />
            <Button type="button" variant="secondary" onClick={() => add(field.id)}>Add</Button>
          </div>
        </Card>
      ))}
      {error && <p className="text-sm text-red-500">{error}</p>}
      <Button variant="primary" onClick={save}>Save routes</Button>
      <Card>
        <form onSubmit={preview} className="flex flex-col gap-3">
          <Input label="Try a request" value={sample} onChange={(e) => setSample(e.target.value)} />
          <Button type="submit" variant="secondary">Preview</Button>
          {decision && (
            <p className="text-sm text-text-main">
              {decision.task}: {(decision.models || []).join(" → ") || "no route"}
            </p>
          )}
        </form>
      </Card>
    </div>
  );
}
