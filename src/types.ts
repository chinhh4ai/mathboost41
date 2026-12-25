export type NavTab =
  | "home"
  | "learn"
  | "bank"
  | "tutor"
  | "practice"
  | "progress"
  | "teacher"
  | "submit";

export type ProblemCategory =
  | "tong-hieu"
  | "tong-ti"
  | "hieu-ti"
  | "trung-binh-cong"
  | "rut-ve-don-vi"
  | "hinh-hoc";

export type Difficulty = "easy" | "medium" | "advanced";

export type ChatMode = "hint" | "check" | "full";

export interface BarModelSpec {
  type: "sum-diff" | "sum-ratio" | "diff-ratio" | "average" | "unit" | "geometry";
  topLabel: string;
  topParts: number;
  bottomLabel: string;
  bottomParts: number;
  highlightText?: string;
  totalLabel?: string;
  diffLabel?: string;
}

export interface MathProblem {
  id: string;
  title: string;
  category: ProblemCategory;
  difficulty: Difficulty;
  prompt: string;
  answerNumber: number;
  answerUnit: string;
  answerLabel: string;
  givenFacts: string[];
  questionAsked: string;
  hints: string[];
  solutionSteps: string[];
  finalAnswerText: string;
  barModel?: BarModelSpec;
  secondaryQuestion?: string;
}

export interface LessonTopic {
  id: ProblemCategory;
  title: string;
  shortTitle: string;
  summary: string;
  whenToRecognize: string[];
  formulaSteps: string[];
  exampleTitle: string;
  exampleProblem: string;
  exampleSolution: string[];
  commonMistake: string;
}

export interface AttemptRecord {
  id: string;
  problemId: string;
  problemTitle: string;
  category: ProblemCategory;
  studentAnswer: string;
  correct: boolean;
  usedHint: boolean;
  timestamp: string;
  source: "bank" | "practice" | "ai-saved";
  note?: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: ProblemCategory;
  prompt: string;
  studentWork: string;
  reflection?: string;
  createdAt: string;
  source: "bank" | "practice" | "ai" | "manual";
}

export interface StudentProgressState {
  studentName: string;
  className: string;
  completedLessons: ProblemCategory[];
  attempts: AttemptRecord[];
  portfolio: PortfolioItem[];
  aiMessagesCount: number;
  studyDates: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  mode?: ChatMode;
  imagePreviewUrl?: string;
  timestamp: string;
  isError?: boolean;
}

export interface AssignmentQuestion {
  id: string;
  prompt: string;
  category: ProblemCategory;
  answerNumber: number;
  answerUnit: string;
  hint: string;
}

export interface Assignment {
  id: string;
  teacherId: string;
  teacherDisplayName: string;
  title: string;
  className: string;
  description: string;
  allowHints: boolean;
  status: "open" | "closed";
  questions: AssignmentQuestion[];
  createdAt?: { seconds: number; nanoseconds: number } | null;
  updatedAt?: { seconds: number; nanoseconds: number } | null;
}

export interface SubmissionAnswer {
  questionId: string;
  studentValue: string;
  correct: boolean;
  usedHint: boolean;
}

export type CompetencyLevel =
  | "Hoàn thành tốt"
  | "Hoàn thành"
  | "Cần cố gắng";

export type ReviewStatus = "pending" | "ai_graded" | "verified";

export interface AiQuestionComment {
  questionId: string;
  isCorrect: boolean;
  comment: string;
}

export interface Submission {
  id: string;
  studentName: string;
  groupName: string;
  score: number;
  totalQuestions: number;
  answers: SubmissionAnswer[];
  studentNote: string;
  reviewStatus?: ReviewStatus;
  aiSuggestedScore?: number;
  aiFeedback?: string;
  aiCompetencyLevel?: CompetencyLevel;
  aiQuestionComments?: AiQuestionComment[];
  finalScore?: number;
  competencyLevel?: CompetencyLevel;
  teacherNote?: string;
  submittedAt?: { seconds: number; nanoseconds: number } | null;
  verifiedAt?: { seconds: number; nanoseconds: number } | null;
}

export interface StudentProfile {
  id: string;
  teacherId: string;
  studentName: string;
  groupName: string;
  className: string;
  verifiedCount: number;
  totalScorePct: number;
  latestCompetency: CompetencyLevel;
  latestNote: string;
  updatedAt?: { seconds: number; nanoseconds: number } | null;
}

export interface CompetencyRecord {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  submissionId: string;
  finalScore: number;
  totalQuestions: number;
  competencyLevel: CompetencyLevel;
  aiFeedback: string;
  teacherNote: string;
  verifiedAt?: { seconds: number; nanoseconds: number } | null;
}
