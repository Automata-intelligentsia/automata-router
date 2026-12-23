import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/db/driver.js";
import { validateApiKey } from "@/lib/db/repos/apiKeysRepo.js";
import { deleteMemory, getMemory, listMemory, putMemory, searchMemory } from "@/lib/memory/sharedMemory.js";

export const dynamic = "force-dynamic";

function bearer(request) {
  const header = request.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

async function authorize(request) {
  const key = bearer(request);
  if (!key || !(await validateApiKey(key))) {
    return NextResponse.json(
      { error: { message: "invalid api key", type: "auth_error" } },
      { status: 401 }
    );
  }
  return null;
}

function fail(error) {
  const status = error.status || 500;
  return NextResponse.json(
    { error: { message: error.message || "memory error", type: status === 400 ? "invalid_request" : "server_error" } },
    { status }
  );
}

export async function GET(request) {
  const denied = await authorize(request);
  if (denied) return denied;
  try {
    const db = await getAdapter();
    const params = new URL(request.url).searchParams;
    const key = params.get("key");
    const query = params.get("q");
    if (query) return NextResponse.json({ object: "list", data: await searchMemory(db, query) });
    if (!key) return NextResponse.json({ object: "list", data: await listMemory(db) });
    const item = await getMemory(db, key);
    if (!item) {
      return NextResponse.json(
        { error: { message: "not found", type: "not_found" } },
        { status: 404 }
      );
    }
    return NextResponse.json(item);
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(request) {
  const denied = await authorize(request);
  if (denied) return denied;
  try {
    const db = await getAdapter();
    const body = await request.json();
    const saved = await putMemory(db, body?.key, body?.value);
    return NextResponse.json(saved);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request) {
  const denied = await authorize(request);
  if (denied) return denied;
  try {
    const db = await getAdapter();
    const key = new URL(request.url).searchParams.get("key");
    const deleted = await deleteMemory(db, key);
    if (!deleted) {
      return NextResponse.json(
        { error: { message: "not found", type: "not_found" } },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true, key });
  } catch (error) {
    return fail(error);
  }
}
