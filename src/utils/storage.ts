import { StudentProgressState } from "../types";

const STORAGE_KEY = "mathboost4_progress_v1";

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const DEFAULT_PROGRESS: StudentProgressState = {
  studentName: "Học sinh lớp 4",
  className: "Lớp 4A",
  completedLessons: [],
  attempts: [],
  portfolio: [],
  aiMessagesCount: 0,
  studyDates: [],
};

export function loadProgress(): StudentProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StudentProgressState>;
    return {
      studentName:
        typeof parsed.studentName === "string" && parsed.studentName.trim()
          ? parsed.studentName
          : DEFAULT_PROGRESS.studentName,
      className:
        typeof parsed.className === "string" && parsed.className.trim()
          ? parsed.className
          : DEFAULT_PROGRESS.className,
      completedLessons: Array.isArray(parsed.completedLessons)
        ? parsed.completedLessons
        : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      portfolio: Array.isArray(parsed.portfolio) ? parsed.portfolio : [],
      aiMessagesCount:
        typeof parsed.aiMessagesCount === "number" ? parsed.aiMessagesCount : 0,
      studyDates: Array.isArray(parsed.studyDates) ? parsed.studyDates : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(state: StudentProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function withTodayRecorded(dates: string[]): string[] {
  const today = getTodayKey();
  if (dates.includes(today)) return dates;
  return [...dates, today].slice(-60);
}

export function computeStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  let streak = 0;
  const cursor = new Date();
  // Check today first, otherwise allow yesterday so morning learners keep streak
  const todayKey = formatDateKey(cursor);
  if (!set.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (set.has(formatDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}
