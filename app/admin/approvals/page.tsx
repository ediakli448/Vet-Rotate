"use client";
import React, { useEffect, useState } from "react";

type Pending = { id: number; name: string; email: string; username: string };

export default function ApprovalsPage() {
  const [list, setList] = useState<Pending[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

async function load() {
  setLoading(true);
  const res = await fetch("/api/admin/pending");
  if (res.ok) {
    const data = await res.json();
    setList(data.pending || []);
  } else {
    setMsg("Not authorized or failed to load.");
  }
  setLoading(false);
}

useEffect(() => { load(); }, []);

async function act(id: number, action: string) {
  await fetch("/api/admin/pending", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }) });
  await load();
}

const rows = list.map((p) =>
  React.createElement("tr", { key: p.id },
                      React.createElement("td", { style: { padding: 8, borderBottom: "1px solid #eee" } }, p.name),
                      React.createElement("td", { style: { padding: 8, borderBottom: "1px solid #eee" } }, p.email || p.username),
                      React.createElement("td", { style: { padding: 8, borderBottom: "1px solid #eee" } },
                                          React.createElement("button", { onClick: () => act(p.id, "approve"), style: { marginInlineEnd: 8 } }, "Approve"),
                                          React.createElement("button", { onClick: () => act(p.id, "reject") }, "Reject")
                                          )
                      )
                      );

return React.createElement("div", { style: { maxWidth: 720, margin: "40px auto", fontFamily: "sans-serif" } },
                           React.createElement("h1", null, "Pending student approvals"),
                           React.createElement("p", null, React.createElement("a", { href: "/admin", style: { color: "#0a58ca" } }, "Back to admin")),
                           loading ? React.createElement("p", null, "Loading...") :
                           list.length === 0 ? React.createElement("p", null, msg || "No pending students.") :
                           React.createElement("table", { style: { width: "100%", borderCollapse: "collapse", marginTop: 16 } },
                                               React.createElement("thead", null,
                                                                   React.createElement("tr", null,
                                                                                       React.createElement("th", { style: { textAlign: "left", padding: 8 } }, "Name"),
                                                                                       React.createElement("th", { style: { textAlign: "left", padding: 8 } }, "Email"),
                                                                                       React.createElement("th", { style: { textAlign: "left", padding: 8 } }, "Action")
                                                                                       )
                                                                   ),
                                               React.createElement("tbody", null, rows)
                                               )
                           );
}
