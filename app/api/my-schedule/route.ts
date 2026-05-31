import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db, getSetting } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "student") return NextResponse.json({ error: "לא מורשה" }, { status: 401 });
  const published = getSetting("published") === "1";
  if (!published) return NextResponse.json({ published: false, schedule: [], shifts: [] });
  const schedule = db().prepare("SELECT week, block_key, course_code FROM schedule WHERE student_id=? ORDER BY week").all(user.id);
  const shifts = db().prepare("SELECT week, type FROM shifts WHERE student_id=? ORDER BY week").all(user.id);
  return NextResponse.json({ published: true, schedule, shifts });
}
