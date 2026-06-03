import { NextResponse } from "next/server";
import { BLOCKS, ELECTIVE_OPTIONS, WEEKS, weekDates } from "@/lib/protocol";

export async function GET() {
  const weeks = Array.from({ length: WEEKS }, (_, i) => ({ week: i + 1, ...weekDates(i + 1) }));
  return NextResponse.json({ blocks: BLOCKS, electives: ELECTIVE_OPTIONS, weeks });
}
