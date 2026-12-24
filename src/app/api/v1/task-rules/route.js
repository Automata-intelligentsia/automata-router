import { NextResponse } from "next/server";
import { getSettings, updateSettings } from "@/lib/db/repos/settingsRepo.js";
import { getCombos } from "@/lib/db/repos/combosRepo.js";
import { validateApiKey } from "@/lib/db/repos/apiKeysRepo.js";

export const dynamic = "force-dynamic";

// Task-routing rules over the gateway key, for the Hermes desktop plugin.
// The dashboard /api/settings route is behind the dashboard login, which a
// plugin can't hold; this route accepts the same keys the /v1 gateway does.
// CORS is open so the desktop renderer (a different origin) can call it.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
};

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: CORS });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

function bearer(request) {
  const header = request.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

async function authorize(request) {
  const key = bearer(request);
  if (!key || !(await validateApiKey(key))) {
    return json({ error: { message: "invalid api key", type: "auth_error" } }, 401);
  }
  return null;
}

function validRule(rule) {
  return (
    rule &&
    typeof rule === "object" &&
    typeof rule.label === "string" && rule.label.trim() &&
    Array.isArray(rule.models) && rule.models.length > 0 &&
    rule.models.every((m) => typeof m === "string" && m.trim())
  );
}

export async function GET(request) {
  const denied = await authorize(request);
  if (denied) return denied;
  try {
    const settings = await getSettings();
    const combos = await getCombos();
    return json({
      combos: combos.map((c) => ({ name: c.name, models: c.models || [] })),
      strategies: settings.comboStrategies || {},
      taskRouterModel: settings.taskRouterModel || "",
    });
  } catch (error) {
    return json({ error: { message: error.message || "task-rules error", type: "server_error" } }, 500);
  }
}

// PUT { combo, strategy } — strategy { fallbackStrategy: "task", taskRules: [...], routerModel? }.
// strategy null or fallbackStrategy "fallback" removes the combo's entry (same
// prune rule as the dashboard page). PUT { taskRouterModel } sets the global
// default decision model for task routing.
export async function PUT(request) {
  const denied = await authorize(request);
  if (denied) return denied;
  try {
    const body = await request.json();

    if (typeof body?.taskRouterModel === "string" && !body.combo) {
      await updateSettings({ taskRouterModel: body.taskRouterModel.trim() });
      return json({ ok: true });
    }

    const combo = typeof body?.combo === "string" ? body.combo.trim() : "";
    if (!combo) return json({ error: { message: "combo is required", type: "invalid_request" } }, 400);

    const strategy = body?.strategy;
    const settings = await getSettings();
    const strategies = { ...(settings.comboStrategies || {}) };

    if (!strategy || !strategy.fallbackStrategy || strategy.fallbackStrategy === "fallback") {
      delete strategies[combo];
    } else {
      if (strategy.fallbackStrategy === "task") {
        const rules = Array.isArray(strategy.taskRules) ? strategy.taskRules : [];
        if (!rules.length || !rules.every(validRule)) {
          return json(
            { error: { message: "task strategy needs at least one rule with a label and models", type: "invalid_request" } },
            400
          );
        }
      }
      strategies[combo] = {
        ...(strategies[combo] || {}),
        fallbackStrategy: strategy.fallbackStrategy,
        ...(strategy.fallbackStrategy === "task" ? { taskRules: strategy.taskRules } : {}),
        ...(typeof strategy.routerModel === "string" ? { routerModel: strategy.routerModel.trim() } : {}),
      };
    }

    await updateSettings({ comboStrategies: strategies });
    return json({ ok: true, strategies });
  } catch (error) {
    return json({ error: { message: error.message || "task-rules error", type: "server_error" } }, 500);
  }
}
