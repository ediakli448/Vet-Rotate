"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then((d) => {
      if (d.user) router.replace(d.user.role === "admin" ? "/admin" : "/student");
    });
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const d = await res.json();
    if (!res.ok) { setError(d.error || "שגיאה"); return; }
    router.replace(d.user.role === "admin" ? "/admin" : "/student");
  }

  return (
    <div className="login-wrap card">
      <h1>Vet-Rotate</h1>
      <p className="muted">מערכת שיבוץ רוטציות קליניות — שנה ד' וטרינריה</p>
      <form onSubmit={submit}>
        <div className="field">
          <label>שם משתמש</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} style={{ width: "100%" }} autoFocus />
        </div>
        <div className="field">
          <label>סיסמה</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: "100%" }} />
        </div>
        {error && <p style={{ color: "#b00" }}>{error}</p>}
        <button className="primary" type="submit" style={{ width: "100%" }}>התחברות</button>
      </form>
      <p className="muted" style={{ marginTop: 16 }}>
        ניהול: admin / admin · סטודנט לדוגמה: student1 / 1234
      </p>
    </div>
  );
}
