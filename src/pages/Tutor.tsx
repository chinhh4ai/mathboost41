import { BookmarkPlus, ImagePlus, Loader2, RotateCcw, Send, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import type { MathProblem } from "../../shared/types.ts";
import { CATEGORY } from "../data/content.ts";
import { api, messageOf } from "../lib/api.ts";

type Mode = "hint" | "check";
interface Msg { role: "user" | "assistant"; text: string; image?: string; error?: boolean; saved?: boolean }
const MODES: { id: Mode; label: string; desc: string }[] = [
  { id: "hint", label: "Gợi ý từng bước", desc: "Mỗi lần một bước nhỏ để em tự nghĩ." },
  { id: "check", label: "Gợi ý kiểm tra cách làm", desc: "Chỉ ra chỗ em làm tốt và chỗ cần xem lại." },
];
const STARTERS = [
  "Hãy giúp em xác định bài toán cho biết gì và hỏi gì.",
  "Hãy gợi ý cách tóm tắt bằng lời hoặc sơ đồ đoạn thẳng.",
  "Hãy đặt câu hỏi để em xác định đại lượng cần tìm trước.",
  "Hãy hướng dẫn em kiểm tra kết quả có hợp lí không.",
];

function Rich({ text }: { text: string }) {
  return (
    <div className="space-y-1.5">
      {text.split("\n").filter((l) => l.trim()).map((l, i) => {
        const bullet = /^\s*[-*•]\s+/.test(l);
        const parts = l.replace(/^\s*[-*•]\s+/, "").split(/(\*\*[^*]+\*\*)/g);
        return <p key={i} className={bullet ? "pl-4 -indent-3" : ""}>{bullet && "• "}{parts.map((s, j) => (s.startsWith("**") && s.endsWith("**") ? <b key={j}>{s.slice(2, -2)}</b> : <Fragment key={j}>{s}</Fragment>))}</p>;
      })}
    </div>
  );
}

export function TutorPage({ problem, clearProblem, onTurn, save }: { problem: MathProblem | null; clearProblem: () => void; onTurn: () => void; save: (x: { title: string; prompt: string; work: string }) => void }) {
  const [mode, setMode] = useState<Mode>("hint");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState<{ mimeType: string; data: string; url: string } | null>(null);
  const [imageError, setImageError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const sentFor = useRef("");

  useEffect(() => { feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: "smooth" }); }, [msgs, busy]);

  const send = async (raw: string) => {
    const t = raw.trim() || (image ? "Em gửi ảnh đề bài, cô gợi ý giúp em nhé." : "");
    if (!t || busy) return;
    const next: Msg[] = [...msgs, { role: "user", text: t, image: image?.url }];
    setMsgs(next);
    setText("");
    setBusy(true);
    const img = image;
    setImage(null);
    try {
      const { reply } = await api<{ reply: string }>("/chat", "POST", {
        mode, messages: next.filter((m) => !m.error).map(({ role, text }) => ({ role, text })),
        problemContext: problem ? `${problem.title} (${CATEGORY[problem.category].label}): ${problem.prompt}` : undefined,
        image: img ? { mimeType: img.mimeType, data: img.data } : undefined,
      });
      setMsgs([...next, { role: "assistant", text: reply }]);
      onTurn();
    } catch (e) {
      setMsgs([...next, { role: "assistant", text: messageOf(e), error: true }]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (problem && sentFor.current !== problem.id) {
      sentFor.current = problem.id;
      void send(`Cô gợi ý giúp em bài toán này nhé:\n${problem.prompt}`);
    }
  }, [problem]);

  const pick = (f?: File) => {
    setImageError("");
    if (!f) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(f.type) || f.size > 4 * 1024 * 1024) {
      setImageError("Em chọn ảnh PNG, JPG hoặc WEBP dưới 4 MB nhé.");
      return;
    }
    const r = new FileReader();
    r.onload = () => { const url = String(r.result); setImage({ mimeType: f.type, data: url.split(",")[1], url }); };
    r.readAsDataURL(f);
  };

  return (
    <div className="page grid items-start gap-6 lg:grid-cols-[1fr_2fr]">
      <aside className="space-y-4">
        <div className="flex items-center gap-4 rounded-2xl border border-grape-line bg-grape-soft p-5">
          <img src="/images/tutor.jpg" alt="" className="size-16 rounded-2xl object-cover" />
          <div><h1 className="text-xl font-extrabold">Trợ lý AI</h1><p className="text-sm text-slate-700">Gợi ý để em tự giải, không cho đáp án.</p></div>
        </div>
        <fieldset className="card space-y-2 p-5">
          <legend className="sr-only">Chế độ hỗ trợ</legend>
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)} className={`w-full rounded-xl border px-4 py-3 text-left ${mode === m.id ? "border-[#c9b6f4] bg-grape-soft" : "border-slate-200 hover:bg-slate-50"}`}>
              <b className="block text-base">{m.label}</b><span className="text-sm text-slate-600">{m.desc}</span>
            </button>
          ))}
        </fieldset>
        <p className="px-1 text-sm text-slate-600">Em không gửi họ tên, địa chỉ, số điện thoại hay ảnh của mình. AI có thể sai, em đối chiếu với bài đã học nhé.</p>
      </aside>
      <section className="card flex h-[640px] flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <h2 className="truncate text-base font-bold">{problem ? problem.title : "Trò chuyện giải toán"}</h2>
          <button type="button" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-slate-700 hover:underline" onClick={() => { setMsgs([]); clearProblem(); sentFor.current = ""; }}><RotateCcw className="size-4" /> Làm mới</button>
        </div>
        <div ref={feed} className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
          {!msgs.length && (
            <div className="space-y-3">
              <p className="text-base">Chào em! Em gõ đề bài toán, hoặc chọn một câu hỏi:</p>
              {STARTERS.map((s) => <button key={s} type="button" onClick={() => setText(s + "\nĐề bài: ")} className="block w-full rounded-lg border border-slate-200 px-4 py-3 text-left text-base hover:bg-grape-soft">{s}</button>)}
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
              <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-base ${m.role === "user" ? "bg-grape text-white" : m.error ? "border border-rose-200 bg-rose-50 text-rose-900" : "border border-slate-200 bg-slate-50"}`}>
                {m.image && <img src={m.image} alt="Ảnh đề bài" className="mb-2 max-h-48 rounded-lg" />}
                {m.role === "user" ? <p className="whitespace-pre-wrap">{m.text}</p> : <Rich text={m.text} />}
                {m.role === "assistant" && !m.error && (
                  <button type="button" disabled={m.saved} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
                    onClick={() => { save({ title: problem?.title ?? "Gợi ý của Trợ lý AI", prompt: problem?.prompt ?? msgs[i - 1]?.text ?? "", work: m.text }); setMsgs(msgs.map((x, j) => (j === i ? { ...x, saved: true } : x))); }}>
                    <BookmarkPlus className="size-4" /> {m.saved ? "Đã lưu" : "Lưu gợi ý"}
                  </button>
                )}
              </div>
            </div>
          ))}
          {busy && <p className="inline-flex items-center gap-2 text-base text-grape"><Loader2 className="size-4 animate-spin" /> Trợ lý đang nghĩ gợi ý…</p>}
        </div>
        <form className="space-y-2 border-t border-slate-200 p-4" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
          {imageError && <p role="alert" className="text-sm text-rose-800">{imageError}</p>}
          {image && <div className="flex items-center gap-3"><img src={image.url} alt="Ảnh sắp gửi" className="size-12 rounded object-cover" /><button type="button" aria-label="Bỏ ảnh" onClick={() => setImage(null)}><X className="size-5" /></button></div>}
          <div className="flex items-end gap-2">
            <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" className="btn-plain px-3!" aria-label="Gửi ảnh đề bài" onClick={() => file.current?.click()}><ImagePlus className="size-5" /></button>
            <textarea rows={2} aria-label="Câu hỏi của em" className="field flex-1 resize-none text-base" value={text} onChange={(e) => setText(e.target.value)} placeholder="Đề bài hoặc cách làm của em…"
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text); } }} />
            <button className="btn bg-grape text-white hover:bg-grape-dark" disabled={busy || (!text.trim() && !image)} aria-label="Gửi"><Send className="size-5" /></button>
          </div>
        </form>
      </section>
    </div>
  );
}
