// Custom task routing. A rule is { id, label, pattern, models }.
// The first rule whose words appear in the request wins. `models` is the
// failover chain: first is preferred, the rest run when that account is out
// of quota. A rule with no pattern is the default.

export function matchTask(rules, text) {
  const value = String(text || "").toLowerCase();
  const list = Array.isArray(rules) ? rules : [];
  const specific = list.filter((rule) => rule?.pattern && Array.isArray(rule.models) && rule.models.length);
  const fallback = list.find((rule) => !rule?.pattern && Array.isArray(rule.models) && rule.models.length);
  for (const rule of specific) {
    const words = String(rule.pattern).toLowerCase().split(",").map((w) => w.trim()).filter(Boolean);
    if (words.some((word) => value.includes(word))) {
      return { task: rule.label || rule.id || "task", models: rule.models };
    }
  }
  if (fallback) return { task: fallback.label || "general", models: fallback.models };
  return null;
}

export function ruleByName(rules, name) {
  const list = Array.isArray(rules) ? rules : [];
  const named = list.filter((rule) => rule?.label && Array.isArray(rule.models) && rule.models.length);
  const chosen = named.find((rule) => (rule.label || "").toLowerCase() === String(name || "").trim().toLowerCase());
  if (!chosen) return null;
  return { task: chosen.label, models: chosen.models };
}
