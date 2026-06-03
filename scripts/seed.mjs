import { createClient } from "@libsql/client";
import path from "path";
import fs from "fs";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
let d;
if (url) {
  d = createClient({ url, authToken });
} else {
  const DATA_DIR = path.join(process.cwd(), "data");
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  d = createClient({ url: "file:" + path.join(DATA_DIR, "vetrotate.db") });
}

await d.batch([
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL, name TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS preferences (student_id INTEGER PRIMARY KEY, unavailable_dates TEXT NOT NULL DEFAULT '[]', choice1 TEXT NOT NULL DEFAULT '[]', choice2 TEXT NOT NULL DEFAULT '[]', choice3 TEXT NOT NULL DEFAULT '[]', submitted INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS schedule (id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER NOT NULL, week INTEGER NOT NULL, block_key TEXT NOT NULL, course_code TEXT, UNIQUE(student_id, week))`,
  `CREATE TABLE IF NOT EXISTS shifts (id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER NOT NULL, week INTEGER NOT NULL, type TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `INSERT INTO settings(key,value) SELECT 'published','0' WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='published')`,
], "write");

const YEAR_START = new Date("2025-09-07T00:00:00");
const weekStart = (w) => { const x = new Date(YEAR_START); x.setDate(x.getDate() + (w - 1) * 7); return x.toISOString().slice(0, 10); };
const dayOf = (w, i) => { const x = new Date(weekStart(w) + "T00:00:00"); x.setDate(x.getDate() + i); return x.toISOString().slice(0, 10); };

const C1 = ["65796", "65797", "65798", "65799", "65806"];
const C2 = ["65775", "65822", "65807", "65722", "65808", "65844"];
const C3 = ["C3_INTERNAL", "C3_SURGERY", "C3_EMERGENCY", "C3_EQUINE", "C3_ANESTHESIA", "C3_DERMA", "C3_OPHTHO", "C3_NEURO", "C3_TRIO", "C3_ONCO", "65760"];
const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

async function upsertUser(username, password, role, name) {
  const r = await d.execute({
    sql: `INSERT INTO users(username,password,role,name) VALUES(?,?,?,?)
          ON CONFLICT(username) DO UPDATE SET password=excluded.password, name=excluded.name RETURNING id`,
    args: [username, password, role, name],
  });
  return Number(r.rows[0].id);
}

await upsertUser("admin", "admin", "admin", "מנהל מערכת");

const names = ["נועה כהן","איתי לוי","מאיה פרץ","יואב ביטון","שירה אזולאי","דניאל מזרחי","תמר אברהם","עומר דהן","יעל פרידמן","אורי שמש","הילה רוזן","אדם נחום","רוני גבע","ליאור חדד","גל ברק","עדן לוטנברג"];
for (let i = 0; i < names.length; i++) {
  const id = await upsertUser(`student${i + 1}`, "1234", "student", names[i]);
  const w1 = 1 + Math.floor(Math.random() * 26);
  let w2 = 1 + Math.floor(Math.random() * 26); if (w2 === w1) w2 = (w2 % 26) + 1;
  const unavailable = [];
  for (const w of [w1, w2]) for (let dd = 0; dd < 7; dd++) unavailable.push(dayOf(w, dd));
  await d.execute({
    sql: `INSERT INTO preferences(student_id,unavailable_dates,choice1,choice2,choice3,submitted) VALUES(?,?,?,?,?,1)
          ON CONFLICT(student_id) DO UPDATE SET unavailable_dates=excluded.unavailable_dates, choice1=excluded.choice1, choice2=excluded.choice2, choice3=excluded.choice3, submitted=1`,
    args: [id, JSON.stringify(unavailable), JSON.stringify(shuffle(C1)), JSON.stringify(shuffle(C2)), JSON.stringify(shuffle(C3))],
  });
}

console.log("Seed complete:", names.length, "students + admin (admin/admin). target:", url ? "Turso" : "local file");
