// שיבוץ תורנויות: 10 חירום (ER) + 5 מחלקה (DEPT) לכל סטודנט
import { WEEKS, ER_PREREQ_BLOCKS, SHIFTS_ER, SHIFTS_DEPT } from "./protocol";
import type { ScheduleRow, ShiftRow } from "./types";

export function autoShifts(rows: ScheduleRow[]): ShiftRow[] {
  const byStudent = new Map<number, Map<number, string>>();
  for (const r of rows) {
    if (!byStudent.has(r.student_id)) byStudent.set(r.student_id, new Map());
    byStudent.get(r.student_id)!.set(r.week, r.block_key);
  }
  const out: ShiftRow[] = [];
  for (const [sid, weeks] of byStudent) {
    // השבוע הראשון בו הסטודנט מתחיל בלוק מזכה לתורנות חירום
    let firstEligible = Infinity;
    for (const [w, key] of weeks) if (ER_PREREQ_BLOCKS.has(key)) firstEligible = Math.min(firstEligible, w);

    const used = new Set<number>();
    // ER — רק בשבועות זכאים (>= firstEligible), לא בשבוע חופשה
    const erWeeks: number[] = [];
    for (let w = 1; w <= WEEKS; w++) {
      if (w >= firstEligible && weeks.get(w) !== "VACATION") erWeeks.push(w);
    }
    // פיזור אחיד של תורנויות החירום
    spread(erWeeks, SHIFTS_ER).forEach((w) => { out.push({ student_id: sid, week: w, type: "ER" }); used.add(w); });

    // DEPT — בכל שבוע שאינו חופשה (עדיפות לשבועות ללא תורנות חירום)
    const deptWeeks: number[] = [];
    for (let w = 1; w <= WEEKS; w++) if (weeks.get(w) !== "VACATION" && !used.has(w)) deptWeeks.push(w);
    const deptPick = spread(deptWeeks, SHIFTS_DEPT);
    // השלמה אם אין מספיק שבועות פנויים — מאפשרים כפילות שבוע
    if (deptPick.length < SHIFTS_DEPT) {
      const extra: number[] = [];
      for (let w = 1; w <= WEEKS && deptPick.length + extra.length < SHIFTS_DEPT; w++) if (weeks.get(w) !== "VACATION") extra.push(w);
      deptPick.push(...extra.slice(0, SHIFTS_DEPT - deptPick.length));
    }
    deptPick.forEach((w) => out.push({ student_id: sid, week: w, type: "DEPT" }));
  }
  return out;
}

// בחירת n פריטים מפוזרים אחיד ממערך
function spread(arr: number[], n: number): number[] {
  if (arr.length <= n) return [...arr];
  const out: number[] = [];
  const step = arr.length / n;
  for (let i = 0; i < n; i++) out.push(arr[Math.floor(i * step)]);
  return out;
}
