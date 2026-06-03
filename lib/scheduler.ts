// אלגוריתם שיבוץ מבוסס-אילוצים (CSP גרידי עם איזון עומס וריסטארטים)
import { BLOCKS, WEEKS, CONSECUTIVE_ALLOWED, ELECTIVE_OPTIONS } from "./protocol";
import type { ScheduleRow, Preference } from "./types";
import { unavailableWeeks } from "./validate";

interface StudentInput { id: number; pref: Preference }

// בניית רשימת ה"דרישות" (טוקנים) של סטודנט — סה"כ 26
function buildRequirements(): string[] {
  const reqs: string[] = [];
  for (const def of Object.values(BLOCKS)) {
    for (let i = 0; i < def.count; i++) reqs.push(def.key);
  }
  return reqs; // length === 26
}

// פתרון קוד-קורס עבור בלוק בחירה לפי דירוג הסטודנט
function electiveCourse(blockKey: string, pref: Preference, slotIndex: number): string | null {
  const def = BLOCKS[blockKey];
  if (!def.isElective || !def.electiveChoice) return null;
  const ranked = blockKey === "ELECTIVE1" ? pref.choice1 : blockKey === "ELECTIVE2" ? pref.choice2 : pref.choice3;
  const opts = ELECTIVE_OPTIONS[def.electiveChoice];
  const code = ranked[slotIndex] ?? ranked[0] ?? opts[0]?.code;
  return code ?? null;
}

type Load = Map<number, Map<string, number>>;
function emptyLoad(): Load {
  const l: Load = new Map();
  for (let w = 1; w <= WEEKS; w++) l.set(w, new Map());
  return l;
}
function loadOf(load: Load, w: number, key: string) { return load.get(w)!.get(key) ?? 0; }
function addLoad(load: Load, w: number, key: string, d: number) {
  load.get(w)!.set(key, loadOf(load, w, key) + d);
}

function canPlace(row: (string | null)[], load: Load, w: number, key: string): boolean {
  if (row[w] !== null) return false;
  const def = BLOCKS[key];
  if (!def.isVacation && loadOf(load, w, key) >= def.cap.max) return false;
  if (!CONSECUTIVE_ALLOWED.has(key)) {
    if (row[w - 1] === key || row[w + 1] === key) return false;
  }
  return true;
}

// מציאת השבוע ה"קל ביותר" (עומס נמוך) הזמין עבור בלוק נתון
function pickWeek(row: (string | null)[], load: Load, key: string, banned: Set<number>): number | null {
  const candidates: number[] = [];
  for (let w = 1; w <= WEEKS; w++) {
    if (banned.has(w)) continue;
    if (canPlace(row, load, w, key)) candidates.push(w);
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => loadOf(load, a, key) - loadOf(load, b, key) || Math.random() - 0.5);
  return candidates[0];
}

interface PlacedRow { row: (string | null)[]; electiveCodes: Record<number, string> }

