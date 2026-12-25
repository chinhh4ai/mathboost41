import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import express, { type NextFunction, type Request, type Response } from "express";
import { answerText, checkSlots, isCorrect, levelOf, onlyDigits } from "../shared/grade.ts";
import { buildReport, type ReportFilter } from "../shared/report.ts";
import type { AnswerSlot, CompetencyLevel, PublicAssignment, Question, Submission } from "../shared/types.ts";
import { chat } from "./chat.ts";
import {
  getAssignment, getSetting, insertAssignment, insertSubmission, listAssignments, listStudents, openDb, toSubmission, transaction,
} from "./db.ts";

export interface AppOptions {
  dbFile: string;
  /** File dữ liệu ban đầu, nạp khi chưa có cơ sở dữ liệu hoặc khi bấm "Nạp lại". */
  initialFile: string;
  teacherPassword: string;
}

const CATEGORIES = new Set(["ba-buoc-tinh", "tong-hieu", "trung-binh-cong"]);
const DIFFICULTIES = new Set(["easy", "medium", "advanced"]);
const LEVELS = new Set<CompetencyLevel>(["Hoàn thành tốt", "Hoàn thành", "Cần cố gắng"]);
const SESSION_MS = 12 * 60 * 60 * 1000;
const newId = () => crypto.randomBytes(5).toString("hex");
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, { n: number; until: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
    const key = req.ip ?? "";
    const h = hits.get(key);
    if (!h || h.until < now) hits.set(key, { n: 1, until: now + windowMs });
    else if (++h.n > max) {
      res.status(429).json({ error: "Thao tác quá nhanh, vui lòng chờ một lát rồi thử lại." });
      return;
    }
    next();
  };
}

function parseQuestions(raw: unknown): Question[] {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 15) throw new HttpError(400, "Phiếu cần từ 1 đến 15 câu.");
  return raw.map((q: any, i) => {
    const prompt = str(q?.prompt, 800);
    if (!prompt) throw new HttpError(400, `Câu ${i + 1} chưa có đề bài.`);
    if (!Array.isArray(q.answers) || q.answers.length < 1 || q.answers.length > 2)
      throw new HttpError(400, `Câu ${i + 1} cần 1 hoặc 2 đáp số.`);
    const answers: AnswerSlot[] = q.answers.map((a: any) => {
      const value = Number(a?.value);
      if (!Number.isSafeInteger(value) || value < 0) throw new HttpError(400, `Đáp số câu ${i + 1} phải là số tự nhiên.`);
      return { label: str(a.label, 80) || "Đáp số", value, unit: str(a.unit, 30) };
    });
    return {
      id: `q${i + 1}`,
      problemId: str(q.problemId, 40) || undefined,
      prompt,
      category: CATEGORIES.has(q.category) ? q.category : "tong-hieu",
      difficulty: DIFFICULTIES.has(q.difficulty) ? q.difficulty : "medium",
      hint: str(q.hint, 400),
      answers,
      solutionItems: Array.isArray(q.solutionItems)
        ? q.solutionItems.slice(0, 8).map((s: any) => ({ label: str(s?.label, 200), expression: str(s?.expression, 200) }))
        : undefined,
    };
  });
}

