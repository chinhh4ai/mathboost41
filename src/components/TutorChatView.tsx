import { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  ImagePlus,
  Loader2,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import {
  ChatMessage,
  ChatMode,
  MathProblem,
  ProblemCategory,
} from "../types";
import { AI_STARTER_PROMPTS, CATEGORY_META } from "../data/mathContent";
import { SafeRichText } from "./SafeRichText";
import { formatTime } from "../utils/storage";

interface TutorChatViewProps {
  pendingProblem: MathProblem | null;
  onConsumePendingProblem: () => void;
  onAiTurnCompleted: () => void;
  onSaveToPortfolio: (params: {
    title: string;
    category: ProblemCategory;
    prompt: string;
    studentWork: string;
    source: "ai";
  }) => void;
}

const TUTOR_AVATAR = "/src/assets/images/ai_tutor_companion_1798076590047.jpg";

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "Chào em! Mình là **Trợ lý Toán học AI** của MathBoost 4.\n\nEm hãy gõ một bài toán có lời văn lớp 4, dán bài làm của em để cô kiểm tra, hoặc tải ảnh đề bài lên nhé. Mình sẽ **gợi ý từng bước** để em tự tìm ra đáp số thật tự tin!",
  timestamp: new Date().toISOString(),
};

const MODE_OPTIONS: { id: ChatMode; label: string; desc: string }[] = [
  {
    id: "hint",
    label: "Gợi ý từng bước",
    desc: "Không đưa ngay đáp án, dẫn dắt để em tự suy nghĩ.",
  },
  {
    id: "check",
    label: "Kiểm tra bài làm",
    desc: "Nhận xét lời giải, phép tính và đơn vị em đã làm.",
  },
  {
    id: "full",
    label: "Giải thích chi tiết",
    desc: "Hướng dẫn đầy đủ 4 bước và cách thử lại kết quả.",
  },
];