// שיבוץ סטודנט יחיד לתוך הרשת המשותפת (load מתעדכן)
function scheduleStudent(s: StudentInput, load: Load): PlacedRow {
  const row: (string | null)[] = new Array(WEEKS + 2).fill(null); // אינדקסים 1..26
  for (let i = 0; i < row.length; i++) row[i] = (i >= 1 && i <= WEEKS) ? null : "__edge__";
  const electiveCodes: Record<number, string> = {};
  const ua = unavailableWeeks(s.pref);

  // 1) חופשות — מועדפות בשבועות החסומים של הסטודנט
  const vacWeeks: number[] = [];
  const sortedUA = [...ua].sort((a, b) => a - b);
  for (const w of sortedUA) { if (vacWeeks.length < 2 && row[w] === null) { row[w] = "VACATION"; vacWeeks.push(w); } }
  // השלמת חופשות חסרות בשבועות עם העומס הנמוך ביותר
  while (vacWeeks.length < 2) {
    const w = pickWeek(row, load, "VACATION", new Set(vacWeeks));
    if (w === null) break;
    row[w] = "VACATION"; vacWeeks.push(w);
  }

  // 2) סוסים — 2 בלוקים עוקבים
  let equinePlaced = false;
  const startOrder = Array.from({ length: WEEKS - 1 }, (_, i) => i + 1).sort(
    (a, b) => (loadOf(load, a, "EQUINE") + loadOf(load, a + 1, "EQUINE")) - (loadOf(load, b, "EQUINE") + loadOf(load, b + 1, "EQUINE")) || Math.random() - 0.5
  );
  for (const w of startOrder) {
    if (row[w] === null && row[w + 1] === null &&
        loadOf(load, w, "EQUINE") < BLOCKS.EQUINE.cap.max && loadOf(load, w + 1, "EQUINE") < BLOCKS.EQUINE.cap.max) {
      row[w] = "EQUINE"; row[w + 1] = "EQUINE";
      addLoad(load, w, "EQUINE", 1); addLoad(load, w + 1, "EQUINE", 1);
      equinePlaced = true; break;
    }
  }

  // 3) שאר הבלוקים — מהקיבולת ההדוקה ביותר אל הרחבה
  const remaining = buildRequirements().filter((k) => {
    if (k === "VACATION") return false; // שובצו
    if (k === "EQUINE") return false;   // שובצו (או יסומנו כהפרה)
    return true;
  });
  remaining.sort((a, b) => BLOCKS[a].cap.max - BLOCKS[b].cap.max);

  const electiveSlotCounter: Record<string, number> = {};
  for (const key of remaining) {
    let w = pickWeek(row, load, key, new Set());
    if (w === null) {
      // best-effort: התעלם מאנטי-רצף אם אין ברירה
      for (let k = 1; k <= WEEKS; k++) {
        if (row[k] === null && (BLOCKS[key].isVacation || loadOf(load, k, key) < BLOCKS[key].cap.max)) { w = k; break; }
      }
    }
    if (w === null) { for (let k = 1; k <= WEEKS; k++) if (row[k] === null) { w = k; break; } }
    if (w === null) continue;
    row[w] = key;
    addLoad(load, w, key, 1);
    if (BLOCKS[key].isElective) {
      const idx = electiveSlotCounter[key] ?? 0;
      electiveSlotCounter[key] = idx + 1;
      const code = electiveCourse(key, s.pref, idx);
      if (code) electiveCodes[w] = code;
    }
  }
  // עדכון עומס חופשות (לא קריטי לקיבולת אך לשם עקביות תצוגה)
  for (const w of vacWeeks) addLoad(load, w, "VACATION", 1);

  if (!equinePlaced) {
    // נסה לדחוף 2 סוסים גם אם לא עוקבים (יסומן כהפרה ב-UI)
    let placed = 0;
    for (let w = 1; w <= WEEKS && placed < 2; w++) if (row[w] === null) { row[w] = "EQUINE"; addLoad(load, w, "EQUINE", 1); placed++; }
  }
  return { row, electiveCodes };
}

export interface ScheduleResult { rows: ScheduleRow[] }

export function autoSchedule(students: StudentInput[]): ScheduleResult {
  // מספר ריסטארטים, בוחרים את התוצאה עם הכי מעט חריגות קיבולת
  let best: ScheduleRow[] | null = null;
  let bestScore = Infinity;
  const attempts = 8;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const load = emptyLoad();
    const rows: ScheduleRow[] = [];
    // ערבוב סדר הסטודנטים בכל ניסיון
    const order = [...students].sort(() => Math.random() - 0.5);
    for (const s of order) {
      const placed = scheduleStudent(s, load);
      for (let w = 1; w <= WEEKS; w++) {
        const key = placed.row[w];
        if (!key || key === "__edge__") continue;
        rows.push({ student_id: s.id, week: w, block_key: key, course_code: placed.electiveCodes[w] ?? null });
      }
    }
    // ניקוד: סך חריגות קיבולת
    let score = 0;
    for (let w = 1; w <= WEEKS; w++) {
      const wl = load.get(w)!;
      for (const [key, cnt] of wl) {
        const def = BLOCKS[key];
        if (def && !def.isVacation && cnt > def.cap.max) score += cnt - def.cap.max;
      }
    }
    if (score < bestScore) { bestScore = score; best = rows; }
    if (score === 0) break;
  }
  return { rows: best ?? [] };
}
