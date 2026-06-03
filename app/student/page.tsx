"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";

interface WeekInfo { week: number; start: string; end: string }
interface Course { code: string; name: string }

function addDays(date: string, n: number) {
  const d = new Date(date + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export default function StudentPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [weeks, setWeeks] = useState<WeekInfo[]>([]);
  const [electives, setElectives] = useState<Record<string, Course[]>>({});
  const [blocks, setBlocks] = useState<any>({});
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const [c1, setC1] = useState<string[]>([]);
  const [c2, setC2] = useState<string[]>([]);
  const [c3, setC3] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sched, setSched] = useState<{ published: boolean; schedule: any[]; shifts: any[] }>({ published: false, schedule: [], shifts: [] });

  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then((d) => {
      if (!d.user) { router.replace("/"); return; }
      if (d.user.role === "admin") { router.replace("/admin"); return; }
      setUser(d.user);
    });
    fetch("/api/protocol").then((r) => r.json()).then((d) => {
      setWeeks(d.weeks); setElectives(d.electives); setBlocks(d.blocks);
    });
    fetch("/api/preferences").then((r) => r.json()).then((d) => {
      if (d.unavailable_dates) {
        setUnavailable(new Set(d.unavailable_dates));
        setC1(d.choice1); setC2(d.choice2); setC3(d.choice3); setSubmitted(!!d.submitted);
      }
    });
    refreshSchedule();
  }, [router]);

  function refreshSchedule() {
    fetch("/api/my-schedule").then((r) => r.json()).then(setSched);
  }

  function toggleDay(day: string) {
    setUnavailable((prev) => {
      const n = new Set(prev);
      if (n.has(day)) n.delete(day); else n.add(day);
      return n;
    });
  }

  async function save() {
    await fetch("/api/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unavailable_dates: [...unavailable], choice1: c1, choice2: c2, choice3: c3 }),
    });
    setSaved(true); setSubmitted(true);
    setTimeout(() => setSaved(false), 2500);
  }

  if (!user) return null;

  return (
    <>
      <TopBar title="פורטל סטודנט" name={user.name} />
      <div className="container">
        {/* יומן אילוצים */}
        <div className="card">
          <h2>הגשת תאריכים לא-זמינים (אילוצים)</h2>
          <p className="muted">לחצו על תאריכים בהם אינכם זמינים. המערכת תשבץ חופשות בהתאם.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px,1fr))", gap: 8 }}>
            {weeks.map((w) => (
              <div key={w.week} className="card" style={{ margin: 0, padding: 8 }}>
                <div className="muted">שבוע {w.week} · {w.start}</div>
                <div className="row" style={{ gap: 4, marginTop: 4 }}>
                  {Array.from({ length: 7 }, (_, i) => addDays(w.start, i)).map((day) => (
                    <button key={day} type="button" onClick={() => toggleDay(day)}
                      className={unavailable.has(day) ? "primary" : ""}
                      style={{ padding: "4px 6px", fontSize: 11 }}>
                      {day.slice(8)}/{day.slice(5, 7)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="muted">נבחרו {unavailable.size} תאריכים לא-זמינים.</p>
        </div>

        {/* דירוג בחירות */}
        <div className="card">
          <h2>דירוג קורסי בחירה</h2>
          <RankPicker title="בחירה א'" options={electives[1] || []} ranked={c1} setRanked={setC1} />
          <RankPicker title="בחירה ב'" options={electives[2] || []} ranked={c2} setRanked={setC2} />
          <RankPicker title="בחירה ג'" options={electives[3] || []} ranked={c3} setRanked={setC3} />
        </div>

        <div className="card">
          <button className="primary" onClick={save}>שמירה והגשה</button>
          {submitted && <span className="badge" style={{ marginInlineStart: 10 }}>הוגש ✓</span>}
          {saved && <span style={{ color: "#1a7f37", marginInlineStart: 10 }}>נשמר בהצלחה</span>}
        </div>

        {/* שיבוץ סופי */}
        <div className="card">
          <h2>שיבוץ סופי</h2>
          {!sched.published ? (
            <p className="muted">השיבוץ טרם פורסם על-ידי המנהל.</p>
          ) : (
            <FinalView weeks={weeks} schedule={sched.schedule} shifts={sched.shifts} blocks={blocks} electives={electives} />
          )}
        </div>
      </div>
    </>
  );
}

function RankPicker({ title, options, ranked, setRanked }: { title: string; options: Course[]; ranked: string[]; setRanked: (v: string[]) => void }) {
  function setRank(pos: number, code: string) {
    const next = [...ranked];
    next[pos] = code;
    setRanked(next.filter(Boolean));
  }
  return (
    <div className="field">
      <h3>{title}</h3>
      <div className="row">
        {options.map((_, pos) => (
          <div key={pos}>
            <label>עדיפות {pos + 1}</label>
            <select value={ranked[pos] || ""} onChange={(e) => setRank(pos, e.target.value)}>
              <option value="">—</option>
              {options.map((o) => (
                <option key={o.code} value={o.code} disabled={ranked.includes(o.code) && ranked[pos] !== o.code}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}

function FinalView({ weeks, schedule, shifts, blocks, electives }: any) {
  const byWeek: Record<number, any> = {};
  for (const r of schedule) byWeek[r.week] = r;
  const allCourses: Record<string, string> = {};
  for (const k of Object.keys(electives)) for (const o of electives[k]) allCourses[o.code] = o.name;
  const shiftByWeek: Record<number, string[]> = {};
  for (const s of shifts) { (shiftByWeek[s.week] ||= []).push(s.type === "ER" ? "חירום" : "מחלקה"); }
  return (
    <div className="scroll-x">
      <table>
        <thead><tr><th>שבוע</th><th>תאריכים</th><th>בלוק</th><th>תורנויות</th></tr></thead>
        <tbody>
          {weeks.map((w: WeekInfo) => {
            const r = byWeek[w.week];
            const name = r ? (r.course_code ? (allCourses[r.course_code] || r.course_code) : blocks[r.block_key]?.name || r.block_key) : "—";
            const isVac = r?.block_key === "VACATION";
            return (
              <tr key={w.week} className={isVac ? "vacation" : ""}>
                <td>{w.week}</td>
                <td>{w.start} — {w.end}</td>
                <td>{name}</td>
                <td>{(shiftByWeek[w.week] || []).join(", ") || "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
