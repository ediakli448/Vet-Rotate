import { db, ensureInit } from "./db";
import type { Preference, ScheduleRow, ShiftRow, User } from "./types";

export async function allStudents(): Promise<User[]> {
  await ensureInit();
  const r = await db().execute("SELECT id, username, role, name FROM users WHERE role='student' ORDER BY name");
  return r.rows as unknown as User[];
}

export async function allPreferences(): Promise<Map<number, Preference>> {
  await ensureInit();
  const r = await db().execute("SELECT * FROM preferences");
  const m = new Map<number, Preference>();
  for (const row of r.rows as any[]) {
    m.set(Number(row.student_id), {
      student_id: Number(row.student_id),
      unavailable_dates: JSON.parse(row.unavailable_dates),
      choice1: JSON.parse(row.choice1),
      choice2: JSON.parse(row.choice2),
      choice3: JSON.parse(row.choice3),
      submitted: Number(row.submitted),
    });
  }
  return m;
}

export async function allSchedule(): Promise<ScheduleRow[]> {
  await ensureInit();
  const r = await db().execute("SELECT id, student_id, week, block_key, course_code FROM schedule");
  return (r.rows as any[]).map((x) => ({
    id: Number(x.id), student_id: Number(x.student_id), week: Number(x.week),
    block_key: x.block_key, course_code: x.course_code ?? null,
  }));
}

export async function allShifts(): Promise<ShiftRow[]> {
  await ensureInit();
  const r = await db().execute("SELECT id, student_id, week, type FROM shifts");
  return (r.rows as any[]).map((x) => ({ id: Number(x.id), student_id: Number(x.student_id), week: Number(x.week), type: x.type }));
}

export async function replaceSchedule(rows: ScheduleRow[]): Promise<void> {
  await ensureInit();
  const stmts = [{ sql: "DELETE FROM schedule", args: [] as any[] }];
  for (const r of rows) stmts.push({
    sql: "INSERT INTO schedule(student_id, week, block_key, course_code) VALUES(?,?,?,?)",
    args: [r.student_id, r.week, r.block_key, r.course_code ?? null],
  });
  await db().batch(stmts, "write");
}

export async function replaceShifts(rows: ShiftRow[]): Promise<void> {
  await ensureInit();
  const stmts = [{ sql: "DELETE FROM shifts", args: [] as any[] }];
  for (const r of rows) stmts.push({ sql: "INSERT INTO shifts(student_id, week, type) VALUES(?,?,?)", args: [r.student_id, r.week, r.type] });
  await db().batch(stmts, "write");
}

export async function setCell(student_id: number, week: number, block_key: string, course_code: string | null): Promise<void> {
  await ensureInit();
  await db().execute({
    sql: `INSERT INTO schedule(student_id, week, block_key, course_code) VALUES(?,?,?,?)
          ON CONFLICT(student_id, week) DO UPDATE SET block_key=excluded.block_key, course_code=excluded.course_code`,
    args: [student_id, week, block_key, course_code],
  });
}

export async function clearCell(student_id: number, week: number): Promise<void> {
  await ensureInit();
  await db().execute({ sql: "DELETE FROM schedule WHERE student_id=? AND week=?", args: [student_id, week] });
}
