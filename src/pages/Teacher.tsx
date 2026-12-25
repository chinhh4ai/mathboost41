import { ArrowLeft, BarChart3, Check, Copy, Download, LogOut, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { answerText, formatNumber, levelOf, onlyDigits } from "../../shared/grade.ts";
import type { AnswerSlot, Assignment, MathProblem, ProblemCategory, Question, Student, Submission } from "../../shared/types.ts";
import type { Route } from "../App.tsx";
import { LEVELS, LevelTag } from "../components/charts.tsx";
import { TeacherGate } from "../components/TeacherGate.tsx";
import { DemoTag, ErrorNote, PageTitle, Segmented } from "../components/ui.tsx";
import { CATEGORY, CATEGORY_IDS, DIFFICULTY } from "../data/content.ts";
import { api, downloadCsv, fmtDate, fmtDateTime, messageOf, pct } from "../lib/api.ts";
import { useProblemFilter } from "./Bank.tsx";

type Row = Assignment & { submissions: number; students: number; pending: number; average: number | null };
interface Overview { className: string; studentCount: number; demoSubmissions: number; demoAssignments: number; assignments: Row[] }
type View = { name: "list" } | { name: "new" } | { name: "detail"; id: string };

const linkOf = (id: string) => `${location.origin}${location.pathname}?phieu=${id}`;

export default function TeacherPage({ go }: { go: (r: Route) => void }) {
  return <TeacherGate><Teacher go={go} /></TeacherGate>;
}

function Teacher({ go }: { go: (r: Route) => void }) {
  const [tab, setTab] = useState<"sheets" | "class" | "data">("sheets");
  const [view, setView] = useState<View>({ name: "list" });
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api<Overview>("/teacher/overview").then((d) => { setData(d); setError(""); }, (e) => setError(messageOf(e))), []);
  useEffect(() => { void load(); }, [load]);

  if (view.name === "new") return <NewSheet onCancel={() => setView({ name: "list" })} onDone={(id) => { void load(); setView({ name: "detail", id }); }} />;
  if (view.name === "detail") return <SheetDetail id={view.id} onBack={() => { void load(); setView({ name: "list" }); }} />;
  return (
    <div className="page space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle title="Phiếu bài tập và bài nộp" kicker={data ? `Góc Giáo viên, lớp ${data.className}` : "Góc Giáo viên"} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => setView({ name: "new" })}><Plus className="size-4" /> Tạo phiếu mới</button>
          <button type="button" className="btn-plain" onClick={() => go("bao-cao")}><BarChart3 className="size-4" /> Xem báo cáo</button>
          <button type="button" className="btn-plain" onClick={() => api("/logout", "POST").finally(() => go("trang-chu"))}><LogOut className="size-4" /> Đăng xuất</button>
        </div>
      </div>
      <Segmented label="Mục" value={tab} onChange={setTab} options={[{ id: "sheets", label: "Phiếu bài tập" }, { id: "class", label: "Danh sách lớp" }, { id: "data", label: "Dữ liệu và đặt lại" }]} />
      <ErrorNote>{error}</ErrorNote>
      {data && tab === "sheets" && <SheetList data={data} open={(id) => setView({ name: "detail", id })} />}
      {tab === "class" && <ClassList onChange={load} />}
      {data && tab === "data" && <DataTools data={data} reload={load} />}
    </div>
  );
}

function CopyLink({ id }: { id: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn-plain" onClick={async () => {
      try {
        await navigator.clipboard.writeText(linkOf(id));
      } catch {
        prompt("Sao chép đường link này:", linkOf(id)); // Trang chạy http không có clipboard API.
      }
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    }}>{done ? <Check className="size-4" /> : <Copy className="size-4" />} {done ? "Đã sao chép" : "Sao chép link"}</button>
  );
}

