import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { MathProblem, ProblemCategory } from "../types";
import {
  CATEGORY_META,
  DIFFICULTY_META,
  MATH_PROBLEMS,
} from "../data/mathContent";
import { BarModelDiagram } from "./BarModelDiagram";

interface PracticeViewProps {
  initialCategory?: ProblemCategory | null;
  onClearInitialCategory: () => void;
  onAskAiProblem: (problem: MathProblem) => void;
  onRecordAttempt: (params: {
    problem: MathProblem;
    studentAnswer: string;
    correct: boolean;
    usedHint: boolean;
    source: "practice";
  }) => void;
}

interface SessionResult {
  problem: MathProblem;
  studentAnswer: string;
  correct: boolean;
  usedHint: boolean;
}

function buildMixedSet(count: number): MathProblem[] {
  // Pick 1 problem per category first for a balanced Grade 4 worksheet
  const categories = Object.keys(CATEGORY_META) as ProblemCategory[];
  const pool: MathProblem[] = [];
  const shuffledCats = [...categories].sort(() => Math.random() - 0.5);
  for (const cat of shuffledCats) {
    const items = MATH_PROBLEMS.filter((p) => p.category === cat);
    if (items.length > 0) {
      pool.push(items[Math.floor(Math.random() * items.length)]);
    }
    if (pool.length >= count) break;
  }
  return pool;
}

