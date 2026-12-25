import { useEffect, useMemo, useState } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  Bell,
  Bot,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FolderCheck,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Search,
  Trash2,
  Unlock,
  Users,
  X,
} from "lucide-react";
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from "../firebase";
import {
  AiQuestionComment,
  Assignment,
  AssignmentQuestion,
  CompetencyLevel,
  CompetencyRecord,
  ProblemCategory,
  StudentProfile,
  Submission,
} from "../types";
import { CATEGORY_META, MATH_PROBLEMS } from "../data/mathContent";

interface TeacherViewProps {
  onOpenStudentLink: (assignmentId: string) => void;
}

type TeacherTab = "assignments" | "profiles";

const COMPETENCY_OPTIONS: CompetencyLevel[] = [
  "Hoàn thành tốt",
  "Hoàn thành",
  "Cần cố gắng",
];

function generateShortId(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "mb-";
  for (let i = 0; i < 8; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function makeProfileId(studentName: string, groupName: string): string {
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const n = normalize(studentName).slice(0, 50) || "hs";
  const g = normalize(groupName).slice(0, 24) || "nhom";
  return `${n}_${g}`;
}

function getShareUrl(assignmentId: string): string {
  return `${window.location.origin}/?phieu=${assignmentId}`;
}

function getEmbedCode(assignmentId: string): string {
  const url = getShareUrl(assignmentId);
  return `<iframe src="${url}" width="100%" height="780" style="border:0;border-radius:12px;" allow="clipboard-write"></iframe>`;
}

function formatFirestoreDate(
  ts?: { seconds: number; nanoseconds: number } | null
): string {
  if (!ts || typeof ts.seconds !== "number") return "Vừa xong";
  const d = new Date(ts.seconds * 1000);
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getCompetencyStyle(level?: CompetencyLevel) {
  if (level === "Hoàn thành tốt") {
    return "text-emerald-800 bg-emerald-50 border-emerald-200";
  }
  if (level === "Cần cố gắng") {
    return "text-rose-800 bg-rose-50 border-rose-200";
  }
  return "text-[#175C8E] bg-[#EEF6FF] border-[#CFE3FA]";
}

function inferCompetency(score: number, total: number): CompetencyLevel {
  const pct = total > 0 ? score / total : 0;
  if (pct >= 0.8) return "Hoàn thành tốt";
  if (pct >= 0.5) return "Hoàn thành";
  return "Cần cố gắng";
}

export function TeacherView({ onOpenStudentLink }: TeacherViewProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTeacherTab, setActiveTeacherTab] =
    useState<TeacherTab>("assignments");

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<
    string | null
  >(null);

  // Per-assignment notification counts across all teacher assignments
  const [assignmentStats, setAssignmentStats] = useState<
    Record<string, { total: number; unverified: number; ungraded: number }>
  >({});

  // Submissions for selected assignment
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "ai_graded" | "verified"
  >("all");
  const [subSearch, setSubSearch] = useState("");
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);

  // AI grading & verification state
  const [gradingSubId, setGradingSubId] = useState<string | null>(null);
  const [batchGrading, setBatchGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [reviewDrafts, setReviewDrafts] = useState<
    Record<
      string,
      {
        finalScore: string;
        competencyLevel: CompetencyLevel;
        teacherNote: string;
      }
    >
  >({});
  const [verifyingSubId, setVerifyingSubId] = useState<string | null>(null);
  const [verifiedBannerId, setVerifiedBannerId] = useState<string | null>(null);

  // Student Competency Profiles
  const [profiles, setProfiles] = useState<StudentProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profileSearch, setProfileSearch] = useState("");
  const [profileGroupFilter, setProfileGroupFilter] = useState("all");
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(
    null
  );
  const [profileRecords, setProfileRecords] = useState<CompetencyRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);

  // Create Assignment form state
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [className, setClassName] = useState("Lớp 4A");
  const [teacherDisplayName, setTeacherDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [allowHints, setAllowHints] = useState(true);
  const [questions, setQuestions] = useState<AssignmentQuestion[]>([]);
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");
  const [customCategory, setCustomCategory] =
    useState<ProblemCategory>("tong-hieu");
  const [customAnswer, setCustomAnswer] = useState("");
  const [customUnit, setCustomUnit] = useState("");
  const [customHint, setCustomHint] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingForm, setSubmittingForm] = useState(false);

  // UI feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [embedCopiedId, setEmbedCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showGoogleSitesGuide, setShowGoogleSitesGuide] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u?.displayName && !teacherDisplayName) {
        setTeacherDisplayName(u.displayName.slice(0, 80));
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAssignments = async (uid: string) => {
    setLoadingAssignments(true);
    try {
      const q = query(
        collection(db, "assignments"),
        where("teacherId", "==", uid),
        limit(50)
      );
      const snap = await getDocs(q);
      const rows: Assignment[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Assignment, "id">),
      }));
      rows.sort(
        (a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)
      );
      setAssignments(rows);
      setSelectedAssignmentId((prev) =>
        prev && rows.some((r) => r.id === prev) ? prev : rows[0]?.id ?? null
      );

      // Load notification counts across all assignments (one-time getDocs per assignment)
      const stats: Record<
        string,
        { total: number; unverified: number; ungraded: number }
      > = {};
      await Promise.all(
        rows.slice(0, 20).map(async (a) => {
          try {
            const sSnap = await getDocs(
              query(collection(db, "assignments", a.id, "submissions"), limit(200))
            );
            let unverified = 0;
            let ungraded = 0;
            sSnap.docs.forEach((docSnap) => {
              const data = docSnap.data() as Partial<Submission>;
              const st = data.reviewStatus ?? "pending";
              if (st !== "verified") unverified += 1;
              if (st === "pending") ungraded += 1;
            });
            stats[a.id] = {
              total: sSnap.size,
              unverified,
              ungraded,
            };
          } catch {
            // Keep UI smooth if one assignment fails
          }
        })
      );
      setAssignmentStats(stats);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, "assignments");
    } finally {
      setLoadingAssignments(false);
    }
  };

  useEffect(() => {
    if (!authReady || !user) {
      setAssignments([]);
      setSelectedAssignmentId(null);
      setAssignmentStats({});
      return;
    }
    void loadAssignments(user.uid);
  }, [authReady, user]);

  // Realtime submissions for currently selected assignment
  useEffect(() => {
    if (!authReady || !user || !selectedAssignmentId) {
      setSubmissions([]);
      return;
    }
    setLoadingSubs(true);
    const subPath = `assignments/${selectedAssignmentId}/submissions`;
    const subQuery = query(collection(db, subPath), limit(200));
    const unsub = onSnapshot(
      subQuery,
      (snap) => {
        const rows: Submission[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Submission, "id">),
        }));
        rows.sort(
          (a, b) => (b.submittedAt?.seconds ?? 0) - (a.submittedAt?.seconds ?? 0)
        );
        setSubmissions(rows);
        setLoadingSubs(false);

        let unverified = 0;
        let ungraded = 0;
        rows.forEach((r) => {
          const st = r.reviewStatus ?? "pending";
          if (st !== "verified") unverified += 1;
          if (st === "pending") ungraded += 1;
        });
        setAssignmentStats((prev) => ({
          ...prev,
          [selectedAssignmentId]: {
            total: rows.length,
            unverified,
            ungraded,
          },
        }));
      },
      (error) => {
        setLoadingSubs(false);
        handleFirestoreError(error, OperationType.LIST, subPath);
      }
    );
    return unsub;
  }, [authReady, user, selectedAssignmentId]);

  const loadProfiles = async (uid: string) => {
    setLoadingProfiles(true);
    const path = `teachers/${uid}/studentProfiles`;
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      const rows: StudentProfile[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StudentProfile, "id">),
      }));
      rows.sort((a, b) => a.studentName.localeCompare(b.studentName, "vi"));
      setProfiles(rows);
      setSelectedProfileId((prev) =>
        prev && rows.some((r) => r.id === prev) ? prev : rows[0]?.id ?? null
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    } finally {
      setLoadingProfiles(false);
    }
  };

  useEffect(() => {
    if (!authReady || !user || activeTeacherTab !== "profiles") return;
    void loadProfiles(user.uid);
  }, [authReady, user, activeTeacherTab]);

  useEffect(() => {
    if (!authReady || !user || !selectedProfileId || activeTeacherTab !== "profiles") {
      setProfileRecords([]);
      return;
    }
    setLoadingRecords(true);
    const path = `teachers/${user.uid}/studentProfiles/${selectedProfileId}/records`;
    getDocs(query(collection(db, path), limit(100)))
      .then((snap) => {
        const rows: CompetencyRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CompetencyRecord, "id">),
        }));
        rows.sort(
          (a, b) => (b.verifiedAt?.seconds ?? 0) - (a.verifiedAt?.seconds ?? 0)
        );
        setProfileRecords(rows);
      })
      .catch((error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      })
      .finally(() => setLoadingRecords(false));
  }, [authReady, user, selectedProfileId, activeTeacherTab]);

  const selectedAssignment =
    assignments.find((a) => a.id === selectedAssignmentId) ?? null;

  const totalUnverifiedAll = useMemo(
    () =>
      Object.values(assignmentStats).reduce(
        (sum, item) => sum + item.unverified,
        0
      ),
    [assignmentStats]
  );

  const pendingInSelected = useMemo(
    () => submissions.filter((s) => (s.reviewStatus ?? "pending") === "pending"),
    [submissions]
  );

  const groupNames = useMemo(() => {
    const set = new Set<string>();
    submissions.forEach((s) => {
      if (s.groupName) set.add(s.groupName);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
  }, [submissions]);

  const groupStats = useMemo(() => {
    const map = new Map<string, { count: number; totalPct: number }>();
    submissions.forEach((s) => {
      const effectiveScore = s.finalScore ?? s.aiSuggestedScore ?? s.score;
      const pct =
        s.totalQuestions > 0 ? (effectiveScore / s.totalQuestions) * 100 : 0;
      const prev = map.get(s.groupName) ?? { count: 0, totalPct: 0 };
      map.set(s.groupName, {
        count: prev.count + 1,
        totalPct: prev.totalPct + pct,
      });
    });
    return Array.from(map.entries())
      .map(([name, st]) => ({
        name,
        count: st.count,
        avgPct: Math.round(st.totalPct / st.count),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return submissions.filter((s) => {
      const st = s.reviewStatus ?? "pending";
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (groupFilter !== "all" && s.groupName !== groupFilter) return false;
      if (
        q &&
        !s.studentName.toLowerCase().includes(q) &&
        !s.groupName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [submissions, statusFilter, groupFilter, subSearch]);

  const profileGroupNames = useMemo(() => {
    const set = new Set<string>();
    profiles.forEach((p) => {
      if (p.groupName) set.add(p.groupName);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
  }, [profiles]);

  const filteredProfiles = useMemo(() => {
    const q = profileSearch.trim().toLowerCase();
    return profiles.filter((p) => {
      if (profileGroupFilter !== "all" && p.groupName !== profileGroupFilter)
        return false;
      if (
        q &&
        !p.studentName.toLowerCase().includes(q) &&
        !p.groupName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [profiles, profileGroupFilter, profileSearch]);

  const selectedProfile =
    profiles.find((p) => p.id === selectedProfileId) ?? null;

  const getDraftForSub = (sub: Submission) => {
    const existing = reviewDrafts[sub.id];
    if (existing) return existing;
    const defaultScore = sub.finalScore ?? sub.aiSuggestedScore ?? sub.score;
    return {
      finalScore: String(defaultScore),
      competencyLevel:
        sub.competencyLevel ??
        sub.aiCompetencyLevel ??
        inferCompetency(defaultScore, sub.totalQuestions),
      teacherNote: sub.teacherNote ?? sub.aiFeedback ?? "",
    };
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Google sign-in error:", err);
      setAuthError("Không thể đăng nhập Google lúc này. Vui lòng thử lại.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleAddFromBank = (probId: string) => {
    if (questions.length >= 15) return;
    const found = MATH_PROBLEMS.find((p) => p.id === probId);
    if (!found) return;
    if (questions.some((q) => q.id === found.id)) return;
    setQuestions((prev) => [
      ...prev,
      {
        id: found.id,
        prompt: found.prompt.slice(0, 600),
        category: found.category,
        answerNumber: found.answerNumber,
        answerUnit: found.answerUnit.slice(0, 30),
        hint: (found.hints[0] || "").slice(0, 300),
      },
    ]);
  };

  const handleAddCustomQuestion = () => {
    setFormError(null);
    if (questions.length >= 15) {
      setFormError("Mỗi phiếu tối đa 15 câu hỏi.");
      return;
    }
    const cleanPrompt = customPrompt.trim();
    const num = Number(customAnswer.replace(",", "."));
    if (cleanPrompt.length < 5) {
      setFormError("Vui lòng nhập nội dung đề bài tự soạn.");
      return;
    }
    if (!customAnswer.trim() || Number.isNaN(num)) {
      setFormError("Vui lòng nhập đáp số đúng dạng số (ví dụ: 24).");
      return;
    }
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        prompt: cleanPrompt.slice(0, 600),
        category: customCategory,
        answerNumber: num,
        answerUnit: (customUnit.trim() || "đơn vị").slice(0, 30),
        hint: customHint.trim().slice(0, 300),
      },
    ]);
    setCustomPrompt("");
    setCustomAnswer("");
    setCustomUnit("");
    setCustomHint("");
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);

    const cleanTitle = title.trim();
    const cleanClass = className.trim();
    const cleanTeacherName = (
      teacherDisplayName.trim() ||
      user.displayName ||
      "Giáo viên MathBoost"
    ).slice(0, 80);

    if (cleanTitle.length < 2) {
      setFormError("Vui lòng nhập tiêu đề phiếu bài tập (tối thiểu 2 ký tự).");
      return;
    }
    if (cleanClass.length < 1) {
      setFormError("Vui lòng nhập tên lớp.");
      return;
    }
    if (questions.length === 0) {
      setFormError(
        "Vui lòng thêm ít nhất 1 bài toán (chọn từ kho hoặc tự soạn)."
      );
      return;
    }

    setSubmittingForm(true);
    const id = generateShortId();
    const path = `assignments/${id}`;
    try {
      await setDoc(doc(db, "assignments", id), {
        teacherId: user.uid,
        teacherDisplayName: cleanTeacherName,
        title: cleanTitle.slice(0, 140),
        className: cleanClass.slice(0, 40),
        description: description.trim().slice(0, 600),
        allowHints,
        status: "open",
        questions: questions.slice(0, 15),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setTitle("");
      setDescription("");
      setQuestions([]);
      setCreating(false);
      await loadAssignments(user.uid);
      setSelectedAssignmentId(id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleToggleStatus = async (assignment: Assignment) => {
    const nextStatus = assignment.status === "open" ? "closed" : "open";
    const path = `assignments/${assignment.id}`;
    try {
      await updateDoc(doc(db, "assignments", assignment.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setAssignments((prev) =>
        prev.map((a) =>
          a.id === assignment.id ? { ...a, status: nextStatus } : a
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    const path = `assignments/${id}`;
    try {
      await deleteDoc(doc(db, "assignments", id));
      setAssignments((prev) => {
        const next = prev.filter((a) => a.id !== id);
        if (selectedAssignmentId === id) {
          setSelectedAssignmentId(next[0]?.id ?? null);
        }
        return next;
      });
      setConfirmDeleteId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const runAiGradingForSubmission = async (sub: Submission) => {
    if (!selectedAssignment) return;
    setGradeError(null);
    setGradingSubId(sub.id);
    const path = `assignments/${selectedAssignment.id}/submissions/${sub.id}`;
    try {
      const resp = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentTitle: selectedAssignment.title,
          questions: selectedAssignment.questions,
          studentName: sub.studentName,
          groupName: sub.groupName,
          answers: sub.answers,
          studentNote: sub.studentNote,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        aiSuggestedScore?: number;
        aiCompetencyLevel?: CompetencyLevel;
        aiFeedback?: string;
        aiQuestionComments?: AiQuestionComment[];
        error?: string;
      };
      if (!resp.ok || typeof data.aiSuggestedScore !== "number") {
        throw new Error(
          data.error || "Chưa thể chấm bài bằng AI lúc này. Thầy/cô thử lại nhé."
        );
      }

      const safeLevel: CompetencyLevel = COMPETENCY_OPTIONS.includes(
        data.aiCompetencyLevel as CompetencyLevel
      )
        ? (data.aiCompetencyLevel as CompetencyLevel)
        : inferCompetency(data.aiSuggestedScore, sub.totalQuestions);

      const payload = {
        reviewStatus: "ai_graded" as const,
        aiSuggestedScore: Math.min(sub.totalQuestions, Math.max(0, data.aiSuggestedScore)),
        aiCompetencyLevel: safeLevel,
        aiFeedback: (data.aiFeedback || "").slice(0, 1450),
        aiQuestionComments: (data.aiQuestionComments || []).slice(0, 15),
      };

      await updateDoc(
        doc(db, "assignments", selectedAssignment.id, "submissions", sub.id),
        payload
      );

      setReviewDrafts((prev) => ({
        ...prev,
        [sub.id]: {
          finalScore: String(payload.aiSuggestedScore),
          competencyLevel: payload.aiCompetencyLevel,
          teacherNote: payload.aiFeedback,
        },
      }));
      setExpandedSubId(sub.id);
    } catch (err) {
      if (
        err instanceof Error &&
        err.message.includes("Missing or insufficient permissions")
      ) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
      setGradeError(
        err instanceof Error
          ? err.message
          : "Không thể chấm bài bằng AI lúc này."
      );
    } finally {
      setGradingSubId(null);
    }
  };

  const handleBatchAiGrade = async () => {
    if (pendingInSelected.length === 0 || batchGrading) return;
    setBatchGrading(true);
    setGradeError(null);
    try {
      for (const sub of pendingInSelected) {
        await runAiGradingForSubmission(sub);
      }
    } finally {
      setBatchGrading(false);
    }
  };

  const handleVerifyAndSaveProfile = async (sub: Submission) => {
    if (!user || !selectedAssignment) return;
    const draft = getDraftForSub(sub);
    const parsedScore = Number(draft.finalScore.replace(",", "."));
    const safeScore = Number.isFinite(parsedScore)
      ? Math.max(0, Math.min(sub.totalQuestions, Math.round(parsedScore * 2) / 2))
      : sub.aiSuggestedScore ?? sub.score;
    const safeLevel = draft.competencyLevel;
    const safeNote = draft.teacherNote.trim().slice(0, 980);

    setVerifyingSubId(sub.id);
    setGradeError(null);

    const profileId = makeProfileId(sub.studentName, sub.groupName);
    const profileRef = doc(
      db,
      "teachers",
      user.uid,
      "studentProfiles",
      profileId
    );
    const recordRef = doc(
      db,
      "teachers",
      user.uid,
      "studentProfiles",
      profileId,
      "records",
      sub.id
    );
    const subRef = doc(
      db,
      "assignments",
      selectedAssignment.id,
      "submissions",
      sub.id
    );

    const scorePct =
      sub.totalQuestions > 0
        ? Math.round((safeScore / sub.totalQuestions) * 100)
        : 0;

    try {
      const [profileSnap, recordSnap] = await Promise.all([
        getDoc(profileRef),
        getDoc(recordRef),
      ]);

      const batch = writeBatch(db);

      // 1. Mark submission verified with teacher's final score, competency level & note
      batch.update(subRef, {
        reviewStatus: "verified",
        finalScore: safeScore,
        competencyLevel: safeLevel,
        teacherNote: safeNote,
        verifiedAt: serverTimestamp(),
      });

      // 2. Compute updated student competency profile totals without double-counting re-edits
      if (!profileSnap.exists()) {
        batch.set(profileRef, {
          teacherId: user.uid,
          studentName: sub.studentName.slice(0, 80),
          groupName: sub.groupName.slice(0, 40),
          className: selectedAssignment.className.slice(0, 40),
          verifiedCount: 1,
          totalScorePct: scorePct,
          latestCompetency: safeLevel,
          latestNote: safeNote,
          updatedAt: serverTimestamp(),
        });
      } else {
        const oldProf = profileSnap.data() as Partial<StudentProfile>;
        const oldCount = Number(oldProf.verifiedCount ?? 0);
        const oldTotalPct = Number(oldProf.totalScorePct ?? 0);

        let nextCount = oldCount + 1;
        let nextTotalPct = oldTotalPct + scorePct;
        if (recordSnap.exists()) {
          const oldRec = recordSnap.data() as Partial<CompetencyRecord>;
          const oldRecPct =
            (oldRec.totalQuestions ?? 0) > 0
              ? Math.round(
                  ((oldRec.finalScore ?? 0) / (oldRec.totalQuestions ?? 1)) * 100
                )
              : 0;
          nextCount = oldCount;
          nextTotalPct = Math.max(0, oldTotalPct - oldRecPct + scorePct);
        }

        batch.update(profileRef, {
          studentName: sub.studentName.slice(0, 80),
          groupName: sub.groupName.slice(0, 40),
          className: selectedAssignment.className.slice(0, 40),
          verifiedCount: nextCount,
          totalScorePct: nextTotalPct,
          latestCompetency: safeLevel,
          latestNote: safeNote,
          updatedAt: serverTimestamp(),
        });
      }

      // 3. Upsert CompetencyRecord under profile
      if (!recordSnap.exists()) {
        batch.set(recordRef, {
          assignmentId: selectedAssignment.id,
          assignmentTitle: selectedAssignment.title.slice(0, 140),
          submissionId: sub.id,
          finalScore: safeScore,
          totalQuestions: sub.totalQuestions,
          competencyLevel: safeLevel,
          aiFeedback: (sub.aiFeedback || "").slice(0, 1450),
          teacherNote: safeNote,
          verifiedAt: serverTimestamp(),
        });
      } else {
        batch.update(recordRef, {
          finalScore: safeScore,
          competencyLevel: safeLevel,
          teacherNote: safeNote,
          verifiedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setVerifiedBannerId(sub.id);
      setTimeout(() => setVerifiedBannerId(null), 2600);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `teachers/${user.uid}/studentProfiles/${profileId}`
      );
    } finally {
      setVerifyingSubId(null);
    }
  };

  const handleCopyLink = async (assignmentId: string) => {
    try {
      await navigator.clipboard.writeText(getShareUrl(assignmentId));
      setCopiedId(assignmentId);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // ignore
    }
  };

  const handleCopyEmbed = async (assignmentId: string) => {
    try {
      await navigator.clipboard.writeText(getEmbedCode(assignmentId));
      setEmbedCopiedId(assignmentId);
      setTimeout(() => setEmbedCopiedId(null), 2200);
    } catch {
      // ignore
    }
  };

  const handleExportCsv = () => {
    if (!selectedAssignment) return;
    const headers = [
      "Họ và tên",
      "Nhóm / Tổ",
      "Trạng thái duyệt",
      "Điểm máy chấm",
      "Điểm AI gợi ý",
      "Điểm xác thực",
      "Tổng số câu",
      "Mức năng lực",
      "Nhận xét AI",
      "Nhận xét giáo viên",
      "Thời gian nộp",
    ];
    const rows = filteredSubmissions.map((s) =>
      [
        s.studentName,
        s.groupName,
        s.reviewStatus === "verified"
          ? "Đã xác thực"
          : s.reviewStatus === "ai_graded"
          ? "AI đã chấm"
          : "Chờ chấm",
        s.score,
        s.aiSuggestedScore ?? "",
        s.finalScore ?? "",
        s.totalQuestions,
        s.competencyLevel ?? s.aiCompetencyLevel ?? "",
        s.aiFeedback ?? "",
        s.teacherNote ?? "",
        formatFirestoreDate(s.submittedAt),
      ]
        .map(csvEscape)
        .join(",")
    );
    const csv = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ket-qua-${selectedAssignment.id}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportProfilesCsv = () => {
    const headers = [
      "Họ và tên",
      "Nhóm / Tổ",
      "Lớp",
      "Số bài đã xác thực",
      "Điểm trung bình (%)",
      "Mức năng lực gần nhất",
      "Nhận xét gần nhất",
    ];
    const rows = filteredProfiles.map((p) => {
      const avg =
        p.verifiedCount > 0 ? Math.round(p.totalScorePct / p.verifiedCount) : 0;
      return [
        p.studentName,
        p.groupName,
        p.className,
        p.verifiedCount,
        avg,
        p.latestCompetency,
        p.latestNote,
      ]
        .map(csvEscape)
        .join(",");
    });
    const csv = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ho-so-nang-luc-hoc-sinh.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        Đang kiểm tra trạng thái đăng nhập...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-5">
          <p className="text-sm font-semibold text-[#175C8E]">
            Góc Giáo viên · MathBoost 4
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Giao bài tập, AI tự chấm & hồ sơ năng lực
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Đăng nhập bằng tài khoản Google để tạo phiếu bài tập gửi học sinh
            (chỉ hiển thị trang làm bài tập tối giản), nhận thông báo bài nộp
            mới, nhờ AI chấm đề xuất rồi xác thực lưu vào{" "}
            <strong>hồ sơ năng lực học sinh</strong>.
          </p>
          {authError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {authError}
            </p>
          )}
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void handleSignIn()}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#175C8E] text-white text-sm font-semibold hover:bg-[#124B74] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {authBusy ? "Đang đăng nhập..." : "Đăng nhập bằng Google"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7 pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#175C8E] mb-1">
            Góc Giáo viên · Quản lý giao bài & đánh giá
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {activeTeacherTab === "assignments"
              ? "Phiếu bài tập & Bài nộp"
              : "Hồ sơ năng lực học sinh"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user.displayName || "Giáo viên"} · {user.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowGoogleSitesGuide((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            Cách nhúng Google Sites
          </button>
          {activeTeacherTab === "assignments" && (
            <button
              type="button"
              onClick={() => setCreating((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#175C8E] text-white text-xs font-semibold hover:bg-[#124B74] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {creating ? "Đóng biểu mẫu" : "Tạo phiếu bài tập mới"}
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Đăng xuất
          </button>
        </div>
      </div>

      {/* Live Teacher Notification Banner */}
      {totalUnverifiedAll > 0 && activeTeacherTab === "assignments" && (
        <div className="rounded-xl bg-[#FFF7E8] border border-[#F3DEC0] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-[#7A4407]">
            <Bell className="w-4 h-4 shrink-0 text-[#9A5509]" />
            <span>
              Có <strong className="tabular-nums">{totalUnverifiedAll}</strong>{" "}
              bài nộp của học sinh đang chờ AI chấm hoặc giáo viên xác thực lưu
              vào hồ sơ năng lực.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const firstWithNew = assignments.find(
                (a) => (assignmentStats[a.id]?.unverified ?? 0) > 0
              );
              if (firstWithNew) setSelectedAssignmentId(firstWithNew.id);
              setStatusFilter("all");
            }}
            className="text-xs font-bold text-[#9A5509] hover:underline cursor-pointer"
          >
            Xem ngay
          </button>
        </div>
      )}

      {/* Teacher Sub-Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTeacherTab("assignments")}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
            activeTeacherTab === "assignments"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Phiếu & Bài nộp
          {totalUnverifiedAll > 0 && (
            <span className="font-mono text-xs font-bold text-[#9A5509] tabular-nums">
              ({totalUnverifiedAll})
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTeacherTab("profiles")}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
            activeTeacherTab === "profiles"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <FolderCheck className="w-4 h-4" />
          Hồ sơ năng lực học sinh
        </button>
      </div>

      {/* Google Sites Guide */}
      {showGoogleSitesGuide && (
        <div className="rounded-2xl bg-[#EEF6FF] border border-[#CFE3FA] p-5 sm:p-6 space-y-2.5 text-sm text-slate-800">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-bold text-[#175C8E]">
              Hướng dẫn nhúng phiếu bài tập vào Google Sites
            </h2>
            <button
              type="button"
              onClick={() => setShowGoogleSitesGuide(false)}
              className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
              aria-label="Đóng hướng dẫn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed">
            <li>
              Bấm <strong>Sao chép link</strong> (khi học sinh mở link này, màn
              hình chỉ hiển thị duy nhất phiếu bài tập và nút Thoát sau khi nộp).
            </li>
            <li>
              Mở Google Sites → chọn{" "}
              <strong>Chèn (Insert) → Nhúng (Embed) → Theo URL</strong> (hoặc
              dán mã <code>&lt;iframe&gt;</code> vào mục <strong>Mã nhúng</strong>).
            </li>
            <li>
              Kéo khung rộng hết màn hình rồi bấm{" "}
              <strong>Xuất bản (Publish)</strong>.
            </li>
          </ol>
        </div>
      )}

      {/* TAB 1: ASSIGNMENTS & SUBMISSIONS */}
      {activeTeacherTab === "assignments" && (
        <>
          {creating && (
            <form
              onSubmit={handleCreateAssignment}
              className="rounded-2xl bg-white border border-slate-200 p-6 space-y-6"
            >
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Soạn phiếu bài tập mới
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chọn câu hỏi từ Kho dạng toán lớp 4 hoặc tự nhập đề. Tối đa 15
                  câu mỗi phiếu.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="sm:col-span-2 block">
                  <span className="text-xs font-semibold text-slate-700">
                    Tiêu đề phiếu bài tập *
                  </span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ví dụ: Phiếu Toán Tuần 15 – Dạng Tổng Hiệu"
                    className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Lớp *
                  </span>
                  <input
                    type="text"
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="Ví dụ: Lớp 4A"
                    className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    Tên giáo viên hiển thị
                  </span>
                  <input
                    type="text"
                    value={teacherDisplayName}
                    onChange={(e) => setTeacherDisplayName(e.target.value)}
                    placeholder="Ví dụ: Cô Hoa"
                    className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </label>
                <label className="sm:col-span-2 block">
                  <span className="text-xs font-semibold text-slate-700">
                    Lời dặn cho học sinh (tùy chọn)
                  </span>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ví dụ: Các em đọc kỹ đề, làm ra nháp trước khi nộp nhé!"
                    className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </label>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowHints}
                  onChange={(e) => setAllowHints(e.target.checked)}
                  className="accent-[#175C8E]"
                />
                Cho phép học sinh bấm xem gợi ý từng bước khi làm phiếu này
              </label>

              <div className="space-y-4 pt-3 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 tabular-nums">
                    Câu hỏi trong phiếu ({questions.length}/15)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowBankPicker((prev) => !prev)}
                    className="px-3 py-1.5 rounded-lg bg-[#EDF9F1] border border-[#CBEBD6] text-[#176A41] text-xs font-semibold hover:bg-[#DDF3E5] cursor-pointer"
                  >
                    {showBankPicker
                      ? "Ẩn kho dạng toán"
                      : "+ Chọn nhanh từ Kho dạng toán"}
                  </button>
                </div>

                {showBankPicker && (
                  <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 max-h-64 overflow-y-auto space-y-2">
                    {MATH_PROBLEMS.map((p) => {
                      const added = questions.some((q) => q.id === p.id);
                      return (
                        <div
                          key={p.id}
                          className="flex items-start justify-between gap-3 bg-white border border-slate-200 rounded-lg p-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900">
                              {p.title} ·{" "}
                              <span className="font-normal text-slate-500">
                                {CATEGORY_META[p.category].shortLabel} (Đáp số:{" "}
                                {p.finalAnswerText})
                              </span>
                            </p>
                            <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                              {p.prompt}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={added || questions.length >= 15}
                            onClick={() => handleAddFromBank(p.id)}
                            className="px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 border disabled:opacity-50 cursor-pointer bg-[#176A41] text-white border-[#176A41]"
                          >
                            {added ? "Đã thêm" : "Thêm"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 space-y-3">
                  <p className="text-xs font-bold text-slate-700">
                    Hoặc tự soạn thêm 1 bài toán mới
                  </p>
                  <textarea
                    rows={2}
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Nhập đề bài toán có lời văn lớp 4..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <select
                      value={customCategory}
                      onChange={(e) =>
                        setCustomCategory(e.target.value as ProblemCategory)
                      }
                      className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                    >
                      {(Object.keys(CATEGORY_META) as ProblemCategory[]).map(
                        (c) => (
                          <option key={c} value={c}>
                            {CATEGORY_META[c].shortLabel}
                          </option>
                        )
                      )}
                    </select>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customAnswer}
                      onChange={(e) => setCustomAnswer(e.target.value)}
                      placeholder="Đáp số (số)"
                      className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white tabular-nums"
                    />
                    <input
                      type="text"
                      value={customUnit}
                      onChange={(e) => setCustomUnit(e.target.value)}
                      placeholder="Đơn vị (cây, kg, m...)"
                      className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomQuestion}
                      className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      + Thêm câu hỏi
                    </button>
                  </div>
                  <input
                    type="text"
                    value={customHint}
                    onChange={(e) => setCustomHint(e.target.value)}
                    placeholder="Gợi ý ngắn cho học sinh (tùy chọn)"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  />
                </div>

                {questions.length > 0 && (
                  <div className="space-y-2">
                    {questions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#175C8E]">
                            Câu {idx + 1} ·{" "}
                            {CATEGORY_META[q.category].shortLabel} · Đáp số:{" "}
                            {q.answerNumber} {q.answerUnit}
                          </p>
                          <p className="text-sm text-slate-800 mt-0.5 leading-relaxed">
                            {q.prompt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setQuestions((prev) =>
                              prev.filter((item) => item.id !== q.id)
                            )
                          }
                          className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          aria-label="Xóa câu hỏi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {formError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submittingForm}
                  className="px-5 py-2.5 rounded-lg bg-[#175C8E] text-white text-sm font-semibold hover:bg-[#124B74] disabled:opacity-50 cursor-pointer"
                >
                  {submittingForm
                    ? "Đang tạo phiếu..."
                    : "Lưu phiếu & lấy link giao bài"}
                </button>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Assignments List with live notification counts */}
            <aside className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">
                  Phiếu bài tập đã giao
                </span>
                <span className="text-slate-500 tabular-nums">
                  {assignments.length} phiếu
                </span>
              </div>

              {loadingAssignments ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Đang tải danh sách phiếu...
                </div>
              ) : assignments.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Chưa có phiếu nào. Bấm{" "}
                  <strong>“Tạo phiếu bài tập mới”</strong> để giao bài cho lớp.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[650px] overflow-y-auto">
                  {assignments.map((a) => {
                    const selected = a.id === selectedAssignmentId;
                    const st = assignmentStats[a.id];
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setSelectedAssignmentId(a.id);
                          setGroupFilter("all");
                          setStatusFilter("all");
                          setSubSearch("");
                          setGradeError(null);
                        }}
                        className={`w-full text-left p-4 transition-colors cursor-pointer ${
                          selected ? "bg-[#EEF6FF]" : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`text-sm font-bold ${
                              selected ? "text-[#175C8E]" : "text-slate-900"
                            }`}
                          >
                            {a.title}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 tabular-nums">
                          {a.className} · {a.questions.length} câu ·{" "}
                          <span
                            className={
                              a.status === "open"
                                ? "text-emerald-700 font-semibold"
                                : "text-slate-600 font-semibold"
                            }
                          >
                            {a.status === "open" ? "Đang mở" : "Đã đóng"}
                          </span>
                        </p>
                        {st && (
                          <p className="mt-1 text-xs tabular-nums">
                            <span className="text-slate-600">
                              {st.total} bài nộp
                            </span>
                            {st.unverified > 0 ? (
                              <span className="font-semibold text-[#9A5509]">
                                {" "}
                                · {st.unverified} bài chờ duyệt
                              </span>
                            ) : st.total > 0 ? (
                              <span className="font-semibold text-emerald-700">
                                {" "}
                                · Đã duyệt đủ
                              </span>
                            ) : null}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* Right: Selected Assignment Share Controls & Review Submissions */}
            <section className="lg:col-span-8 space-y-5">
              {!selectedAssignment ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
                  Chọn một phiếu bên trái hoặc tạo phiếu mới để gửi link cho học
                  sinh và duyệt bài nộp.
                </div>
              ) : (
                <>
                  {/* Assignment Control Card */}
                  <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500">
                          {selectedAssignment.className} ·{" "}
                          {selectedAssignment.questions.length} câu hỏi ·{" "}
                          <span
                            className={
                              selectedAssignment.status === "open"
                                ? "text-emerald-700 font-semibold"
                                : "text-slate-600 font-semibold"
                            }
                          >
                            {selectedAssignment.status === "open"
                              ? "Đang mở nhận bài"
                              : "Đã đóng nhận bài"}
                          </span>
                        </p>
                        <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                          {selectedAssignment.title}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleStatus(selectedAssignment)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {selectedAssignment.status === "open" ? (
                            <>
                              <Lock className="w-3.5 h-3.5" /> Đóng nhận bài
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3.5 h-3.5" /> Mở lại
                            </>
                          )}
                        </button>

                        {confirmDeleteId === selectedAssignment.id ? (
                          <div className="flex items-center gap-1.5 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteAssignment(
                                  selectedAssignment.id
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                            >
                              Xác nhận xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteId(selectedAssignment.id)
                            }
                            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 cursor-pointer"
                            aria-label="Xóa phiếu"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 space-y-3">
                      <p className="text-xs font-bold text-slate-700">
                        Link làm bài gửi học sinh (chỉ hiển thị duy nhất phiếu
                        bài tập & nút Thoát sau khi nộp)
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          readOnly
                          value={getShareUrl(selectedAssignment.id)}
                          className="flex-1 px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 bg-white text-slate-800"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyLink(selectedAssignment.id)
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#175C8E] text-white text-xs font-semibold hover:bg-[#124B74] whitespace-nowrap cursor-pointer"
                        >
                          {copiedId === selectedAssignment.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Đã sao chép link
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Sao chép link
                            </>
                          )}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyEmbed(selectedAssignment.id)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          {embedCopiedId === selectedAssignment.id
                            ? "Đã chép mã iframe!"
                            : "Chép mã nhúng Google Sites"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenStudentLink(selectedAssignment.id)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Xem thử giao diện học sinh
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Group Stats */}
                  {groupStats.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {groupStats.map((st) => (
                        <div
                          key={st.name}
                          className="rounded-xl bg-white border border-slate-200 p-4"
                        >
                          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#0F6760]" />
                            {st.name}
                          </p>
                          <p className="mt-1.5 font-display text-xl font-extrabold text-slate-900 tabular-nums">
                            {st.count} bài nộp
                          </p>
                          <p className="text-xs text-[#0F6760] tabular-nums">
                            Trung bình: {st.avgPct}%
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Submissions & AI Grading Review */}
                  <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h3 className="text-base font-bold text-slate-900 tabular-nums">
                            Danh sách bài nộp ({filteredSubmissions.length}/
                            {submissions.length})
                          </h3>
                          <p className="text-xs text-slate-500">
                            AI tự chấm đề xuất → Giáo viên kiểm tra, chỉnh sửa &
                            xác thực lưu vào hồ sơ năng lực.
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {pendingInSelected.length > 0 && (
                            <button
                              type="button"
                              disabled={batchGrading || gradingSubId !== null}
                              onClick={() => void handleBatchAiGrade()}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5B31AD] text-white text-xs font-semibold hover:bg-[#4A2593] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                              {batchGrading ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Bot className="w-3.5 h-3.5" />
                              )}
                              {batchGrading
                                ? "Đang chấm bằng AI..."
                                : `AI chấm tất cả bài mới (${pendingInSelected.length})`}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={filteredSubmissions.length === 0}
                            onClick={handleExportCsv}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F6760] text-white text-xs font-semibold hover:bg-[#0B504A] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Xuất CSV
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="search"
                            value={subSearch}
                            onChange={(e) => setSubSearch(e.target.value)}
                            placeholder="Tìm học sinh..."
                            className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-[#F8FAFC]"
                          />
                        </div>
                        <select
                          value={groupFilter}
                          onChange={(e) => setGroupFilter(e.target.value)}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                        >
                          <option value="all">Tất cả Tổ/Nhóm</option>
                          {groupNames.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                        <select
                          value={statusFilter}
                          onChange={(e) =>
                            setStatusFilter(
                              e.target.value as
                                | "all"
                                | "pending"
                                | "ai_graded"
                                | "verified"
                            )
                          }
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                        >
                          <option value="all">Mọi trạng thái</option>
                          <option value="pending">Chờ AI chấm</option>
                          <option value="ai_graded">AI đã chấm (chờ duyệt)</option>
                          <option value="verified">Đã xác thực & lưu hồ sơ</option>
                        </select>
                      </div>

                      {gradeError && (
                        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                          {gradeError}
                        </p>
                      )}
                    </div>

                    {loadingSubs ? (
                      <div className="p-8 text-center text-sm text-slate-500">
                        Đang tải danh sách bài nộp...
                      </div>
                    ) : filteredSubmissions.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-500">
                        Chưa có bài nộp nào phù hợp bộ lọc.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {filteredSubmissions.map((sub) => {
                          const st = sub.reviewStatus ?? "pending";
                          const expanded = expandedSubId === sub.id;
                          const draft = getDraftForSub(sub);
                          const effectiveScore =
                            sub.finalScore ?? sub.aiSuggestedScore ?? sub.score;
                          const isGradingThis = gradingSubId === sub.id;
                          const isVerifyingThis = verifyingSubId === sub.id;

                          return (
                            <div key={sub.id} className="p-4 sm:px-5 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <p className="text-sm font-bold text-slate-900">
                                    {sub.studentName}
                                    <span className="font-normal text-slate-500">
                                      {" "}
                                      · {sub.groupName}
                                    </span>
                                  </p>
                                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                                    {formatFirestoreDate(sub.submittedAt)} ·{" "}
                                    <span
                                      className={
                                        st === "verified"
                                          ? "text-emerald-700 font-semibold"
                                          : st === "ai_graded"
                                          ? "text-[#5B31AD] font-semibold"
                                          : "text-[#9A5509] font-semibold"
                                      }
                                    >
                                      {st === "verified"
                                        ? "Đã xác thực & lưu hồ sơ"
                                        : st === "ai_graded"
                                        ? "AI đã chấm · Chờ thầy/cô duyệt"
                                        : "Bài mới · Chưa AI chấm"}
                                    </span>
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5">
                                  <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                                    {effectiveScore}/{sub.totalQuestions}
                                  </span>

                                  {st === "pending" && (
                                    <button
                                      type="button"
                                      disabled={isGradingThis || batchGrading}
                                      onClick={() =>
                                        void runAiGradingForSubmission(sub)
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F4F0FF] border border-[#DFD4FA] text-[#5B31AD] text-xs font-semibold hover:bg-[#EAE2FE] disabled:opacity-50 cursor-pointer"
                                    >
                                      {isGradingThis ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <Bot className="w-3.5 h-3.5" />
                                      )}
                                      {isGradingThis ? "Đang chấm..." : "AI chấm"}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedSubId(expanded ? null : sub.id)
                                    }
                                    className="text-xs font-semibold text-[#175C8E] hover:underline cursor-pointer"
                                  >
                                    {expanded ? "Thu gọn" : "Review & Duyệt"}
                                  </button>
                                </div>
                              </div>

                              {expanded && (
                                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 space-y-4">
                                  {/* Question-by-question answers + AI comments */}
                                  <div className="space-y-2 text-xs">
                                    {sub.answers.map((ans, idx) => {
                                      const q = selectedAssignment.questions.find(
                                        (item) => item.id === ans.questionId
                                      );
                                      const aiQ = sub.aiQuestionComments?.find(
                                        (c) => c.questionId === ans.questionId
                                      );
                                      return (
                                        <div
                                          key={ans.questionId}
                                          className="rounded-lg bg-white border border-slate-200 p-3 space-y-1"
                                        >
                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="font-semibold text-slate-800">
                                              Câu {idx + 1}:{" "}
                                              {ans.studentValue || "(Bỏ trống)"}
                                              {ans.usedHint
                                                ? " · có xem gợi ý"
                                                : ""}
                                            </span>
                                            <span
                                              className={`font-semibold ${
                                                ans.correct
                                                  ? "text-emerald-700"
                                                  : "text-rose-700"
                                              }`}
                                            >
                                              {ans.correct
                                                ? "Đúng đáp số"
                                                : `Đáp số chuẩn: ${q?.answerNumber ?? "?"} ${q?.answerUnit ?? ""}`}
                                            </span>
                                          </div>
                                          {aiQ?.comment && (
                                            <p className="text-[#5B31AD]">
                                              AI nhận xét: {aiQ.comment}
                                            </p>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {sub.studentNote && (
                                    <div className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-3">
                                      <p className="font-semibold text-slate-800 mb-1">
                                        Lời giải học sinh trình bày:
                                      </p>
                                      <p className="whitespace-pre-wrap">
                                        {sub.studentNote}
                                      </p>
                                    </div>
                                  )}

                                  {/* AI Assessment Box */}
                                  <div className="rounded-lg bg-[#F4F0FF] border border-[#DFD4FA] p-3.5 space-y-1.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="text-xs font-bold text-[#5B31AD]">
                                        Kết quả AI tự chấm đề xuất
                                      </span>
                                      <button
                                        type="button"
                                        disabled={isGradingThis || batchGrading}
                                        onClick={() =>
                                          void runAiGradingForSubmission(sub)
                                        }
                                        className="text-xs font-semibold text-[#5B31AD] hover:underline disabled:opacity-50 cursor-pointer"
                                      >
                                        {isGradingThis
                                          ? "Đang chấm lại..."
                                          : sub.aiFeedback
                                          ? "Chấm lại bằng AI"
                                          : "Chạy AI chấm ngay"}
                                      </button>
                                    </div>
                                    {sub.aiFeedback ? (
                                      <>
                                        <p className="text-xs text-slate-800 tabular-nums">
                                          Điểm gợi ý:{" "}
                                          <strong>
                                            {sub.aiSuggestedScore}/
                                            {sub.totalQuestions}
                                          </strong>{" "}
                                          · Mức năng lực:{" "}
                                          <strong>
                                            {sub.aiCompetencyLevel}
                                          </strong>
                                        </p>
                                        <p className="text-xs text-slate-700 leading-relaxed">
                                          {sub.aiFeedback}
                                        </p>
                                      </>
                                    ) : (
                                      <p className="text-xs text-slate-600">
                                        Chưa có nhận xét AI. Giáo viên có thể
                                        bấm “Chạy AI chấm ngay” hoặc tự nhập
                                        điểm xác thực bên dưới.
                                      </p>
                                    )}
                                  </div>

                                  {/* Teacher Review & Verify Form */}
                                  <div className="rounded-lg bg-white border border-slate-200 p-4 space-y-3">
                                    <p className="text-xs font-bold text-slate-900">
                                      Giáo viên kiểm tra, chỉnh sửa & xác thực
                                      lưu vào hồ sơ năng lực
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                      <label className="block">
                                        <span className="text-xs font-medium text-slate-600">
                                          Điểm xác thực (trên{" "}
                                          {sub.totalQuestions})
                                        </span>
                                        <input
                                          type="text"
                                          inputMode="decimal"
                                          value={draft.finalScore}
                                          onChange={(e) =>
                                            setReviewDrafts((prev) => ({
                                              ...prev,
                                              [sub.id]: {
                                                ...draft,
                                                finalScore: e.target.value,
                                              },
                                            }))
                                          }
                                          className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
                                        />
                                      </label>
                                      <label className="block">
                                        <span className="text-xs font-medium text-slate-600">
                                          Mức đạt năng lực (TT27)
                                        </span>
                                        <select
                                          value={draft.competencyLevel}
                                          onChange={(e) =>
                                            setReviewDrafts((prev) => ({
                                              ...prev,
                                              [sub.id]: {
                                                ...draft,
                                                competencyLevel: e.target
                                                  .value as CompetencyLevel,
                                              },
                                            }))
                                          }
                                          className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                                        >
                                          {COMPETENCY_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                      </label>
                                    </div>
                                    <label className="block">
                                      <span className="text-xs font-medium text-slate-600">
                                        Nhận xét chính thức của giáo viên
                                      </span>
                                      <textarea
                                        rows={2}
                                        maxLength={980}
                                        value={draft.teacherNote}
                                        onChange={(e) =>
                                          setReviewDrafts((prev) => ({
                                            ...prev,
                                            [sub.id]: {
                                              ...draft,
                                              teacherNote: e.target.value,
                                            },
                                          }))
                                        }
                                        placeholder="Nhận xét cuối cùng để lưu vào hồ sơ năng lực học sinh..."
                                        className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                                      />
                                    </label>

                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <button
                                        type="button"
                                        disabled={isVerifyingThis}
                                        onClick={() =>
                                          void handleVerifyAndSaveProfile(sub)
                                        }
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#176A41] text-white text-xs font-semibold hover:bg-[#125534] disabled:opacity-50 cursor-pointer"
                                      >
                                        {isVerifyingThis ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                          <CheckCircle2 className="w-3.5 h-3.5" />
                                        )}
                                        {st === "verified"
                                          ? "Cập nhật hồ sơ năng lực"
                                          : "Xác thực & Lưu vào hồ sơ năng lực"}
                                      </button>

                                      {verifiedBannerId === sub.id && (
                                        <span className="text-xs font-semibold text-emerald-700">
                                          Đã lưu vào hồ sơ của {sub.studentName}!
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        </>
      )}

      {/* TAB 2: STUDENT COMPETENCY PROFILES */}
      {activeTeacherTab === "profiles" && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={profileSearch}
                  onChange={(e) => setProfileSearch(e.target.value)}
                  placeholder="Tìm tên học sinh..."
                  className="pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-[#F8FAFC]"
                />
              </div>
              <select
                value={profileGroupFilter}
                onChange={(e) => setProfileGroupFilter(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                <option value="all">Tất cả Tổ/Nhóm</option>
                {profileGroupNames.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={filteredProfiles.length === 0}
              onClick={handleExportProfilesCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F6760] text-white text-xs font-semibold hover:bg-[#0B504A] disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất bảng hồ sơ (CSV)
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">
                  Danh sách học sinh đã lưu hồ sơ
                </span>
                <span className="text-slate-500 tabular-nums">
                  {filteredProfiles.length} học sinh
                </span>
              </div>

              {loadingProfiles ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Đang tải hồ sơ năng lực...
                </div>
              ) : filteredProfiles.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Chưa có hồ sơ năng lực nào. Khi giáo viên bấm{" "}
                  <strong>“Xác thực & Lưu vào hồ sơ năng lực”</strong> ở mục
                  Phiếu & Bài nộp, hồ sơ học sinh sẽ tự động xuất hiện tại đây.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
                  {filteredProfiles.map((p) => {
                    const avg =
                      p.verifiedCount > 0
                        ? Math.round(p.totalScorePct / p.verifiedCount)
                        : 0;
                    const active = p.id === selectedProfileId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedProfileId(p.id)}
                        className={`w-full text-left p-4 transition-colors cursor-pointer ${
                          active ? "bg-[#ECFAFA]" : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {p.studentName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {p.className} · {p.groupName}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-bold text-[#0F6760] tabular-nums">
                            {avg}%
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
                          {p.verifiedCount} phiếu đã xác thực ·{" "}
                          <span className="font-semibold">
                            {p.latestCompetency}
                          </span>
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
              {!selectedProfile ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Chọn một học sinh bên trái để xem lịch sử phát triển năng lực
                  giải toán.
                </div>
              ) : (
                <>
                  <div className="border-b border-slate-200 pb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#0F6760]">
                        {selectedProfile.className} · {selectedProfile.groupName}
                      </p>
                      <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                        {selectedProfile.studentName}
                      </h2>
                    </div>
                    <span
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg border ${getCompetencyStyle(
                        selectedProfile.latestCompetency
                      )}`}
                    >
                      {selectedProfile.latestCompetency}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Số phiếu xác thực</p>
                      <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                        {selectedProfile.verifiedCount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Điểm trung bình</p>
                      <p className="mt-1 font-display text-2xl font-extrabold text-[#0F6760] tabular-nums">
                        {selectedProfile.verifiedCount > 0
                          ? Math.round(
                              selectedProfile.totalScorePct /
                                selectedProfile.verifiedCount
                            )
                          : 0}
                        %
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#F8FAFC] border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Cập nhật gần nhất</p>
                      <p className="mt-2 text-xs font-semibold text-slate-800 tabular-nums">
                        {formatFirestoreDate(selectedProfile.updatedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      Lịch sử kết quả đã xác thực
                    </h3>
                    {loadingRecords ? (
                      <p className="text-sm text-slate-500">Đang tải lịch sử...</p>
                    ) : profileRecords.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        Chưa có bản ghi chi tiết.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {profileRecords.map((rec) => {
                          const pct =
                            rec.totalQuestions > 0
                              ? Math.round(
                                  (rec.finalScore / rec.totalQuestions) * 100
                                )
                              : 0;
                          return (
                            <div
                              key={rec.id}
                              className="rounded-xl border border-slate-200 p-4 space-y-2"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-bold text-slate-900">
                                    {rec.assignmentTitle}
                                  </p>
                                  <p className="text-xs text-slate-500 tabular-nums">
                                    {formatFirestoreDate(rec.verifiedAt)} ·{" "}
                                    {rec.competencyLevel}
                                  </p>
                                </div>
                                <span className="font-mono text-sm font-bold text-[#0F6760] tabular-nums">
                                  {rec.finalScore}/{rec.totalQuestions} ({pct}%)
                                </span>
                              </div>
                              {rec.teacherNote && (
                                <p className="text-xs text-slate-700 leading-relaxed bg-[#F8FAFC] rounded-lg p-3">
                                  <strong>Nhận xét giáo viên:</strong>{" "}
                                  {rec.teacherNote}
                                </p>
                              )}
                              {rec.aiFeedback &&
                                rec.aiFeedback !== rec.teacherNote && (
                                  <p className="text-xs text-slate-500 leading-relaxed">
                                    Gợi ý ban đầu của AI: {rec.aiFeedback}
                                  </p>
                                )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
