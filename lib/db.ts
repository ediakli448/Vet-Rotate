import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, "vetrotate.db");

let _db: Database.Database | null = null;

export function db(): Database.Database {
  if (_db) return _db;
  _db = new Database(DB_PATH);
  _db.pragma("journal_mode = WAL");
  init(_db);
  return _db;
}

function init(d: Database.Database) {
  d.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','student')),
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS preferences (
      student_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      unavailable_dates TEXT NOT NULL DEFAULT '[]', -- JSON array of YYYY-MM-DD
      choice1 TEXT NOT NULL DEFAULT '[]', -- JSON ranked array of course codes
      choice2 TEXT NOT NULL DEFAULT '[]',
      choice3 TEXT NOT NULL DEFAULT '[]',
      submitted INTEGER NOT NULL DEFAULT 0
    );

    -- שיבוץ סופי: שורה לכל סטודנט+שבוע
    CREATE TABLE IF NOT EXISTS schedule (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      week INTEGER NOT NULL,
      block_key TEXT NOT NULL,
      course_code TEXT,          -- עבור בלוקי בחירה
      UNIQUE(student_id, week)
    );

    -- תורנויות: שורה לכל תורנות
    CREATE TABLE IF NOT EXISTS shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      week INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('ER','DEPT'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  const pub = d.prepare("SELECT value FROM settings WHERE key='published'").get();
  if (!pub) d.prepare("INSERT INTO settings(key,value) VALUES('published','0')").run();
}

export function getSetting(key: string): string | null {
  const row = db().prepare("SELECT value FROM settings WHERE key=?").get(key) as { value: string } | undefined;
  return row?.value ?? null;
}
export function setSetting(key: string, value: string) {
  db().prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(key, value);
}
