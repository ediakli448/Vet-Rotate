import { NextRequest, NextResponse } from "next/server";
import { db, ensureInit } from "@/lib/db";

const ALLOWED_DOMAIN = "mail.huji.ac.il";

function decodeJwtPayload(token: string): any {
  const part = token.split(".")[1];
  const json = Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
  return JSON.parse(json);
}

export async function GET(req: NextRequest) {
  const base = process.env.APP_URL || req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.redirect(base + "/?error=google");

const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return NextResponse.redirect(base + "/?error=config");

const redirectUri = base + "/api/auth/google/callback";
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return NextResponse.redirect(base + "/?error=google");
  const tokens = await tokenRes.json();
  const payload = decodeJwtPayload(tokens.id_token);
  const email = (payload.email || "").toLowerCase();
  const verified = payload.email_verified === true || payload.email_verified === "true";
  const googleId = payload.sub;
  const name = payload.name || email.split("@")[0];

if (!email || !verified) return NextResponse.redirect(base + "/?error=unverified");
  if (!email.endsWith("@" + ALLOWED_DOMAIN)) return NextResponse.redirect(base + "/?error=domain");

await ensureInit();
  const d = db();
  let r = await d.execute({ sql: "SELECT id, status, google_id FROM users WHERE email=? OR username=?", args: [email, email] });
  let row = r.rows[0] as any;
  if (!row) {
    const ins = await d.execute({
      sql: "INSERT INTO users(username,password,role,name,email,google_id,status) VALUES (?,?,?,?,?,?,?) RETURNING id, status",
      args: [email, "", "student", name, email, googleId, "pending"],
    });
    row = ins.rows[0] as any;
  } else if (!row.google_id) {
    await d.execute({ sql: "UPDATE users SET google_id=? WHERE id=?", args: [googleId, row.id] });
  }

const id = Number(row.id);
  const status = String(row.status);
  if (status !== "active") return NextResponse.redirect(base + "/pending");

const res = NextResponse.redirect(base + "/student");
  res.cookies.set("vr_session", String(id), { httpOnly: true, sameSite: "lax", path: "/" });
  return res;
}
