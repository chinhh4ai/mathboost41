import { type ReactNode, useEffect, useState } from "react";
import { api, messageOf } from "../lib/api.ts";
import { ErrorNote } from "./ui.tsx";

export function TeacherGate({ children }: { children: ReactNode }) {
  const [ok, setOk] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<{ teacher: boolean }>("/me").then((r) => setOk(r.teacher), (e) => { setError(messageOf(e)); setOk(false); });
  }, []);
  if (ok === null) return <p className="page text-slate-600">Đang tải…</p>;
  if (ok) return children;
  return (
    <div className="page max-w-md!">
      <form className="card space-y-4 p-6 sm:p-8" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await api("/login", "POST", { password });
          setOk(true);
        } catch (err) {
          setError(messageOf(err));
        } finally {
          setBusy(false);
        }
      }}>
        <h1 className="text-2xl font-extrabold">Góc Giáo viên</h1>
        <p className="text-base text-slate-600">Đăng nhập để giao phiếu, chấm bài và xem báo cáo của lớp.</p>
        <label className="block"><span className="mb-1 block text-sm font-semibold">Mật khẩu giáo viên</span>
          <input type="password" autoComplete="current-password" className="field w-full text-base" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn-primary w-full" disabled={busy || !password}>Đăng nhập</button>
      </form>
    </div>
  );
}
