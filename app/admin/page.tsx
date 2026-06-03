"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";

const WEEKS = 26;

interface Student { id: number; name: string; username: string }
interface Sched { student_id: number; week: number; block_key: string; course_code?: string | null }
interface Shift { student_id: number; week: number; type: "ER" | "DEPT" }
interface Violation { kind: string; studentId?: number; week?: number; message: string }

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const [blocks, setBlocks] = useState<any>({});
  const [electives, setElectives] = useState<any>({});
  const [week, setWeek] = useState(1);
  const [tab, setTab] = useState<"schedule" | "shifts">("schedule");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then((d) => {
      if (!d.user) { router.replace("/"); return; }
      if (d.user.role !== "admin") { router.replace("/student"); return; }
      setUser(d.user);
    });
    fetch("/api/protocol").then((r) => r.json()).then((d) => { setBlocks(d.blocks); setElectives(d.electives); });
    refresh();
  }, [router]);

  function refresh() {
    return fetch("/api/admin/data").then((r) => r.json()).then(setData);
  }

  const students: Student[] = data?.students || [];
  const schedule: Sched[] = data?.schedule || [];
  const shifts: Shift[] = data?.shifts || [];
  const violations: Violation[] = data?.violations || [];
  const prefs: Record<number, any> = data?.preferences || {};

  // אינדקס שיבוץ: sid:week -> block
  const cellMap = useMemo(() => {
    const m: Record<string, Sched> = {};
    for (const r of schedule) m[`${r.student_id}:${r.week}`] = r;
    return m;
  }, [schedule]);

  // אינדקס הפרות לפי תא ולפי סטודנט
  const cellViol = useMemo(() => {
    const m: Record<string, string[]> = {};
    const sv: Record<number, string[]> = {};
    for (const v of violations) {
      if (v.studentId && v.week) (m[`${v.studentId}:${v.week}`] ||= []).push(v.kind);
      else if (v.studentId) (sv[v.studentId] ||= []).push(v.message);
    }
    return { cell: m, student: sv };
  }, [violations]);

  // סטטיסטיקת קיבולת לשבוע הנבחר
  const weekStats = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of schedule) if (r.week === week) counts[r.block_key] = (counts[r.block_key] || 0) + 1;
    return counts;
  }, [schedule, week]);

  async function run(url: string, label: string) {
    setBusy(label);
    await fetch(url, { method: "POST" });
    await refresh();
    setBusy("");
  }

  async function changeCell(sid: number, w: number, block_key: string, course_code: string | null) {
    await fetch("/api/admin/cell", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ student_id: sid, week: w, block_key, course_code }),
    });
    refresh();
  }

  async function toggleShift(sid: number, w: number, type: "ER" | "DEPT", exists: boolean) {
    await fetch("/api/admin/shift", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ student_id: sid, week: w, type, action: exists ? "remove" : "add" }),
    });
    refresh();
  }

  async function togglePublish() {
    await fetch("/api/admin/publish", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !data.published }),
    });
    refresh();
  }

  if (!user || !data) return null;

  const blockKeys = Object.keys(blocks);

  return (
    <>
      <TopBar title="פורטל ניהול" name={user.name} />
      <div className="container">
        {/* בקרה */}
        <div className="card row">
          <button className="primary" disabled={!!busy} onClick={() => run("/api/admin/auto-schedule", "sched")}>
            {busy === "sched" ? "משבץ..." : "שיבוץ אוטומטי (בלוקים + חופשות)"}
          </button>
          <button className="primary" disabled={!!busy} onClick={() => run("/api/admin/auto-shifts", "shifts")}>
            {busy === "shifts" ? "משבץ..." : "שיבוץ תורנויות אוטומטי"}
          </button>
          <button onClick={togglePublish} style={{ background: data.published ? "#1a7f37" : undefined, color: data.published ? "#fff" : undefined }}>
            {data.published ? "בטל פרסום" : "פרסם שיבוץ לסטודנטים"}
          </button>
          <span className="muted">סטודנטים: {students.length} · סך הפרות: {violations.length}</span>
        </div>

        {/* לוח מחוונים — בורר שבוע + קיבולת */}
        <div className="card">
          <h2>לוח מחוונים — מעקב קיבולת</h2>
          <div className="row">
            <label style={{ display: "inline" }}>בחר שבוע:</label>
            <select value={week} onChange={(e) => setWeek(Number(e.target.value))}>
              {Array.from({ length: WEEKS }, (_, i) => i + 1).map((w) => <option key={w} value={w}>שבוע {w}</option>)}
            </select>
          </div>
          <div style={{ marginTop: 10 }}>
            {blockKeys.filter((k) => k !== "VACATION").map((k) => {
              const def = blocks[k];
              const c = weekStats[k] || 0;
              const over = c > def.cap.max;
              const under = def.cap.min && c > 0 && c < def.cap.min;
              return (
                <div key={k} className="stat">
                  <div className="muted">{def.name}</div>
                  <div className={`num ${over ? "over" : under ? "under" : "ok"}`}>
                    {c} / {def.cap.max}{def.cap.min ? ` (מ׳ ${def.cap.min})` : ""}
                  </div>
                </div>
              );
            })}
            <div className="stat">
              <div className="muted">בלוק חופשה</div>
              <div className="num">{weekStats["VACATION"] || 0}</div>
            </div>
          </div>
        </div>

        {/* מקרא */}
        <div className="card legend">
          <strong>מקרא הפרות:</strong>
          <span><span className="swatch viol-capacity"></span>חריגת קיבולת</span>
          <span><span className="swatch viol-constraint"></span>אילוץ תאריך</span>
          <span><span className="swatch viol-consecutive"></span>רצף אסור</span>
          <span><span className="swatch viol-equine"></span>סוסים לא עוקב</span>
          <span><span className="swatch viol-prereq"></span>תנאי מקדים לתורנות</span>
          <span><span className="swatch vacation"></span>חופשה</span>
        </div>

        <div className="card row">
          <button className={tab === "schedule" ? "primary" : ""} onClick={() => setTab("schedule")}>עורך שיבוץ</button>
          <button className={tab === "shifts" ? "primary" : ""} onClick={() => setTab("shifts")}>שיבוץ תורנויות</button>
        </div>

        {tab === "schedule" ? (
          <div className="card">
            <h2>עורך שיבוץ ויזואלי</h2>
            <div className="scroll-x">
              <table>
                <thead>
                  <tr>
                    <th>סטודנט</th>
                    {Array.from({ length: WEEKS }, (_, i) => i + 1).map((w) => <th key={w}>ש{w}</th>)}
                    <th>הערות</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id}>
                      <td style={{ textAlign: "right", fontWeight: "bold" }}>{s.name}</td>
                      {Array.from({ length: WEEKS }, (_, i) => i + 1).map((w) => {
                        const r = cellMap[`${s.id}:${w}`];
                        const kinds = cellViol.cell[`${s.id}:${w}`] || [];
                        const cls = kinds.map((k) => `viol-${k}`).join(" ");
                        const vac = r?.block_key === "VACATION";
                        return (
                          <td key={w} className={`cell ${cls} ${vac ? "vacation" : ""}`} title={kinds.join(", ")}>
                            <select value={r?.block_key || ""} onChange={(e) => changeCell(s.id, w, e.target.value, null)}
                              style={{ border: "none", background: "transparent", fontSize: 11, maxWidth: 90 }}>
                              <option value="">—</option>
                              {blockKeys.map((k) => <option key={k} value={k}>{blocks[k].name}</option>)}
                            </select>
                          </td>
                        );
                      })}
                      <td className="viol-count" style={{ textAlign: "right", whiteSpace: "normal", minWidth: 180, fontSize: 11 }}>
                        {(cellViol.student[s.id] || []).join(" · ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <ShiftGrid students={students} shifts={shifts} schedule={schedule} violations={violations} toggleShift={toggleShift} />
        )}
      </div>
    </>
  );
}

