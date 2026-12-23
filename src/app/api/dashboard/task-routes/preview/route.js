import { NextResponse } from "next/server";
import { routeForTask } from "@/lib/routing/taskRouter.js";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const body = await request.json();
  const decision = routeForTask(body?.routes || {}, body?.text || "");
  return NextResponse.json(decision || { task: "general", models: [] });
}