export function PracticeView({
  initialCategory,
  onClearInitialCategory,
  onAskAiProblem,
  onRecordAttempt,
}: PracticeViewProps) {
  const [selectedMode, setSelectedMode] = useState<ProblemCategory | "mixed">(
    "mixed"
  );
  const [sessionProblems, setSessionProblems] = useState<MathProblem[] | null>(
    null
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerInput, setAnswerInput] = useState("");
  const [scratchpad, setScratchpad] = useState("");
  const [hintShown, setHintShown] = useState(false);
  const [currentResult, setCurrentResult] = useState<SessionResult | null>(null);
  const [results, setResults] = useState<SessionResult[]>([]);
  const [finished, setFinished] = useState(false);

  const startSession = (mode: ProblemCategory | "mixed") => {
    const list =
      mode === "mixed"
        ? buildMixedSet(5)
        : MATH_PROBLEMS.filter((p) => p.category === mode);
    setSelectedMode(mode);
    setSessionProblems(list);
    setCurrentIndex(0);
    setAnswerInput("");
    setScratchpad("");
    setHintShown(false);
    setCurrentResult(null);
    setResults([]);
    setFinished(false);
  };

  useEffect(() => {
    if (initialCategory) {
      startSession(initialCategory);
      onClearInitialCategory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCategory]);

  // Setup Screen
  if (!sessionProblems) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 pb-16">
        <div>
          <p className="text-sm font-semibold text-[#A03038] mb-1">
            Em luyện tập · Bài tập thực hành
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Chọn phiếu luyện tập cho em
          </h1>
          <p className="mt-2 text-[15px] text-slate-600 max-w-2xl">
            Luyện giải trực tiếp với giấy nháp điện tử, gợi ý từng bước và tự
            động lưu kết quả vào Góc tiến bộ.
          </p>
        </div>

        {/* Highlighted Mixed Worksheet */}
        <div className="rounded-2xl bg-[#FFF1F1] border border-[#F7D4D6] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-bold text-[#A03038] mb-1.5">
              Khuyến nghị cho hôm nay
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Phiếu luyện tập 5 câu tổng hợp
            </h2>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">
              Gồm 5 bài toán có lời văn thuộc 5 dạng khác nhau để em rèn khả năng
              nhận diện dạng toán trước khi giải.
            </p>
          </div>
          <button
            type="button"
            onClick={() => startSession("mixed")}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#A03038] text-white text-sm font-semibold hover:bg-[#84242B] transition-colors shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Bắt đầu phiếu 5 câu
          </button>
        </div>

        {/* By Category */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Hoặc luyện theo từng dạng toán
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(Object.keys(CATEGORY_META) as ProblemCategory[]).map((cat) => {
              const meta = CATEGORY_META[cat];
              const count = MATH_PROBLEMS.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => startSession(cat)}
                  className={`text-left rounded-xl border ${meta.border} ${meta.bg} p-5 hover:-translate-y-0.5 transition-transform cursor-pointer`}
                >
                  <p className={`text-xs font-semibold ${meta.ink}`}>
                    {count} bài thực hành
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-slate-900">
                    {meta.label}
                  </p>
                  <p className={`mt-3 inline-flex items-center gap-1 text-xs font-semibold ${meta.ink}`}>
                    Bắt đầu luyện
                    <ArrowRight className="w-3.5 h-3.5" />
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Summary Screen
  if (finished) {
    const correctCount = results.filter((r) => r.correct).length;
    const totalCount = results.length;
    const pct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6 pb-16">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 text-center">
          <p className="text-sm font-semibold text-[#175C8E] mb-2">
            Hoàn thành phiếu luyện tập
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums">
            {correctCount} / {totalCount} câu đúng ({pct}%)
          </h1>
          <p className="mt-3 text-[15px] text-slate-600 max-w-lg mx-auto">
            {pct >= 80
              ? "Tuyệt vời! Em đã nắm rất vững cách đọc đề và giải toán có lời văn rồi."
              : pct >= 50
              ? "Khá tốt rồi! Em xem lại những câu chưa đúng và thử hỏi Trợ lý AI để hiểu kỹ hơn nhé."
              : "Không sao cả, mỗi lần luyện tập đều giúp em tiến bộ hơn. Hãy mở phần Kiến thức hoặc nhờ Trợ lý AI gợi ý nhé!"}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => startSession(selectedMode)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#A03038] text-white text-sm font-semibold hover:bg-[#84242B] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Làm lại phiếu mới
            </button>
            <button
              type="button"
              onClick={() => setSessionProblems(null)}
              className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Chọn dạng toán khác
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            Xem lại chi tiết từng bài
          </h2>
          {results.map((r, idx) => (
            <div
              key={r.problem.id}
              className="rounded-xl bg-white border border-slate-200 p-5 space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">
                    Câu {idx + 1} · {CATEGORY_META[r.problem.category].label}
                  </p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">
                    {r.problem.title}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                    r.correct ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {r.correct ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Đúng
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" /> Cần xem lại
                    </>
                  )}
                </span>
              </div>
              <p className="text-sm text-slate-600">{r.problem.prompt}</p>
              <p className="text-sm text-slate-800">
                Em trả lời: <strong className="tabular-nums">{r.studentAnswer}</strong>{" "}
                · Đáp số đúng:{" "}
                <strong className="text-[#175C8E] tabular-nums">
                  {r.problem.finalAnswerText}
                </strong>
              </p>
              {!r.correct && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onAskAiProblem(r.problem)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B31AD] hover:underline cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    Nhờ Trợ lý AI hướng dẫn lại câu này
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Active Quiz Question
  const currentProblem = sessionProblems[currentIndex];
  const progressPct = Math.round(
    ((currentIndex + (currentResult ? 1 : 0)) / sessionProblems.length) * 100
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentResult) return;

    const cleaned = answerInput.replace(/[^\d.,-]/g, "").replace(",", ".");
    const parsed = Number(cleaned);
    if (!cleaned || Number.isNaN(parsed)) return;

    const correct = Math.abs(parsed - currentProblem.answerNumber) < 0.001;
    const entry: SessionResult = {
      problem: currentProblem,
      studentAnswer: `${answerInput.trim()} ${currentProblem.answerUnit}`,
      correct,
      usedHint: hintShown,
    };

    setCurrentResult(entry);
    setResults((prev) => [...prev, entry]);
    onRecordAttempt({
      problem: currentProblem,
      studentAnswer: entry.studentAnswer,
      correct,
      usedHint: hintShown,
      source: "practice",
    });
  };

  const handleNext = () => {
    if (currentIndex + 1 >= sessionProblems.length) {
      setFinished(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setAnswerInput("");
      setScratchpad("");
      setHintShown(false);
      setCurrentResult(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 pb-16">
      {/* Progress Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => setSessionProblems(null)}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 mb-1 cursor-pointer"
          >
            ← Quay lại chọn phiếu
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
            Câu {currentIndex + 1} / {sessionProblems.length} ·{" "}
            {selectedMode === "mixed"
              ? "Phiếu tổng hợp"
              : CATEGORY_META[selectedMode].label}
          </h1>
        </div>
        <div className="w-full sm:w-56">
          <div className="flex justify-between text-xs text-slate-500 mb-1 tabular-nums">
            <span>Tiến độ phiếu</span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-[#A03038] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Two-Zone Practice Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs text-slate-500">
              {CATEGORY_META[currentProblem.category].label} · Mức độ:{" "}
              {DIFFICULTY_META[currentProblem.difficulty].label}
            </p>
            <h2 className="text-xl font-bold text-slate-900">
              {currentProblem.title}
            </h2>
            <p className="text-base sm:text-lg text-slate-800 leading-relaxed pt-1">
              {currentProblem.prompt}
            </p>
          </div>

          {currentProblem.barModel && hintShown && (
            <BarModelDiagram spec={currentProblem.barModel} />
          )}

          {hintShown && (
            <div className="rounded-xl bg-[#FFF7E8] border border-[#F3DEC0] p-4 text-sm text-slate-800">
              <p className="text-xs font-bold text-[#9A5509] mb-1">
                Gợi ý bước đầu
              </p>
              <p className="leading-relaxed">{currentProblem.hints[0]}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="text-sm font-bold text-slate-900">
                {currentProblem.answerLabel} ({currentProblem.answerUnit})
              </span>
              <div className="mt-2 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  inputMode="decimal"
                  disabled={!!currentResult}
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder="Nhập đáp số của em..."
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-base text-slate-900 bg-white disabled:bg-slate-50 tabular-nums"
                />
                {!currentResult ? (
                  <button
                    type="submit"
                    disabled={!answerInput.trim()}
                    className="px-6 py-2.5 rounded-lg bg-[#A03038] text-white text-sm font-semibold hover:bg-[#84242B] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    Chấm bài
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-lg bg-[#175C8E] text-white text-sm font-semibold hover:bg-[#124B74] whitespace-nowrap cursor-pointer"
                  >
                    {currentIndex + 1 >= sessionProblems.length
                      ? "Xem kết quả"
                      : "Câu tiếp theo"}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </label>
          </form>

          {!currentResult && (
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setHintShown(true)}
                disabled={hintShown}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#F3DEC0] bg-[#FFF7E8] text-[#9A5509] text-xs font-semibold hover:bg-[#FCEFD5] disabled:opacity-60 cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {hintShown ? "Đã hiện gợi ý" : "Cần gợi ý nhỏ"}
              </button>
              <button
                type="button"
                onClick={() => onAskAiProblem(currentProblem)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DFD4FA] bg-[#F4F0FF] text-[#5B31AD] text-xs font-semibold hover:bg-[#EAE2FE] cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" />
                Hỏi Trợ lý AI
              </button>
            </div>
          )}

          {currentResult && (
            <div
              className={`rounded-xl border p-4 space-y-2 ${
                currentResult.correct
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-rose-50 border-rose-200"
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {currentResult.correct ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span className="text-emerald-900">
                      Chính xác! Đáp số: {currentProblem.finalAnswerText}.
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-700" />
                    <span className="text-rose-900">
                      Chưa đúng. Đáp số đúng là {currentProblem.finalAnswerText}.
                    </span>
                  </>
                )}
              </div>
              <div className="text-sm text-slate-800 space-y-1 pt-1">
                {currentProblem.solutionSteps.map((step, i) => (
                  <p key={i}>{step}</p>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Built-in Scratchpad */}
        <aside className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            Giấy nháp của em
          </h2>
          <p className="text-xs text-slate-500">
            Ghi tóm tắt và các phép tính trung gian trước khi nhập đáp số.
          </p>
          <textarea
            rows={10}
            value={scratchpad}
            onChange={(e) => setScratchpad(e.target.value)}
            placeholder={"Tóm tắt:\n- ...\n- ...\n\nPhép tính:\n..."}
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-sm font-mono text-slate-800 placeholder:text-slate-400 leading-relaxed"
          />
          {scratchpad && (
            <button
              type="button"
              onClick={() => setScratchpad("")}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Xóa giấy nháp
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
