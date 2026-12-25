import { Download, Printer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatNumber } from "../../shared/grade.ts";
import { CATEGORY_LABEL, type Report, type StudentRow } from "../../shared/report.ts";
import type { ProblemCategory, Submission } from "../../shared/types.ts";
import type { Route } from "../App.tsx";
import { BarList, LEVELS, LevelBars, LevelTag, Sparkline, TrendChart } from "../components/charts.tsx";
import { TeacherGate } from "../components/TeacherGate.tsx";
import { DemoTag, ErrorNote, PageTitle } from "../components/ui.tsx";
import { api, downloadCsv, fmtDate, fmtDateTime, messageOf, pct } from "../lib/api.ts";

type FullReport = Report & { groups: string[]; className: string; schoolName: string; schoolYear: string };
type SortKey = "stt" | "accuracy" | "submitted" | "change";

const iso = (d: Date) => d.toLocaleDateString("en-CA");
function presets() {
  const now = new Date();
  const y = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  const back = (n: number) => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n));
  return [
    { id: "year", label: "Từ đầu năm học", from: `${y}-09-01`, to: "" },
    { id: "30", label: "30 ngày qua", from: back(29), to: "" },
    { id: "7", label: "7 ngày qua", from: back(6), to: "" },
    ...[9, 10, 11, 12, 1, 2, 3, 4, 5].map((m) => {
      const yy = m >= 9 ? y : y + 1;
      return { id: `m${m}`, label: `Tháng ${m}/${yy}`, from: iso(new Date(yy, m - 1, 1)), to: iso(new Date(yy, m, 0)) };
    }).filter((p) => p.from <= iso(now)),
    { id: "custom", label: "Tự chọn ngày", from: "", to: "" },
  ];
}

const signed = (x: number | null) => (x === null ? "–" : `${x > 0 ? "+" : ""}${Math.round(x * 100)}`);

export default function ReportPage({ go }: { go: (r: Route) => void }) {
  return <TeacherGate><ReportView go={go} /></TeacherGate>;
}

