import { Bot, Lightbulb } from "lucide-react";
import { type ReactNode, useState } from "react";
import { answerText, checkSlots, formatNumber } from "../../shared/grade.ts";
import type { MathProblem } from "../../shared/types.ts";
import type { Attempt } from "../lib/progress.ts";
import { AnswerBlanks, BarModel, SolutionSheet } from "./ui.tsx";

/** Làm một bài: điền khuyết đáp số, chấm từng ô, gợi ý và bài giải mẫu. Dùng chung cho Dạng toán và Luyện tập. */
export function ProblemSolver({ problem: p, record, askAi, showDiagram, footer, onChecked }: {
  problem: MathProblem;
  record: (a: Omit<Attempt, "at">) => void;
  askAi: (p: MathProblem) => void;
  showDiagram?: boolean;
  footer?: (work: string, checked: boolean) => ReactNode;
  onChecked?: (correct: boolean) => void;
}) {
  const [values, setValues] = useState<string[]>([]);
  const [results, setResults] = useState<boolean[]>();
  const [hints, setHints] = useState(0);
  const [solution, setSolution] = useState(false);
  const [work, setWork] = useState("");
  const [missing, setMissing] = useState(false);
  const correct = results?.every(Boolean);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (p.answers.some((_, i) => !values[i])) {
      setMissing(true);
      return;
    }
    setMissing(false);
    const r = checkSlots(p.answers, values);
    const ok = r.every(Boolean);
    setResults(r);
    if (ok) setSolution(true);
    record({
      problemId: p.id, title: p.title, category: p.category, correct: ok, usedHint: hints > 0 || solution,
      answer: p.answers.map((s, i) => `${s.label}: ${formatNumber(values[i])} ${s.unit}`).join("; "),
    });
    onChecked?.(ok);
  };

  return (
    <div className="space-y-5">
      <p className="text-lg leading-relaxed">{p.prompt}</p>
      {showDiagram && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="mb-1.5 text-sm font-bold">Đề bài cho biết</h3>
              <ul className="list-disc space-y-1 pl-4 text-base text-slate-700">{p.givenFacts.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="mb-1.5 text-sm font-bold">Đề bài hỏi gì?</h3>
              <p className="text-base text-slate-700">{p.questionAsked}</p>
            </div>
          </div>
          {p.barModel && <BarModel spec={p.barModel} />}
        </>
      )}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-slate-700">Giấy nháp của em</span>
          <textarea rows={3} value={work} onChange={(e) => setWork(e.target.value)} className="field o-li w-full text-base" placeholder="Tóm tắt, phép tính…" />
        </label>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-700">Đáp số ({p.answers.length === 1 ? "1 ô" : "2 ô"}, em chỉ điền số)</legend>
          <AnswerBlanks idPrefix={p.id} slots={p.answers} values={values} results={results} disabled={correct}
            onChange={(v) => { setValues(v); setResults(undefined); setMissing(false); }} />
        </fieldset>
        <div className="flex flex-wrap gap-2.5">
          {!correct && <button className="btn-primary">Kiểm tra đáp án</button>}
          {hints < p.hints.length && !correct && (
            <button type="button" onClick={() => setHints(hints + 1)} className="btn border border-amber-line bg-amber-soft text-amber-ink">
              <Lightbulb className="size-4" /> {hints ? "Gợi ý tiếp" : "Xem gợi ý"}
            </button>
          )}
          {!correct && <button type="button" onClick={() => setSolution(!solution)} className="btn-plain">{solution ? "Ẩn bài giải mẫu" : "Xem bài giải mẫu"}</button>}
          <button type="button" onClick={() => askAi(p)} className="btn-plain"><Bot className="size-4" /> Hỏi Trợ lý AI</button>
        </div>
      </form>
      <div aria-live="polite" className="space-y-4">
        {missing && <p className="rounded-lg border border-amber-line bg-amber-soft px-4 py-3 text-base text-amber-ink">Em điền đủ {p.answers.length === 1 ? "đáp số" : "cả hai đáp số"} rồi kiểm tra nhé.</p>}
        {results && (
          <p className={`rounded-lg border px-4 py-3 text-base font-semibold ${correct ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-rose-200 bg-rose-50 text-rose-900"}`}>
            {correct ? "Chính xác! Em đối chiếu bài giải mẫu bên dưới nhé."
              : results.some(Boolean) ? "Em đúng một đáp số rồi. Bài này cần đúng cả hai, em xem lại ô màu đỏ nhé."
              : "Chưa đúng. Em xem lại phép tính hoặc mở gợi ý nhé."}
          </p>
        )}
        {hints > 0 && (
          <ol className="list-decimal space-y-1.5 rounded-xl border border-amber-line bg-amber-soft py-4 pr-4 pl-9 text-base">
            {p.hints.slice(0, hints).map((h) => <li key={h}>{h}</li>)}
          </ol>
        )}
        {solution && <SolutionSheet items={p.solutionItems} answer={answerText(p.answers)} check={p.checkNote} />}
      </div>
      {footer?.(work, !!results)}
    </div>
  );
}
