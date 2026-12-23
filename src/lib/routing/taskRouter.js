// Local task router. No extra model call.
// Order inside a task combo is the preference: first model wins, the rest are
// the failover chain when that account is out of quota.

export const TASKS = [
  { id: "code", label: "Code", test: /\b(code|function|refactor|bug|debug|implement|typescript|python|rust|sql|api|test|compile)\b/i },
  { id: "research", label: "Research", test: /\b(research|compare|summarize|explain|what is|why|sources|analyze)\b/i },
  { id: "writing", label: "Writing", test: /\b(write|draft|rewrite|email|blog|tone|edit|proofread)\b/i },
];

export function classifyTask(text) {
  const value = String(text || "");
  for (const task of TASKS) {
    if (task.test.test(value)) return task.id;
  }
  return "general";
}

// routes: { code: ["cc/claude", "glm/glm"], general: ["cx/gpt"] }
export function routeForTask(routes, text) {
  const task = classifyTask(text);
  const models = Array.isArray(routes?.[task]) && routes[task].length
    ? routes[task]
    : routes?.general;
  if (!Array.isArray(models) || models.length === 0) return null;
  return { task, models };
}
