import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Assignment, Student, Submission } from "../shared/types.ts";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY, stt INTEGER NOT NULL, name TEXT NOT NULL, gender TEXT NOT NULL DEFAULT '',
  group_name TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', allow_hints INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')), questions TEXT NOT NULL,
  created_at TEXT NOT NULL, is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY, assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id), answers TEXT NOT NULL, student_note TEXT NOT NULL DEFAULT '',
  score INTEGER NOT NULL, total INTEGER NOT NULL, final_score REAL, level TEXT, teacher_note TEXT NOT NULL DEFAULT '',
  submitted_at TEXT NOT NULL, reviewed_at TEXT, is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_sub_assignment ON submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_sub_student ON submissions(student_id);
`;

export function openDb(file: string): DatabaseSync {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = DELETE; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);
  return db;
}

type Row = Record<string, any>;

export const toStudent = (r: Row): Student => ({
  id: r.id, stt: r.stt, name: r.name, gender: r.gender, groupName: r.group_name,
});
export const toAssignment = (r: Row): Assignment => ({
  id: r.id, title: r.title, description: r.description, allowHints: !!r.allow_hints, status: r.status,
  questions: JSON.parse(r.questions), createdAt: r.created_at, isDemo: !!r.is_demo,
});
export const toSubmission = (r: Row): Submission => ({
  id: r.id, assignmentId: r.assignment_id, studentId: r.student_id, answers: JSON.parse(r.answers),
  studentNote: r.student_note, score: r.score, total: r.total, finalScore: r.final_score, level: r.level,
  teacherNote: r.teacher_note, submittedAt: r.submitted_at, reviewedAt: r.reviewed_at, isDemo: !!r.is_demo,
});

export function getSetting(db: DatabaseSync, key: string, fallback = ""): string {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as Row | undefined;
  return row ? String(row.value) : fallback;
}
export function setSetting(db: DatabaseSync, key: string, value: string) {
  db.prepare("INSERT INTO settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}

export function listStudents(db: DatabaseSync): Student[] {
  return db.prepare("SELECT * FROM students WHERE active = 1 ORDER BY stt").all().map(toStudent);
}
export function listAssignments(db: DatabaseSync): Assignment[] {
  return db.prepare("SELECT * FROM assignments ORDER BY created_at DESC").all().map(toAssignment);
}
export function getAssignment(db: DatabaseSync, id: string): Assignment | null {
  const row = db.prepare("SELECT * FROM assignments WHERE id = ?").get(id);
  return row ? toAssignment(row) : null;
}

export function insertAssignment(db: DatabaseSync, a: Assignment) {
  db.prepare("INSERT INTO assignments VALUES (?,?,?,?,?,?,?,?)").run(
    a.id, a.title, a.description, a.allowHints ? 1 : 0, a.status, JSON.stringify(a.questions), a.createdAt, a.isDemo ? 1 : 0
  );
}
export function insertSubmission(db: DatabaseSync, s: Submission) {
  db.prepare("INSERT INTO submissions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)").run(
    s.id, s.assignmentId, s.studentId, JSON.stringify(s.answers), s.studentNote, s.score, s.total, s.finalScore,
    s.level, s.teacherNote, s.submittedAt, s.reviewedAt, s.isDemo ? 1 : 0
  );
}

export function transaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