export function TutorChatView({
  pendingProblem,
  onConsumePendingProblem,
  onAiTurnCompleted,
  onSaveToPortfolio,
}: TutorChatViewProps) {
  const [mode, setMode] = useState<ChatMode>("hint");
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [inputText, setInputText] = useState("");
  const [activeProblem, setActiveProblem] = useState<MathProblem | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [savedMsgId, setSavedMsgId] = useState<string | null>(null);

  // Image attachment state
  const [pendingImage, setPendingImage] = useState<{
    mimeType: "image/png" | "image/jpeg" | "image/webp";
    data: string;
    previewUrl: string;
    fileName: string;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendMessage = async (
    textToSend: string,
    overrideProblem?: MathProblem | null,
    overrideMode?: ChatMode
  ) => {
    const cleanText = textToSend.trim();
    if (!cleanText && !pendingImage) return;
    if (isLoading) return;

    const currentMode = overrideMode ?? mode;
    const contextProblem =
      overrideProblem !== undefined ? overrideProblem : activeProblem;
    const imageToSend = pendingImage;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: cleanText || "Em gửi ảnh đề bài, cô hướng dẫn giúp em nhé.",
      mode: currentMode,
      imagePreviewUrl: imageToSend?.previewUrl,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputText("");
    setPendingImage(null);
    setUploadError(null);
    setIsLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== "welcome" && !m.isError)
        .map((m) => ({
          role: m.role,
          text: m.text,
        }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          mode: currentMode,
          problemContext: contextProblem
            ? `${contextProblem.title} (${CATEGORY_META[contextProblem.category].label}): ${contextProblem.prompt}`
            : undefined,
          image: imageToSend
            ? { mimeType: imageToSend.mimeType, data: imageToSend.data }
            : undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!res.ok || !data.reply) {
        throw new Error(
          data.error || "Không thể kết nối tới Trợ lý Toán học AI lúc này."
        );
      }

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply,
        mode: currentMode,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
      onAiTurnCompleted();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi khi gửi câu hỏi. Em thử lại nhé.";
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: msg,
          timestamp: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-load problem when sent from Home or Problem Bank
  useEffect(() => {
    if (pendingProblem) {
      setActiveProblem(pendingProblem);
      setMode("hint");
      const starterText = `Cô gợi ý giúp em từng bước bài toán này nhé:\n"${pendingProblem.prompt}"`;
      onConsumePendingProblem();
      void sendMessage(starterText, pendingProblem, "hint");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingProblem]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const allowed = ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type)) {
      setUploadError("Vui lòng chọn ảnh định dạng PNG, JPG hoặc WEBP.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError("Ảnh cần có dung lượng nhỏ hơn 4 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
      if (!base64) {
        setUploadError("Không đọc được ảnh này. Em thử chọn ảnh khác nhé.");
        return;
      }
      setUploadError(null);
      setPendingImage({
        mimeType: file.type as "image/png" | "image/jpeg" | "image/webp",
        data: base64,
        previewUrl: dataUrl,
        fileName: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleResetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setActiveProblem(null);
    setPendingImage(null);
    setUploadError(null);
  };

  const handleSaveReply = (msg: ChatMessage, index: number) => {
    const previousUser = [...messages]
      .slice(0, index)
      .reverse()
      .find((m) => m.role === "user");
    const promptText =
      activeProblem?.prompt ||
      previousUser?.text ||
      "Câu hỏi cùng Trợ lý Toán học AI";
    onSaveToPortfolio({
      title: activeProblem?.title || "Ghi chú học cùng Trợ lý AI",
      category: activeProblem?.category || "tong-hieu",
      prompt: promptText,
      studentWork: msg.text,
      source: "ai",
    });
    setSavedMsgId(msg.id);
    setTimeout(() => setSavedMsgId(null), 2500);
  };

  const activeModeInfo =
    MODE_OPTIONS.find((o) => o.id === mode) ?? MODE_OPTIONS[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Companion & Guide Panel */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-[#F4F0FF] border border-[#DFD4FA] p-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#DFD4FA] bg-white shrink-0">
                {!avatarFailed ? (
                  <img
                    src={TUTOR_AVATAR}
                    alt="Bạn đồng hành Trợ lý Toán học AI"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#F4F0FF] text-[#5B31AD] font-bold">
                    AI
                  </div>
                )}
              </div>
              <div>
                <h1 className="text-lg font-extrabold text-slate-900">
                  Trợ lý Toán học AI
                </h1>
                <p className="text-xs font-medium text-[#5B31AD] mt-0.5">
                  Chatbot gợi ý giải toán lớp 4
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-700 leading-relaxed">
              Thay vì cho sẵn đáp án, trợ lý sẽ đồng hành cùng em đọc đề, vẽ sơ
              đồ đoạn thẳng và tự kiểm tra kết quả theo 4 bước.
            </p>
          </div>

          {/* Mode Selector */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              Chọn chế độ hỗ trợ
            </h2>
            <div className="space-y-2">
              {MODE_OPTIONS.map((opt) => {
                const active = opt.id === mode;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#F4F0FF] border-[#C9B6F4] text-[#4A2593]"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <p className="text-sm font-semibold">{opt.label}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Starter Prompts */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              Câu hỏi mẫu để thử ngay
            </h2>
            <div className="space-y-2">
              {AI_STARTER_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void sendMessage(prompt)}
                  className="w-full text-left text-xs text-slate-700 bg-[#F8FAFC] hover:bg-[#F4F0FF] border border-slate-200 hover:border-[#DFD4FA] rounded-lg px-3 py-2.5 leading-relaxed transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Chat Workspace */}
        <section className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 flex flex-col min-h-[600px] lg:h-[700px] overflow-hidden">
          {/* Chat Header */}
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-[#F8FAFC]">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {activeProblem
                  ? `Đang giải: ${activeProblem.title}`
                  : "Trò chuyện giải toán lớp 4"}
              </p>
              <p className="text-xs text-slate-500">
                Chế độ: {activeModeInfo.label}
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Cuộc trò chuyện mới
            </button>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                      isUser
                        ? "bg-[#5B31AD] text-white"
                        : msg.isError
                        ? "bg-rose-50 border border-rose-200 text-rose-800"
                        : "bg-[#F8FAFC] border border-slate-200 text-slate-800"
                    }`}
                  >
                    {msg.imagePreviewUrl && (
                      <img
                        src={msg.imagePreviewUrl}
                        alt="Ảnh đề bài học sinh đã tải lên"
                        className="mb-2.5 max-h-52 rounded-lg border border-white/20 object-contain"
                      />
                    )}
                    {isUser ? (
                      <p className="text-[15px] whitespace-pre-wrap leading-relaxed">
                        {msg.text}
                      </p>
                    ) : msg.isError ? (
                      <p className="text-sm leading-relaxed">{msg.text}</p>
                    ) : (
                      <SafeRichText text={msg.text} />
                    )}
                  </div>

                  <div className="mt-1 flex items-center gap-3 px-1 text-[11px] text-slate-400">
                    <span className="tabular-nums">{formatTime(msg.timestamp)}</span>
                    {!isUser && msg.id !== "welcome" && !msg.isError && (
                      <button
                        type="button"
                        onClick={() => handleSaveReply(msg, idx)}
                        className="inline-flex items-center gap-1 text-[#0F6760] hover:underline font-medium cursor-pointer"
                      >
                        <BookmarkPlus className="w-3 h-3" />
                        {savedMsgId === msg.id
                          ? "Đã lưu vào Góc tiến bộ"
                          : "Lưu gợi ý này"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-start">
                <div className="rounded-2xl bg-[#F4F0FF] border border-[#DFD4FA] px-4 py-3 flex items-center gap-2 text-sm text-[#5B31AD]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Trợ lý đang suy nghĩ gợi ý cho em...</span>
                </div>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-slate-200 p-4 bg-white space-y-2.5">
            {uploadError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {uploadError}
              </p>
            )}

            {pendingImage && (
              <div className="flex items-center gap-3 p-2 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <img
                  src={pendingImage.previewUrl}
                  alt="Xem trước ảnh đề bài"
                  className="w-12 h-12 rounded object-cover border border-slate-200"
                />
                <span className="text-xs text-slate-700 truncate flex-1">
                  {pendingImage.fileName}
                </span>
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                  aria-label="Xóa ảnh đính kèm"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(inputText);
              }}
              className="flex items-end gap-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleImagePick}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 shrink-0 cursor-pointer"
                title="Tải ảnh đề bài toán"
                aria-label="Tải ảnh đề bài toán"
              >
                <ImagePlus className="w-5 h-5" />
              </button>

              <textarea
                rows={2}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage(inputText);
                  }
                }}
                placeholder="Nhập đề bài toán lớp 4, cách làm của em hoặc câu hỏi cần gợi ý..."
                className="flex-1 resize-none rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400"
              />

              <button
                type="submit"
                disabled={isLoading || (!inputText.trim() && !pendingImage)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#5B31AD] text-white text-sm font-semibold hover:bg-[#4A2593] disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Gửi</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
