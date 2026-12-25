import assert from "node:assert/strict";
import fs from "node:fs";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { createApp } from "../server/app.ts";
import { insertAssignment, insertSubmission, openDb, setSetting } from "../server/db.ts";
import { checkSlots, isCorrect, onlyDigits } from "../shared/grade.ts";
import type { MathProblem } from "../shared/types.ts";
import problems from "../src/data/problems.json";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mathboost-"));
const initialFile = path.join(dir, "initial.db");
let base = "";
let cookie = "";
let close = () => {};
const twoSlots = [{ label: "Ngăn trên", value: 56, unit: "quyển" }, { label: "Ngăn dưới", value: 72, unit: "quyển" }];

async function call(method: string, url: string, body?: unknown, auth = true) {
  const res = await fetch(base + url, {
    method, headers: { "Content-Type": "application/json", ...(auth && cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, headers: res.headers, data: (await res.json().catch(() => ({}))) as any };
}

before(async () => {
  const db = openDb(initialFile);
  setSetting(db, "class_name", "4/14");
  db.exec("INSERT INTO students (id, stt, name, group_name) VALUES (1,1,'Em A','Tổ 1'), (2,2,'Em B','Tổ 2')");
  const q = { id: "q1", prompt: "Đề", category: "tong-hieu" as const, difficulty: "medium" as const, hint: "Gợi ý", answers: twoSlots };
  insertAssignment(db, { id: "demo1", title: "Mẫu", description: "", allowHints: true, status: "open", questions: [q], createdAt: "2026-09-07T09:00:00Z", isDemo: true });
  insertSubmission(db, { id: "s1", assignmentId: "demo1", studentId: 1, answers: [{ questionId: "q1", values: ["56", "72"], correct: true, usedHint: false }], studentNote: "", score: 1, total: 1, finalScore: null, level: null, teacherNote: "", submittedAt: "2026-09-08T09:00:00Z", reviewedAt: null, isDemo: true });
  db.close();
  const { app, onError } = createApp({ dbFile: path.join(dir, "run", "app.db"), initialFile, teacherPassword: "mat-khau-thu" });
  app.use(onError);
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  close = () => server.close();
});
after(() => { close(); fs.rmSync(dir, { recursive: true, force: true }); });

test("chấm điền khuyết: câu 2 đáp số phải đúng cả hai", () => {
  assert.equal(isCorrect(twoSlots, ["56", "72"]), true);
  assert.deepEqual(checkSlots(twoSlots, ["56", ""]), [true, false]);
  assert.equal(isCorrect(twoSlots, ["56"]), false);
  assert.equal(isCorrect(twoSlots, ["72", "56"]), false);
  assert.equal(onlyDigits("45 000"), "45000");
});

test("kho có 100 bài, Tổng – Hiệu có cả loại 1 và 2 đáp số", () => {
  const all = problems as MathProblem[];
  assert.equal(all.length, 100);
  const th = all.filter((p) => p.category === "tong-hieu");
  assert.deepEqual([1, 2].map((n) => th.filter((p) => p.answers.length === n).length), [10, 24]);
  assert.ok(all.every((p) => isCorrect(p.answers, p.answers.map((a) => String(a.value)))));
});

test("học sinh mở phiếu không thấy đáp số, không cần đăng nhập", async () => {
  const r = await call("GET", "/assignments/demo1", undefined, false);
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.questions[0].slots, twoSlots.map(({ label, unit }) => ({ label, unit })));
  assert.ok(!JSON.stringify(r.data).includes("72"));
});

test("trang giáo viên cần đăng nhập đúng", async () => {
  assert.equal((await call("GET", "/teacher/report", undefined, false)).status, 401);
  assert.equal((await call("POST", "/login", { password: "sai" }, false)).status, 401);
  const r = await call("POST", "/login", { password: "mat-khau-thu" }, false);
  assert.equal(r.status, 200);
  cookie = r.headers.get("set-cookie")!.split(";")[0];
  assert.equal((await call("GET", "/teacher/overview")).status, 200);
});

test("nộp bài được chấm ở máy chủ và hiện ngay cho giáo viên", async () => {
  assert.equal((await call("POST", "/assignments/demo1/submissions", { studentId: 99, answers: [] })).status, 400);
  const r = await call("POST", "/assignments/demo1/submissions", { studentId: 2, answers: [{ questionId: "q1", values: ["56 ", "7"], correct: true }] }, false);
  assert.equal(r.status, 201);
  assert.equal(r.data.score, 0);
  assert.deepEqual(r.data.results[0].slots, [true, false]);
  const o = await call("GET", "/teacher/overview");
  assert.equal(o.data.assignments[0].submissions, 2);
});

test("báo cáo tách được bài thật và dữ liệu mẫu", async () => {
  const all = (await call("GET", "/teacher/report")).data;
  assert.equal(all.hasDemo, true);
  assert.equal(all.kpis.submissions, 2);
  assert.equal(all.kpis.accuracy, 0.5);
  const id = (await call("POST", "/teacher/assignments", { title: "Thật", questions: [{ prompt: "Đề", category: "tong-hieu", answers: twoSlots }] })).data.id;
  await call("POST", `/assignments/${id}/submissions`, { studentId: 1, answers: [{ questionId: "q1", values: ["56", "72"] }] });
  const real = (await call("GET", "/teacher/report?source=real")).data;
  assert.equal(real.hasDemo, false);
  assert.equal(real.kpis.submissions, 1);
});

test("điểm cô chấm thay điểm tự động trong báo cáo; điểm quá mức bị từ chối", async () => {
  const s = (await call("GET", "/teacher/assignments/demo1")).data.submissions.find((x: any) => !x.isDemo);
  assert.equal((await call("PATCH", `/teacher/submissions/${s.id}`, { finalScore: 2 })).status, 400);
  assert.equal((await call("PATCH", `/teacher/submissions/${s.id}`, { finalScore: 0.5, teacherNote: "Đúng một nửa" })).status, 200);
  const em = (await call("GET", "/teacher/report")).data.students.find((x: any) => x.id === 2);
  assert.equal(em.accuracy, 0.5);
  assert.equal(em.level, "Hoàn thành");
});

test("đặt lại: xóa mẫu vẫn giữ bài thật, xóa hết, rồi nạp lại initial.db", async () => {
  assert.equal((await call("POST", "/teacher/reset", { mode: "demo", confirm: "" })).status, 400);
  assert.equal((await call("POST", "/teacher/reset", { mode: "demo", confirm: "RESET" })).status, 200);
  let r = (await call("GET", "/teacher/report")).data;
  assert.equal(r.hasDemo, false);
  assert.equal(r.kpis.submissions, 2);
  await call("POST", "/teacher/reset", { mode: "all", confirm: "RESET" });
  r = (await call("GET", "/teacher/report")).data;
  assert.deepEqual([r.kpis.submissions, r.kpis.students], [0, 2]);
  await call("POST", "/teacher/reset", { mode: "initial", confirm: "RESET" });
  r = (await call("GET", "/teacher/report")).data;
  assert.deepEqual([r.kpis.submissions, r.hasDemo], [1, true]);
  assert.equal(fs.readdirSync(path.join(dir, "run", "backups")).length, 3);
});
