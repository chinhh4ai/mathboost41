import { Lightbulb } from "lucide-react";
import { useEffect, useState } from "react";
import type { PublicAssignment, SolutionItem } from "../../shared/types.ts";
import { AnswerBlanks, ErrorNote, SolutionSheet } from "../components/ui.tsx";
import { api, messageOf } from "../lib/api.ts";

interface Result {
  score: number;
  total: number;
  results: { questionId: string; correct: boolean; slots: boolean[]; answerText: string; solutionItems: SolutionItem[] }[];
}

export function SubmitPage({ sheetId, onExit }: { sheetId: string; onExit: () => void }) {
  const [a, setA] = useState<PublicAssignment | null>(null);
  const [error, setError] = useState("");
  const [studentId, setStudentId] = useState(0);
  const [started, setStarted] = useState(false);
  const [values, setValues] = useState<Record<string, string[]>>({});
  const [hinted, setHinted] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmBlank, setConfirmBlank] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    api<PublicAssignment>(`/assignments/${encodeURIComponent(sheetId)}`).then(setA, (e) => setError(messageOf(e)));
  }, [sheetId]);

  const student = a?.students.find((s) => s.id === studentId);
  const blanks = a?.questions.reduce((n, q) => n + q.slots.filter((_, i) => !values[q.id]?.[i]).length, 0) ?? 0;

  const submit = async () => {
    if (blanks && !confirmBlank) {
      setConfirmBlank(true);
      return;
    }
    setBusy(true);
    setError("");
    try {
      setResult(await api<Result>(`/assignments/${encodeURIComponent(sheetId)}/submissions`, "POST", {
        studentId, note, answers: a!.questions.map((q) => ({ questionId: q.id, values: values[q.id] ?? [], usedHint: !!hinted[q.id] })),
      }));
      scrollTo(0, 0);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  if (!a) {
    return (
      <main className="page max-w-xl! space-y-4">
        {error ? <><ErrorNote>{error}</ErrorNote><button type="button" className="btn-plain" onClick={onExit}>Về trang chủ</button></> : <p>Đang mở phiếu…</p>}
      </main>
    );
  }
  if (a.status === "closed") {
    return (
      <main className="page max-w-xl! space-y-4">
        <h1 className="text-2xl font-extrabold">{a.title}</h1>
        <p className="text-base">Phiếu này đã khóa, em không nộp bài được nữa.</p>
        <button type="button" className="btn-plain" onClick={onExit}>Về trang chủ</button>
      </main>
    );
  }
  if (!started) {
    const groups = [...new Set(a.students.map((s) => s.groupName))];
    return (
      <main className="page max-w-xl!">
        <form className="card space-y-5 p-6 sm:p-8" onSubmit={(e) => { e.preventDefault(); if (studentId) setStarted(true); }}>
          <div>
            <p className="text-sm font-semibold text-brand">Lớp {a.className}</p>
            <h1 className="text-2xl font-extrabold">{a.title}</h1>
            {a.description && <p className="mt-2 text-base text-slate-700">{a.description}</p>}
            <p className="mt-2 text-base text-slate-700">Phiếu có {a.questions.length} câu.</p>
          </div>
          <label className="block"><span className="mb-1 block text-base font-semibold">Em tên là</span>
            <select className="field w-full py-3 text-base" value={studentId} onChange={(e) => setStudentId(Number(e.target.value))}>
              <option value={0}>Chọn tên em trong danh sách</option>
              {groups.map((g) => (
                <optgroup key={g} label={g || "Chưa xếp tổ"}>
                  {a.students.filter((s) => s.groupName === g).map((s) => <option key={s.id} value={s.id}>{s.stt}. {s.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <button className="btn-primary w-full py-3 text-base" disabled={!studentId}>Bắt đầu làm bài</button>
        </form>
      </main>
    );
  }
  return (
    <main className="page max-w-3xl! space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-line bg-brand-soft p-5">
        <div>
          <h1 className="text-xl font-bold">{a.title}</h1>
          <p className="text-base text-brand">{student?.name}{student?.groupName && `, ${student.groupName}`}</p>
        </div>
        {!result && <button type="button" className="text-sm font-semibold text-brand hover:underline" onClick={() => setStarted(false)}>Không phải em?</button>}
      </header>
      {result && (
        <section role="status" className="card p-6 text-center">
          <h2 className="text-2xl font-extrabold">Em đã nộp bài. Đúng {result.score}/{result.total} câu.</h2>
          <p className="mt-1 text-base text-slate-700">Cô giáo sẽ xem và nhận xét bài của em. Em đối chiếu bài giải bên dưới nhé.</p>
        </section>
      )}
      {a.questions.map((q, i) => {
        const r = result?.results[i];
        return (
          <section key={q.id} className="card space-y-4 p-5 sm:p-6">
            <div className="flex justify-between gap-3">
              <h2 className="text-base font-bold text-brand">Câu {i + 1}</h2>
              {q.hint && !result && !hinted[q.id] && (
                <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-ink hover:underline" onClick={() => setHinted({ ...hinted, [q.id]: true })}><Lightbulb className="size-4" /> Xem gợi ý</button>
              )}
            </div>
            <p className="text-lg leading-relaxed">{q.prompt}</p>
            {hinted[q.id] && <p className="rounded-lg border border-amber-line bg-amber-soft px-4 py-3 text-base">{q.hint}</p>}
            <AnswerBlanks idPrefix={q.id} slots={q.slots} values={values[q.id] ?? []} results={r?.slots} disabled={!!result}
              onChange={(v) => { setValues({ ...values, [q.id]: v }); setConfirmBlank(false); }} />
            {r && (r.solutionItems.length ? <SolutionSheet items={r.solutionItems} answer={r.answerText} /> : !r.correct && <p className="text-base"><b>Đáp số đúng:</b> {r.answerText}</p>)}
          </section>
        );
      })}
      {!result && (
        <section className="card space-y-4 p-5 sm:p-6">
          <label className="block"><span className="mb-1 block text-base font-semibold">Lời giải hoặc lời nhắn gửi cô (không bắt buộc)</span>
            <textarea rows={4} maxLength={1000} className="field o-li w-full text-base" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <ErrorNote>{error}</ErrorNote>
          {confirmBlank && blanks > 0 && <p role="alert" className="rounded-lg border border-amber-line bg-amber-soft px-4 py-3 text-base text-amber-ink">Em còn {blanks} ô chưa điền. Em làm tiếp, hoặc bấm nộp lần nữa để nộp luôn.</p>}
          <button type="button" className="btn-primary w-full py-3 text-base" disabled={busy} onClick={submit}>{busy ? "Đang nộp…" : confirmBlank && blanks ? "Vẫn nộp bài" : "Nộp bài"}</button>
        </section>
      )}
    </main>
  );
}
