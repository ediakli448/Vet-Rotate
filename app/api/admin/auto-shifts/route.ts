import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { allSchedule, replaceShifts } from "@/lib/store";
import { autoShifts } from "@/lib/shifts";

export async function POST() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "לא מורשה" }, { status: 401 });
  const schedule = await allSchedule();
  const shifts = autoShifts(schedule);
  await replaceShifts(shifts);
  return NextResponse.json({ ok: true, count: shifts.length });
}
