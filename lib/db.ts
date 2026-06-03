import { createClient, type Client } from "@libsql/client";
import path from "path";
import fs from "fs";

let _db: Client | null = null;
let _initDone: Promise<void> | null = null;

function makeClient(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (url) return createClient({ url, authToken });
  // נפילה מקומית לפיתוח — קובץ libSQL מקומי
  const DATA_DIR = path.join(process.cwd(), "data");
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  return createClient({ url: "file:" + path.join(DATA_DIR, "vetrotate.db") });
}

export function db(): Client {
  if (!_db) _db = makeClient();
  return _db;
}

export async function ensureInit(): Promise<void> {
  if (_initDone) return _initDone;
  _initDone = (async () => {
    const d = db();
    await d.batch([
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin','student')),
        name TEXT NOT NULL )`,
      `CREATE TABLE IF NOT EXISTS preferences (
        student_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        unavailable_dates TEXT NOT NULL DEFAULT '[]',
        choice1 TEXT NOT NULL DEFAULT '[]',
        choice2 TEXT NOT NULL DEFAULT '[]',
        choice3 TEXT NOT NULL DEFAULT '[]',
        submitted INTEGER NOT NULL DEFAULT 0 )`,
      `CREATE TABLE IF NOT EXISTS schedule (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        week INTEGER NOT NULL,
        block_key TEXT NOT NULL,
        course_code TEXT,
        UNIQUE(student_id, week) )`,
      `CREATE TABLE IF NOT EXISTS shifts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        week INTEGER NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('ER','DEPT')) )`,
      `CREATE TABLE IF NOT EXISTS settings ( key TEXT PRIMARY KEY, value TEXT NOT NULL )`,
      `INSERT INTO settings(key,value) SELECT 'published','0'
         WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='published')`,
    ], "write");
  })();
  return _initDone;
}

export async function getSetting(key: string): Promise<string | null> {
  await ensureInit();
  const r = await db().execute({ sql: "SELECT value FROM settings WHERE key=?", args: [key] });
  return (r.rows[0]?.value as string) ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await ensureInit();
  await db().execute({
    sql: "INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    args: [key, value],
  });
}
