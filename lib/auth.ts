import { cookies } from "next/headers";
import { db } from "./db";
import type { User } from "./types";

const COOKIE = "vr_session";

export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id) return null;
  const row = db().prepare("SELECT id, username, role, name FROM users WHERE id=?").get(Number(id)) as User | undefined;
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

export function login(username: string, password: string): User | null {
  const row = db().prepare("SELECT id, username, role, name FROM users WHERE username=? AND password=?").get(username, password) as User | undefined;
  return row ?? null;
}
