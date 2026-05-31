import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { setCell, clearCell } from "@/lib/store";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "לא מורשה" }, { status: 401 });
  const { student_id, week, block_key, course_code } = await req.json();
  if (!block_key || block_key === "") await clearCell(student_id, week);
  else await setCell(student_id, week, block_key, course_code ?? null);
  return NextResponse.json({ ok: true });
}
