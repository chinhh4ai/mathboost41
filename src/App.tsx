import { useCallback, useEffect, useMemo, useState } from "react";
import { Header } from "./components/Header";
import { HomeView } from "./components/HomeView";
import { LearnView } from "./components/LearnView";
import { ProblemBankView } from "./components/ProblemBankView";
import { TutorChatView } from "./components/TutorChatView";
import { PracticeView } from "./components/PracticeView";
import { ProgressView } from "./components/ProgressView";
import { TeacherView } from "./components/TeacherView";
import { StudentAssignmentView } from "./components/StudentAssignmentView";
import {
  MathProblem,
  NavTab,
  PortfolioItem,
  ProblemCategory,
  StudentProgressState,
} from "./types";
import {
  DEFAULT_PROGRESS,
  loadProgress,
  saveProgress,
  withTodayRecorded,
} from "./utils/storage";

function getInitialPhieuFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const val = params.get("phieu")?.trim();
    return val ? val : null;
  } catch {
    return null;
  }
}

export default function App() {
  const initialPhieu = useMemo(() => getInitialPhieuFromUrl(), []);
  const [activeTab, setActiveTab] = useState<NavTab>(
    initialPhieu ? "submit" : "home"
  );
  const [activeAssignmentId, setActiveAssignmentId] = useState<string | null>(
    initialPhieu
  );
  const [progress, setProgress] = useState<StudentProgressState>(() =>
    loadProgress()
  );

  // Cross-tab deep links
  const [pendingAiProblem, setPendingAiProblem] = useState<MathProblem | null>(
    null
  );
  const [pendingBankProblemId, setPendingBankProblemId] = useState<
    string | null
  >(null);
  const [pendingPracticeCat, setPendingPracticeCat] =
    useState<ProblemCategory | null>(null);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const navigate = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    if (tab !== "submit") {
      // Clear ?phieu= query param cleanly when leaving student assignment view
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has("phieu")) {
          url.searchParams.delete("phieu");
          window.history.replaceState({}, "", url.pathname + url.search);
        }
      } catch {
        // ignore history error
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleOpenStudentAssignment = useCallback((id: string) => {
    setActiveAssignmentId(id || null);
    setActiveTab("submit");
    try {
      const url = new URL(window.location.href);
      if (id) {
        url.searchParams.set("phieu", id);
      } else {
        url.searchParams.delete("phieu");
      }
      window.history.replaceState({}, "", url.pathname + url.search);
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const solvedProblemIds = useMemo(
    () =>
      new Set(
        progress.attempts.filter((a) => a.correct).map((a) => a.problemId)
      ),
    [progress.attempts]
  );

  const handleAskAiProblem = useCallback(
    (problem: MathProblem) => {
      setPendingAiProblem(problem);
      navigate("tutor");
    },
    [navigate]
  );

  const handleOpenProblemInBank = useCallback(
    (problem: MathProblem) => {
      setPendingBankProblemId(problem.id);
      navigate("bank");
    },
    [navigate]
  );

  const handlePracticeCategory = useCallback(
    (cat: ProblemCategory) => {
      setPendingPracticeCat(cat);
      navigate("practice");
    },
    [navigate]
  );

  const handleToggleLesson = useCallback((id: ProblemCategory) => {
    setProgress((prev) => {
      const exists = prev.completedLessons.includes(id);
      const completedLessons = exists
        ? prev.completedLessons.filter((item) => item !== id)
        : [...prev.completedLessons, id];
      return {
        ...prev,
        completedLessons,
        studyDates: withTodayRecorded(prev.studyDates),
      };
    });
  }, []);

  const handleRecordAttempt = useCallback(
    (params: {
      problem: MathProblem;
      studentAnswer: string;
      correct: boolean;
      usedHint: boolean;
      source: "bank" | "practice";
    }) => {
      setProgress((prev) => ({
        ...prev,
        attempts: [
          {
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            problemId: params.problem.id,
            problemTitle: params.problem.title,
            category: params.problem.category,
            studentAnswer: params.studentAnswer,
            correct: params.correct,
            usedHint: params.usedHint,
            timestamp: new Date().toISOString(),
            source: params.source,
          },
          ...prev.attempts,
        ].slice(0, 120),
        studyDates: withTodayRecorded(prev.studyDates),
      }));
    },
    []
  );

  const handleSaveToPortfolio = useCallback(
    (params: {
      title: string;
      category: ProblemCategory;
      prompt: string;
      studentWork: string;
      reflection?: string;
      source: PortfolioItem["source"];
    }) => {
      setProgress((prev) => ({
        ...prev,
        portfolio: [
          {
            id: `pf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: params.title,
            category: params.category,
            prompt: params.prompt,
            studentWork: params.studentWork,
            reflection: params.reflection,
            createdAt: new Date().toISOString(),
            source: params.source,
          },
          ...prev.portfolio,
        ].slice(0, 80),
        studyDates: withTodayRecorded(prev.studyDates),
      }));
    },
    []
  );

  const handleAiTurnCompleted = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      aiMessagesCount: prev.aiMessagesCount + 1,
      studyDates: withTodayRecorded(prev.studyDates),
    }));
  }, []);

  const handleUpdateProfile = useCallback((name: string, className: string) => {
    setProgress((prev) => ({
      ...prev,
      studentName: name,
      className,
    }));
  }, []);

  const handleDeletePortfolioItem = useCallback((id: string) => {
    setProgress((prev) => ({
      ...prev,
      portfolio: prev.portfolio.filter((item) => item.id !== id),
    }));
  }, []);

  const handleResetAllProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
  }, []);

  // Strict distraction-free assignment mode when opened via teacher's ?phieu= link
  if (activeTab === "submit" && activeAssignmentId) {
    return (
      <StudentAssignmentView
        assignmentId={activeAssignmentId}
        isFocusLinkMode={true}
        onSelectAssignmentId={handleOpenStudentAssignment}
        onExit={() => navigate("home")}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Header activeTab={activeTab} onNavigate={navigate} />

      <main className="flex-1">
        {activeTab === "home" && (
          <HomeView
            progress={progress}
            onNavigate={navigate}
            onAskAiProblem={handleAskAiProblem}
            onOpenProblemInBank={handleOpenProblemInBank}
          />
        )}

        {activeTab === "learn" && (
          <LearnView
            completedLessons={progress.completedLessons}
            onToggleLesson={handleToggleLesson}
            onPracticeCategory={handlePracticeCategory}
            onNavigate={navigate}
          />
        )}

        {activeTab === "bank" && (
          <ProblemBankView
            solvedProblemIds={solvedProblemIds}
            initialProblemId={pendingBankProblemId}
            onClearInitialProblem={() => setPendingBankProblemId(null)}
            onAskAiProblem={handleAskAiProblem}
            onRecordAttempt={handleRecordAttempt}
            onSaveToPortfolio={handleSaveToPortfolio}
          />
        )}

        {activeTab === "tutor" && (
          <TutorChatView
            pendingProblem={pendingAiProblem}
            onConsumePendingProblem={() => setPendingAiProblem(null)}
            onAiTurnCompleted={handleAiTurnCompleted}
            onSaveToPortfolio={handleSaveToPortfolio}
          />
        )}

        {activeTab === "practice" && (
          <PracticeView
            initialCategory={pendingPracticeCat}
            onClearInitialCategory={() => setPendingPracticeCat(null)}
            onAskAiProblem={handleAskAiProblem}
            onRecordAttempt={handleRecordAttempt}
          />
        )}

        {activeTab === "progress" && (
          <ProgressView
            progress={progress}
            onUpdateProfile={handleUpdateProfile}
            onAddManualPortfolio={(params) =>
              handleSaveToPortfolio({ ...params, source: "manual" })
            }
            onDeletePortfolioItem={handleDeletePortfolioItem}
            onResetAllProgress={handleResetAllProgress}
          />
        )}

        {activeTab === "teacher" && (
          <TeacherView onOpenStudentLink={handleOpenStudentAssignment} />
        )}

        {activeTab === "submit" && (
          <StudentAssignmentView
            assignmentId={activeAssignmentId}
            isFocusLinkMode={false}
            onSelectAssignmentId={handleOpenStudentAssignment}
            onExit={() => navigate("home")}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-medium text-slate-600">
            MathBoost 4 · Cùng học – Cùng giải toán – Cùng tiến bộ
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigate("learn")}
              className="hover:text-slate-900 cursor-pointer"
            >
              Kiến thức
            </button>
            <button
              type="button"
              onClick={() => navigate("bank")}
              className="hover:text-slate-900 cursor-pointer"
            >
              Kho dạng toán
            </button>
            <button
              type="button"
              onClick={() => navigate("teacher")}
              className="hover:text-slate-900 cursor-pointer"
            >
              Góc Giáo viên
            </button>
            <button
              type="button"
              onClick={() => navigate("submit")}
              className="hover:text-slate-900 cursor-pointer"
            >
              Nộp bài giao
            </button>
            <button
              type="button"
              onClick={() => navigate("progress")}
              className="hover:text-slate-900 cursor-pointer"
            >
              Góc tiến bộ
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
