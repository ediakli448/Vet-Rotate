import { BLOCKS, WEEKS, CONSECUTIVE_ALLOWED, ER_PREREQ_BLOCKS, dateToWeek } from "./protocol";
import type { ScheduleRow, ShiftRow, Preference } from "./types";

export interface Violation {
  kind: "capacity" | "constraint" | "consecutive" | "equine" | "count" | "prereq";
  studentId?: number;
  week?: number;
  message: string;
}

// מפה: studentId -> (week -> ScheduleRow)
export function indexSchedule(rows: ScheduleRow[]) {
  const m = new Map<number, Map<number, ScheduleRow>>();
  for (const r of rows) {
    if (!m.has(r.student_id)) m.set(r.student_id, new Map());
    m.get(r.student_id)!.set(r.week, r);
  }
  return m;
}

// ספירת עומס לכל שבוע ולכל סוג בלוק
export function weekLoad(rows: ScheduleRow[]): Map<number, Map<string, number>> {
  const load = new Map<number, Map<string, number>>();
  for (let w = 1; w <= WEEKS; w++) load.set(w, new Map());
  for (const r of rows) {
    const wl = load.get(r.week)!;
    wl.set(r.block_key, (wl.get(r.block_key) ?? 0) + 1);
  }
  return load;
}

// המרת תאריכי-אילוץ של סטודנט לקבוצת שבועות לא-זמינים
export function unavailableWeeks(pref: Preference | undefined): Set<number> {
  const s = new Set<number>();
  if (!pref) return s;
  for (const d of pref.unavailable_dates) {
    const w = dateToWeek(d);
    if (w) s.add(w);
  }
  return s;
}

// בדיקת תא בודד — מחזיר רשימת הפרות עבור התא הזה
export function validateCell(
  studentId: number,
  week: number,
  row: ScheduleRow,
  byStudent: Map<number, Map<number, ScheduleRow>>,
  load: Map<number, Map<string, number>>,
  pref: Preference | undefined
): Violation[] {
  const out: Violation[] = [];
  const def = BLOCKS[row.block_key];
  if (!def) return out;

  // קיבולת
  const cnt = load.get(week)?.get(row.block_key) ?? 0;
  if (!def.isVacation && cnt > def.cap.max) {
    out.push({ kind: "capacity", studentId, week, message: `חריגת קיבולת: ${def.name} בשבוע ${week} (${cnt}/${def.cap.max})` });
  }

  // אילוץ אי-זמינות (תאריך חסום) — רק אם זה אינו בלוק חופשה
  const ua = unavailableWeeks(pref);
  if (ua.has(week) && !def.isVacation) {
    out.push({ kind: "constraint", studentId, week, message: `שיבוץ בשבוע חסום (${week}) עבור הסטודנט` });
  }

  // כלל אנטי-רצף
  if (!CONSECUTIVE_ALLOWED.has(row.block_key)) {
    const prev = byStudent.get(studentId)?.get(week - 1);
    const next = byStudent.get(studentId)?.get(week + 1);
    if (prev?.block_key === row.block_key || next?.block_key === row.block_key) {
      out.push({ kind: "consecutive", studentId, week, message: `רצף אסור: ${def.name} בשבועות עוקבים` });
    }
  }
  return out;
}

// בדיקת רצף סוסים — חייב 2 בלוקים עוקבים
export function validateEquine(studentId: number, weeks: Map<number, ScheduleRow>): Violation[] {
  const eqWeeks = [...weeks.values()].filter((r) => r.block_key === "EQUINE").map((r) => r.week).sort((a, b) => a - b);
  if (eqWeeks.length === 0) return [];
  const out: Violation[] = [];
  if (eqWeeks.length !== 2 || eqWeeks[1] - eqWeeks[0] !== 1) {
    out.push({ kind: "equine", studentId, message: `סוסים חייב להיות 2 בלוקים עוקבים (שבועות: ${eqWeeks.join(", ")})` });
  }
  return out;
}

// בדיקת תנאי מקדים לתורנות חירום
export function validateShifts(studentId: number, weeks: Map<number, ScheduleRow>, shifts: ShiftRow[]): Violation[] {
  const out: Violation[] = [];
  // שבוע ראשון בו לסטודנט יש בלוק מזכה
  let firstEligible = Infinity;
  for (const r of weeks.values()) {
    if (ER_PREREQ_BLOCKS.has(r.block_key)) firstEligible = Math.min(firstEligible, r.week);
  }
  for (const s of shifts) {
    if (s.type === "ER" && s.week < firstEligible) {
      out.push({ kind: "prereq", studentId, week: s.week, message: `תורנות חירום בשבוע ${s.week} ללא בלוק מזכה (חירום/כירורגיה/פנימית) קודם` });
    }
  }
  return out;
}

// בדיקת מספרי בלוקים נדרשים
export function validateCounts(studentId: number, weeks: Map<number, ScheduleRow>): Violation[] {
  const out: Violation[] = [];
  const counts: Record<string, number> = {};
  for (const r of weeks.values()) counts[r.block_key] = (counts[r.block_key] ?? 0) + 1;
  for (const def of Object.values(BLOCKS)) {
    const c = counts[def.key] ?? 0;
    if (c !== def.count) out.push({ kind: "count", studentId, message: `${def.name}: ${c}/${def.count} בלוקים` });
  }
  return out;
}

// בדיקה כוללת של כל מערך השיבוץ
export function validateAll(rows: ScheduleRow[], shifts: ShiftRow[], prefs: Map<number, Preference>): Violation[] {
  const byStudent = indexSchedule(rows);
  const load = weekLoad(rows);
  const out: Violation[] = [];
  for (const [sid, weeks] of byStudent) {
    for (const [w, row] of weeks) {
      out.push(...validateCell(sid, w, row, byStudent, load, prefs.get(sid)));
    }
    out.push(...validateEquine(sid, weeks));
    out.push(...validateCounts(sid, weeks));
    out.push(...validateShifts(sid, weeks, shifts.filter((s) => s.student_id === sid)));
  }
  return out;
}
