import { useEffect, useMemo, useState } from "react";
import {
  BookmarkPlus,
  Bot,
  CheckCircle2,
  Eye,
  Lightbulb,
  Search,
  XCircle,
} from "lucide-react";
import { Difficulty, MathProblem, ProblemCategory } from "../types";
import {
  CATEGORY_META,
  DIFFICULTY_META,
  MATH_PROBLEMS,
} from "../data/mathContent";
import { BarModelDiagram } from "./BarModelDiagram";

interface ProblemBankViewProps {
  solvedProblemIds: Set<string>;
  initialProblemId?: string | null;
  onClearInitialProblem: () => void;
  onAskAiProblem: (problem: MathProblem) => void;
  onRecordAttempt: (params: {
    problem: MathProblem;
    studentAnswer: string;
    correct: boolean;
    usedHint: boolean;
    source: "bank";
  }) => void;
  onSaveToPortfolio: (params: {
    title: string;
    category: ProblemCategory;
    prompt: string;
    studentWork: string;
    source: "bank";
  }) => void;
}

export function ProblemBankView({
  solvedProblemIds,
  initialProblemId,
  onClearInitialProblem,
  onAskAiProblem,
  onRecordAttempt,
  onSaveToPortfolio,
}: ProblemBankViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<ProblemCategory | "all">(
    "all"
  );
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(MATH_PROBLEMS[0].id);

  // Per-problem interactive state
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [answerInput, setAnswerInput] = useState("");
  const [workNote, setWorkNote] = useState("");
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (initialProblemId) {
      setSelectedId(initialProblemId);
      setCategoryFilter("all");
      setDifficultyFilter("all");
      setSearchQuery("");
      onClearInitialProblem();
    }
  }, [initialProblemId, onClearInitialProblem]);

  // Reset interactive panels when switching problem
  useEffect(() => {
    setHintLevel(0);
    setShowSolution(false);
    setAnswerInput("");
    setWorkNote("");
    setFeedback(null);
    setSavedNotice(false);
  }, [selectedId]);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MATH_PROBLEMS.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (difficultyFilter !== "all" && p.difficulty !== difficultyFilter)
        return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.prompt.toLowerCase().includes(q) &&
        !CATEGORY_META[p.category].label.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, difficultyFilter, searchQuery]);

  const selectedProblem =
    MATH_PROBLEMS.find((p) => p.id === selectedId) ??
    filteredProblems[0] ??
    MATH_PROBLEMS[0];

  const catMeta = CATEGORY_META[selectedProblem.category];
  const diffMeta = DIFFICULTY_META[selectedProblem.difficulty];

  const handleCheckAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = answerInput.replace(/[^\d.,-]/g, "").replace(",", ".");
    const parsed = Number(cleaned);
    if (!cleaned || Number.isNaN(parsed)) {
      setFeedback({
        correct: false,
        message: "Em hãy nhập một con số làm đáp án trước khi kiểm tra nhé.",
      });
      return;
    }

    const correct = Math.abs(parsed - selectedProblem.answerNumber) < 0.001;
    onRecordAttempt({
      problem: selectedProblem,
      studentAnswer: `${answerInput.trim()} ${selectedProblem.answerUnit}`,
      correct,
      usedHint: hintLevel > 0 || showSolution,
      source: "bank",
    });

    if (correct) {
      setFeedback({
        correct: true,
        message: `Chính xác! Đáp số là ${selectedProblem.finalAnswerText}. Em làm tốt lắm!`,
      });
    } else {
      setFeedback({
        correct: false,
        message:
          "Chưa đúng rồi, em thử kiểm tra lại phép tính hoặc mở thêm Gợi ý nhé.",
      });
    }
  };

  const handleSavePortfolio = () => {
    const workText =
      workNote.trim() ||
      (answerInput.trim()
        ? `Đáp số em làm: ${answerInput.trim()} ${selectedProblem.answerUnit}`
        : selectedProblem.solutionSteps.join("\n"));
    onSaveToPortfolio({
      title: selectedProblem.title,
      category: selectedProblem.category,
      prompt: selectedProblem.prompt,
      studentWork: workText,
      source: "bank",
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 pb-16">
      <div>
        <p className="text-sm font-semibold text-[#176A41] mb-1">
          Kho dạng toán · Phân loại bài toán
        </p>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Kho bài toán có lời văn lớp 4
        </h1>
        <p className="mt-2 text-[15px] text-slate-600 max-w-2xl">
          Lọc theo dạng toán và mức độ, xem tóm tắt trực quan, mở gợi ý từng bước
          hoặc gửi thẳng đề bài sang Trợ lý AI.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bài toán theo từ khóa (tuổi, sách, chu vi...)"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 bg-[#F8FAFC] text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(
              [
                { id: "all", label: "Mọi mức" },
                { id: "easy", label: "Cơ bản" },
                { id: "medium", label: "Vận dụng" },
                { id: "advanced", label: "Nâng cao" },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficultyFilter(d.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  difficultyFilter === d.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              categoryFilter === "all"
                ? "bg-[#176A41] border-[#176A41] text-white"
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            Tất cả ({MATH_PROBLEMS.length})
          </button>
          {(Object.keys(CATEGORY_META) as ProblemCategory[]).map((cat) => {
            const count = MATH_PROBLEMS.filter((p) => p.category === cat).length;
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[#176A41] border-[#176A41] text-white"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {CATEGORY_META[cat].shortLabel} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: List + Problem Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <aside className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-700">
              Danh sách bài toán
            </span>
            <span className="tabular-nums">{filteredProblems.length} bài</span>
          </div>

          {filteredProblems.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Không tìm thấy bài toán phù hợp. Em thử xóa bộ lọc hoặc tìm từ khóa khác nhé.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
              {filteredProblems.map((prob) => {
                const isSelected = prob.id === selectedProblem.id;
                const isSolved = solvedProblemIds.has(prob.id);
                return (
                  <button
                    key={prob.id}
                    type="button"
                    onClick={() => setSelectedId(prob.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      isSelected ? "bg-[#EDF9F1]" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          isSelected ? "text-[#176A41]" : "text-slate-900"
                        }`}
                      >
                        {prob.title}
                      </span>
                      {isSolved && (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                          aria-label="Đã giải đúng"
                        />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {CATEGORY_META[prob.category].label} ·{" "}
                      {DIFFICULTY_META[prob.difficulty].label}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {prob.prompt}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Detail Panel */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 space-y-6">
          <div className="space-y-2 pb-5 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className={`font-semibold ${catMeta.ink}`}>
                {catMeta.label}
              </span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${diffMeta.textColor}`}>
                Mức độ: {diffMeta.label}
              </span>
              {solvedProblemIds.has(selectedProblem.id) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-emerald-700">
                    Em đã giải đúng bài này
                  </span>
                </>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {selectedProblem.title}
            </h2>
            <p className="text-base text-slate-800 leading-relaxed pt-1">
              {selectedProblem.prompt}
            </p>
          </div>

          {/* Step 1 Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4">
              <p className="text-xs font-bold text-slate-700 mb-2">
                Đề bài cho biết
              </p>
              <ul className="space-y-1 text-sm text-slate-700 list-disc pl-4">
                {selectedProblem.givenFacts.map((fact, idx) => (
                  <li key={idx}>{fact}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4">
              <p className="text-xs font-bold text-slate-700 mb-2">
                Đề bài hỏi gì?
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedProblem.questionAsked}
              </p>
              {selectedProblem.secondaryQuestion && (
                <p className="mt-2 text-xs text-slate-500 italic">
                  Gợi ý mở rộng: {selectedProblem.secondaryQuestion}
                </p>
              )}
            </div>
          </div>

          {/* Visual Bar Model */}
          {selectedProblem.barModel && (
            <BarModelDiagram spec={selectedProblem.barModel} />
          )}

          {/* Answer Input */}
          <form onSubmit={handleCheckAnswer} className="space-y-3 pt-2">
            <label className="block text-sm font-bold text-slate-900">
              {selectedProblem.answerLabel} ({selectedProblem.answerUnit})
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                inputMode="decimal"
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                placeholder={`Nhập số đáp án (ví dụ: ${Math.max(1, selectedProblem.answerNumber - 2)})`}
                className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 text-slate-900 bg-white tabular-nums"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#176A41] text-white text-sm font-semibold hover:bg-[#125534] transition-colors whitespace-nowrap cursor-pointer"
              >
                Kiểm tra đáp án
              </button>
            </div>

            <textarea
              rows={2}
              value={workNote}
              onChange={(e) => setWorkNote(e.target.value)}
              placeholder="Ghi lại lời giải hoặc phép tính nháp của em (tùy chọn, dùng để lưu vào Góc tiến bộ)..."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-[#F8FAFC] text-slate-800 placeholder:text-slate-400"
            />

            {feedback && (
              <div
                className={`flex items-start gap-2.5 rounded-xl p-3.5 text-sm border ${
                  feedback.correct
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                {feedback.correct ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}
          </form>

          {/* Progressive Hints & Actions */}
          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setHintLevel((prev) =>
                    Math.min(prev + 1, selectedProblem.hints.length)
                  )
                }
                disabled={hintLevel >= selectedProblem.hints.length}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#F3DEC0] bg-[#FFF7E8] text-[#9A5509] text-xs font-semibold hover:bg-[#FCEFD5] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {hintLevel === 0
                  ? "Xem gợi ý bước 1"
                  : hintLevel < selectedProblem.hints.length
                  ? `Xem thêm gợi ý (${hintLevel}/${selectedProblem.hints.length})`
                  : "Đã mở hết gợi ý"}
              </button>

              <button
                type="button"
                onClick={() => setShowSolution((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                {showSolution ? "Ẩn bài giải mẫu" : "Xem bài giải mẫu"}
              </button>

              <button
                type="button"
                onClick={() => onAskAiProblem(selectedProblem)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5B31AD] text-white text-xs font-semibold hover:bg-[#4A2593] transition-colors cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" />
                Hỏi Trợ lý AI bài này
              </button>

              <button
                type="button"
                onClick={handleSavePortfolio}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C4EBEB] bg-[#ECFAFA] text-[#0F6760] text-xs font-semibold hover:bg-[#DDF5F5] transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                {savedNotice ? "Đã lưu vào Góc tiến bộ" : "Lưu sản phẩm"}
              </button>
            </div>

            {hintLevel > 0 && (
              <div className="rounded-xl bg-[#FFF7E8] border border-[#F3DEC0] p-4 space-y-2">
                <p className="text-xs font-bold text-[#9A5509]">
                  Gợi ý tư duy từng bước
                </p>
                <ol className="space-y-1.5 text-sm text-slate-800 list-decimal pl-5">
                  {selectedProblem.hints.slice(0, hintLevel).map((h, i) => (
                    <li key={i} className="leading-relaxed">
                      {h}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {showSolution && (
              <div className="rounded-xl bg-[#EEF6FF] border border-[#CFE3FA] p-4 space-y-2">
                <p className="text-xs font-bold text-[#175C8E]">
                  Bài giải mẫu tham khảo
                </p>
                <div className="space-y-1.5 text-sm text-slate-800">
                  {selectedProblem.solutionSteps.map((step, i) => (
                    <p key={i} className="leading-relaxed">
                      {step}
                    </p>
                  ))}
                  <p className="font-bold text-[#175C8E] pt-1">
                    Đáp số: {selectedProblem.finalAnswerText}.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