function ShiftGrid({ students, shifts, schedule, violations, toggleShift }: any) {
  const shiftMap: Record<string, Set<string>> = {};
  for (const s of shifts) (shiftMap[`${s.student_id}:${s.week}`] ||= new Set()).add(s.type);
  const prereqViol: Record<string, boolean> = {};
  for (const v of violations) if (v.kind === "prereq" && v.studentId && v.week) prereqViol[`${v.studentId}:${v.week}`] = true;
  // ספירת תורנויות לכל סטודנט
  const totals: Record<number, { er: number; dept: number }> = {};
  for (const s of shifts) { totals[s.student_id] ||= { er: 0, dept: 0 }; if (s.type === "ER") totals[s.student_id].er++; else totals[s.student_id].dept++; }

  return (
    <div className="card">
      <h2>שיבוץ תורנויות (10 חירום + 5 מחלקה)</h2>
      <p className="muted">לחיצה על תא מוסיפה/מסירה תורנות חירום (E) או מחלקה (D). אדום = הפרת תנאי מקדים לחירום.</p>
      <div className="scroll-x">
        <table>
          <thead>
            <tr>
              <th>סטודנט</th>
              {Array.from({ length: WEEKS }, (_, i) => i + 1).map((w) => <th key={w}>ש{w}</th>)}
              <th>סה"כ</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s: Student) => (
              <tr key={s.id}>
                <td style={{ textAlign: "right", fontWeight: "bold" }}>{s.name}</td>
                {Array.from({ length: WEEKS }, (_, i) => i + 1).map((w) => {
                  const set = shiftMap[`${s.id}:${w}`] || new Set();
                  const er = set.has("ER");
                  const dept = set.has("DEPT");
                  const bad = prereqViol[`${s.id}:${w}`];
                  return (
                    <td key={w} className={bad ? "viol-prereq" : ""}>
                      <button style={{ padding: "1px 4px", fontSize: 10, border: er ? "1px solid #b00" : "1px solid #ccc", background: er ? "#ffd0d0" : "#fff" }}
                        onClick={() => toggleShift(s.id, w, "ER", er)}>E</button>
                      <button style={{ padding: "1px 4px", fontSize: 10, border: dept ? "1px solid #1a5fb4" : "1px solid #ccc", background: dept ? "#d0e0ff" : "#fff" }}
                        onClick={() => toggleShift(s.id, w, "DEPT", dept)}>D</button>
                    </td>
                  );
                })}
                <td style={{ fontSize: 11 }}>
                  {(totals[s.id]?.er || 0)}E / {(totals[s.id]?.dept || 0)}D
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
