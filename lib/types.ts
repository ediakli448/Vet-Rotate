export interface User { id: number; username: string; role: "admin" | "student"; name: string }
export interface Preference {
  student_id: number;
  unavailable_dates: string[];
  choice1: string[];
  choice2: string[];
  choice3: string[];
  submitted: number;
}
export interface ScheduleRow {
  id?: number;
  student_id: number;
  week: number;
  block_key: string;
  course_code?: string | null;
}
export interface ShiftRow { id?: number; student_id: number; week: number; type: "ER" | "DEPT" }
