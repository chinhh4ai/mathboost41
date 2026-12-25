import { CheckCircle2, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { Difficulty, MathProblem, ProblemCategory } from "../../shared/types.ts";
import { ProblemSolver } from "../components/ProblemSolver.tsx";
import { PageTitle, Segmented } from "../components/ui.tsx";
import { CATEGORY, CATEGORY_IDS, DIFFICULTY, PROBLEMS } from "../data/content.ts";
import type { Attempt, Progress } from "../lib/progress.ts";

export type SlotFilter = "all" | "1" | "2";
export const SLOT_OPTIONS: { id: SlotFilter; label: string }[] = [
  { id: "all", label: "Tất cả" }, { id: "1", label: "1 đáp số" }, { id: "2", label: "2 đáp số" },
];

export function useProblemFilter() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<ProblemCategory | "all">("all");
  const [level, setLevel] = useState<Difficulty | "all">("all");
  const [slots, setSlots] = useState<SlotFilter>("all");
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROBLEMS.filter((p) =>
      (cat === "all" || p.category === cat) && (level === "all" || p.difficulty === level) &&
      (slots === "all" || p.answers.length === Number(slots)) && (!q || `${p.title} ${p.prompt}`.toLowerCase().includes(q)));
  }, [query, cat, level, slots]);
  const controls = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" aria-hidden />
          <input type="search" aria-label="Tìm bài toán" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo từ khóa: sách, gạo, tuổi…" className="field w-full pl-9" />
        </div>
        <select aria-label="Mức độ" className="field" value={level} onChange={(e) => setLevel(e.target.value as Difficulty)}>
          <option value="all">Mọi mức độ</option>
          {Object.entries(DIFFICULTY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented label="Dạng toán" value={cat} onChange={(c) => { setCat(c); if (c !== "tong-hieu") setSlots("all"); }}
          options={[{ id: "all", label: `Tất cả (${PROBLEMS.length})` }, ...CATEGORY_IDS.map((c) => ({ id: c, label: `${CATEGORY[c].label} (${PROBLEMS.filter((p) => p.category === c).length})` }))]} />
        {cat === "tong-hieu" && <Segmented label="Số đáp số" value={slots} onChange={setSlots} options={SLOT_OPTIONS} />}
      </div>
    </div>
  );
  return { list, controls };
}

export function BankPage({ initialId, progress, record, askAi, save }: {
  initialId: string | null; progress: Progress; record: (a: Omit<Attempt, "at">) => void; askAi: (p: MathProblem) => void;
  save: (x: { title: string; prompt: string; work: string }) => void;
}) {
  const { list, controls } = useProblemFilter();
  const [id, setId] = useState(initialId ?? PROBLEMS[0].id);
  const [savedId, setSavedId] = useState<string | null>(null);
  const solved = useMemo(() => new Set(progress.attempts.filter((a) => a.correct).map((a) => a.problemId)), [progress.attempts]);
  const p = list.find((x) => x.id === id) ?? list[0];
  return (
    <div className="page space-y-6">
      <PageTitle title="Kho bài toán có lời văn">Chọn dạng toán và mức độ, tự làm rồi kiểm tra. Mở gợi ý khi em thật sự cần.</PageTitle>
      <div className="card p-4">{controls}</div>
      {!p ? <p className="card p-8 text-center text-slate-600">Không có bài nào phù hợp. Em thử bỏ bớt bộ lọc nhé.</p> : (
        <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
          <ul className="card max-h-72 divide-y divide-slate-100 overflow-y-auto lg:max-h-[75vh]">
            {list.map((x) => (
              <li key={x.id}>
                <button type="button" aria-current={x.id === p.id} onClick={() => setId(x.id)} className={`w-full px-4 py-3 text-left ${x.id === p.id ? "bg-brand-soft" : "hover:bg-slate-50"}`}>
                  <span className="flex justify-between gap-2 text-base font-bold">{x.title}{solved.has(x.id) && <CheckCircle2 className="size-5 shrink-0 text-emerald-700" aria-label="Đã giải đúng" />}</span>
                  <span className="text-sm text-slate-600">{CATEGORY[x.category].label}, {DIFFICULTY[x.difficulty].toLowerCase()}, {x.answers.length} đáp số</span>
                </button>
              </li>
            ))}
          </ul>
          <section className="card p-5 sm:p-7">
            <p className={`text-sm font-semibold ${CATEGORY[p.category].ink}`}>{CATEGORY[p.category].label}</p>
            <h2 className="mb-3 text-2xl font-bold">{p.title}</h2>
            <ProblemSolver key={p.id} problem={p} record={record} askAi={askAi} showDiagram
              footer={(work) => work.trim() && (
                <button type="button" className="btn-plain" disabled={savedId === p.id} onClick={() => { save({ title: p.title, prompt: p.prompt, work }); setSavedId(p.id); }}>
                  {savedId === p.id ? "Đã lưu vào Góc tiến bộ" : "Lưu bài nháp vào Góc tiến bộ"}
                </button>
              )} />
          </section>
        </div>
      )}
    </div>
  );
}
