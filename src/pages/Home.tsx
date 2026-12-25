import { ArrowRight, BookOpen, ClipboardList, PencilRuler, Puzzle } from "lucide-react";
import type { MathProblem } from "../../shared/types.ts";
import type { Route } from "../App.tsx";
import { CATEGORY, FOUR_STEPS, LESSONS, PROBLEMS } from "../data/content.ts";

export function HomePage({ go, askAi, openProblem }: {
  go: (r: Route) => void; askAi: (p: MathProblem) => void; openProblem: (id: string) => void;
}) {
  const daily = PROBLEMS[(Math.floor(Date.now() / 86_400_000) * 37) % PROBLEMS.length];
  const cards = [
    { id: "kien-thuc" as Route, icon: BookOpen, title: "Kiến thức", sub: "Kiến thức cần nhớ", meta: `${LESSONS.length} chuyên đề trọng tâm`, cls: "bg-amber-soft border-amber-line", ink: "text-amber-ink" },
    { id: "dang-toan" as Route, icon: Puzzle, title: "Dạng toán", sub: "3 dạng toán trọng tâm", meta: `${PROBLEMS.length} bài toán có lời văn`, cls: "bg-leaf-soft border-leaf-line", ink: "text-leaf" },
    { id: "luyen-tap" as Route, icon: PencilRuler, title: "Luyện tập", sub: "Phiếu 3 câu hoặc theo từng dạng", meta: "Biết kết quả ngay, có gợi ý từng bước", cls: "bg-rose-soft border-rose-line", ink: "text-rose-ink" },
    { id: "giao-bai" as Route, icon: ClipboardList, title: "Giao bài", sub: "Dành cho giáo viên", meta: "Tạo phiếu, chấm bài, xem báo cáo", cls: "bg-brand-soft border-brand-line", ink: "text-brand" },
  ];
  return (
    <div className="page space-y-12">
      <section className="grid items-center gap-8 lg:grid-cols-2">
        <div>
          <p className="mb-3 text-sm font-semibold text-brand">Toán lớp 4 · Kết nối tri thức với cuộc sống</p>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">MathBoost 4</h1>
          <p className="mt-3 text-lg font-semibold text-brand sm:text-xl">Cùng học – Cùng giải toán – Cùng tiến bộ</p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">Em rèn giải toán có lời văn theo 4 bước, nhìn đề bằng sơ đồ đoạn thẳng và nhận gợi ý khi cần.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button type="button" onClick={() => go("luyen-tap")} className="btn-primary">Bắt đầu luyện tập <ArrowRight className="size-4" /></button>
            <button type="button" onClick={() => go("nop-bai")} className="btn-plain">Làm phiếu cô giao</button>
          </div>
        </div>
        <img src="/images/hero.jpg" width={1200} height={800} alt="Hai học sinh lớp 4 cùng nhau giải toán" className="aspect-[4/3] w-full rounded-2xl border border-brand-line object-cover" />
      </section>

      <section>
        <h2 className="mb-5 text-xl font-bold sm:text-2xl">Bản đồ học tập</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {cards.map(({ icon: Icon, ...c }) => (
            <button key={c.id} type="button" onClick={() => go(c.id)} className={`rounded-2xl border p-6 text-center transition-transform hover:-translate-y-0.5 ${c.cls}`}>
              <Icon className={`mx-auto mb-2 size-7 ${c.ink}`} aria-hidden />
              <span className="block font-display text-lg font-extrabold">{c.title}</span>
              <span className={`block text-sm font-medium ${c.ink}`}>{c.sub}</span>
              <span className="mt-2 block text-sm text-slate-600">{c.meta}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-5 text-xl font-bold sm:text-2xl">4 bước giải toán có lời văn</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FOUR_STEPS.map((s, i) => (
            <li key={s.title} className="card p-5">
              <span className="text-sm font-semibold text-brand">Bước {i + 1}</span>
              <h3 className="mt-1 text-base font-bold">{s.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{s.detail}</p>
              <p className="mt-3 text-sm text-slate-700 italic">“{s.ask}”</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <h2 className="text-lg font-bold">Thử thách hôm nay: {daily.title}</h2>
          <p className="mt-1 text-sm text-slate-600">{CATEGORY[daily.category].label}</p>
          <p className="mt-3 text-lg leading-relaxed">{daily.prompt}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <button type="button" onClick={() => openProblem(daily.id)} className="btn-primary">Em làm thử</button>
          <button type="button" onClick={() => askAi(daily)} className="btn-plain">Hỏi Trợ lý AI</button>
        </div>
      </section>
    </div>
  );
}
