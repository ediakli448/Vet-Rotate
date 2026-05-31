import { db } from "./db";
import type { Preference, ScheduleRow, ShiftRow, User } from "./types";

export function allStudents(): User[] {
  return db().prepare("SELECT id, username, role, name FROM users WHERE role='student' ORDER BY name").all() as User[];
}

export function allPreferences(): Map<number, Preference> {
  const rows = db().prepare("SELECT * FROM preferences").all() as any[];
  const m = new Map<number, Preference>();
  for (const r of rows) {
    m.set(r.student_id, {
      student_id: r.student_id,
      unavailable_dates: JSON.parse(r.unavailable_dates),
      choice1: JSON.parse(r.choice1),
      choice2: JSON.parse(r.choice2),
      choice3: JSON.parse(r.choice3),
      submitted: r.submitted,
    });
  }
  return m;
}

export function allSchedule(): ScheduleRow[] {
  return db().prepare("SELECT id, student_id, week, block_key, course_code FROM schedule").all() as ScheduleRow[];
}

export function allShifts(): ShiftRow[] {
  return db().prepare("SELECT id, student_id, week, type FROM shifts").all() as ShiftRow[];
}

export function replaceSchedule(rows: ScheduleRow[]) {
  const d = db();
  const tx = d.transaction((rs: ScheduleRow[]) => {
    d.prepare("DELETE FROM schedule").run();
    const ins = d.prepare("INSERT INTO schedule(student_id, week, block_key, course_code) VALUES(?,?,?,?)");
    for (const r of rs) ins.run(r.student_id, r.week, r.block_key, r.course_code ?? null);
  });
  tx(rows);
}

export function replaceShifts(rows: ShiftRow[]) {
  const d = db();
  const tx = d.transaction((rs: ShiftRow[]) => {
    d.prepare("DELETE FROM shifts").run();
    const ins = d.prepare("INSERT INTO shifts(student_id, week, type) VALUES(?,?,?)");
    for (const r of rs) ins.run(r.student_id, r.week, r.type);
  });
  tx(rows);
}

export function setCell(student_id: number, week: number, block_key: string, course_code: string | null) {
  db().prepare(
    `INSERT INTO schedule(student_id, week, block_key, course_code) VALUES(?,?,?,?)
     ON CONFLICT(student_id, week) DO UPDATE SET block_key=excluded.block_key, course_code=excluded.course_code`
  ).run(student_id, week, block_key, course_code);
}

export function clearCell(student_id: number, week: number) {
  db().prepare("DELETE FROM schedule WHERE student_id=? AND week=?").run(student_id, week);
}
