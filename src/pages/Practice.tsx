import { ArrowRight, Play } from "lucide-react";
import { useEffect, useState } from "react";
import type { MathProblem, ProblemCategory } from "../../shared/types.ts";
import { ProblemSolver } from "../components/ProblemSolver.tsx";
import { PageTitle, Segmented } from "../components/ui.tsx";
import { CATEGORY, CATEGORY_IDS, DIFFICULTY, PROBLEMS } from "../data/content.ts";
import type { Attempt } from "../lib/progress.ts";
import { SLOT_OPTIONS, type SlotFilter } from "./Bank.tsx";

function sample<T>(xs: T[], n: number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
const pickMixed = () => CATEGORY_IDS.flatMap((c) => sample(PROBLEMS.filter((p) => p.category === c), 1));
const pickCategory = (c: ProblemCategory, slots: SlotFilter = "all") =>
  sample(PROBLEMS.filter((p) => p.category === c && (slots === "all" || p.answers.length === Number(slots))), 5);

export function PracticePage({ initial, clearInitial, record, askAi }: {
  initial: ProblemCategory | null; clearInitial: () => void; record: (a: Omit<Attempt, "at">) => void; askAi: (p: MathProblem) => void;
}) {
  const [set, setSet] = useState<MathProblem[] | null>(() => (initial ? pickCategory(initial) : null));
  const [i, setI] = useState(0);
  const [first, setFirst] = useState<Record<number, boolean>>({});
  const [slots, setSlots] = useState<SlotFilter>("all");
  useEffect(() => () => clearInitial(), []);
  const start = (s: MathProblem[]) => { setSet(s); setI(0); setFirst({}); scrollTo(0, 0); };

  if (!set) {
    return (
      <div className="page space-y-8">
        <PageTitle title="Chọn phiếu luyện tập">Làm xong mỗi câu, em biết ngay kết quả và xem được bài giải mẫu.</PageTitle>
        <section className="flex flex-col justify-between gap-5 rounded-2xl border border-rose-line bg-rose-soft p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-xl font-bold">Phiếu tổng hợp 3 câu</h2>
            <p className="mt-1 text-base text-slate-700">Mỗi dạng một câu. Em tự nhận ra dạng toán trước khi giải.</p>
          </div>
          <button type="button" className="btn bg-rose-ink text-white" onClick={() => start(pickMixed())}><Play className="size-4" /> Bắt đầu</button>
        </section>
        <section>
          <h2 className="mb-4 text-xl font-bold">Hoặc luyện 5 câu theo từng dạng</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {CATEGORY_IDS.map((c) => (
              <div key={c} className={`flex flex-col gap-4 rounded-2xl border p-5 ${CATEGORY[c].card}`}>
                <h3 className="text-lg font-bold">{CATEGORY[c].label}</h3>
                {c === "tong-hieu" && <Segmented label="Số đáp số" value={slots} onChange={setSlots} options={SLOT_OPTIONS} />}
                <button type="button" onClick={() => start(pickCategory(c, c === "tong-hieu" ? slots : "all"))} className="btn-plain mt-auto self-start">Bắt đầu luyện</button>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }
  if (i >= set.length) {
    const ok = Object.values(first).filter(Boolean).length;
    return (
      <div className="page max-w-2xl! space-y-5 text-center">
        <h1 className="text-3xl font-extrabold">Em làm đúng {ok}/{set.length} câu ngay lần đầu</h1>
        <ul className="card divide-y divide-slate-100 text-left">
          {set.map((p, k) => <li key={p.id} className="flex justify-between gap-3 px-4 py-3 text-base"><span>{p.title}</span><b className={first[k] ? "text-emerald-800" : "text-rose-800"}>{first[k] === undefined ? "Bỏ qua" : first[k] ? "Đúng" : "Chưa đúng"}</b></li>)}
        </ul>
        <button type="button" className="btn-primary" onClick={() => setSet(null)}>Chọn phiếu khác</button>
      </div>
    );
  }
  const p = set[i];
  return (
    <div className="page max-w-3xl! space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Câu {i + 1}/{set.length}</h1>
        <button type="button" className="text-sm font-semibold text-brand hover:underline" onClick={() => setSet(null)}>Dừng luyện tập</button>
      </div>
      <section className="card p-5 sm:p-7">
        <p className="mb-2 text-sm font-semibold text-slate-600">Mức độ: {DIFFICULTY[p.difficulty]}</p>
        <ProblemSolver key={p.id} problem={p} record={record} askAi={askAi} onChecked={(ok) => setFirst((f) => (i in f ? f : { ...f, [i]: ok }))}
          footer={(_w, checked) => (
            <div className="flex justify-end border-t border-slate-200 pt-4">
              <button type="button" className={checked ? "btn-primary" : "btn-plain"} onClick={() => { setI(i + 1); scrollTo(0, 0); }}>
                {i + 1 === set.length ? "Xem kết quả" : checked ? "Câu tiếp theo" : "Bỏ qua câu này"} <ArrowRight className="size-4" />
              </button>
            </div>
          )} />
      </section>
    </div>
  );
}
