import type { ProblemCategory } from "../../shared/types.ts";

export interface Attempt {
  problemId: string;
  title: string;
  category: ProblemCategory;
  answer: string;
  correct: boolean;
  usedHint: boolean;
  at: string;
}
export interface PortfolioItem {
  id: string;
  title: string;
  prompt: string;
  work: string;
  at: string;
}
export interface Progress {
  name: string;
  lessons: ProblemCategory[];
  attempts: Attempt[];
  portfolio: PortfolioItem[];
  aiTurns: number;
}

const KEY = "mathboost4_progress_v2";
export const EMPTY: Progress = { name: "", lessons: [], attempts: [], portfolio: [], aiTurns: 0 };

export function loadProgress(): Progress {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return EMPTY;
  }
}
export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Bộ nhớ trình duyệt đầy hoặc bị chặn: vẫn học được, chỉ không lưu.
  }
}
export function streakOf(attempts: Attempt[]): number {
  const days = new Set(attempts.map((a) => new Date(a.at).toDateString()));
  const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  let n = 0;
  for (; days.has(d.toDateString()); d.setDate(d.getDate() - 1)) n += 1;
  return n;
}
