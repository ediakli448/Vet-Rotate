import React from "react";

export const dynamic = "force-dynamic";

export default function PendingPage() {
  const box = { maxWidth: 480, margin: "80px auto", padding: 24, border: "1px solid #ddd", borderRadius: 8, textAlign: "center" as const, fontFamily: "sans-serif" };
  return React.createElement(
    "div",
    { style: box },
    React.createElement("h1", { style: { marginBottom: 12 } }, "Vet-Rotate"),
    React.createElement("h2", { style: { fontSize: 18, marginBottom: 16 } }, "Account pending approval"),
    React.createElement("p", { style: { color: "#555", lineHeight: 1.6 } }, "You signed in successfully with your university Google account. An administrator must approve your access before you can use the system. Please try signing in again later."),
    React.createElement("p", { style: { marginTop: 24 } }, React.createElement("a", { href: "/", style: { color: "#0a58ca" } }, "Back to login"))
    );
}
