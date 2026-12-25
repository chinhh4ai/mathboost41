import { Menu, X } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import type { MathProblem, ProblemCategory } from "../shared/types.ts";
import { type Attempt, EMPTY, loadProgress, saveProgress } from "./lib/progress.ts";
import { BankPage } from "./pages/Bank.tsx";
import { HomePage } from "./pages/Home.tsx";
import { LearnPage } from "./pages/Learn.tsx";
import { PracticePage } from "./pages/Practice.tsx";
import { ProgressPage } from "./pages/Progress.tsx";
import { SubmitPage } from "./pages/Submit.tsx";
import { TutorPage } from "./pages/Tutor.tsx";

const TeacherPage = lazy(() => import("./pages/Teacher.tsx"));
const ReportPage = lazy(() => import("./pages/Report.tsx"));

export type Route = "trang-chu" | "kien-thuc" | "dang-toan" | "luyen-tap" | "giao-bai" | "bao-cao" | "tro-ly-ai" | "tien-bo" | "nop-bai";
const ROUTES: Route[] = ["trang-chu", "kien-thuc", "dang-toan", "luyen-tap", "giao-bai", "bao-cao", "tro-ly-ai", "tien-bo", "nop-bai"];
const NAV: { id: Route; label: string }[] = [
  { id: "trang-chu", label: "Trang chủ" },
  { id: "kien-thuc", label: "Kiến thức" },
  { id: "dang-toan", label: "Dạng toán" },
  { id: "luyen-tap", label: "Luyện tập" },
  { id: "giao-bai", label: "Giao bài" },
  { id: "bao-cao", label: "Báo cáo" },
];

