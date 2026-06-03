"use client";
import React, { useEffect, useState } from "react";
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
  const params = new URLSearchParams(window.location.search);
  const e = params.get("error");
  if (e === "domain") setError("Only @mail.huji.ac.il accounts are allowed.");
  else if (e === "unverified") setError("Your Google email is not verified.");
  else if (e === "config") setError("Google login is not configured yet.");
  else if (e) setError("Google sign-in failed. Please try again.");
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
  if (!res.ok) { setError(d.error || "Login failed"); return; }
  router.replace(d.user.role === "admin" ? "/admin" : "/student");
}

return React.createElement("div", { className: "login-wrap card" },
                           React.createElement("h1", null, "Vet-Rotate"),
                           React.createElement("p", { className: "muted" }, "Veterinary clinical rotation scheduling"),
                           React.createElement("form", { onSubmit: submit },
                                               React.createElement("div", { className: "field" },
                                                                   React.createElement("label", null, "Username"),
                                                                   React.createElement("input", { value: username, onChange: (e: any) => setUsername(e.target.value), style: { width: "100%" }, autoFocus: true })
                                                                   ),
                                               React.createElement("div", { className: "field" },
                                                                   React.createElement("label", null, "Password"),
                                                                   React.createElement("input", { type: "password", value: password, onChange: (e: any) => setPassword(e.target.value), style: { width: "100%" } })
                                                                   ),
                                               error ? React.createElement("p", { style: { color: "#b00" } }, error) : null,
                                               React.createElement("button", { className: "primary", type: "submit", style: { width: "100%" } }, "Log in")
                                               ),
                           React.createElement("div", { style: { marginTop: 16, textAlign: "center" } },
                                               React.createElement("a", { href: "/api/auth/google/start", className: "primary", style: { display: "block", width: "100%", padding: "10px 0", background: "#fff", color: "#3c4043", border: "1px solid #dadce0", borderRadius: 6, textDecoration: "none", textAlign: "center", boxSizing: "border-box" } }, "Sign in with Google (students)")
                                               ),
                           React.createElement("p", { className: "muted", style: { marginTop: 16 } }, "Students: sign in with your @mail.huji.ac.il Google account.")
                           );
}
