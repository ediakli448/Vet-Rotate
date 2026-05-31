import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "student") return NextResponse.json({ error: "לא מורשה" }, { status: 401 });
  let row = db().prepare("SELECT * FROM preferences WHERE student_id=?").get(user.id) as any;
  if (!row) {
    db().prepare("INSERT INTO preferences(student_id) VALUES(?)").run(user.id);
    row = db().prepare("SELECT * FROM preferences WHERE student_id=?").get(user.id);
  }
  return NextResponse.json({
    unavailable_dates: JSON.parse(row.unavailable_dates),
    choice1: JSON.parse(row.choice1),
    choice2: JSON.parse(row.choice2),
    choice3: JSON.parse(row.choice3),
    submitted: row.submitted,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "student") return NextResponse.json({ error: "לא מורשה" }, { status: 401 });
  const b = await req.json();
  db().prepare(
    `INSERT INTO preferences(student_id, unavailable_dates, choice1, choice2, choice3, submitted)
     VALUES(?,?,?,?,?,1)
     ON CONFLICT(student_id) DO UPDATE SET
       unavailable_dates=excluded.unavailable_dates, choice1=excluded.choice1,
       choice2=excluded.choice2, choice3=excluded.choice3, submitted=1`
  ).run(
    user.id,
    JSON.stringify(b.unavailable_dates ?? []),
    JSON.stringify(b.choice1 ?? []),
    JSON.stringify(b.choice2 ?? []),
    JSON.stringify(b.choice3 ?? [])
  );
  return NextResponse.json({ ok: true });
}