const readRoute = (): Route => {
  const h = location.hash.replace(/^#\/?/, "") as Route;
  return ROUTES.includes(h) ? h : "trang-chu";
};
const readSheet = () => new URLSearchParams(location.search).get("phieu")?.trim() || null;

export function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [sheet, setSheet] = useState<string | null>(readSheet);
  const [progress, setProgress] = useState(loadProgress);
  const [menu, setMenu] = useState(false);
  const [aiProblem, setAiProblem] = useState<MathProblem | null>(null);
  const [bankId, setBankId] = useState<string | null>(null);
  const [practice, setPractice] = useState<ProblemCategory | null>(null);

  useEffect(() => saveProgress(progress), [progress]);
  useEffect(() => {
    const sync = () => {
      setRoute(readRoute());
      setSheet(readSheet());
    };
    addEventListener("popstate", sync);
    return () => removeEventListener("popstate", sync);
  }, []);

  const go = useCallback((r: Route) => {
    history.pushState(null, "", `${location.pathname}#/${r}`);
    setSheet(null);
    setRoute(r);
    setMenu(false);
    scrollTo(0, 0);
  }, []);
  const openSheet = (id: string) => {
    history.pushState(null, "", `${location.pathname}?phieu=${encodeURIComponent(id)}`);
    setSheet(id);
    scrollTo(0, 0);
  };
  const askAi = (p: MathProblem) => {
    setAiProblem(p);
    go("tro-ly-ai");
  };
  const record = (a: Omit<Attempt, "at">) =>
    setProgress((p) => ({ ...p, attempts: [{ ...a, at: new Date().toISOString() }, ...p.attempts].slice(0, 300) }));
  const savePortfolio = (item: { title: string; prompt: string; work: string }) =>
    setProgress((p) => ({ ...p, portfolio: [{ ...item, id: crypto.randomUUID?.() ?? String(Date.now()), at: new Date().toISOString() }, ...p.portfolio].slice(0, 80) }));

  // Mở từ link cô gửi: chỉ hiện phiếu bài tập, không có thanh điều hướng.
  if (sheet) return <SubmitPage key={sheet} sheetId={sheet} onExit={() => go("trang-chu")} />;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <button type="button" onClick={() => go("trang-chu")} className="font-display text-lg font-extrabold whitespace-nowrap text-brand">MathBoost 4</button>
          <nav aria-label="Điều hướng chính" className="hidden h-full items-center gap-6 md:flex">
            {NAV.map((n) => (
              <button key={n.id} type="button" onClick={() => go(n.id)} aria-current={route === n.id ? "page" : undefined}
                className={`h-full border-b-2 pt-0.5 text-sm font-medium whitespace-nowrap ${route === n.id ? "border-brand text-brand" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
                {n.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => go("tro-ly-ai")} className="btn bg-grape text-white hover:bg-grape-dark">Trợ lý AI</button>
            <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu" className="rounded-lg p-2.5 text-slate-700 hover:bg-slate-100 md:hidden">
              {menu ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        {menu && (
          <nav aria-label="Điều hướng di động" className="border-t border-slate-200 px-4 py-2 md:hidden">
            {NAV.map((n) => (
              <button key={n.id} type="button" onClick={() => go(n.id)}
                className={`block w-full rounded-lg px-3 py-3 text-left text-base font-medium ${route === n.id ? "bg-brand-soft text-brand" : "text-slate-700"}`}>{n.label}</button>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Suspense fallback={<p className="page text-slate-600">Đang tải…</p>}>
          {route === "trang-chu" && <HomePage go={go} askAi={askAi} openProblem={(id) => { setBankId(id); go("dang-toan"); }} />}
          {route === "kien-thuc" && (
            <LearnPage done={progress.lessons}
              toggle={(id) => setProgress((p) => ({ ...p, lessons: p.lessons.includes(id) ? p.lessons.filter((x) => x !== id) : [...p.lessons, id] }))}
              practice={(c) => { setPractice(c); go("luyen-tap"); }} />
          )}
          {route === "dang-toan" && <BankPage key={bankId} initialId={bankId} progress={progress} record={record} askAi={askAi} save={savePortfolio} />}
          {route === "luyen-tap" && <PracticePage key={practice} initial={practice} clearInitial={() => setPractice(null)} record={record} askAi={askAi} />}
          {route === "tro-ly-ai" && <TutorPage problem={aiProblem} clearProblem={() => setAiProblem(null)} onTurn={() => setProgress((p) => ({ ...p, aiTurns: p.aiTurns + 1 }))} save={savePortfolio} />}
          {route === "tien-bo" && (
            <ProgressPage progress={progress} rename={(name) => setProgress((p) => ({ ...p, name }))}
              removeItem={(id) => setProgress((p) => ({ ...p, portfolio: p.portfolio.filter((x) => x.id !== id) }))} reset={() => setProgress(EMPTY)} />
          )}
          {route === "nop-bai" && <OpenSheet onOpen={openSheet} />}
          {route === "giao-bai" && <TeacherPage go={go} />}
          {route === "bao-cao" && <ReportPage go={go} />}
        </Suspense>
      </main>

      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:px-6">
          <p className="font-medium">MathBoost 4 · Cùng học – Cùng giải toán – Cùng tiến bộ</p>
          <div className="flex gap-5">
            <button type="button" onClick={() => go("nop-bai")} className="hover:text-slate-900">Nhập mã phiếu</button>
            <button type="button" onClick={() => go("tien-bo")} className="hover:text-slate-900">Góc tiến bộ</button>
          </div>
        </div>
      </footer>
    </div>
  );
}

function OpenSheet({ onOpen }: { onOpen: (id: string) => void }) {
  const [code, setCode] = useState("");
  return (
    <form className="page max-w-lg! space-y-4" onSubmit={(e) => {
      e.preventDefault();
      // Dán cả đường link cũng được.
      const id = /phieu=([\w-]+)/.exec(code)?.[1] ?? code.trim();
      if (id) onOpen(id);
    }}>
      <h1 className="text-3xl font-extrabold">Làm phiếu cô giao</h1>
      <label className="block text-base font-semibold" htmlFor="code">Mã phiếu hoặc đường link cô gửi</label>
      <input id="code" className="field w-full text-base" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
      <button className="btn-primary w-full" disabled={!code.trim()}>Mở phiếu bài tập</button>
    </form>
  );
}
