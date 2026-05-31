import { NextRequest, NextResponse } from "next/server";
import { login, setSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();
  const user = await login(username, password);
  if (!user) return NextResponse.json({ error: "שם משתמש או סיסמה שגויים" }, { status: 401 });
  await setSession(user.id);
  return NextResponse.json({ user });
}
