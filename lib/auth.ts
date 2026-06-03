import { cookies } from "next/headers";
import { db, ensureInit } from "./db";
import type { User } from "./types";

const COOKIE = "vr_session";

export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id) return null;
  await ensureInit();
  const r = await db().execute({ sql: "SELECT id, username, role, name FROM users WHERE id=?", args: [Number(id)] });
  const row = r.rows[0] as unknown as User | undefined;
  return row ?? null;
}

export async function setSession(userId: number) {
  const jar = await cookies();
  jar.set(COOKIE, String(userId), { httpOnly: true, sameSite: "lax", path: "/" });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function login(username: string, password: string): Promise<User | null> {
  await ensureInit();
  const r = await db().execute({
    sql: "SELECT id, username, role, name FROM users WHERE username=? AND password=?",
    args: [username, password],
  });
  return (r.rows[0] as unknown as User) ?? null;
}
