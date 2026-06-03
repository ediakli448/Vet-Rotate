// פרוטוקול שנה ד' וטרינריה 2025-2026 — הגדרות בלוקים, קיבולות ובחירות
// כל המבנה מבוסס-נתונים כדי לאפשר התאמות עתידיות.

export const WEEKS = 26;
// תחילת שנת הלימודים הקלינית (יום ראשון)
export const YEAR_START = "2025-09-07";

export type Capacity = { min?: number; max: number };

export interface BlockDef {
  key: string;
  name: string; // שם עברי
  count: number; // מספר בלוקים נדרשים לכל סטודנט
  cap: Capacity; // קיבולת מקבילה לשבוע
  consecutiveAllowed: boolean; // האם מותר ברצף עם בלוק זהה
  equineConsecutive?: boolean; // סוסים — חייב 2 ברצף
  isVacation?: boolean;
  isElective?: boolean;
  electiveChoice?: 1 | 2 | 3;
}

// בלוקי ליבה + חופשות
export const BLOCKS: Record<string, BlockDef> = {
  INTERNAL: { key: "INTERNAL", name: "רפואה פנימית", count: 3, cap: { min: 6, max: 10 }, consecutiveAllowed: true },
  SURGERY: { key: "SURGERY", name: "כירורגיה", count: 3, cap: { min: 6, max: 10 }, consecutiveAllowed: true },
  EMERGENCY: { key: "EMERGENCY", name: "רפואת חירום", count: 3, cap: { min: 6, max: 10 }, consecutiveAllowed: true },
  EQUINE: { key: "EQUINE", name: "רפואה וכירורגיה סוסים", count: 2, cap: { max: 8 }, consecutiveAllowed: true, equineConsecutive: true },
  AMBULATORY: { key: "AMBULATORY", name: "רפואת חיות משק אמבולטורי", count: 1, cap: { min: 2, max: 3 }, consecutiveAllowed: false },
  SPAY: { key: "SPAY", name: "עיקור/סירוס", count: 1, cap: { max: 3 }, consecutiveAllowed: false },
  POULTRY: { key: "POULTRY", name: "עופות/חזירים/צאן", count: 1, cap: { max: 8 }, consecutiveAllowed: false },
  PATHOLOGY: { key: "PATHOLOGY", name: "פתולוגיה", count: 1, cap: { max: 8 }, consecutiveAllowed: false },
  RADIOLOGY: { key: "RADIOLOGY", name: "הדמיה (רנטגן)", count: 1, cap: { max: 8 }, consecutiveAllowed: false },
  ANESTHESIA: { key: "ANESTHESIA", name: "הרדמה", count: 1, cap: { max: 8 }, consecutiveAllowed: false },
  PUBLIC_HEALTH: { key: "PUBLIC_HEALTH", name: "בריאות הציבור", count: 1, cap: { max: 8 }, consecutiveAllowed: false },
  DIAG_LAB: { key: "DIAG_LAB", name: "מעבדה אבחנתית", count: 1, cap: { max: 8 }, consecutiveAllowed: false },
  ELECTIVE1: { key: "ELECTIVE1", name: "בחירה א'", count: 2, cap: { max: 10 }, consecutiveAllowed: false, isElective: true, electiveChoice: 1 },
  ELECTIVE2: { key: "ELECTIVE2", name: "בחירה ב'", count: 1, cap: { max: 10 }, consecutiveAllowed: false, isElective: true, electiveChoice: 2 },
  ELECTIVE3: { key: "ELECTIVE3", name: "בחירה ג'", count: 2, cap: { max: 10 }, consecutiveAllowed: false, isElective: true, electiveChoice: 3 },
  VACATION: { key: "VACATION", name: "בלוק חופשה", count: 2, cap: { max: 9999 }, consecutiveAllowed: true, isVacation: true },
};

// סך הכל בלוקים לכל סטודנט = 26
export const TOTAL_REQUIRED = Object.values(BLOCKS).reduce((s, b) => s + b.count, 0);

// רשימות קורסי בחירה (קוד + שם)
export interface Course { code: string; name: string }

export const ELECTIVE_OPTIONS: Record<1 | 2 | 3, Course[]> = {
  1: [
    { code: "65796", name: "רפואת חיות משק" },
    { code: "65797", name: "רפואה וכירורגיה סוסים" },
    { code: "65798", name: "רפואת חיות קטנות - פנימית" },
    { code: "65799", name: "כירורגיה חיות קטנות" },
    { code: "65806", name: "רפואת חירום" },
  ],
  2: [
    { code: "65775", name: "אופתלמולוגיה" },
    { code: "65822", name: "דרמטולוגיה" },
    { code: "65807", name: "טריוגנולוגיה - פוריות" },
    { code: "65722", name: "נוירולוגיה" },
    { code: "65808", name: "הרדמה" },
    { code: "65844", name: "נוירולוגיה ואונקולוגיה משולב" },
  ],
  3: [
    { code: "C3_INTERNAL", name: "פנימית" },
    { code: "C3_SURGERY", name: "כירורגיה" },
    { code: "C3_EMERGENCY", name: "חירום" },
    { code: "C3_EQUINE", name: "סוסים" },
    { code: "C3_ANESTHESIA", name: "הרדמה" },
    { code: "C3_DERMA", name: "דרמטולוגיה" },
    { code: "C3_OPHTHO", name: "אופתלמולוגיה" },
    { code: "C3_NEURO", name: "נוירולוגיה" },
    { code: "C3_TRIO", name: "טריוגנולוגיה" },
    { code: "C3_ONCO", name: "אונקולוגיה" },
    { code: "65760", name: "חיות משק אמבולטורי" },
  ],
};

// בלוקים שמותר להם להופיע ברצף עם בלוק זהה
export const CONSECUTIVE_ALLOWED = new Set(["EQUINE", "SURGERY", "EMERGENCY", "INTERNAL"]);

// בלוקים הזכאים לתורנות חירום (תנאי מקדים)
export const ER_PREREQ_BLOCKS = new Set(["EMERGENCY", "SURGERY", "INTERNAL"]);

export const SHIFTS_TOTAL = 15;
export const SHIFTS_ER = 10;
export const SHIFTS_DEPT = 5;

export function weekDates(week: number): { start: string; end: string } {
  const start = new Date(YEAR_START + "T00:00:00");
  start.setDate(start.getDate() + (week - 1) * 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { start: fmt(start), end: fmt(end) };
}

// מיפוי תאריך לוח-שנה למספר שבוע (1-26) או null מחוץ לטווח
export function dateToWeek(dateStr: string): number | null {
  const d = new Date(dateStr + "T00:00:00").getTime();
  const start = new Date(YEAR_START + "T00:00:00").getTime();
  const diff = Math.floor((d - start) / (7 * 24 * 3600 * 1000));
  const week = diff + 1;
  return week >= 1 && week <= WEEKS ? week : null;
}

export const BLOCK_KEYS = Object.keys(BLOCKS);
export function blockName(key: string): string {
  return BLOCKS[key]?.name ?? key;
}
