import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Lightbulb,
  LogOut,
  Send,
} from "lucide-react";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { Assignment, SubmissionAnswer } from "../types";
import { CATEGORY_META } from "../data/mathContent";

interface StudentAssignmentViewProps {
  assignmentId: string | null;
  isFocusLinkMode: boolean;
  onSelectAssignmentId: (id: string) => void;
  onExit: () => void;
}

const PRESET_GROUPS = ["Tổ 1", "Tổ 2", "Tổ 3", "Tổ 4"];

function makeSubmissionId(): string {
  return `sub-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export function StudentAssignmentView({
  assignmentId,
  isFocusLinkMode,
  onSelectAssignmentId,
  onExit,
}: StudentAssignmentViewProps) {
  const [codeInput, setCodeInput] = useState("");
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Student info
  const [studentName, setStudentName] = useState("");
  const [groupName, setGroupName] = useState("Tổ 1");
  const [started, setStarted] = useState(false);
  const [infoError, setInfoError] = useState<string | null>(null);

  // Answers & hints
  const [answerMap, setAnswerMap] = useState<Record<string, string>>({});
  const [hintOpenMap, setHintOpenMap] = useState<Record<string, boolean>>({});
  const [studentNote, setStudentNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    studentName: string;
    groupName: string;
    assignmentTitle: string;
  } | null>(null);
  const [exitedScreen, setExitedScreen] = useState(false);

  useEffect(() => {
    if (!assignmentId) {
      setAssignment(null);
      setLoadError(null);
      return;
    }

    const cleanId = assignmentId.trim();
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanId)) {
      setLoadError("Mã phiếu bài tập không hợp lệ.");
      setAssignment(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setStarted(false);
    setSubmittedInfo(null);
    setExitedScreen(false);
    setAnswerMap({});
    setHintOpenMap({});
    setStudentNote("");

    const path = `assignments/${cleanId}`;
    getDoc(doc(db, "assignments", cleanId))
      .then((snap) => {
        if (cancelled) return;
        if (!snap.exists()) {
          setLoadError(
            "Không tìm thấy phiếu bài tập này. Em hãy kiểm tra lại đường dẫn thầy/cô đã gửi nhé."
          );
          setAssignment(null);
        } else {
          setAssignment({
            id: snap.id,
            ...(snap.data() as Omit<Assignment, "id">),
          });
        }
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError("Không thể tải phiếu bài tập lúc này.");
        handleFirestoreError(error, OperationType.GET, path);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [assignmentId]);

  const handleOpenByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = codeInput.trim();
    if (!raw) return;
    let extracted = raw;
    try {
      if (raw.includes("phieu=")) {
        const u = new URL(raw);
        extracted = u.searchParams.get("phieu") || raw;
      }
    } catch {
      extracted = raw;
    }
    onSelectAssignmentId(extracted.trim());
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    const name = studentName.trim();
    const grp = groupName.trim();
    if (name.length < 2) {
      setInfoError("Em hãy nhập đầy đủ Họ và tên (tối thiểu 2 ký tự) nhé.");
      return;
    }
    if (grp.length < 1) {
      setInfoError("Em hãy chọn hoặc nhập Nhóm / Tổ của mình nhé.");
      return;
    }
    setInfoError(null);
    setStarted(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignment) return;
    setSubmitError(null);

    const graded: SubmissionAnswer[] = assignment.questions.map((q) => {
      const rawVal = (answerMap[q.id] ?? "").trim();
      const cleaned = rawVal.replace(/[^\d.,-]/g, "").replace(",", ".");
      const num = Number(cleaned);
      const correct =
        cleaned.length > 0 &&
        !Number.isNaN(num) &&
        Math.abs(num - q.answerNumber) < 0.001;
      return {
        questionId: q.id,
        studentValue: rawVal ? `${rawVal} ${q.answerUnit}`.slice(0, 80) : "",
        correct,
        usedHint: Boolean(hintOpenMap[q.id]),
      };
    });

    const score = graded.filter((g) => g.correct).length;
    const totalQuestions = assignment.questions.length;
    const cleanName = studentName.trim().slice(0, 80);
    const cleanGroup = groupName.trim().slice(0, 40);
    const cleanNote = studentNote.trim().slice(0, 1000);

    const subId = makeSubmissionId();
    const path = `assignments/${assignment.id}/submissions/${subId}`;
    setSubmitting(true);
    try {
      await setDoc(
        doc(db, "assignments", assignment.id, "submissions", subId),
        {
          studentName: cleanName,
          groupName: cleanGroup,
          score,
          totalQuestions,
          answers: graded,
          studentNote: cleanNote,
          reviewStatus: "pending",
          submittedAt: serverTimestamp(),
        }
      );

      setSubmittedInfo({
        studentName: cleanName,
        groupName: cleanGroup,
        assignmentTitle: assignment.title,
      });
    } catch (error) {
      setSubmitError(
        "Chưa nộp được bài. Có thể phiếu đã đóng nhận bài hoặc mạng chưa ổn định."
      );
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExitClick = () => {
    if (isFocusLinkMode) {
      try {
        window.close();
      } catch {
        // Browsers may block closing tabs not opened by script
      }
      setExitedScreen(true);
    } else {
      onExit();
    }
  };

  // Screen after student clicks "Thoát" in focus link mode
  if (exitedScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
          <h1 className="text-xl font-bold text-slate-900">
            Cảm ơn em đã hoàn thành!
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Em có thể đóng cửa sổ hoặc tab trình duyệt này lại.
          </p>
        </div>
      </div>
    );
  }

  // No assignment ID yet (only reachable when opened manually without ?phieu=)
  if (!assignmentId) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-7 space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#175C8E] mb-1">
              Phiếu bài tập
            </p>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Nhập mã phiếu bài tập
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Dán đường dẫn hoặc nhập mã phiếu (ví dụ:{" "}
              <span className="font-mono">mb-a1b2c3d4</span>) mà thầy/cô đã gửi
              cho em.
            </p>
          </div>
          <form onSubmit={handleOpenByCode} className="space-y-3">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Nhập mã phiếu hoặc dán đường dẫn..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
            />
            <button
              type="submit"
              disabled={!codeInput.trim()}
              className="w-full py-2.5 rounded-lg bg-[#175C8E] text-white text-sm font-semibold hover:bg-[#124B74] disabled:opacity-50 cursor-pointer"
            >
              Mở phiếu bài tập
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4">
        <p className="text-sm text-slate-500">Đang mở phiếu bài tập...</p>
      </div>
    );
  }

  if (loadError || !assignment) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-4">
          <h1 className="text-lg font-bold text-slate-900">
            Không mở được phiếu bài tập
          </h1>
          <p className="text-sm text-slate-600">{loadError}</p>
          <button
            type="button"
            onClick={handleExitClick}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Thoát
          </button>
        </div>
      </div>
    );
  }

  // Strictly clean congratulations screen after submission + single Exit button
  if (submittedInfo) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl bg-white border border-[#CBEBD6] p-8 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#EDF9F1] border border-[#CBEBD6] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9 text-[#176A41]" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Chúc mừng bạn đã hoàn thành!
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Bài làm <strong>{submittedInfo.assignmentTitle}</strong> của{" "}
              <strong>{submittedInfo.studentName}</strong> ({submittedInfo.groupName})
              đã được gửi tới giáo viên.
            </p>
            <p className="text-xs text-slate-500 pt-1">
              Thầy/cô sẽ xem, chấm điểm và lưu kết quả vào hồ sơ năng lực của em.
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleExitClick}
              className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-[#175C8E] text-white text-sm font-bold hover:bg-[#124B74] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Thoát
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Distraction-free Entry Gate: Student enters Name & Group/Team
  if (!started) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 sm:px-6 py-10">
        <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <p className="text-xs font-semibold text-[#175C8E]">
              {assignment.className} · Giáo viên: {assignment.teacherDisplayName}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {assignment.title}
            </h1>
            {assignment.description && (
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {assignment.description}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-500 tabular-nums">
              Số câu hỏi: {assignment.questions.length} bài toán có lời văn
            </p>
          </div>

          {assignment.status === "closed" ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
                Phiếu bài tập này hiện đã <strong>đóng nhận bài nộp</strong>. Em
                hãy báo thầy/cô nếu cần mở lại nhé.
              </div>
              <button
                type="button"
                onClick={handleExitClick}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Thoát
              </button>
            </div>
          ) : (
            <form onSubmit={handleStart} className="space-y-5">
              <label className="block">
                <span className="text-sm font-bold text-slate-900">
                  Họ và tên của em *
                </span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Minh Anh"
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </label>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-900">
                  Nhóm hoặc Tổ của em *
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_GROUPS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGroupName(g)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        groupName === g
                          ? "bg-[#175C8E] border-[#175C8E] text-white"
                          : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Hoặc gõ tên nhóm (ví dụ: Nhóm Hoa Sen)"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>

              {infoError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {infoError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#175C8E] text-white text-sm font-semibold hover:bg-[#124B74] transition-colors cursor-pointer"
              >
                Bắt đầu làm bài
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Distraction-free Active Worksheet Form (ONLY teacher's questions + submit)
  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 sm:px-6 py-8 sm:py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="rounded-2xl bg-[#EEF6FF] border border-[#CFE3FA] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">
              {assignment.title}
            </h1>
            <p className="text-xs text-[#175C8E] font-medium mt-0.5">
              {assignment.className} · Học sinh: {studentName} · {groupName}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStarted(false)}
            className="text-xs font-semibold text-[#175C8E] hover:underline self-start sm:self-auto cursor-pointer"
          >
            Sửa tên / nhóm
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {assignment.questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#175C8E]">
                  Câu {idx + 1} · {CATEGORY_META[q.category].shortLabel}
                </span>
                {assignment.allowHints && q.hint && (
                  <button
                    type="button"
                    onClick={() =>
                      setHintOpenMap((prev) => ({
                        ...prev,
                        [q.id]: !prev[q.id],
                      }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A5509] hover:underline cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    {hintOpenMap[q.id] ? "Ẩn gợi ý" : "Xem gợi ý"}
                  </button>
                )}
              </div>

              <p className="text-base text-slate-900 leading-relaxed">
                {q.prompt}
              </p>

              {assignment.allowHints && hintOpenMap[q.id] && q.hint && (
                <p className="text-xs text-slate-800 bg-[#FFF7E8] border border-[#F3DEC0] rounded-lg p-3 leading-relaxed">
                  <strong>Gợi ý:</strong> {q.hint}
                </p>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <input
                  type="text"
                  inputMode="decimal"
                  value={answerMap[q.id] ?? ""}
                  onChange={(e) =>
                    setAnswerMap((prev) => ({
                      ...prev,
                      [q.id]: e.target.value,
                    }))
                  }
                  placeholder="Nhập đáp số (chỉ nhập số)"
                  className="w-48 sm:w-56 px-3.5 py-2 text-sm rounded-lg border border-slate-300 tabular-nums"
                />
                <span className="text-sm text-slate-600 font-medium">
                  {q.answerUnit}
                </span>
              </div>
            </div>
          ))}

          {/* Written solution / reasoning */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2">
            <label className="block text-sm font-bold text-slate-900">
              Trình bày lời giải của em (tùy chọn)
            </label>
            <textarea
              rows={4}
              maxLength={1000}
              value={studentNote}
              onChange={(e) => setStudentNote(e.target.value)}
              placeholder="Ghi lại các bước giải và phép tính của em để thầy/cô chấm kỹ hơn..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-[#F8FAFC]"
            />
          </div>

          {submitError && (
            <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#176A41] text-white text-base font-bold hover:bg-[#125534] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {submitting ? "Đang nộp bài..." : "Nộp bài"}
          </button>
        </form>
      </div>
    </div>
  );
}
