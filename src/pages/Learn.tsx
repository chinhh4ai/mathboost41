import { Check } from "lucide-react";
import { useState } from "react";
import type { ProblemCategory } from "../../shared/types.ts";
import { PageTitle, Segmented, SolutionSheet } from "../components/ui.tsx";
import { CATEGORY, LESSONS } from "../data/content.ts";

function Slider({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-base font-medium"><span>{label}</span><b className="tabular-nums">{value}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-8 w-full accent-brand" />
    </label>
  );
}

function SumDiffSim() {
  const [sum, setSum] = useState(48);
  const [rawDiff, setDiff] = useState(12);
  const diff = Math.min(rawDiff, sum - 4);
  const small = (sum - diff) / 2;
  const big = small + diff;
  const w = (v: number) => `${(v / big) * 100}%`;
  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5">
        <div>
          <p className="mb-1 flex justify-between font-semibold"><span>Số lớn</span><span className="tabular-nums">{big}</span></p>
          <div className="flex h-10 gap-0.5">
            <div className="rounded-md bg-[#b9dafb]" style={{ width: w(small) }} />
            <div className="flex items-center justify-center rounded-md bg-[#fbdc9e] text-sm font-semibold text-amber-ink" style={{ width: w(diff) }}>{diff}</div>
          </div>
        </div>
        <div>
          <p className="mb-1 flex justify-between font-semibold"><span>Số bé</span><span className="tabular-nums">{small}</span></p>
          <div className="flex h-10"><div className="rounded-md bg-[#b7e8c8]" style={{ width: w(small) }} /></div>
        </div>
        <div className="space-y-1 pt-2 text-base tabular-nums">
          <p>Số bé = ({sum} - {diff}) : 2 = <b>{small}</b></p>
          <p>Số lớn = ({sum} + {diff}) : 2 = <b>{big}</b></p>
        </div>
      </div>
      <div className="space-y-5">
        <Slider label="Tổng hai số" value={sum} min={20} max={120} step={2} onChange={setSum} />
        <Slider label="Hiệu hai số" value={diff} min={2} max={sum - 4} step={2} onChange={setDiff} />
        <p className="text-base text-slate-700">Phần màu vàng là <b>hiệu</b>. Bớt phần đó đi thì tổng còn lại đúng <b>hai lần số bé</b>.</p>
      </div>
    </div>
  );
}

function AverageSim() {
  const [v, setV] = useState([12, 18, 15]);
  const sum = v[0] + v[1] + v[2];
  const max = Math.max(...v);
  const even = sum % 3 === 0;
  const avg = even ? String(sum / 3) : `${Math.floor(sum / 3)} (dư ${sum % 3})`;
  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
        <div className="relative flex h-44 items-end justify-around gap-6 border-b border-slate-300">
          {v.map((x, i) => (
            <div key={i} className="flex h-full w-16 flex-col justify-end text-center">
              <span className="text-sm font-semibold tabular-nums">{x}</span>
              <div className="rounded-t-md bg-[#b9dafb]" style={{ height: `${(x / max) * 80}%` }} />
            </div>
          ))}
          <div className="absolute inset-x-0 border-t-2 border-dashed border-amber-ink" style={{ bottom: `${(sum / 3 / max) * 80}%` }} aria-hidden />
        </div>
        <p className="mt-4 text-base tabular-nums">({v.join(" + ")}) : 3 = {sum} : 3 = <b>{avg}</b></p>
      </div>
      <div className="space-y-4">
        {v.map((x, i) => <Slider key={i} label={`Nhóm ${i + 1}`} value={x} min={3} max={30} onChange={(n) => setV(v.map((y, j) => (j === i ? n : y)))} />)}
        <p className="text-base text-slate-700">Đường nét đứt là mức <b>trung bình</b>: san phần cao sang phần thấp cho bằng nhau.</p>
      </div>
    </div>
  );
}

export function LearnPage({ done, toggle, practice }: { done: ProblemCategory[]; toggle: (id: ProblemCategory) => void; practice: (id: ProblemCategory) => void }) {
  const [sim, setSim] = useState<"sum" | "avg">("sum");
  const [id, setId] = useState<ProblemCategory>("tong-hieu");
  const l = LESSONS.find((x) => x.id === id)!;
  const isDone = done.includes(id);
  return (
    <div className="page space-y-10">
      <div className="grid items-center gap-6 lg:grid-cols-[3fr_2fr]">
        <PageTitle title="Hiểu dạng toán bằng sơ đồ" ink="text-amber-ink">Kéo thanh trượt để xem sơ đồ thay đổi, rồi đọc sổ tay của từng dạng toán.</PageTitle>
        <img src="/images/learn.jpg" alt="Các thanh gỗ mô phỏng sơ đồ đoạn thẳng" className="h-44 w-full rounded-2xl border border-amber-line object-cover" />
      </div>
      <section className="card space-y-6 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Sơ đồ đoạn thẳng tương tác</h2>
          <Segmented label="Chọn sơ đồ" value={sim} onChange={setSim} options={[{ id: "sum", label: "Tổng – Hiệu" }, { id: "avg", label: "Trung bình cộng" }]} />
        </div>
        {sim === "sum" ? <SumDiffSim /> : <AverageSim />}
      </section>
      <section className="space-y-5">
        <h2 className="text-xl font-bold sm:text-2xl">Sổ tay 3 dạng toán</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {LESSONS.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)}
              className={`rounded-xl border p-4 text-left ${CATEGORY[x.id].card} ${x.id === id ? "outline-2 outline-offset-1 outline-slate-700" : ""}`}>
              <span className={`flex items-center justify-between font-bold ${CATEGORY[x.id].ink}`}>{x.shortTitle}{done.includes(x.id) && <Check className="size-5" aria-label="Đã nhớ" />}</span>
              <span className="mt-1 block text-sm text-slate-700">{x.curriculumRef}</span>
            </button>
          ))}
        </div>
        <article className="card grid gap-8 p-5 sm:p-7 lg:grid-cols-2">
          <div className="space-y-5 text-base">
            <div>
              <h3 className="text-xl font-bold">{l.title}</h3>
              <p className="mt-1 text-slate-700">{l.summary}</p>
            </div>
            <div><h4 className="font-bold">Dấu hiệu nhận biết</h4><ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700">{l.whenToRecognize.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <div><h4 className="font-bold">Cách giải</h4><ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700">{l.formulaSteps.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <p className="rounded-xl border border-rose-line bg-rose-soft p-4 text-rose-ink"><b>Lỗi hay gặp:</b> {l.commonMistake}</p>
          </div>
          <div className="space-y-4">
            <h4 className="font-bold">Bài mẫu</h4>
            <p className="text-base leading-relaxed">{l.exampleProblem}</p>
            <SolutionSheet items={l.exampleSolutionItems} answer={l.exampleAnswerLines.map((a) => (a.label ? `${a.label}: ${a.value}` : a.value)).join("; ")} check={l.exampleCheckNote} />
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn-primary" onClick={() => practice(id)}>Luyện dạng này</button>
              <button type="button" className="btn-plain" aria-pressed={isDone} onClick={() => toggle(id)}>{isDone ? "Bỏ đánh dấu đã nhớ" : "Em đã nhớ bài này"}</button>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}
