import { Printer, Trash2 } from "lucide-react";
import { useState } from "react";
import { PageTitle } from "../components/ui.tsx";
import { CATEGORY, CATEGORY_IDS, LESSONS } from "../data/content.ts";
import { fmtDate, pct } from "../lib/api.ts";
import { type Progress, streakOf } from "../lib/progress.ts";

export function ProgressPage({ progress: p, rename, removeItem, reset }: { progress: Progress; rename: (n: string) => void; removeItem: (id: string) => void; reset: () => void }) {
  const [ask, setAsk] = useState(false);
  const solved = new Set(p.attempts.filter((a) => a.correct).map((a) => a.problemId)).size;
  const ok = p.attempts.filter((a) => a.correct).length;
  const streak = streakOf(p.attempts);
  const badges = [
    { name: "Khởi đầu", how: "Giải đúng 1 bài", got: solved >= 1 },
    { name: "Chăm chỉ", how: "Giải đúng 10 bài", got: solved >= 10 },
    { name: "Vững kiến thức", how: `Nhớ đủ ${LESSONS.length} chuyên đề`, got: p.lessons.length === LESSONS.length },
    { name: "Tự lực", how: "5 bài đúng không cần gợi ý", got: p.attempts.filter((a) => a.correct && !a.usedHint).length >= 5 },
    { name: "Bền bỉ", how: "Học 5 ngày liên tiếp", got: streak >= 5 },
  ];
  return (
    <div className="page space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle title="Góc tiến bộ của em">Kết quả tự luyện tập, lưu trên máy em đang dùng.</PageTitle>
        <button type="button" className="btn-plain no-print" onClick={() => print()}><Printer className="size-4" /> In phiếu kết quả</button>
      </div>
      <label className="block max-w-sm"><span className="mb-1 block text-sm font-semibold">Tên gọi của em</span>
        <input className="field w-full text-base" value={p.name} maxLength={40} onChange={(e) => rename(e.target.value)} />
      </label>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[["Bài đã giải đúng", solved], ["Tỉ lệ làm đúng", p.attempts.length ? pct(ok / p.attempts.length) : "–"], ["Ngày học liên tiếp", streak], ["Lượt hỏi Trợ lý AI", p.aiTurns]].map(([k, v]) => (
          <div key={k} className="card p-5"><dt className="text-sm text-slate-600">{k}</dt><dd className="mt-1 text-3xl font-bold">{v}</dd></div>
        ))}
      </dl>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="mb-4 text-lg font-bold">Theo dạng toán</h2>
          <ul className="space-y-4">
            {CATEGORY_IDS.map((c) => {
              const a = p.attempts.filter((x) => x.category === c);
              const r = a.length ? a.filter((x) => x.correct).length / a.length : null;
              return (
                <li key={c}>
                  <p className="mb-1 flex justify-between text-base"><span>{CATEGORY[c].label}</span><span className="tabular-nums">{r === null ? "Chưa làm" : `${pct(r)} của ${a.length} lượt`}</span></p>
                  <div className="h-2 rounded-full bg-[#cce3fd]"><div className="h-2 rounded-full bg-[#257de0]" style={{ width: `${(r ?? 0) * 100}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="mb-4 text-lg font-bold">Huy hiệu</h2>
          <ul className="grid grid-cols-2 gap-3">
            {badges.map((b) => (
              <li key={b.name} className={`rounded-xl border p-3 ${b.got ? "border-leaf-line bg-leaf-soft" : "border-dashed border-slate-300 text-slate-600"}`}>
                <b className="block text-base">{b.name}</b><span className="text-sm">{b.got ? "Đã đạt" : b.how}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {p.portfolio.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Bài giải em đã lưu</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {p.portfolio.map((x) => (
              <li key={x.id} className="card p-5">
                <div className="flex justify-between gap-3"><b>{x.title}</b><button type="button" className="no-print p-1 text-slate-500 hover:text-rose-700" aria-label={`Xóa ${x.title}`} onClick={() => removeItem(x.id)}><Trash2 className="size-4" /></button></div>
                <p className="text-sm text-slate-600">{fmtDate(x.at)}</p>
                <p className="mt-2 text-sm text-slate-700">{x.prompt}</p>
                <p className="mt-2 rounded-lg bg-slate-50 p-3 text-base whitespace-pre-wrap">{x.work}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-lg font-bold">Lịch sử luyện tập</h2>
        {!p.attempts.length ? <p className="text-base text-slate-600">Em chưa làm bài nào. Vào trang Luyện tập để bắt đầu nhé.</p> : (
          <ul className="card divide-y divide-slate-100">
            {p.attempts.slice(0, 20).map((a, k) => (
              <li key={k} className="flex flex-wrap justify-between gap-x-4 px-4 py-3 text-base"><span>{a.title}<span className="block text-sm text-slate-600">{a.answer}</span></span>
                <span className="text-sm"><b className={a.correct ? "text-emerald-800" : "text-rose-800"}>{a.correct ? "Đúng" : "Chưa đúng"}</b> · {fmtDate(a.at)}</span></li>
            ))}
          </ul>
        )}
      </section>
      {(p.attempts.length > 0 || p.portfolio.length > 0) && (
        <div className="no-print flex flex-wrap items-center gap-3">
          {ask ? <><span>Xóa hết kết quả trên máy này?</span><button type="button" className="btn-danger" onClick={() => { reset(); setAsk(false); }}>Xóa hết</button><button type="button" className="btn-plain" onClick={() => setAsk(false)}>Giữ lại</button></>
            : <button type="button" className="text-sm font-semibold text-slate-600 hover:underline" onClick={() => setAsk(true)}>Làm lại từ đầu</button>}
        </div>
      )}
    </div>
  );
}
