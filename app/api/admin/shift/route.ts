import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db, ensureInit } from "@/lib/db";

// toggle/edit תורנות בודדת: action = 'add' | 'remove'
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "לא מורשה" }, { status: 401 });
  await ensureInit();
  const { student_id, week, type, action } = await req.json();
  if (action === "remove") {
    await db().execute({ sql: "DELETE FROM shifts WHERE student_id=? AND week=? AND type=?", args: [student_id, week, type] });
  } else {
    await db().execute({ sql: "INSERT INTO shifts(student_id, week, type) VALUES(?,?,?)", args: [student_id, week, type] });
  }
  return NextResponse.json({ ok: true });
}
