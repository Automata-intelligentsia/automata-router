import { NextResponse } from "next/server";
import { getSettings, updateSettings } from "@/lib/db/index.js";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getSettings();
  return NextResponse.json({ routes: settings.taskRoutes || {} });
}

export async function PUT(request) {
  const body = await request.json();
  const routes = {};
  for (const [task, models] of Object.entries(body?.routes || {})) {
    if (!Array.isArray(models)) continue;
    const clean = models.map((m) => String(m).trim()).filter((m) => m && !m.includes(" "));
    if (clean.length) routes[task] = clean;
  }
  await updateSettings({ taskRoutes: routes });
  return NextResponse.json({ routes });
}