function ReportView({ go }: { go: (r: Route) => void }) {
  const [options] = useState(presets);
  const [period, setPeriod] = useState("year");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [group, setGroup] = useState("");
  const [category, setCategory] = useState("");
  const [source, setSource] = useState("all");
  const [everDemo, setEverDemo] = useState(false);
  const [r, setR] = useState<FullReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "stt", desc: false });
  const [open, setOpen] = useState<StudentRow | null>(null);

  const range = period === "custom" ? custom : options.find((p) => p.id === period)!;
  useEffect(() => {
    let live = true;
    setLoading(true);
    const q = new URLSearchParams({ from: range.from, to: range.to, group, category, source });
    api<FullReport>(`/teacher/report?${q}`).then(
      (x) => { if (live) { setR(x); setError(""); setLoading(false); if (x.hasDemo) setEverDemo(true); } },
      (e) => { if (live) { setError(messageOf(e)); setLoading(false); } }
    );
    return () => { live = false; };
  }, [range.from, range.to, group, category, source]);

  if (!r) return <div className="page">{error ? <ErrorNote>{error}</ErrorNote> : <p className="text-slate-600">Đang tổng hợp số liệu…</p>}</div>;

  const rows = [...r.students].sort((a, b) => {
    const d = (a[sort.key] ?? -9) - (b[sort.key] ?? -9);
    return (sort.desc ? -d : d) || a.stt - b.stt;
  });
  const k = r.kpis;
  const periodText = period === "custom" ? `${range.from ? fmtDate(range.from) : "đầu"} đến ${range.to ? fmtDate(range.to) : "nay"}` : options.find((p) => p.id === period)!.label;
  const exportCsv = () => downloadCsv(`bao-cao-lop-${r.className.replace("/", "-")}.csv`, [
    [`Báo cáo kết quả học tập lớp ${r.className}`, periodText], ...(r.hasDemo ? [["DỮ LIỆU MẪU: có số liệu sinh tự động, không phải kết quả thật của học sinh"]] : []), [],
    ["STT", "Họ tên", "Tổ", "Bài đã nộp", "Phiếu được giao", "Tỉ lệ đúng (%)", "Dùng gợi ý (%)", "Thay đổi (điểm %)", "Mức đánh giá"],
    ...r.students.map((s) => [s.stt, s.name, s.groupName, s.submitted, s.assigned, s.accuracy === null ? "" : Math.round(s.accuracy * 100), s.hintRate === null ? "" : Math.round(s.hintRate * 100), s.change === null ? "" : Math.round(s.change * 100), s.level ?? ""]),
  ]);
  const Th = ({ id, children }: { id: SortKey; children: string }) => (
    <th scope="col" aria-sort={sort.key === id ? (sort.desc ? "descending" : "ascending") : "none"} className="px-3 py-2.5 font-semibold">
      <button type="button" className="hover:underline" onClick={() => setSort({ key: id, desc: sort.key === id ? !sort.desc : id !== "stt" })}>{children}{sort.key === id ? (sort.desc ? " ↓" : " ↑") : ""}</button>
    </th>
  );

  return (
    <div className="page space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="hidden text-sm print:block">{r.schoolName}, năm học {r.schoolYear}</p>
          <PageTitle title={`Báo cáo kết quả học tập lớp ${r.className}`} />
          <p className="mt-2 flex flex-wrap items-center gap-2 text-base text-slate-600">{periodText}{group && `, ${group}`}{category && `, ${CATEGORY_LABEL[category as ProblemCategory]}`}{r.hasDemo && <DemoTag />}</p>
        </div>
        <div className="no-print flex gap-2">
          <button type="button" className="btn-plain" onClick={exportCsv}><Download className="size-4" /> Xuất Excel (CSV)</button>
          <button type="button" className="btn-plain" onClick={() => print()}><Printer className="size-4" /> In báo cáo</button>
        </div>
      </div>

      <div className="no-print flex flex-wrap items-end gap-3">
        <label className="text-sm font-semibold">Thời gian
          <select className="field mt-1 block font-normal" value={period} onChange={(e) => setPeriod(e.target.value)}>{options.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
        </label>
        {period === "custom" && (["from", "to"] as const).map((f) => (
          <label key={f} className="text-sm font-semibold">{f === "from" ? "Từ ngày" : "Đến ngày"}<input type="date" className="field mt-1 block font-normal" value={custom[f]} onChange={(e) => setCustom({ ...custom, [f]: e.target.value })} /></label>
        ))}
        <label className="text-sm font-semibold">Tổ
          <select className="field mt-1 block font-normal" value={group} onChange={(e) => setGroup(e.target.value)}><option value="">Cả lớp</option>{r.groups.map((g) => <option key={g}>{g}</option>)}</select>
        </label>
        <label className="text-sm font-semibold">Dạng toán
          <select className="field mt-1 block font-normal" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Tất cả</option>{Object.entries(CATEGORY_LABEL).map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
        </label>
        {everDemo && (
          <label className="text-sm font-semibold">Nguồn số liệu
            <select className="field mt-1 block font-normal" value={source} onChange={(e) => setSource(e.target.value)}><option value="all">Gồm dữ liệu mẫu</option><option value="real">Chỉ bài học sinh nộp</option></select>
          </label>
        )}
      </div>
      <ErrorNote>{error}</ErrorNote>

      {!k.submissions ? (
        <div className="card space-y-3 p-8 text-center">
          <p className="text-lg font-semibold">Chưa có bài nộp nào trong khoảng này.</p>
          <button type="button" className="btn-primary" onClick={() => go("giao-bai")}>Giao phiếu bài tập</button>
        </div>
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? "opacity-50" : ""}`}>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              ["Tỉ lệ làm đúng", pct(k.accuracy), `${k.submissions} bài nộp`],
              ["Tỉ lệ nộp bài", pct(k.submitRate), `${k.assignments} phiếu đã giao`],
              ["Học sinh tham gia", `${k.participants}/${k.students}`, "có ít nhất một bài nộp"],
              ["Câu có xem gợi ý", pct(k.hintRate), "trên tổng số câu đã làm"],
            ].map(([label, value, sub]) => (
              <div key={label} className="card p-5"><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-1 text-3xl font-bold">{value}<span className="mt-1 block text-sm font-normal text-slate-600">{sub}</span></dd></div>
            ))}
          </dl>

          <section className="card p-5 sm:p-6"><h2 className="mb-4 text-lg font-bold">Tỉ lệ làm đúng theo tuần</h2><TrendChart data={r.weekly} /></section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-5 sm:p-6 lg:col-span-2"><h2 className="text-lg font-bold">Mức đánh giá theo tháng</h2><p className="mb-4 text-sm text-slate-600">Số học sinh ở mỗi mức. Từ 80% là Hoàn thành tốt, từ 50% là Hoàn thành.</p><LevelBars data={r.monthly} /></section>
            <section className="card p-5 sm:p-6"><h2 className="mb-4 text-lg font-bold">Theo tổ</h2><BarList data={r.byGroup} unit="câu" /></section>
            <section className="card p-5 sm:p-6"><h2 className="mb-4 text-lg font-bold">Theo dạng toán</h2><BarList data={r.byCategory} unit="câu" /></section>
            <section className="card p-5 sm:p-6"><h2 className="mb-4 text-lg font-bold">Theo mức độ</h2><BarList data={r.byDifficulty} unit="câu" /></section>
            <section className="card p-5 sm:p-6"><h2 className="mb-4 text-lg font-bold">Theo số đáp số của câu hỏi</h2><BarList data={r.bySlots} unit="câu" /></section>
          </div>

          {r.hardest.length > 0 && (
            <section className="card p-5 sm:p-6">
              <h2 className="mb-3 text-lg font-bold">Câu cả lớp còn hay sai</h2>
              <ol className="divide-y divide-slate-100">
                {r.hardest.map((h, i) => (
                  <li key={i} className="grid grid-cols-[1fr_auto] gap-4 py-3"><span className="text-base">{h.prompt}<span className="block text-sm text-slate-600">{h.assignmentTitle}</span></span><span className="text-right"><b className="text-lg">{pct(h.accuracy)}</b><span className="block text-sm text-slate-600">làm đúng</span></span></li>
                ))}
              </ol>
            </section>
          )}

          <section className="card overflow-hidden">
            <div className="p-5 pb-3 sm:px-6"><h2 className="text-lg font-bold">Kết quả từng học sinh</h2><p className="text-sm text-slate-600">Thay đổi: so trung bình 3 phiếu gần nhất với 3 phiếu đầu tiên trong kỳ, tính bằng điểm phần trăm. Bấm tên để xem từng bài.</p></div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm print:min-w-0">
                <thead className="border-y border-slate-200 bg-slate-50"><tr>
                  <Th id="stt">STT</Th><th scope="col" className="px-3 py-2.5 font-semibold">Họ tên</th><th scope="col" className="px-3 py-2.5 font-semibold">Tổ</th><Th id="submitted">Đã nộp</Th><Th id="accuracy">Làm đúng</Th><Th id="change">Thay đổi</Th><th scope="col" className="px-3 py-2.5 font-semibold">Diễn biến</th><th scope="col" className="px-3 py-2.5 font-semibold">Mức đánh giá</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {rows.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2">{s.stt}</td>
                      <td className="px-3 py-2"><button type="button" className="text-left font-semibold text-brand hover:underline" onClick={() => setOpen(s)}>{s.name}</button></td>
                      <td className="px-3 py-2 whitespace-nowrap">{s.groupName}</td>
                      <td className="px-3 py-2">{s.submitted}/{s.assigned}</td>
                      <td className="px-3 py-2 font-semibold">{pct(s.accuracy)}</td>
                      <td className="px-3 py-2">{signed(s.change)}</td>
                      <td className="px-3 py-2"><Sparkline values={s.series} /></td>
                      <td className="px-3 py-2"><LevelTag level={s.level} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <p className="hidden text-sm print:block">Số học sinh theo mức: {LEVELS.map((l) => `${l} ${r.students.filter((s) => s.level === l).length}`).join(", ")}.</p>
        </div>
      )}
      {open && <StudentDialog student={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function StudentDialog({ student, onClose }: { student: StudentRow; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [list, setList] = useState<(Submission & { assignmentTitle: string })[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    ref.current?.showModal();
    api<(Submission & { assignmentTitle: string })[]>(`/teacher/students/${student.id}/history`).then(setList, (e) => setError(messageOf(e)));
  }, [student.id]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()} className="no-print m-auto max-h-[85vh] w-full max-w-2xl rounded-2xl p-0 backdrop:bg-slate-900/40">
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div><h2 className="text-xl font-bold">{student.name}</h2><p className="text-base text-slate-600">{student.groupName}, đã nộp {student.submitted}/{student.assigned} phiếu, đúng {pct(student.accuracy)}</p></div>
          <button type="button" className="rounded-lg p-2 hover:bg-slate-100" aria-label="Đóng" onClick={() => ref.current?.close()}><X className="size-5" /></button>
        </div>
        <ErrorNote>{error}</ErrorNote>
        {!list ? !error && <p className="mt-4">Đang tải…</p> : !list.length ? <p className="mt-4 text-slate-600">Em chưa nộp bài nào.</p> : (
          <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-200">
            {list.map((s) => (
              <li key={s.id} className="py-3">
                <p className="flex flex-wrap justify-between gap-x-4 text-base"><b>{s.assignmentTitle}</b><b className="tabular-nums">{s.finalScore ?? s.score}/{s.total}</b></p>
                <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600">{fmtDateTime(s.submittedAt)} {s.isDemo && <DemoTag />}</p>
                <p className="mt-1 text-sm">{s.answers.map((a, i) => <span key={i} className={`mr-3 ${a.correct ? "text-emerald-800" : "text-rose-800"}`}>Câu {i + 1}: {a.correct ? "đúng" : "sai"} ({a.values.map((v) => formatNumber(v) || "bỏ trống").join("; ")})</span>)}</p>
                {s.teacherNote && <p className="mt-1 text-sm"><b>Nhận xét:</b> {s.teacherNote}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
