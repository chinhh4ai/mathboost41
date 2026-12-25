export type ProblemCategory = "ba-buoc-tinh" | "tong-hieu" | "trung-binh-cong";
export type Difficulty = "easy" | "medium" | "advanced";
export type CompetencyLevel = "Hoàn thành tốt" | "Hoàn thành" | "Cần cố gắng";

/** Một ô đáp số. Câu hỏi có 1 hoặc 2 ô; học sinh chỉ điền số. */
export interface AnswerSlot {
  label: string;
  value: number;
  unit: string;
}

export interface SolutionItem {
  label: string;
  expression: string;
}

export interface BarModelSpec {
  type: string;
  topLabel: string;
  topParts: number;
  bottomLabel: string;
  bottomParts: number;
  totalLabel?: string;
  diffLabel?: string;
  topAskLabel?: string;
  bottomAskLabel?: string;
}

export interface MathProblem {
  id: string;
  title: string;
  category: ProblemCategory;
  difficulty: Difficulty;
  prompt: string;
  givenFacts: string[];
  questionAsked: string;
  hints: string[];
  solutionItems: SolutionItem[];
  checkNote?: string;
  finalAnswerText: string;
  barModel?: BarModelSpec;
  answers: AnswerSlot[];
}

/** Câu hỏi trong phiếu: bản chụp đầy đủ, để sửa kho bài không làm đổi phiếu cũ. */
export interface Question {
  id: string;
  problemId?: string;
  prompt: string;
  category: ProblemCategory;
  difficulty: Difficulty;
  hint: string;
  answers: AnswerSlot[];
  solutionItems?: SolutionItem[];
}

export interface Student {
  id: number;
  stt: number;
  name: string;
  gender: string;
  groupName: string;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  allowHints: boolean;
  status: "open" | "closed";
  questions: Question[];
  createdAt: string;
  isDemo: boolean;
}

export interface SubmissionAnswer {
  questionId: string;
  values: string[];
  correct: boolean;
  usedHint: boolean;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: number;
  answers: SubmissionAnswer[];
  studentNote: string;
  score: number;
  total: number;
  finalScore: number | null;
  level: CompetencyLevel | null;
  teacherNote: string;
  submittedAt: string;
  reviewedAt: string | null;
  isDemo: boolean;
}

export interface PublicQuestion {
  id: string;
  prompt: string;
  category: ProblemCategory;
  hint: string;
  slots: { label: string; unit: string }[];
}

export interface PublicAssignment {
  id: string;
  title: string;
  description: string;
  className: string;
  status: "open" | "closed";
  allowHints: boolean;
  questions: PublicQuestion[];
  students: { id: number; stt: number; name: string; groupName: string }[];
}