export function createApp(opts: AppOptions) {
  if (!fs.existsSync(opts.dbFile) && fs.existsSync(opts.initialFile)) {
    fs.mkdirSync(path.dirname(opts.dbFile), { recursive: true });
    fs.copyFileSync(opts.initialFile, opts.dbFile);
    console.log(`Đã nạp dữ liệu ban đầu từ ${opts.initialFile}`);
  }
  let db: DatabaseSync = openDb(opts.dbFile);

  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "8mb" }));
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  // ---------- Đăng nhập giáo viên ----------
  const sessions = new Map<string, number>();
  const tokenOf = (req: Request) => /(?:^|;\s*)mb_session=([a-f0-9]+)/.exec(req.headers.cookie ?? "")?.[1] ?? "";
  const loggedIn = (req: Request) => (sessions.get(tokenOf(req)) ?? 0) > Date.now();
  const digest = (s: string) => crypto.createHash("sha256").update(s).digest();

  app.post("/api/login", rateLimit(10, 10 * 60_000), (req, res) => {
    if (!opts.teacherPassword) throw new HttpError(503, "Máy chủ chưa đặt TEACHER_PASSWORD.");
    if (!crypto.timingSafeEqual(digest(str(req.body?.password, 200)), digest(opts.teacherPassword)))
      throw new HttpError(401, "Mật khẩu chưa đúng.");
    for (const [k, until] of sessions) if (until < Date.now()) sessions.delete(k);
    const token = crypto.randomBytes(24).toString("hex");
    sessions.set(token, Date.now() + SESSION_MS);
    res.cookie("mb_session", token, { httpOnly: true, sameSite: "strict", secure: req.secure, maxAge: SESSION_MS });
    res.json({ ok: true });
  });
  app.post("/api/logout", (req, res) => {
    sessions.delete(tokenOf(req));
    res.clearCookie("mb_session").json({ ok: true });
  });
  app.get("/api/me", (req, res) => {
    res.json({ teacher: loggedIn(req), className: getSetting(db, "class_name"), schoolName: getSetting(db, "school_name") });
  });
  app.get("/api/health", (_req, res) => {
    db.prepare("SELECT 1").get();
    res.json({ ok: true });
  });

  // ---------- Học sinh ----------
  app.get("/api/assignments/:id", rateLimit(120, 60_000), (req, res) => {
    const a = getAssignment(db, req.params.id as string);
    if (!a) throw new HttpError(404, "Không tìm thấy phiếu bài tập. Em kiểm tra lại mã phiếu nhé.");
    const open = a.status === "open";
    // Không gửi đáp số xuống trình duyệt; phiếu đã khóa thì không gửi đề và danh sách lớp.
    const out: PublicAssignment = {
      id: a.id, title: a.title, description: a.description, className: getSetting(db, "class_name"),
      status: a.status, allowHints: a.allowHints,
      questions: open
        ? a.questions.map((q) => ({
            id: q.id, prompt: q.prompt, category: q.category, hint: a.allowHints ? q.hint : "",
            slots: q.answers.map(({ label, unit }) => ({ label, unit })),
          }))
        : [],
      students: open ? listStudents(db).map(({ id, stt, name, groupName }) => ({ id, stt, name, groupName })) : [],
    };
    res.json(out);
  });

  app.post("/api/assignments/:id/submissions", rateLimit(40, 60_000), (req, res) => {
    const a = getAssignment(db, req.params.id as string);
    if (!a) throw new HttpError(404, "Không tìm thấy phiếu bài tập.");
    if (a.status !== "open") throw new HttpError(409, "Phiếu này đã khóa, em hỏi lại cô giáo nhé.");
    const student = listStudents(db).find((s) => s.id === Number(req.body?.studentId));
    if (!student) throw new HttpError(400, "Em hãy chọn tên mình trong danh sách lớp.");
    const given = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const answers = a.questions.map((q) => {
      const g = given.find((x: any) => x?.questionId === q.id);
      const values = q.answers.map((_, i) => onlyDigits(String(g?.values?.[i] ?? "")));
      return { questionId: q.id, values, correct: isCorrect(q.answers, values), usedHint: a.allowHints && !!g?.usedHint };
    });
    const sub: Submission = {
      id: newId(), assignmentId: a.id, studentId: student.id, answers, studentNote: str(req.body?.note, 1000),
      score: answers.filter((x) => x.correct).length, total: a.questions.length, finalScore: null, level: null,
      teacherNote: "", submittedAt: new Date().toISOString(), reviewedAt: null, isDemo: false,
    };
    insertSubmission(db, sub);
    res.status(201).json({
      score: sub.score, total: sub.total, submittedAt: sub.submittedAt,
      results: a.questions.map((q, i) => ({
        questionId: q.id, correct: answers[i].correct, slots: checkSlots(q.answers, answers[i].values),
        answerText: answerText(q.answers), solutionItems: q.solutionItems ?? [],
      })),
    });
  });

  app.post("/api/chat", rateLimit(20, 60_000), chat);

  // ---------- Giáo viên ----------
  const t = express.Router();
  t.use((req, _res, next) => {
    if (!loggedIn(req)) throw new HttpError(401, "Vui lòng đăng nhập Góc Giáo viên.");
    next();
  });

  t.get("/overview", (_req, res) => {
    const stats = new Map(
      db.prepare(
        `SELECT assignment_id id, COUNT(*) submissions, COUNT(DISTINCT student_id) students,
                SUM(reviewed_at IS NULL) pending, AVG(COALESCE(final_score, score) * 1.0 / total) average
         FROM submissions GROUP BY assignment_id`
      ).all().map((r: any) => [r.id, r])
    );
    const demo = db.prepare("SELECT (SELECT COUNT(*) FROM submissions WHERE is_demo=1) s, (SELECT COUNT(*) FROM assignments WHERE is_demo=1) a").get() as any;
    res.json({
      className: getSetting(db, "class_name"),
      studentCount: listStudents(db).length,
      demoSubmissions: demo.s,
      demoAssignments: demo.a,
      assignments: listAssignments(db).map((a) => {
        const s: any = stats.get(a.id);
        return { ...a, submissions: s?.submissions ?? 0, students: s?.students ?? 0, pending: s?.pending ?? 0, average: s?.average ?? null };
      }),
    });
  });

  t.post("/assignments", (req, res) => {
    const title = str(req.body?.title, 140);
    if (!title) throw new HttpError(400, "Vui lòng nhập tên phiếu.");
    const a = {
      id: newId(), title, description: str(req.body?.description, 500), allowHints: req.body?.allowHints !== false,
      status: "open" as const, questions: parseQuestions(req.body?.questions), createdAt: new Date().toISOString(), isDemo: false,
    };
    insertAssignment(db, a);
    res.status(201).json(a);
  });

  t.get("/assignments/:id", (req, res) => {
    const assignment = getAssignment(db, req.params.id as string);
    if (!assignment) throw new HttpError(404, "Không tìm thấy phiếu.");
    const submissions = db.prepare("SELECT * FROM submissions WHERE assignment_id = ? ORDER BY submitted_at DESC").all(assignment.id).map(toSubmission);
    // Gồm cả học sinh đã rời lớp, để bài cũ vẫn hiện đúng tên.
    const students = db.prepare("SELECT id, stt, name, group_name groupName, active FROM students ORDER BY stt").all();
    res.json({ assignment, submissions, students });
  });

  t.patch("/assignments/:id", (req, res) => {
    const status = req.body?.status;
    if (status !== "open" && status !== "closed") throw new HttpError(400, "Trạng thái không hợp lệ.");
    const r = db.prepare("UPDATE assignments SET status = ? WHERE id = ?").run(status, req.params.id as string);
    if (!r.changes) throw new HttpError(404, "Không tìm thấy phiếu.");
    res.json({ ok: true });
  });

  t.delete("/assignments/:id", (req, res) => {
    db.prepare("DELETE FROM assignments WHERE id = ?").run(req.params.id as string);
    res.json({ ok: true });
  });

  t.patch("/submissions/:id", (req, res) => {
    const row = db.prepare("SELECT * FROM submissions WHERE id = ?").get(req.params.id as string);
    if (!row) throw new HttpError(404, "Không tìm thấy bài nộp.");
    const sub = toSubmission(row);
    const finalScore = Number(req.body?.finalScore);
    if (!Number.isFinite(finalScore) || finalScore < 0 || finalScore > sub.total)
      throw new HttpError(400, `Điểm phải từ 0 đến ${sub.total}.`);
    const level = LEVELS.has(req.body?.level) ? req.body.level : levelOf(finalScore / sub.total);
    db.prepare("UPDATE submissions SET final_score = ?, level = ?, teacher_note = ?, reviewed_at = ? WHERE id = ?")
      .run(finalScore, level, str(req.body?.teacherNote, 1000), new Date().toISOString(), sub.id);
    res.json({ ok: true });
  });

  t.delete("/submissions/:id", (req, res) => {
    db.prepare("DELETE FROM submissions WHERE id = ?").run(req.params.id as string);
    res.json({ ok: true });
  });

  t.get("/students", (_req, res) => {
    res.json(listStudents(db));
  });
  t.post("/students", (req, res) => {
    const name = str(req.body?.name, 80);
    if (!name) throw new HttpError(400, "Vui lòng nhập họ tên.");
    const next = (db.prepare("SELECT COALESCE(MAX(stt),0)+1 n FROM students WHERE active = 1").get() as any).n;
    db.prepare("INSERT INTO students (stt, name, gender, group_name) VALUES (?,?,?,?)")
      .run(next, name, str(req.body?.gender, 10), str(req.body?.groupName, 40));
    res.status(201).json({ ok: true });
  });
  t.patch("/students/:id", (req, res) => {
    const name = str(req.body?.name, 80);
    if (!name) throw new HttpError(400, "Vui lòng nhập họ tên.");
    db.prepare("UPDATE students SET name = ?, group_name = ? WHERE id = ?").run(name, str(req.body?.groupName, 40), Number(req.params.id));
    res.json({ ok: true });
  });
  t.delete("/students/:id", (req, res) => {
    db.prepare("UPDATE students SET active = 0 WHERE id = ?").run(Number(req.params.id));
    res.json({ ok: true });
  });
  t.get("/students/:id/history", (req, res) => {
    const rows = db.prepare(
      `SELECT s.*, a.title a_title FROM submissions s JOIN assignments a ON a.id = s.assignment_id
       WHERE s.student_id = ? ORDER BY s.submitted_at DESC`
    ).all(Number(req.params.id));
    res.json(rows.map((r: any) => ({ ...toSubmission(r), assignmentTitle: r.a_title })));
  });

  t.get("/report", (req, res) => {
    const q = req.query;
    const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
    const filter: ReportFilter = {
      from: day(q.from), to: day(q.to), group: str(q.group, 40) || undefined,
      category: CATEGORIES.has(String(q.category)) ? (q.category as ReportFilter["category"]) : undefined,
      source: q.source === "real" ? "real" : "all",
    };
    const students = listStudents(db);
    const subs = db.prepare("SELECT * FROM submissions").all().map(toSubmission);
    res.json({
      ...buildReport(students, listAssignments(db), subs, filter),
      groups: [...new Set(students.map((s) => s.groupName).filter(Boolean))].sort(),
      className: getSetting(db, "class_name"), schoolName: getSetting(db, "school_name"), schoolYear: getSetting(db, "school_year"),
    });
  });

  // ---------- Đặt lại và sao lưu ----------
  const backup = () => {
    const dir = path.join(path.dirname(opts.dbFile), "backups");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `mathboost-${new Date().toISOString().replace(/[:.]/g, "-")}.db`);
    db.prepare("VACUUM INTO ?").run(file);
    return path.basename(file);
  };

  t.get("/export", (_req, res) => {
    const tmp = path.join(path.dirname(opts.dbFile), `export-${newId()}.db`);
    db.prepare("VACUUM INTO ?").run(tmp);
    res.download(tmp, "initial.db", () => fs.rmSync(tmp, { force: true }));
  });

  t.post("/reset", (req, res) => {
    const mode = req.body?.mode;
    if (req.body?.confirm !== "RESET") throw new HttpError(400, "Cần gõ RESET để xác nhận.");
    if (!["demo", "all", "initial"].includes(mode)) throw new HttpError(400, "Kiểu đặt lại không hợp lệ.");
    if (mode === "initial" && !fs.existsSync(opts.initialFile)) throw new HttpError(409, "Máy chủ không có file initial.db để nạp lại.");
    const file = backup();
    if (mode === "demo") {
      transaction(db, () => {
        db.exec("DELETE FROM submissions WHERE is_demo = 1");
        // Phiếu mẫu đã có học sinh nộp bài thì giữ lại, nếu không bài của các em sẽ mất theo.
        db.exec("DELETE FROM assignments WHERE is_demo = 1 AND id NOT IN (SELECT assignment_id FROM submissions)");
        db.exec("UPDATE assignments SET is_demo = 0");
      });
    } else if (mode === "all") {
      transaction(db, () => db.exec("DELETE FROM submissions; DELETE FROM assignments; DELETE FROM students WHERE active = 0;"));
    } else {
      db.close();
      try {
        fs.copyFileSync(opts.initialFile, opts.dbFile);
      } finally {
        db = openDb(opts.dbFile);
      }
    }
    res.json({ ok: true, backup: file });
  });
  app.use("/api/teacher", t);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Không tìm thấy." });
  });
  return {
    app,
    onError: (err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err instanceof HttpError ? err.status : Number(err?.status) || 500;
      if (status >= 500 && !(err instanceof HttpError)) console.error(err);
      res.status(status).json({ error: err instanceof HttpError ? err.message : "Có lỗi xảy ra, vui lòng thử lại." });
    },
  };
}
