import { NextRequest, NextResponse } from "next/server";
import { db, ensureInit } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureInit();
  const r = await db().execute({ sql: "SELECT id, name, email, username FROM users WHERE status='pending' AND role='student' ORDER BY id", args: [] });
  return NextResponse.json({ pending: r.rows });
}

export async function POST(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json();
  const id = Number(body.id);
  const action = body.action === "reject" ? "reject" : "approve";
  if (!id) return NextResponse.json({ error: "missing id" }, { status: 400 });
  await ensureInit();
  if (action === "reject") {
    await db().execute({ sql: "DELETE FROM users WHERE id=? AND status='pending'", args: [id] });
  } else {
    await db().execute({ sql: "UPDATE users SET status='active' WHERE id=? AND role='student'", args: [id] });
  }
  return NextResponse.json({ ok: true });
}
