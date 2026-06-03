import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db, ensureInit, getSetting } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "student") return NextResponse.json({ error: "לא מורשה" }, { status: 401 });
  const published = (await getSetting("published")) === "1";
  if (!published) return NextResponse.json({ published: false, schedule: [], shifts: [] });
  await ensureInit();
  const sched = await db().execute({ sql: "SELECT week, block_key, course_code FROM schedule WHERE student_id=? ORDER BY week", args: [user.id] });
  const sh = await db().execute({ sql: "SELECT week, type FROM shifts WHERE student_id=? ORDER BY week", args: [user.id] });
  return NextResponse.json({ published: true, schedule: sched.rows, shifts: sh.rows });
}
