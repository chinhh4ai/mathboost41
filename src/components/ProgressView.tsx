import { useState } from "react";
import {
  Award,
  CheckCircle2,
  Plus,
  Printer,
  Trash2,
  XCircle,
} from "lucide-react";
import { ProblemCategory, StudentProgressState } from "../types";
import { CATEGORY_META, LESSON_TOPICS } from "../data/mathContent";
import { computeStreak, formatShortDate } from "../utils/storage";

interface ProgressViewProps {
  progress: StudentProgressState;
  onUpdateProfile: (name: string, className: string) => void;
  onAddManualPortfolio: (params: {
    title: string;
    category: ProblemCategory;
    prompt: string;
    studentWork: string;
    reflection: string;
  }) => void;
  onDeletePortfolioItem: (id: string) => void;
  onResetAllProgress: () => void;
}

export function ProgressView({
  progress,
  onUpdateProfile,
  onAddManualPortfolio,
  onDeletePortfolioItem,
  onResetAllProgress,
}: ProgressViewProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(progress.studentName);
  const [classInput, setClassInput] = useState(progress.className);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCat, setNewCat] = useState<ProblemCategory>("tong-hieu");
  const [newPrompt, setNewPrompt] = useState("");
  const [newWork, setNewWork] = useState("");
  const [newReflection, setNewReflection] = useState("");

  const [confirmReset, setConfirmReset] = useState(false);

  const solvedIds = new Set(
    progress.attempts.filter((a) => a.correct).map((a) => a.problemId)
  );
  const totalAttempts = progress.attempts.length;
  const correctAttempts = progress.attempts.filter((a) => a.correct).length;
  const accuracy =
    totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;
  const streak = computeStreak(progress.studyDates);

  const badges = [
    {
      id: "first-step",
      title: "Bước đầu tự tin",
      condition: "Hoàn thành ít nhất 1 bài giải đúng",
      unlocked: solvedIds.size >= 1,
    },
    {
      id: "five-solved",
      title: "Chiến binh lời văn",
      condition: "Giải đúng từ 5 bài toán khác nhau",
      unlocked: solvedIds.size >= 5,
    },
    {
      id: "ai-buddy",
      title: "Bạn đồng hành AI",
      condition: "Hỏi gợi ý Trợ lý AI từ 3 lượt trở lên",
      unlocked: progress.aiMessagesCount >= 3,
    },
    {
      id: "knowledge-keeper",
      title: "Sổ tay vững chắc",
      condition: "Đánh dấu nhớ từ 3 chuyên đề trở lên",
      unlocked: progress.completedLessons.length >= 3,
    },
    {
      id: "portfolio-maker",
      title: "Tác giả sản phẩm",
      condition: "Lưu ít nhất 2 sản phẩm học tập",
      unlocked: progress.portfolio.length >= 2,
    },
    {
      id: "steady-streak",
      title: "Chăm chỉ mỗi ngày",
      condition: "Duy trì chuỗi học từ 2 ngày liên tiếp",
      unlocked: streak >= 2,
    },
  ];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(
      nameInput.trim() || "Học sinh lớp 4",
      classInput.trim() || "Lớp 4A"
    );
    setEditingProfile(false);
  };

  const handleCreatePortfolio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newWork.trim()) return;
    onAddManualPortfolio({
      title: newTitle.trim(),
      category: newCat,
      prompt: newPrompt.trim() || "Bài tập tự luyện trong vở.",
      studentWork: newWork.trim(),
      reflection: newReflection.trim(),
    });
    setNewTitle("");
    setNewPrompt("");
    setNewWork("");
    setNewReflection("");
    setShowAddForm(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10 pb-16">
      {/* Header & Student Info */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#0F6760] mb-1">
            Góc tiến bộ · Sản phẩm và kết quả
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {progress.studentName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {progress.className} · Đã ghi nhớ {progress.completedLessons.length}/
            {LESSON_TOPICS.length} chuyên đề
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => {
              setNameInput(progress.studentName);
              setClassInput(progress.className);
              setEditingProfile((prev) => !prev);
            }}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Sửa thông tin
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F6760] text-white text-xs font-semibold hover:bg-[#0B504A] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            In phiếu kết quả
          </button>
        </div>
      </div>

      {editingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col sm:flex-row gap-3 items-end no-print"
        >
          <label className="flex-1 w-full">
            <span className="text-xs font-semibold text-slate-700">
              Tên học sinh
            </span>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 text-slate-900"
            />
          </label>
          <label className="w-full sm:w-44">
            <span className="text-xs font-semibold text-slate-700">Lớp</span>
            <input
              type="text"
              value={classInput}
              onChange={(e) => setClassInput(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 text-slate-900"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F6760] text-white text-sm font-semibold cursor-pointer"
            >
              Lưu
            </button>
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      {/* 4-column Summary KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Bài đã giải đúng",
            value: String(solvedIds.size),
            sub: `${totalAttempts} lượt kiểm tra`,
          },
          {
            label: "Tỉ lệ chính xác",
            value: totalAttempts > 0 ? `${accuracy}%` : "0%",
            sub: `${correctAttempts}/${totalAttempts} lượt đúng`,
          },
          {
            label: "Chuỗi ngày học",
            value: `${streak} ngày`,
            sub: `${progress.aiMessagesCount} lượt hỏi AI`,
          },
          {
            label: "Sản phẩm học tập",
            value: String(progress.portfolio.length),
            sub: "Bài giải và ghi chú đã lưu",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl bg-white border border-slate-200 p-5"
          >
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {item.sub}
            </p>
          </div>
        ))}
      </section>

      {/* Mastery Bars by Category + Badges */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Kết quả theo từng dạng toán
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dựa trên các lượt em kiểm tra đáp án trong Kho dạng toán và Em luyện tập.
            </p>
          </div>

          <div className="space-y-4">
            {(Object.keys(CATEGORY_META) as ProblemCategory[]).map((cat) => {
              const catAttempts = progress.attempts.filter(
                (a) => a.category === cat
              );
              const catCorrect = catAttempts.filter((a) => a.correct).length;
              const pct =
                catAttempts.length > 0
                  ? Math.round((catCorrect / catAttempts.length) * 100)
                  : 0;
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">
                      {CATEGORY_META[cat].label}
                    </span>
                    <span className="text-xs font-mono text-slate-600 tabular-nums">
                      {catAttempts.length > 0
                        ? `${catCorrect}/${catAttempts.length} đúng (${pct}%)`
                        : "Chưa luyện"}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#0F6760] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Huy hiệu khích lệ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tự động mở khóa khi em hoàn thành mục tiêu học tập.
            </p>
          </div>
          <div className="space-y-3">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                  b.unlocked
                    ? "bg-[#ECFAFA] border-[#C4EBEB]"
                    : "bg-[#F8FAFC] border-slate-200 opacity-70"
                }`}
              >
                <Award
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    b.unlocked ? "text-[#0F6760]" : "text-slate-400"
                  }`}
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {b.title}{" "}
                    <span className="text-xs font-medium text-slate-500">
                      {b.unlocked ? "· Đã đạt" : "· Chưa mở"}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{b.condition}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Student Portfolio (Sản phẩm học tập) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Sản phẩm học tập của em
            </h2>
            <p className="text-sm text-slate-600">
              Nơi lưu các bài giải tiêu biểu, gợi ý hay từ Trợ lý AI và bài em tự làm trong vở.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F6760] text-white text-sm font-semibold hover:bg-[#0B504A] shrink-0 self-start no-print cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm bài tự giải
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreatePortfolio}
            className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 no-print"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Tên bài toán
                </span>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ví dụ: Bài toán chia táo lớp 4"
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Dạng toán
                </span>
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value as ProblemCategory)}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                >
                  {(Object.keys(CATEGORY_META) as ProblemCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Đề bài (tùy chọn)
              </span>
              <textarea
                rows={2}
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                placeholder="Ghi lại đề bài toán có lời văn..."
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Bài giải của em
              </span>
              <textarea
                rows={3}
                required
                value={newWork}
                onChange={(e) => setNewWork(e.target.value)}
                placeholder="Trình bày lời giải, phép tính và đáp số..."
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Điều em học được (tùy chọn)
              </span>
              <input
                type="text"
                value={newReflection}
                onChange={(e) => setNewReflection(e.target.value)}
                placeholder="Ví dụ: Em nhớ phải đổi cùng đơn vị trước khi tính."
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0F6760] text-white text-sm font-semibold cursor-pointer"
              >
                Lưu vào Góc tiến bộ
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </form>
        )}

        {progress.portfolio.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
            Em chưa lưu sản phẩm nào. Hãy bấm “Lưu sản phẩm” trong Kho dạng toán,
            “Lưu gợi ý này” ở Trợ lý AI hoặc “Thêm bài tự giải” ở trên nhé!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {progress.portfolio.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      {CATEGORY_META[item.category].label} ·{" "}
                      {formatShortDate(item.createdAt)} ·{" "}
                      {item.source === "ai"
                        ? "Từ Trợ lý AI"
                        : item.source === "bank"
                        ? "Từ Kho dạng toán"
                        : item.source === "practice"
                        ? "Từ Luyện tập"
                        : "Em tự thêm"}
                    </p>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">
                      {item.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePortfolioItem(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 no-print cursor-pointer"
                    aria-label="Xóa sản phẩm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 bg-[#F8FAFC] rounded-lg p-3 leading-relaxed">
                  {item.prompt}
                </p>
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed line-clamp-6">
                  {item.studentWork}
                </p>
                {item.reflection && (
                  <p className="text-xs italic text-[#0F6760] pt-1 border-t border-slate-100">
                    Rút kinh nghiệm: {item.reflection}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Recent Attempts Table */}
      {progress.attempts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            Lịch sử luyện tập gần đây
          </h2>
          <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500 bg-[#F8FAFC]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Bài toán</th>
                  <th className="py-3 px-4 font-semibold">Dạng toán</th>
                  <th className="py-3 px-4 font-semibold">Đáp án em nhập</th>
                  <th className="py-3 px-4 font-semibold">Kết quả</th>
                  <th className="py-3 px-4 font-semibold">Ngày</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {progress.attempts.slice(0, 12).map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {a.problemTitle}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {CATEGORY_META[a.category].shortLabel}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {a.studentAnswer}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          a.correct ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {a.correct ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Đúng
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" /> Chưa đúng
                          </>
                        )}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatShortDate(a.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Gentle Reset Option */}
      <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 no-print">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="text-xs font-medium text-slate-500 hover:text-rose-700 cursor-pointer"
          >
            Đặt lại dữ liệu học tập trên máy này
          </button>
        ) : (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-600">Xóa toàn bộ kết quả đã lưu?</span>
            <button
              type="button"
              onClick={() => {
                onResetAllProgress();
                setConfirmReset(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
            >
              Xác nhận xóa
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer"
            >
              Hủy
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