function EmbedGuide({ id }: { id: string }) {
  return (
    <details className="card p-5">
      <summary className="text-base font-bold">Nhúng phiếu vào Google Sites của lớp</summary>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-base text-slate-700">
        <li>Bấm <b>Sao chép link</b> ở trên để lấy đường link của phiếu.</li>
        <li>Mở trang Google Sites của lớp ở chế độ chỉnh sửa, chọn <b>Chèn → Nhúng</b> (Insert → Embed), dán link rồi bấm Chèn.</li>
        <li>Kéo khung cho đủ rộng và cao, sau đó bấm <b>Xuất bản</b>. Học sinh làm phiếu ngay trên trang của lớp.</li>
      </ol>
      {location.protocol !== "https:" && <p className="mt-3 text-sm text-amber-ink">Google Sites chỉ nhúng được địa chỉ https. Link hiện tại là {linkOf(id).split("?")[0]}, cô cần đưa web lên máy chủ có https trước.</p>}
    </details>
  );
}

function SheetList({ data, open }: { data: Overview; open: (id: string) => void }) {
  if (!data.assignments.length) return <p className="card p-8 text-center text-base">Chưa có phiếu nào. Bấm “Tạo phiếu mới” để giao bài cho lớp.</p>;
  const pending = data.assignments.reduce((n, a) => n + a.pending, 0);
  return (
    <section className="space-y-4">
      <p className="text-base text-slate-700">{data.assignments.length} phiếu, {pending ? <b>{pending} bài đang chờ chấm</b> : "không còn bài chờ chấm"}.</p>
      <ul className="card divide-y divide-slate-100">
        {data.assignments.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-60 flex-1">
              <p className="flex flex-wrap items-center gap-2"><button type="button" className="text-left text-base font-bold text-brand hover:underline" onClick={() => open(a.id)}>{a.title}</button>{a.isDemo && <DemoTag />}</p>
              <p className="text-sm text-slate-600">Giao {fmtDate(a.createdAt)}, {a.questions.length} câu, {a.status === "open" ? "đang mở" : "đã khóa"}</p>
            </div>
            <dl className="flex gap-6 text-sm">
              <div><dt className="text-slate-600">Đã nộp</dt><dd className="text-lg font-bold tabular-nums">{a.students}/{data.studentCount}</dd></div>
              <div><dt className="text-slate-600">Trung bình</dt><dd className="text-lg font-bold tabular-nums">{pct(a.average)}</dd></div>
              <div><dt className="text-slate-600">Chờ chấm</dt><dd className="text-lg font-bold tabular-nums">{a.pending}</dd></div>
            </dl>
            <CopyLink id={a.id} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const fromProblem = (p: MathProblem): Omit<Question, "id"> => ({
  problemId: p.id, prompt: p.prompt, category: p.category, difficulty: p.difficulty, hint: p.hints[0] ?? "", answers: p.answers, solutionItems: p.solutionItems,
});

function NewSheet({ onCancel, onDone }: { onCancel: () => void; onDone: (id: string) => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [allowHints, setAllowHints] = useState(true);
  const [qs, setQs] = useState<Omit<Question, "id">[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { list, controls } = useProblemFilter();
  const chosen = new Set(qs.map((q) => q.problemId));
  const full = qs.length >= 15;
  return (
    <div className="page space-y-6">
      <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline" onClick={onCancel}><ArrowLeft className="size-4" /> Danh sách phiếu</button>
      <h1 className="text-3xl font-extrabold">Tạo phiếu bài tập</h1>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="card space-y-4 p-5 sm:p-6">
          <label className="block text-sm font-semibold">Tên phiếu<input className="field mt-1 w-full text-base font-normal" maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ví dụ: Ôn tập dạng toán Tổng – Hiệu" /></label>
          <label className="block text-sm font-semibold">Lời dặn học sinh<textarea rows={2} className="field mt-1 w-full text-base font-normal" maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
          <label className="flex items-center gap-2 text-base"><input type="checkbox" className="size-5 accent-brand" checked={allowHints} onChange={(e) => setAllowHints(e.target.checked)} /> Cho học sinh xem gợi ý</label>
          <h2 className="border-t border-slate-200 pt-4 text-lg font-bold">Câu hỏi trong phiếu ({qs.length}/15)</h2>
          {!qs.length && <p className="text-base text-slate-600">Chọn bài từ kho bên cạnh, hoặc tự soạn câu hỏi ở dưới.</p>}
          <ol className="space-y-3">
            {qs.map((q, i) => (
              <li key={i} className="flex gap-3 rounded-xl border border-slate-200 p-3"><b>{i + 1}.</b><div className="flex-1 text-base">{q.prompt}<p className="text-sm text-slate-600">Đáp số: {answerText(q.answers)}</p></div>
                <button type="button" className="self-start p-1 text-slate-500 hover:text-rose-700" aria-label={`Bỏ câu ${i + 1}`} onClick={() => setQs(qs.filter((_, j) => j !== i))}><Trash2 className="size-4" /></button></li>
            ))}
          </ol>
          <ErrorNote>{error}</ErrorNote>
          <button type="button" className="btn-primary w-full" disabled={busy || !qs.length || !title.trim()} onClick={async () => {
            setBusy(true);
            try {
              onDone((await api<Assignment>("/teacher/assignments", "POST", { title, description, allowHints, questions: qs })).id);
            } catch (e) {
              setError(messageOf(e));
              setBusy(false);
            }
          }}>Tạo phiếu và lấy link</button>
        </section>
        <div className="space-y-6">
          <section className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-lg font-bold">Chọn từ kho bài ({list.length})</h2>
            {controls}
            <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
              {list.map((p) => (
                <li key={p.id} className="flex items-start gap-3 p-3">
                  <div className="flex-1"><b className="text-base">{p.title}</b><p className="text-sm text-slate-700">{p.prompt}</p><p className="text-sm text-slate-600">{CATEGORY[p.category].label}, {DIFFICULTY[p.difficulty].toLowerCase()}, {p.answers.length} đáp số</p></div>
                  <button type="button" className="btn-plain px-3! py-1.5!" disabled={chosen.has(p.id) || full} onClick={() => setQs((cur) => [...cur, fromProblem(p)])}>{chosen.has(p.id) ? "Đã thêm" : "Thêm"}</button>
                </li>
              ))}
            </ul>
          </section>
          <CustomQuestion disabled={full} onAdd={(q) => setQs((cur) => [...cur, q])} />
        </div>
      </div>
    </div>
  );
}

function CustomQuestion({ onAdd, disabled }: { onAdd: (q: Omit<Question, "id">) => void; disabled: boolean }) {
  const blank = { label: "", value: "", unit: "" };
  const [prompt, setPrompt] = useState("");
  const [category, setCategory] = useState<ProblemCategory>("tong-hieu");
  const [count, setCount] = useState<"1" | "2">("2");
  const [slots, setSlots] = useState([blank, blank]);
  const [hint, setHint] = useState("");
  const used = slots.slice(0, Number(count));
  const ready = prompt.trim() && used.every((s) => s.value !== "" && (count === "1" || s.label.trim()));
  return (
    <details className="card p-5 sm:p-6">
      <summary className="text-lg font-bold">Tự soạn câu hỏi</summary>
      <div className="mt-4 space-y-4">
        <label className="block text-sm font-semibold">Đề bài<textarea rows={3} maxLength={800} className="field mt-1 w-full text-base font-normal" value={prompt} onChange={(e) => setPrompt(e.target.value)} /></label>
        <div className="flex flex-wrap items-end gap-4">
          <label className="text-sm font-semibold">Dạng toán<select className="field mt-1 block font-normal" value={category} onChange={(e) => setCategory(e.target.value as ProblemCategory)}>{CATEGORY_IDS.map((c) => <option key={c} value={c}>{CATEGORY[c].label}</option>)}</select></label>
          <Segmented label="Số đáp số" value={count} onChange={setCount} options={[{ id: "1", label: "1 đáp số" }, { id: "2", label: "2 đáp số" }]} />
        </div>
        {used.map((s, i) => {
          const set = (k: keyof typeof blank, v: string) => setSlots(slots.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
          return (
            <div key={i} className="grid grid-cols-[2fr_1fr_1fr] gap-2">
              <input className="field min-w-0" aria-label={`Tên đáp số ${i + 1}`} placeholder={i ? "Ngăn dưới" : "Ngăn trên"} value={s.label} onChange={(e) => set("label", e.target.value)} />
              <input className="field min-w-0 tabular-nums" aria-label={`Đáp số ${i + 1}`} inputMode="numeric" placeholder="Số" value={formatNumber(s.value)} onChange={(e) => set("value", onlyDigits(e.target.value))} />
              <input className="field min-w-0" aria-label={`Đơn vị ${i + 1}`} placeholder="quyển sách" value={s.unit} onChange={(e) => set("unit", e.target.value)} />
            </div>
          );
        })}
        <label className="block text-sm font-semibold">Gợi ý<input className="field mt-1 w-full font-normal" maxLength={400} value={hint} onChange={(e) => setHint(e.target.value)} /></label>
        <button type="button" className="btn-plain" disabled={!ready || disabled} onClick={() => {
          onAdd({ prompt: prompt.trim(), category, difficulty: "medium", hint, answers: used.map((s): AnswerSlot => ({ label: s.label.trim() || "Đáp số", value: Number(s.value), unit: s.unit.trim() })) });
          setPrompt(""); setSlots([blank, blank]); setHint("");
        }}>Thêm vào phiếu</button>
      </div>
    </details>
  );
}

interface Detail { assignment: Assignment; submissions: Submission[]; students: (Omit<Student, "gender"> & { active: number })[] }

function SheetDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [state, setState] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [askDelete, setAskDelete] = useState(false);
  const load = useCallback(() => api<Detail>(`/teacher/assignments/${id}`).then((x) => { setD(x); setError(""); }, (e) => setError(messageOf(e))), [id]);
  // Tự cập nhật để cô thấy bài nộp mới khi lớp đang làm.
  useEffect(() => { void load(); const t = setInterval(load, 20_000); return () => clearInterval(t); }, [load]);
  const run = async (f: () => Promise<unknown>) => { try { await f(); await load(); } catch (e) { setError(messageOf(e)); } };

  if (!d) return <div className="page">{error ? <ErrorNote>{error}</ErrorNote> : "Đang tải…"}</div>;
  const a = d.assignment;
  const who = new Map(d.students.map((s) => [s.id, s]));
  const done = new Set(d.submissions.map((s) => s.studentId));
  const active = d.students.filter((s) => s.active);
  const missing = active.filter((s) => !done.has(s.id));
  const groups = [...new Set(active.map((s) => s.groupName).filter(Boolean))].sort();
  const ratio = (s: Submission) => (s.finalScore ?? s.score) / s.total;
  const list = d.submissions.filter((s) => {
    const st = who.get(s.studentId);
    return (!query || st?.name.toLowerCase().includes(query.toLowerCase())) && (!group || st?.groupName === group) && (!state || (state === "pending") === !s.reviewedAt);
  });
  return (
    <div className="page space-y-6">
      <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline" onClick={onBack}><ArrowLeft className="size-4" /> Danh sách phiếu</button>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex flex-wrap items-center gap-3 text-2xl font-extrabold sm:text-3xl">{a.title} {a.isDemo && <DemoTag />}</h1>
          <p className="mt-1 text-base text-slate-600">Giao {fmtDate(a.createdAt)}, {a.status === "open" ? "đang mở nhận bài" : "đã khóa"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyLink id={a.id} />
          <button type="button" className="btn-plain" onClick={() => run(() => api(`/teacher/assignments/${id}`, "PATCH", { status: a.status === "open" ? "closed" : "open" }))}>{a.status === "open" ? "Khóa phiếu" : "Mở lại phiếu"}</button>
          <button type="button" className="btn-danger" onClick={() => setAskDelete(true)}><Trash2 className="size-4" /> Xóa phiếu</button>
        </div>
      </div>
      {askDelete && (
        <div role="alertdialog" aria-label="Xác nhận xóa phiếu" className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4">
          <span className="text-base">Xóa phiếu này cùng {d.submissions.length} bài nộp? Không khôi phục được.</span>
          <button type="button" className="btn-danger" onClick={async () => { try { await api(`/teacher/assignments/${id}`, "DELETE"); onBack(); } catch (e) { setError(messageOf(e)); } }}>Xóa phiếu</button>
          <button type="button" className="btn-plain" onClick={() => setAskDelete(false)}>Giữ lại</button>
        </div>
      )}
      <ErrorNote>{error}</ErrorNote>
      <dl className="grid grid-cols-3 gap-4">
        {[["Học sinh đã nộp", `${active.length - missing.length}/${active.length}`], ["Trung bình làm đúng", d.submissions.length ? pct(d.submissions.reduce((n, s) => n + ratio(s), 0) / d.submissions.length) : "–"], ["Bài chờ chấm", d.submissions.filter((s) => !s.reviewedAt).length]].map(([k, v]) => (
          <div key={k} className="card p-4"><dt className="text-sm text-slate-600">{k}</dt><dd className="text-2xl font-bold tabular-nums">{v}</dd></div>
        ))}
      </dl>
      <EmbedGuide id={id} />
      {missing.length > 0 && <details className="card p-5"><summary className="text-base font-bold">{missing.length} em chưa nộp</summary><p className="mt-2 text-base text-slate-700">{missing.map((s) => s.name).join(", ")}</p></details>}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
          <h2 className="mr-auto text-lg font-bold">Bài nộp ({list.length})</h2>
          <input type="search" className="field" aria-label="Tìm học sinh" placeholder="Tìm học sinh…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select className="field" aria-label="Tổ" value={group} onChange={(e) => setGroup(e.target.value)}><option value="">Tất cả tổ</option>{groups.map((g) => <option key={g}>{g}</option>)}</select>
          <select className="field" aria-label="Trạng thái" value={state} onChange={(e) => setState(e.target.value)}><option value="">Mọi trạng thái</option><option value="pending">Chờ chấm</option><option value="done">Đã chấm</option></select>
          <button type="button" className="btn-plain" onClick={() => downloadCsv(`${a.title}.csv`, [
            ["Học sinh", "Tổ", "Nộp lúc", "Đúng", "Số câu", "Điểm cô chấm", "Mức", "Nhận xét", "Nguồn"],
            ...list.map((s) => [who.get(s.studentId)?.name ?? "", who.get(s.studentId)?.groupName ?? "", fmtDateTime(s.submittedAt), s.score, s.total, s.finalScore ?? "", s.level ?? "", s.teacherNote, s.isDemo ? "Dữ liệu mẫu" : "Học sinh nộp"]),
          ])}><Download className="size-4" /> Xuất CSV</button>
        </div>
        {!list.length && <p className="p-8 text-center text-base text-slate-600">{d.submissions.length ? "Không có bài nào khớp bộ lọc." : "Chưa có bài nộp. Gửi link phiếu cho học sinh để các em làm bài."}</p>}
        <ul className="divide-y divide-slate-100">
          {list.map((s) => {
            const st = who.get(s.studentId);
            return (
              <li key={s.id}>
                <button type="button" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3 text-left hover:bg-slate-50">
                  <span className="min-w-52"><b className="text-base">{st?.name ?? "Học sinh"}</b><span className="block text-sm text-slate-600">{st?.groupName}, nộp {fmtDateTime(s.submittedAt)}</span></span>
                  <span className="flex flex-wrap items-center gap-4 text-sm">{s.isDemo && !a.isDemo && <DemoTag />}{s.reviewedAt ? <LevelTag level={s.level} /> : <b className="text-amber-ink">Chờ chấm</b>}<b className="text-lg tabular-nums">{s.finalScore ?? s.score}/{s.total}</b></span>
                </button>
                {open === s.id && <Grade key={s.id} a={a} s={s} onSave={(body) => run(async () => { await api(`/teacher/submissions/${s.id}`, "PATCH", body); setOpen(null); })} onDelete={() => run(() => api(`/teacher/submissions/${s.id}`, "DELETE"))} />}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function Grade({ a, s, onSave, onDelete }: { a: Assignment; s: Submission; onSave: (b: object) => void; onDelete: () => void }) {
  const [score, setScore] = useState(String(s.finalScore ?? s.score));
  const [level, setLevel] = useState<string>(s.level ?? levelOf(s.score / s.total));
  const [note, setNote] = useState(s.teacherNote);
  const [ask, setAsk] = useState(false);
  return (
    <div className="space-y-4 bg-slate-50 px-5 py-4">
      <ol className="space-y-3">
        {a.questions.map((q, i) => {
          const ans = s.answers.find((x) => x.questionId === q.id);
          return (
            <li key={q.id} className="card p-4 text-base">
              <p><b>Câu {i + 1}.</b> {q.prompt}</p>
              <p className="mt-2"><b className={ans?.correct ? "text-emerald-800" : "text-rose-800"}>{ans?.correct ? "Đúng" : "Chưa đúng"}.</b> Em trả lời: {q.answers.map((x, j) => `${q.answers.length > 1 ? `${x.label}: ` : ""}${ans?.values[j] ? `${formatNumber(ans.values[j])} ${x.unit}` : "bỏ trống"}`).join("; ")}{ans?.usedHint && " (có xem gợi ý)"}</p>
              {!ans?.correct && <p className="text-slate-600">Đáp số: {answerText(q.answers)}</p>}
            </li>
          );
        })}
      </ol>
      {s.studentNote && <p className="card p-4 text-base whitespace-pre-wrap"><b>Lời giải em gửi kèm:</b> {s.studentNote}</p>}
      <div className="flex flex-wrap gap-4">
        <label className="text-sm font-semibold">Điểm (tối đa {s.total})<input type="number" min={0} max={s.total} step={0.5} className="field mt-1 block w-28 font-normal" value={score} onChange={(e) => { setScore(e.target.value); setLevel(levelOf(Number(e.target.value) / s.total)); }} /></label>
        <label className="text-sm font-semibold">Mức đánh giá<select className="field mt-1 block font-normal" value={level} onChange={(e) => setLevel(e.target.value)}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
        <label className="min-w-60 flex-1 text-sm font-semibold">Nhận xét của cô<textarea rows={2} maxLength={1000} className="field mt-1 block w-full font-normal" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={score === ""} onClick={() => onSave({ finalScore: Number(score), level, teacherNote: note })}>Lưu kết quả chấm</button>
        {ask ? <><button type="button" className="btn-danger" onClick={onDelete}>Xóa hẳn bài này</button><button type="button" className="btn-plain" onClick={() => setAsk(false)}>Giữ lại</button></> : <button type="button" className="btn-plain" onClick={() => setAsk(true)}>Xóa bài nộp</button>}
      </div>
    </div>
  );
}

function ClassList({ onChange }: { onChange: () => void }) {
  const [list, setList] = useState<Student[]>([]);
  const [edit, setEdit] = useState<Student | null>(null);
  const [ask, setAsk] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [group, setGroup] = useState("Tổ 1");
  const [error, setError] = useState("");
  const load = () => api<Student[]>("/teacher/students").then(setList, (e) => setError(messageOf(e)));
  useEffect(() => { void load(); }, []);
  const run = async (f: () => Promise<unknown>) => { try { await f(); setError(""); await load(); onChange(); } catch (e) { setError(messageOf(e)); } };
  return (
    <section className="space-y-4">
      <p className="text-base text-slate-700">Học sinh chọn tên trong danh sách này khi làm phiếu. File danh sách lớp không ghi tổ, nên tổ đang được chia tạm theo STT; cô sửa lại cho đúng nhé.</p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api("/teacher/students", "POST", { name, groupName: group }); setName(""); }); }}>
        <label className="text-sm font-semibold">Thêm học sinh<input className="field mt-1 block font-normal" placeholder="Họ và tên" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="text-sm font-semibold">Tổ<input className="field mt-1 block w-28 font-normal" value={group} onChange={(e) => setGroup(e.target.value)} /></label>
        <button className="btn-plain" disabled={!name.trim()}>Thêm</button>
      </form>
      <ErrorNote>{error}</ErrorNote>
      <ul className="card divide-y divide-slate-100">
        {list.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-base">
            <span className="w-8 text-slate-600 tabular-nums">{s.stt}</span>
            {edit?.id === s.id ? (
              <form className="flex flex-1 flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api(`/teacher/students/${s.id}`, "PATCH", edit); setEdit(null); }); }}>
                <input className="field flex-1" aria-label="Họ tên" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                <input className="field w-28" aria-label="Tổ" value={edit.groupName} onChange={(e) => setEdit({ ...edit, groupName: e.target.value })} />
                <button className="btn-primary">Lưu</button><button type="button" className="btn-plain" onClick={() => setEdit(null)}>Thôi</button>
              </form>
            ) : (
              <>
                <span className="flex-1 font-medium">{s.name}</span><span className="w-24 text-slate-600">{s.groupName || "Chưa xếp tổ"}</span>
                {ask === s.id ? <><button type="button" className="text-sm font-semibold text-rose-800 hover:underline" onClick={() => run(() => api(`/teacher/students/${s.id}`, "DELETE"))}>Xác nhận bỏ khỏi lớp</button><button type="button" className="text-sm font-semibold hover:underline" onClick={() => setAsk(null)}>Giữ lại</button></>
                  : <><button type="button" className="text-sm font-semibold text-brand hover:underline" onClick={() => setEdit(s)}>Sửa</button><button type="button" className="text-sm font-semibold text-slate-600 hover:underline" onClick={() => setAsk(s.id)}>Bỏ khỏi lớp</button></>}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

const RESETS = [
  { id: "demo", title: "Xóa dữ liệu mẫu", desc: "Chỉ xóa phiếu và bài nộp sinh tự động. Giữ danh sách lớp và mọi bài học sinh đã nộp. Dùng khi bắt đầu cho lớp làm bài thật." },
  { id: "all", title: "Xóa toàn bộ kết quả", desc: "Xóa mọi phiếu và bài nộp, kể cả bài thật. Chỉ giữ danh sách lớp. Dùng khi triển khai lại từ đầu." },
  { id: "initial", title: "Nạp lại initial.db", desc: "Thay toàn bộ dữ liệu hiện có bằng file initial.db đi kèm bản cài đặt." },
] as const;

function DataTools({ data, reload }: { data: Overview; reload: () => Promise<unknown> }) {
  const [mode, setMode] = useState<(typeof RESETS)[number]["id"] | null>(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <section className="space-y-5">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div><h2 className="text-lg font-bold">Sao lưu</h2><p className="text-base text-slate-600">Tải dữ liệu hiện tại về thành file initial.db để cài sang máy chủ khác. File có tên học sinh, cô giữ cẩn thận.</p></div>
        <a className="btn-plain" href="/api/teacher/export"><Download className="size-4" /> Tải initial.db</a>
      </div>
      <div className="card space-y-4 p-5">
        <div><h2 className="text-lg font-bold">Đặt lại dữ liệu</h2><p className="text-base text-slate-600">{data.demoSubmissions ? `Hiện có ${data.demoAssignments} phiếu và ${data.demoSubmissions} bài nộp là dữ liệu mẫu.` : "Hiện không có dữ liệu mẫu."} Máy chủ tự sao lưu trước khi đặt lại.</p></div>
        {msg && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-base text-emerald-900">{msg}</p>}
        <ErrorNote>{error}</ErrorNote>
        <ul className="divide-y divide-slate-100">
          {RESETS.map((r) => (
            <li key={r.id} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="max-w-xl"><b className="text-base">{r.title}</b><p className="text-base text-slate-600">{r.desc}</p></div>
                <button type="button" className="btn-danger" disabled={r.id === "demo" && !data.demoSubmissions && !data.demoAssignments} onClick={() => { setMode(r.id); setText(""); setMsg(""); setError(""); }}>{r.title}</button>
              </div>
              {mode === r.id && (
                <form className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4" onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    const x = await api<{ backup: string }>("/teacher/reset", "POST", { mode: r.id, confirm: text });
                    await reload();
                    setMsg(`Đã xong. Bản sao lưu trước khi đặt lại: ${x.backup}`);
                    setMode(null);
                  } catch (err) {
                    setError(messageOf(err));
                  } finally {
                    setBusy(false);
                  }
                }}>
                  <label className="text-sm font-semibold">Gõ RESET để xác nhận<input autoFocus autoComplete="off" className="field mt-1 block font-normal" value={text} onChange={(e) => setText(e.target.value)} /></label>
                  <button className="btn bg-rose-ink text-white" disabled={text !== "RESET" || busy}>{r.title}</button>
                  <button type="button" className="btn-plain" onClick={() => setMode(null)}>Thôi</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
