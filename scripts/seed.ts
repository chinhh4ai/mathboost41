/**
 * Tạo data/initial.db từ file danh sách học sinh.
 *   npm run seed -- "../Danh_sach_hoc_sinh 44 có sđt.xlsx"            danh sách lớp + dữ liệu mẫu
 *   npm run seed -- "../Danh_sach_hoc_sinh 44 có sđt.xlsx" --empty    chỉ danh sách lớp
 * Chỉ lấy STT, họ tên, giới tính. Không đưa SĐT, mã định danh, ngày sinh vào cơ sở dữ liệu.
 * Mọi phiếu và bài nộp sinh ra đều có is_demo = 1.
 */
import fs from "node:fs";
import { strFromU8, unzipSync } from "fflate";
import { insertAssignment, insertSubmission, listStudents, openDb, setSetting, transaction } from "../server/db.ts";
import { isCorrect, levelOf } from "../shared/grade.ts";
import type { Assignment, MathProblem, Question } from "../shared/types.ts";
import problemsJson from "../src/data/problems.json";

const problems = problemsJson as MathProblem[];
const args = process.argv.slice(2);
const xlsx = args.find((a) => !a.startsWith("--"));
if (!xlsx) throw new Error('Thiếu đường dẫn file. Ví dụ: npm run seed -- "../Danh_sach_hoc_sinh.xlsx"');
const outFile = "data/initial.db";

// ---------- Đọc danh sách lớp ----------
const zip = unzipSync(fs.readFileSync(xlsx));
/** Một số phần mềm xuất thẻ có tiền tố, ví dụ <x:row>. */
const part = (name: string) =>
  zip[name] ? strFromU8(zip[name]).normalize("NFC").replace(/<(\/?)[a-z]\w*:/g, "<$1") : "";
const xmlText = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const joinT = (x: string) => xmlText([...x.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));
const shared = [...part("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => joinT(m[1]));
const rows = [...part("xl/worksheets/sheet1.xml").matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) => {
  const row: Record<string, string> = {};
  for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const v = /<v>([\s\S]*?)<\/v>/.exec(c[3] ?? "")?.[1] ?? "";
    row[c[1]] = (/t="s"/.test(c[2]) ? shared[Number(v)] : v ? xmlText(v) : joinT(c[3] ?? "")).trim();
  }
  return row;
});
const head = rows.findIndex((r) => Object.values(r).some((v) => /^họ (và )?tên$/i.test(v)));
if (head < 0) throw new Error("Không tìm thấy cột “Họ tên”.");
const col = (re: RegExp) => Object.keys(rows[head]).find((k) => re.test(rows[head][k])) ?? "";
const [cStt, cName, cGender] = [col(/^stt$/i), col(/^họ (và )?tên$/i), col(/^giới tính$/i)];
const roster = rows.slice(head + 1).filter((r) => /^\d+$/.test(r[cStt] ?? "") && r[cName]);
const header = rows.slice(0, head).flatMap((r) => Object.values(r)).join("\n");
const className = /lớp\s+(\S+)/i.exec(header)?.[1] ?? "4";
const schoolYear = /(\d{4}\s*-\s*\d{4})/.exec(header)?.[1] ?? "";
const schoolName = /^(trường .+)$/im.exec(header)?.[1] ?? "";

fs.rmSync(outFile, { force: true });
const db = openDb(outFile);
setSetting(db, "class_name", className);
setSetting(db, "school_year", schoolYear);
setSetting(db, "school_name", schoolName);
transaction(db, () => {
  const ins = db.prepare("INSERT INTO students (id, stt, name, gender, group_name) VALUES (?,?,?,?,?)");
  // File danh sách không có cột Tổ: tạm chia đều 4 tổ theo STT, sửa được trong Góc Giáo viên.
  roster.forEach((r, i) => ins.run(i + 1, Number(r[cStt]), r[cName], r[cGender] ?? "", `Tổ ${Math.floor((i * 4) / roster.length) + 1}`));
});

// ---------- Dữ liệu mẫu ----------
let seed = 20260907;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const normal = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
const id = () => Array.from({ length: 10 }, () => Math.floor(rnd() * 16).toString(16)).join("");

const now = new Date();
const DAY = 86_400_000;
/** Giờ Việt Nam (UTC+7) của ngày thứ `days` kể từ 07/09/2026. */
const at = (days: number, hour: number, minute: number) =>
  new Date(Date.UTC(2026, 8, 7, hour - 7, minute) + days * DAY);

function toQuestion(p: MathProblem, i: number): Question {
  return {
    id: `q${i + 1}`, problemId: p.id, prompt: p.prompt, category: p.category, difficulty: p.difficulty,
    hint: p.hints[0] ?? "", answers: p.answers, solutionItems: p.solutionItems,
  };
}

