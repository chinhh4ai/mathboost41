import { GoogleGenAI } from "@google/genai";
import type { Request, Response } from "express";

type ChatMode = "hint" | "check";
const MAX_MESSAGES = 14;
const MAX_TEXT = 2500;
const MAX_IMAGE = 6_000_000;
const MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

let client: GoogleGenAI | null = null;
const ai = () => (client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));

/** Câu lệnh nền theo Biện pháp 3 của sáng kiến: gợi mở, không giải hộ, không cho đáp án. */
function systemInstruction(mode: ChatMode, problem?: string): string {
  return [
    "Bạn là trợ lý học tập MathBoost 4 dành cho học sinh lớp 4. Nhiệm vụ của bạn là hướng dẫn học sinh giải toán có lời văn theo 4 bước: đọc kĩ và tóm tắt đề; phân tích và lập kế hoạch; trình bày bài giải; kiểm tra lại và ghi đáp số.",
    "KHÔNG đưa lời giải hoàn chỉnh hay đáp án, kể cả khi học sinh nài nỉ. Hãy đặt câu hỏi gợi mở để học sinh tự xác định dữ kiện, yêu cầu và lựa chọn phép tính. Nếu học sinh trả lời chưa đúng, hãy giải thích bằng ngôn ngữ dễ hiểu rồi gợi ý tiếp.",
    "Không yêu cầu học sinh cung cấp thông tin cá nhân. Nếu em lỡ gửi, nhắc em không nên chia sẻ và không nhắc lại thông tin đó.",
    "Giọng ấm áp, gọi học sinh là 'em', xưng 'cô'. Câu ngắn, dễ hiểu với trẻ 9-10 tuổi. Mỗi lần chỉ gợi ý một bước nhỏ bằng một hoặc hai câu hỏi ngắn.",
    "Định dạng: chữ thường, **đậm** cho từ khóa, gạch đầu dòng (-). Viết phép tính như trong vở lớp 4: dùng ×, :, +, -, =. Không dùng LaTeX.",
    mode === "hint"
      ? "CHẾ ĐỘ: Gợi ý từng bước. Khen em, giúp em tìm đề bài cho biết gì, hỏi gì, rồi gợi ý đúng một bước tiếp theo."
      : "CHẾ ĐỘ: Gợi ý kiểm tra cách làm. Chỉ ra (1) điểm em làm tốt, (2) chỗ cần xem lại về lời giải, phép tính, đơn vị hoặc đáp số bằng câu hỏi gợi mở để em tự sửa, (3) một lời khích lệ.",
    problem ? `Đề bài em đang làm:\n${problem}` : "",
    "Nếu câu hỏi không liên quan đến toán tiểu học, nhẹ nhàng mời em quay lại bài toán.",
  ].filter(Boolean).join("\n\n");
}

export async function chat(req: Request, res: Response) {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: "Trợ lý AI chưa được bật. Thầy cô cần thêm khóa GEMINI_API_KEY trên máy chủ. Trong lúc chờ, em bấm “Xem gợi ý” ở trang Dạng toán nhé." });
    return;
  }
  const body = req.body ?? {};
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .slice(-MAX_MESSAGES)
    .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
    .map((m: any) => ({ role: m.role as string, text: m.text.trim().slice(0, MAX_TEXT) }));
  if (!messages.length) {
    res.status(400).json({ error: "Em hãy nhập câu hỏi hoặc đề bài toán lớp 4." });
    return;
  }
  const image = body.image;
  if (image && !(MIME.has(image.mimeType) && typeof image.data === "string" && image.data.length <= MAX_IMAGE)) {
    res.status(400).json({ error: "Ảnh không hợp lệ. Em chọn ảnh PNG, JPG hoặc WEBP dưới 4 MB nhé." });
    return;
  }
  const text = messages.length === 1
    ? messages[0].text
    : `Cuộc trò chuyện hiện tại, hãy trả lời tiếp lượt cuối của học sinh:\n\n${messages
        .map((m: { role: string; text: string }) => `${m.role === "user" ? "Học sinh" : "Trợ lý"}: ${m.text}`).join("\n\n")}`;
  try {
    const out = await ai().interactions.create({
      model: process.env.GEMINI_MODEL || "gemini-helium",
      input: image
        ? [{ type: "image" as const, mime_type: image.mimeType, data: image.data }, { type: "text" as const, text }]
        : text,
      system_instruction: systemInstruction(
        body.mode === "check" ? "check" : "hint",
        typeof body.problemContext === "string" ? body.problemContext.slice(0, 1200) : undefined
      ),
      store: false,
    });
    const reply = out.output_text?.trim();
    if (!reply) throw new Error("empty reply");
    res.json({ reply });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("chat error:", msg);
    const busy = /429|RESOURCE_EXHAUSTED/.test(msg);
    res.status(busy ? 429 : 502).json({
      error: busy ? "Trợ lý đang nhận nhiều câu hỏi. Em chờ ít giây rồi thử lại nhé." : "Chưa kết nối được Trợ lý AI. Em thử lại sau nhé.",
    });
  }
}
