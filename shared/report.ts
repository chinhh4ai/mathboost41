import { levelOf } from "./grade.ts";
import type { Assignment, CompetencyLevel, Difficulty, ProblemCategory, Student, Submission } from "./types.ts";

export interface ReportFilter {
  from?: string; // YYYY-MM-DD, tính cả ngày này
  to?: string;
  group?: string;
  category?: ProblemCategory;
  source?: "all" | "real";
}

export interface Bucket {
  key: string;
  label: string;
  accuracy: number | null;
  count: number;
}

export interface StudentRow {
  id: number;
  stt: number;
  name: string;
  groupName: string;
  submitted: number;
  assigned: number;
  accuracy: number | null;
  hintRate: number | null;
  change: number | null;
  level: CompetencyLevel | null;
  series: number[];
}

export interface Report {
  hasDemo: boolean;
  kpis: {
    students: number;
    participants: number;
    assignments: number;
    submissions: number;
    submitRate: number | null;
    accuracy: number | null;
    hintRate: number | null;
  };
  weekly: (Bucket & { participants: number })[];
  monthly: { key: string; label: string; counts: Record<CompetencyLevel, number>; total: number }[];
  byCategory: Bucket[];
  byDifficulty: Bucket[];
  bySlots: Bucket[];
  byGroup: Bucket[];
  hardest: { prompt: string; assignmentTitle: string; accuracy: number; count: number }[];
  students: StudentRow[];
}

export const CATEGORY_LABEL: Record<ProblemCategory, string> = {
  "ba-buoc-tinh": "Ba bước tính",
  "tong-hieu": "Tổng – Hiệu",
  "trung-binh-cong": "Trung bình cộng",
};
export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "Cơ bản",
  medium: "Vận dụng",
  advanced: "Nâng cao",
};

const TZ = "Asia/Ho_Chi_Minh";
/** Ngày theo giờ Việt Nam, dạng YYYY-MM-DD. */
export function vnDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });
}
function mondayOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

class Tally {
  ok = 0;
  n = 0;
  add(ok: number, n = 1) {
    this.ok += ok;
    this.n += n;
  }
  get ratio(): number | null {
    return this.n ? this.ok / this.n : null;
  }
}
function tallyInto<K>(map: Map<K, Tally>, key: K, ok: number, n = 1) {
  let t = map.get(key);
  if (!t) map.set(key, (t = new Tally()));
  t.add(ok, n);
}

