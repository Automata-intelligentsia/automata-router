import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/db/driver.js";
import { deleteMemory, listMemory, putMemory, searchMemory } from "@/lib/memory/sharedMemory.js";

export const dynamic = "force-dynamic";

function fail(error) {
  return NextResponse.json(
    { error: { message: error.message || "memory error" } },
    { status: error.status || 500 }
  );
}

export async function GET(request) {
  try {
    const query = new URL(request.url).searchParams.get("q");
    const db = await getAdapter();
    const data = query ? await searchMemory(db, query) : await listMemory(db);
    return NextResponse.json({ object: "list", data });
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    return NextResponse.json(await putMemory(await getAdapter(), body?.key, body?.value));
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request) {
  try {
    const key = new URL(request.url).searchParams.get("key");
    const deleted = await deleteMemory(await getAdapter(), key);
    if (!deleted) return NextResponse.json({ error: { message: "not found" } }, { status: 404 });
    return NextResponse.json({ deleted: true, key });
  } catch (error) {
    return fail(error);
  }
}
