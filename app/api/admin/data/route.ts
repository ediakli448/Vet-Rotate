import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSetting } from "@/lib/db";
import { allStudents, allPreferences, allSchedule, allShifts } from "@/lib/store";
import { validateAll } from "@/lib/validate";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "לא מורשה" }, { status: 401 });
  const students = allStudents();
  const prefs = allPreferences();
  const schedule = allSchedule();
  const shifts = allShifts();
  const violations = validateAll(schedule, shifts, prefs);
  return NextResponse.json({
    students,
    preferences: Object.fromEntries(prefs),
    schedule,
    shifts,
    violations,
    published: getSetting("published") === "1",
  });
}
