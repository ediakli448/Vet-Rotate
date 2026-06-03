"use client";
import { useRouter } from "next/navigation";

export default function TopBar({ title, name }: { title: string; name?: string }) {
  const router = useRouter();
  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.replace("/");
  }
  return (
    <header className="topbar">
      <div><strong>Vet-Rotate</strong> · {title}</div>
      <div>
        {name && <span style={{ marginInlineEnd: 12 }}>{name}</span>}
        <button onClick={logout}>התנתקות</button>
      </div>
    </header>
  );
}