export function buildReport(
  students: Student[],
  assignments: Assignment[],
  submissions: Submission[],
  filter: ReportFilter = {}
): Report {
  const roster = students.filter((s) => !filter.group || s.groupName === filter.group);
  const inRoster = new Map(roster.map((s) => [s.id, s]));
  const inRange = (iso: string) => {
    const day = vnDate(iso);
    return (!filter.from || day >= filter.from) && (!filter.to || day <= filter.to);
  };
  const usable = assignments.filter(
    (a) =>
      (filter.source !== "real" || !a.isDemo) &&
      (!filter.category || a.questions.some((q) => q.category === filter.category))
  );
  const byId = new Map(usable.map((a) => [a.id, a]));

  // Học sinh nộp lại nhiều lần thì chỉ tính lần nộp mới nhất của mỗi phiếu.
  const latest = new Map<string, Submission>();
  for (const s of submissions) {
    if (!byId.has(s.assignmentId) || !inRoster.has(s.studentId) || !inRange(s.submittedAt)) continue;
    if (filter.source === "real" && s.isDemo) continue;
    const key = `${s.assignmentId}/${s.studentId}`;
    const prev = latest.get(key);
    if (!prev || prev.submittedAt < s.submittedAt) latest.set(key, s);
  }
  const subs = [...latest.values()].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));

  // Phiếu được tính là "đã giao trong kỳ" khi ngày giao nằm trong kỳ hoặc có bài nộp trong kỳ.
  const touched = new Set(subs.map((s) => s.assignmentId));
  const assigned = usable.filter((a) => inRange(a.createdAt) || touched.has(a.id));

  const overall = new Tally();
  const hints = new Tally();
  const category = new Map<ProblemCategory, Tally>();
  const difficulty = new Map<Difficulty, Tally>();
  const slots = new Map<number, Tally>();
  const group = new Map<string, Tally>();
  const week = new Map<string, Tally>();
  const weekPeople = new Map<string, Set<number>>();
  const month = new Map<string, Map<number, Tally>>();
  const question = new Map<string, Tally>();
  const perStudent = new Map<number, { t: Tally; h: Tally; series: number[] }>();

  for (const s of subs) {
    const a = byId.get(s.assignmentId)!;
    const student = inRoster.get(s.studentId)!;
    let ok = 0;
    let n = 0;
    let hinted = 0;
    for (const q of a.questions) {
      if (filter.category && q.category !== filter.category) continue;
      const ans = s.answers.find((x) => x.questionId === q.id);
      const good = ans?.correct ? 1 : 0;
      n += 1;
      ok += good;
      hinted += ans?.usedHint ? 1 : 0;
      tallyInto(category, q.category, good);
      tallyInto(difficulty, q.difficulty, good);
      tallyInto(slots, q.answers.length, good);
      tallyInto(question, `${a.id}/${q.id}`, good);
    }
    // Điểm giáo viên đã chấm thay cho điểm tự động, trừ khi đang xem riêng một dạng toán.
    if (!filter.category && s.finalScore !== null) ok = s.finalScore;
    const day = vnDate(s.submittedAt);
    const w = mondayOf(day);
    const m = day.slice(0, 7);
    overall.add(ok, n);
    hints.add(hinted, n);
    tallyInto(group, student.groupName, ok, n);
    tallyInto(week, w, ok, n);
    if (!weekPeople.has(w)) weekPeople.set(w, new Set());
    weekPeople.get(w)!.add(s.studentId);
    if (!month.has(m)) month.set(m, new Map());
    tallyInto(month.get(m)!, s.studentId, ok, n);
    let row = perStudent.get(s.studentId);
    if (!row) perStudent.set(s.studentId, (row = { t: new Tally(), h: new Tally(), series: [] }));
    row.t.add(ok, n);
    row.h.add(hinted, n);
    row.series.push(ok / n);
  }

  const bucket = <K extends string | number>(map: Map<K, Tally>, order: K[], label: (k: K) => string): Bucket[] =>
    order
      .filter((k) => map.has(k))
      .map((k) => ({ key: String(k), label: label(k), accuracy: map.get(k)!.ratio, count: map.get(k)!.n }));

  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

  return {
    hasDemo: subs.some((s) => s.isDemo),
    kpis: {
      students: roster.length,
      participants: perStudent.size,
      assignments: assigned.length,
      submissions: subs.length,
      submitRate: assigned.length && roster.length ? subs.length / (assigned.length * roster.length) : null,
      accuracy: overall.ratio,
      hintRate: hints.ratio,
    },
    weekly: [...week.keys()].sort().map((k) => ({
      key: k,
      label: `${k.slice(8)}/${k.slice(5, 7)}`,
      accuracy: week.get(k)!.ratio,
      count: subs.filter((s) => mondayOf(vnDate(s.submittedAt)) === k).length,
      participants: weekPeople.get(k)!.size,
    })),
    monthly: [...month.keys()].sort().map((k) => {
      const counts: Record<CompetencyLevel, number> = { "Hoàn thành tốt": 0, "Hoàn thành": 0, "Cần cố gắng": 0 };
      for (const t of month.get(k)!.values()) counts[levelOf(t.ratio ?? 0)] += 1;
      return { key: k, label: `Tháng ${Number(k.slice(5))}`, counts, total: month.get(k)!.size };
    }),
    byCategory: bucket(category, ["ba-buoc-tinh", "tong-hieu", "trung-binh-cong"], (k) => CATEGORY_LABEL[k]),
    byDifficulty: bucket(difficulty, ["easy", "medium", "advanced"], (k) => DIFFICULTY_LABEL[k]),
    bySlots: bucket(slots, [1, 2], (k) => `Câu ${k} đáp số`),
    byGroup: bucket(group, [...group.keys()].sort(), (k) => k || "Chưa xếp tổ"),
    hardest: assigned
      .flatMap((a) =>
        a.questions.map((q) => ({ q, a, t: question.get(`${a.id}/${q.id}`) }))
      )
      .filter((x) => x.t && x.t.n >= 5)
      .map((x) => ({ prompt: x.q.prompt, assignmentTitle: x.a.title, accuracy: x.t!.ratio!, count: x.t!.n }))
      .sort((x, y) => x.accuracy - y.accuracy)
      .slice(0, 5),
    students: roster.map((s) => {
      const r = perStudent.get(s.id);
      const k = r ? Math.min(3, Math.floor(r.series.length / 2)) : 0;
      return {
        id: s.id,
        stt: s.stt,
        name: s.name,
        groupName: s.groupName,
        submitted: r?.series.length ?? 0,
        assigned: assigned.length,
        accuracy: r?.t.ratio ?? null,
        hintRate: r?.h.ratio ?? null,
        // So trung bình 3 phiếu gần nhất với 3 phiếu đầu tiên trong kỳ.
        change: r && k > 0 ? avg(r.series.slice(-k)) - avg(r.series.slice(0, k)) : null,
        level: r ? levelOf(r.t.ratio ?? 0) : null,
        series: r?.series ?? [],
      };
    }),
  };
}
