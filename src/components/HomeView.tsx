import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Home,
  PencilRuler,
  Puzzle,
  Trophy,
} from "lucide-react";
import { MathProblem, NavTab, StudentProgressState } from "../types";
import {
  CATEGORY_META,
  LESSON_TOPICS,
  MATH_PROBLEMS,
  POLYA_STEPS,
} from "../data/mathContent";
import { computeStreak } from "../utils/storage";

interface HomeViewProps {
  progress: StudentProgressState;
  onNavigate: (tab: NavTab) => void;
  onAskAiProblem: (problem: MathProblem) => void;
  onOpenProblemInBank: (problem: MathProblem) => void;
}

const HERO_IMAGE = "/src/assets/images/hero_mathboost_students_1798076589996.jpg";

export function HomeView({
  progress,
  onNavigate,
  onAskAiProblem,
  onOpenProblemInBank,
}: HomeViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const solvedIds = new Set(
    progress.attempts.filter((a) => a.correct).map((a) => a.problemId)
  );
  const totalSolved = solvedIds.size;
  const totalAttempts = progress.attempts.length;
  const correctAttempts = progress.attempts.filter((a) => a.correct).length;
  const accuracy =
    totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;
  const streak = computeStreak(progress.studyDates);

  // Pick a daily featured problem deterministically by day-of-year
  const dayIndex =
    Math.floor(Date.now() / (1000 * 60 * 60 * 24)) % MATH_PROBLEMS.length;
  const dailyProblem = MATH_PROBLEMS[dayIndex];
  const dailyMeta = CATEGORY_META[dailyProblem.category];

  const moduleCards: {
    id: NavTab;
    title: string;
    subtitle: string;
    meta: string;
    bg: string;
    border: string;
    ink: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "home",
      title: "Trang chủ",
      subtitle: "Chào mừng học sinh",
      meta: `${progress.studentName} · ${progress.className}`,
      bg: "bg-[#EEF6FF]",
      border: "border-[#CFE3FA]",
      ink: "text-[#175C8E]",
      icon: Home,
    },
    {
      id: "learn",
      title: "Học cùng MathBoost",
      subtitle: "Kiến thức cần nhớ",
      meta: `${progress.completedLessons.length}/${LESSON_TOPICS.length} chuyên đề đã nhớ`,
      bg: "bg-[#FFF7E8]",
      border: "border-[#F3DEC0]",
      ink: "text-[#9A5509]",
      icon: BookOpen,
    },
    {
      id: "bank",
      title: "Kho dạng toán",
      subtitle: "Phân loại bài toán",
      meta: `${MATH_PROBLEMS.length} bài mẫu · 6 dạng toán`,
      bg: "bg-[#EDF9F1]",
      border: "border-[#CBEBD6]",
      ink: "text-[#176A41]",
      icon: Puzzle,
    },
    {
      id: "tutor",
      title: "Trợ lý toán học AI",
      subtitle: "Chatbot gợi ý giải toán",
      meta:
        progress.aiMessagesCount > 0
          ? `${progress.aiMessagesCount} lượt hỏi gợi ý`
          : "Hướng dẫn từng bước 4 bước",
      bg: "bg-[#F4F0FF]",
      border: "border-[#DFD4FA]",
      ink: "text-[#5B31AD]",
      icon: Bot,
    },
    {
      id: "practice",
      title: "Em luyện tập",
      subtitle: "Bài tập thực hành",
      meta:
        totalAttempts > 0
          ? `${totalSolved} bài đúng · ${accuracy}% chính xác`
          : "Phiếu 5 câu và luyện theo dạng",
      bg: "bg-[#FFF1F1]",
      border: "border-[#F7D4D6]",
      ink: "text-[#A03038]",
      icon: PencilRuler,
    },
    {
      id: "progress",
      title: "Góc tiến bộ",
      subtitle: "Sản phẩm và kết quả",
      meta: `${progress.portfolio.length} sản phẩm · ${streak} ngày liên tiếp`,
      bg: "bg-[#ECFAFA]",
      border: "border-[#C4EBEB]",
      ink: "text-[#0F6760]",
      icon: Trophy,
    },
  ];

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Split */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#175C8E] mb-3">
              Toán lớp 4 · Chương trình GDPT 2018
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
              MathBoost 4
            </h1>
            <p className="mt-3 text-lg sm:text-xl font-semibold text-[#175C8E]">
              Cùng học – Cùng giải toán – Cùng tiến bộ
            </p>
            <p className="mt-4 text-[15px] sm:text-base text-slate-600 leading-relaxed max-w-xl">
              Trang học tập giúp em rèn luyện giải toán có lời văn lớp 4 theo 4
              bước rõ ràng, trực quan hóa bằng sơ đồ đoạn thẳng và có trợ lý AI
              gợi ý nhẹ nhàng khi em cần.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate("tutor")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#5B31AD] text-white text-sm font-semibold hover:bg-[#4A2593] transition-colors cursor-pointer"
              >
                Hỏi Trợ lý AI ngay
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("practice")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Bắt đầu luyện tập
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[260px] rounded-2xl overflow-hidden border border-[#CFE3FA] bg-[#EEF6FF]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE}
                  alt="Hai học sinh lớp 4 đang vui vẻ cùng nhau giải toán có lời văn bằng sơ đồ đoạn thẳng"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                  <BookOpen className="w-12 h-12 text-[#175C8E] mb-3" />
                  <p className="font-display font-bold text-[#175C8E] text-lg">
                    MathBoost 4
                  </p>
                  <p className="text-sm text-slate-600 mt-1">
                    Góc học tập giải toán có lời văn lớp 4
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6-Module Navigation Grid (faithful to attached blueprint) */}
      <section
        id="modules-grid"
        className="max-w-6xl mx-auto px-4 sm:px-6"
        aria-label="Sáu khu vực học tập của MathBoost 4"
      >
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Bản đồ học tập MathBoost 4
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Chọn một mục bên dưới để ôn kiến thức, khám phá dạng toán hoặc trò chuyện cùng trợ lý AI.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {moduleCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  if (card.id === "home") {
                    const el = document.getElementById("four-steps-guide");
                    el?.scrollIntoView({ behavior: "smooth" });
                  } else {
                    onNavigate(card.id);
                  }
                }}
                className={`group text-left rounded-2xl border ${card.border} ${card.bg} p-6 sm:p-7 flex flex-col items-center justify-center text-center transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer`}
              >
                <Icon className={`w-7 h-7 ${card.ink} mb-2.5`} />
                <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 uppercase">
                  {card.title}
                </span>
                <span className={`mt-1 text-sm font-medium ${card.ink}`}>
                  {card.subtitle}
                </span>
                <span className="mt-3 text-xs text-slate-600 tabular-nums">
                  {card.meta}
                </span>
              </button>
            );
          })}
        </div>

        {/* Teacher Assignment & Student Submission Link Strip */}
        <div className="mt-5 rounded-2xl bg-white border border-slate-200 p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-slate-900">
              Giao phiếu bài tập & thu bài trực tuyến theo Tổ / Nhóm
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Giáo viên tạo phiếu lấy link gửi lớp hoặc nhúng Google Sites; học sinh nhập họ tên và tổ/nhóm rồi nộp bài ngay.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("submit")}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Nhập mã phiếu nộp bài
            </button>
            <button
              type="button"
              onClick={() => onNavigate("teacher")}
              className="px-4 py-2 rounded-lg bg-[#175C8E] text-white text-xs font-semibold hover:bg-[#124B74] cursor-pointer whitespace-nowrap"
            >
              Góc Giáo viên
            </button>
          </div>
        </div>
      </section>

      {/* Polya 4-Step Problem Solving Strip */}
      <section
        id="four-steps-guide"
        className="max-w-6xl mx-auto px-4 sm:px-6"
      >
        <div className="border-t border-slate-200 pt-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                4 bước giải toán có lời văn
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Quy trình rèn luyện tư duy để em tự tin giải quyết mọi bài toán.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("learn")}
              className="text-sm font-semibold text-[#175C8E] hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              Xem bài học chi tiết
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {POLYA_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl bg-white border border-slate-200 p-5"
              >
                <span className="font-mono text-sm font-semibold text-[#175C8E] tabular-nums">
                  Bước {item.step}
                </span>
                <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {item.detail}
                </p>
                <p className="mt-3 pt-3 border-t border-slate-100 text-xs italic text-slate-500">
                  “{item.question}”
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Daily Word Problem */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
              <span className="font-semibold text-[#175C8E]">
                Thử thách gợi ý hôm nay
              </span>
              <span aria-hidden="true">·</span>
              <span>{dailyMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span>{dailyProblem.title}</span>
            </div>
            <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
              {dailyProblem.prompt}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenProblemInBank(dailyProblem)}
              className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Xem tóm tắt
            </button>
            <button
              type="button"
              onClick={() => onAskAiProblem(dailyProblem)}
              className="px-4 py-2.5 rounded-lg bg-[#5B31AD] text-white text-sm font-semibold hover:bg-[#4A2593] transition-colors cursor-pointer"
            >
              Giải cùng Trợ lý AI
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