/** Đáp số sai theo các lỗi thường gặp: quên chia 2, đảo hai số, dừng ở bước trung gian, tính nhầm. */
function wrongValues(q: Question): string[] {
  const right = q.answers.map((a) => a.value);
  if (right.length === 2 && rnd() < 0.35) return [String(right[1]), String(right[0])];
  if (q.category === "tong-hieu" && rnd() < 0.4) return right.map((v) => String(v * 2));
  const middle = q.solutionItems?.slice(0, -1).map((s) => s.expression.split("=").pop()!.replace(/\D/g, "")).filter(Boolean) ?? [];
  if (right.length === 1 && middle.length && rnd() < 0.6) return [pick(middle)];
  const step = right[0] >= 1000 ? 1000 : right[0] >= 100 ? 10 : 1;
  return right.map((v, i) => String(i === 0 || rnd() < 0.5 ? Math.max(0, v + pick([-2, -1, 1, 2]) * step) : v));
}

if (!args.includes("--empty")) {
  const pool = {
    "ba-buoc-tinh": problems.filter((p) => p.category === "ba-buoc-tinh"),
    "tong-hieu": problems.filter((p) => p.category === "tong-hieu"),
  };
  const order = { easy: 0, medium: 1, advanced: 2 };
  for (const list of Object.values(pool)) list.sort((a, b) => order[a.difficulty] - order[b.difficulty]);
  // Theo kế hoạch dạy học: ba bước tính học từ tuần 3, tổng – hiệu từ tuần 12. Trung bình cộng thuộc học kì II.
  const plan = Array.from({ length: 40 }, (_, w) => ({ week: w + 1, start: at(w * 7, 16, 30) })).filter((p) => p.start < now);
  const people = listStudents(db).map((s) => ({
    ...s, ability: 0.25 + normal() * 0.75, growth: 0.055 + normal() * 0.03, diligence: Math.min(0.98, 0.84 + rnd() * 0.16), hint: 0.12 + rnd() * 0.28,
  }));
  const cursor = { "ba-buoc-tinh": 0, "tong-hieu": 0 };
  const take = (cat: keyof typeof pool, n: number) =>
    Array.from({ length: n }, () => pool[cat][cursor[cat]++ % pool[cat].length]);

  transaction(db, () => {
    let subs = 0;
    for (const { week, start } of plan) {
      const current = now.getTime() - start.getTime() < 7 * DAY;
      const chosen = week < 12 ? take("ba-buoc-tinh", 3) : week < 14 ? take("tong-hieu", 5) : [...take("tong-hieu", 3), ...take("ba-buoc-tinh", 1)];
      const a: Assignment = {
        id: id(), title: `Tuần ${week} · ${week < 12 ? "Giải toán có ba bước tính" : week < 14 ? "Tìm hai số khi biết tổng và hiệu" : "Ôn tập giải toán có lời văn"}`,
        description: "Em đọc kĩ đề, tóm tắt ra nháp rồi điền đáp số.", allowHints: true, status: current ? "open" : "closed",
        questions: chosen.map(toQuestion), createdAt: start.toISOString(), isDemo: true,
      };
      insertAssignment(db, a);
      for (const p of people) {
        if (rnd() > p.diligence) continue;
        const when = new Date(start.getTime() + Math.floor(rnd() * 5) * DAY + (2 + rnd() * 2.5) * 3_600_000 + rnd() * 60_000);
        if (when > now) continue;
        const newTopic = week === 12 ? -0.5 : week === 13 ? -0.2 : 0;
        const answers = a.questions.map((q) => {
          const usedHint = rnd() < p.hint;
          const difficulty = { easy: 0.5, medium: 0, advanced: -0.7 }[q.difficulty];
          const logit = p.ability + p.growth * week + difficulty + newTopic + (usedHint ? 0.25 : 0) + normal() * 0.35;
          const values = rnd() < 1 / (1 + Math.exp(-logit)) ? q.answers.map((s) => String(s.value)) : wrongValues(q);
          return { questionId: q.id, values, correct: isCorrect(q.answers, values), usedHint };
        });
        const score = answers.filter((x) => x.correct).length;
        const reviewed = !current;
        insertSubmission(db, {
          id: id(), assignmentId: a.id, studentId: p.id, answers, studentNote: "", score, total: answers.length,
          finalScore: reviewed ? score : null, level: reviewed ? levelOf(score / answers.length) : null, teacherNote: "",
          submittedAt: when.toISOString(), reviewedAt: reviewed ? new Date(start.getTime() + 6 * DAY).toISOString() : null, isDemo: true,
        });
        subs += 1;
      }
    }
    console.log(`Dữ liệu mẫu: ${plan.length} phiếu, ${subs} bài nộp`);
  });
}
db.exec("VACUUM");
db.close();
console.log(`${outFile}: lớp ${className}, ${roster.length} học sinh, năm học ${schoolYear}`);
