import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { allStudents, allPreferences, replaceSchedule } from "@/lib/store";
import { autoSchedule } from "@/lib/scheduler";

export async function POST() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "לא מורשה" }, { status: 401 });
  const [students, prefs] = await Promise.all([allStudents(), allPreferences()]);
  const input = students.map((s) => ({
    id: s.id,
    pref: prefs.get(s.id) ?? { student_id: s.id, unavailable_dates: [], choice1: [], choice2: [], choice3: [], submitted: 0 },
  }));
  const result = autoSchedule(input);
  await replaceSchedule(result.rows);
  return NextResponse.json({ ok: true, count: result.rows.length });
}
