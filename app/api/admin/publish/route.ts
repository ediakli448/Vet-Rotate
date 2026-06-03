import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { setSetting, getSetting } from "@/lib/db";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "לא מורשה" }, { status: 401 });
  const { published } = await req.json().catch(() => ({ published: null }));
  const next = published === null ? ((await getSetting("published")) === "1" ? "0" : "1") : published ? "1" : "0";
  await setSetting("published", next);
  return NextResponse.json({ ok: true, published: next === "1" });
}
