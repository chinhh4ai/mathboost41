import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolvePort(): number {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--port" && argv[i + 1]) {
      const n = Number(argv[i + 1]);
      if (Number.isFinite(n) && n > 0) return n;
    } else if (arg.startsWith("--port=")) {
      const n = Number(arg.split("=")[1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  if (
    Number.isFinite(envPort) &&
    envPort > 0 &&
    !(process.env.NODE_ENV !== "production" && envPort === nginxPort)
  ) {
    return envPort;
  }
  const defaultPort = Number(process.env.DEFAULT_APP_PORT);
  if (Number.isFinite(defaultPort) && defaultPort > 0) return defaultPort;
  return 3000;
}

const PORT = resolvePort();

let cachedAi: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return cachedAi;
}

type ChatMode = "hint" | "check" | "full";

interface IncomingMessage {
  role: "user" | "assistant";
  text: string;
}

interface IncomingImage {
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  data: string;
}

interface ChatRequestBody {
  messages?: unknown;
  mode?: unknown;
  problemContext?: unknown;
  image?: unknown;
}

const ALLOWED_MODES = new Set<ChatMode>(["hint", "check", "full"]);
const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_MESSAGES = 14;
const MAX_TEXT_LENGTH = 2500;
const MAX_IMAGE_BASE64_LENGTH = 6_000_000; // ~4.5 MB raw image

function buildSystemInstruction(mode: ChatMode, problemContext?: string): string {
  const base = [
    "Bạn là Trợ lý Toán học AI của website MathBoost 4, đồng hành thân thiện với học sinh lớp 4 tại Việt Nam (theo Chương trình Giáo dục phổ thông 2018).",
    "Mục tiêu sư phạm quan trọng nhất: phát triển năng lực giải quyết vấn đề toán học theo quy trình 4 bước (1. Đọc kỹ & Tóm tắt đề bài; 2. Phân tích dạng toán & Lập kế hoạch/sơ đồ đoạn thẳng; 3. Trình bày bài giải có lời văn, phép tính, đơn vị; 4. Kiểm tra lại & Đáp số).",
    "Giọng điệu: ấm áp, khích lệ, gần gũi như thầy/cô giáo tiểu học; gọi học sinh là 'em', xưng 'cô' hoặc 'MathBoost'. Dùng câu ngắn gọn, dễ hiểu với trẻ 9–10 tuổi, chia ý rõ ràng bằng gạch đầu dòng ngắn. Tránh dùng từ ngữ học thuật khó hiểu hoặc thuật ngữ công nghệ.",
    "Quy tắc định dạng: chỉ dùng chữ thường, dấu đậm **...** khi nhấn mạnh từ khóa, dấu gạch đầu dòng (-) và biểu thức toán rõ ràng dễ đọc (ví dụ: 24 + 16 = 40). Không dùng ký hiệu LaTeX phức tạp như \\frac hay \\times; hãy dùng ×, ÷, +, -, =.",
  ];

  if (mode === "hint") {
    base.push(
      "CHẾ ĐỘ HIỆN TẠI: Gợi ý từng bước (Socratic).",
      "TUYỆT ĐỐI KHÔNG đưa ngay đáp án cuối cùng ở lượt trả lời đầu tiên khi học sinh mới gửi đề bài.",
      "Thay vào đó, hãy: (1) Khen ngợi em đã gửi bài; (2) Giúp em xác định đề bài cho biết gì, hỏi gì và nhận diện dạng toán (Tổng – Hiệu, Tổng – Tỉ, Hiệu – Tỉ, Trung bình cộng, Rút về đơn vị, Hình học có lời văn...); (3) Đưa ra 1 gợi ý nhỏ hoặc 1 câu hỏi dẫn dắt để em tự nghĩ bước tiếp theo.",
      "Nếu học sinh đã trả lời đúng bước trước đó, hãy khen ngợi và dẫn sang bước tiếp theo. Nếu học sinh bị nhầm, hãy nhẹ nhàng chỉ ra chỗ cần xem lại và gợi ý cách sửa.",
      "Chỉ khi học sinh đã hoàn thành đúng hoặc nói rõ là đã nghĩ hết cách / muốn xem đáp án đầy đủ thì mới trình bày trọn vẹn bài giải."
    );
  } else if (mode === "check") {
    base.push(
      "CHẾ ĐỘ HIỆN TẠI: Kiểm tra bài làm của học sinh.",
      "Hãy đọc kỹ lời giải, phép tính, đơn vị và đáp số học sinh đã làm.",
      "Phản hồi gồm 3 phần ngắn: (1) Điểm em làm tốt; (2) Chỗ cần kiểm tra/sửa lại (nếu có sai sót về phép tính, lời giải hoặc đơn vị — nếu sai, gợi ý để em tự sửa trước thay vì chỉ sửa hộ); (3) Nhận xét và khích lệ em hoàn thiện bài giải."
    );
  } else {
    base.push(
      "CHẾ ĐỘ HIỆN TẠI: Giải thích chi tiết 4 bước.",
      "Hãy hướng dẫn rõ ràng theo đúng 4 bước: Bước 1 (Tóm tắt), Bước 2 (Cách nghĩ & Dạng toán, mô tả sơ đồ đoạn thẳng ngắn gọn nếu có), Bước 3 (Bài giải mẫu gồm lời giải, phép tính, đơn vị và Đáp số), Bước 4 (Cách thử lại kết quả để chắc chắn đúng). Sau đó đặt 1 câu hỏi nhỏ để em tự kiểm tra mức độ hiểu bài."
    );
  }

  if (problemContext) {
    base.push(`Đề bài học sinh đang luyện tập từ MathBoost 4:\n${problemContext}`);
  }

  base.push(
    "Nếu câu hỏi không liên quan đến toán tiểu học hoặc học tập, hãy nhẹ nhàng mời em quay lại giải bài toán có lời văn lớp 4 cùng MathBoost 4."
  );

  return base.join("\n\n");
}

function validateMessages(raw: unknown): IncomingMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const trimmed = raw.slice(-MAX_MESSAGES);
  const result: IncomingMessage[] = [];
  for (const item of trimmed) {
    if (!item || typeof item !== "object") return null;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role !== "user" && role !== "assistant") || typeof text !== "string") {
      return null;
    }
    const cleanText = text.trim().slice(0, MAX_TEXT_LENGTH);
    if (!cleanText && result.length < trimmed.length - 1) continue;
    result.push({ role, text: cleanText });
  }
  return result.length > 0 ? result : null;
}

function validateImage(raw: unknown): IncomingImage | null {
  if (!raw || typeof raw !== "object") return null;
  const mimeType = (raw as { mimeType?: unknown }).mimeType;
  const data = (raw as { data?: unknown }).data;
  if (
    typeof mimeType !== "string" ||
    !ALLOWED_MIME_TYPES.has(mimeType) ||
    typeof data !== "string" ||
    data.length === 0 ||
    data.length > MAX_IMAGE_BASE64_LENGTH
  ) {
    return null;
  }
  return {
    mimeType: mimeType as IncomingImage["mimeType"],
    data,
  };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

  app.post("/api/chat", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Trợ lý Toán học AI chưa được cấu hình khóa API trên máy chủ.",
        });
        return;
      }

      const body = (req.body ?? {}) as ChatRequestBody;
      const messages = validateMessages(body.messages);
      if (!messages) {
        res.status(400).json({
          error: "Vui lòng nhập nội dung câu hỏi hoặc đề bài toán lớp 4.",
        });
        return;
      }

      const mode: ChatMode =
        typeof body.mode === "string" && ALLOWED_MODES.has(body.mode as ChatMode)
          ? (body.mode as ChatMode)
          : "hint";

      const problemContext =
        typeof body.problemContext === "string"
          ? body.problemContext.trim().slice(0, 1200)
          : undefined;

      const image = body.image ? validateImage(body.image) : null;
      if (body.image && !image) {
        res.status(400).json({
          error: "Ảnh tải lên không hợp lệ. Vui lòng chọn ảnh PNG, JPG hoặc WEBP dưới 4MB.",
        });
        return;
      }

      const systemInstruction = buildSystemInstruction(mode, problemContext);

      const conversationTranscript = messages
        .map((m) => `${m.role === "user" ? "Học sinh" : "MathBoost AI"}: ${m.text || "[Đã gửi ảnh đề bài]"}`)
        .join("\n\n");

      const promptText =
        messages.length === 1 && messages[0].role === "user"
          ? messages[0].text || "Hãy xem ảnh đề bài toán lớp 4 này và hướng dẫn em giải theo chế độ hiện tại."
          : `Dưới đây là cuộc trò chuyện hiện tại giữa học sinh lớp 4 và MathBoost AI. Hãy trả lời tiếp lượt cuối của học sinh:\n\n${conversationTranscript}`;

      const inputPayload = image
        ? [
            {
              type: "image" as const,
              mime_type: image.mimeType,
              data: image.data,
            },
            {
              type: "text" as const,
              text: promptText,
            },
          ]
        : promptText;

      const interaction = await getAiClient().interactions.create({
        model: "gemini-helium",
        input: inputPayload,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: "Trợ lý chưa tạo được phản hồi. Em hãy thử gửi lại câu hỏi nhé.",
        });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      console.error("MathBoost /api/chat error:", errorMessage);
      const status =
        errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED")
          ? 429
          : 500;
      res.status(status).json({
        error:
          status === 429
            ? "Trợ lý đang nhận nhiều câu hỏi cùng lúc. Em vui lòng chờ ít giây rồi thử lại nhé."
            : "Không thể kết nối tới Trợ lý Toán học AI lúc này. Em hãy thử lại sau nhé.",
      });
    }
  });

  app.post("/api/grade", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Hệ thống chấm bài AI chưa được cấu hình khóa API trên máy chủ.",
        });
        return;
      }

      const body = (req.body ?? {}) as {
        assignmentTitle?: unknown;
        questions?: unknown;
        studentName?: unknown;
        groupName?: unknown;
        answers?: unknown;
        studentNote?: unknown;
      };

      const assignmentTitle =
        typeof body.assignmentTitle === "string"
          ? body.assignmentTitle.trim().slice(0, 140)
          : "Phiếu bài tập Toán lớp 4";
      const studentName =
        typeof body.studentName === "string"
          ? body.studentName.trim().slice(0, 80)
          : "Học sinh";
      const groupName =
        typeof body.groupName === "string"
          ? body.groupName.trim().slice(0, 40)
          : "";
      const studentNote =
        typeof body.studentNote === "string"
          ? body.studentNote.trim().slice(0, 1000)
          : "";

      if (
        !Array.isArray(body.questions) ||
        body.questions.length === 0 ||
        body.questions.length > 15 ||
        !Array.isArray(body.answers)
      ) {
        res.status(400).json({
          error: "Dữ liệu phiếu bài tập hoặc bài làm không hợp lệ.",
        });
        return;
      }

      const questions = body.questions.slice(0, 15).map((q, idx) => {
        const obj = (q ?? {}) as Record<string, unknown>;
        return {
          id: typeof obj.id === "string" ? obj.id.slice(0, 64) : `q-${idx}`,
          prompt: typeof obj.prompt === "string" ? obj.prompt.slice(0, 600) : "",
          answerNumber: Number(obj.answerNumber ?? 0),
          answerUnit: typeof obj.answerUnit === "string" ? obj.answerUnit.slice(0, 30) : "",
        };
      });

      const answersMap = new Map<string, { studentValue: string; correct: boolean; usedHint: boolean }>();
      for (const a of body.answers) {
        const obj = (a ?? {}) as Record<string, unknown>;
        if (typeof obj.questionId === "string") {
          answersMap.set(obj.questionId, {
            studentValue: typeof obj.studentValue === "string" ? obj.studentValue.slice(0, 80) : "",
            correct: Boolean(obj.correct),
            usedHint: Boolean(obj.usedHint),
          });
        }
      }

      const gradingLines = questions
        .map((q, idx) => {
          const ans = answersMap.get(q.id);
          return [
            `Câu ${idx + 1} (id: ${q.id}):`,
            `  Đề bài: ${q.prompt}`,
            `  Đáp số chuẩn: ${q.answerNumber} ${q.answerUnit}`,
            `  Học sinh nhập: ${ans?.studentValue || "(Bỏ trống)"}`,
            `  Chấm tự động đáp số: ${ans?.correct ? "ĐÚNG" : "CHƯA ĐÚNG"}${ans?.usedHint ? " (có xem gợi ý)" : ""}`,
          ].join("\n");
        })
        .join("\n\n");

      const prompt = [
        `Hãy chấm và nhận xét bài làm toán có lời văn lớp 4 sau đây cho giáo viên review:`,
        `Phiếu: ${assignmentTitle}`,
        `Học sinh: ${studentName} (${groupName})`,
        ``,
        gradingLines,
        ``,
        `Lời giải / ghi chú chung học sinh gửi kèm:`,
        studentNote || "(Học sinh không ghi lời giải thêm)",
      ].join("\n");

      const systemInstruction = [
        "Bạn là trợ lý chấm bài Toán lớp 4 (theo Thông tư 27/2020/TT-BGDĐT và CTGDPT 2018).",
        "Hãy đánh giá chính xác, công bằng, ấm áp và khích lệ để giáo viên review trước khi lưu vào hồ sơ năng lực học sinh.",
        "Quy tắc chấm:",
        "- Nếu học sinh trả lời đúng đáp số chuẩn thì tính điểm câu đó (1 điểm). Nếu sai đáp số nhưng lời giải trong phần ghi chú thể hiện hướng giải đúng một phần, vẫn nêu rõ điểm làm tốt và gợi ý giáo viên cân nhắc điểm nếu cần.",
        "- Mức đạt năng lực phải là MỘT trong ba giá trị chính xác: 'Hoàn thành tốt' (>= 80% điểm), 'Hoàn thành' (50%–79%), 'Cần cố gắng' (< 50%).",
        "- Nhận xét tổng quát (aiFeedback): ngắn gọn 2–4 câu tiếng Việt tự nhiên, gồm điểm mạnh, lỗi cần lưu ý về quy trình giải toán 4 bước (tóm tắt, chọn phép tính, đơn vị, đáp số) và lời khuyên cụ thể.",
        "- Nhận xét từng câu (aiQuestionComments): mỗi câu 1 câu ngắn gọn, súc tích.",
      ].join("\n");

      const interaction = await getAiClient().interactions.create({
        model: "gemini-helium",
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              aiSuggestedScore: { type: "number" },
              aiCompetencyLevel: {
                type: "string",
                enum: ["Hoàn thành tốt", "Hoàn thành", "Cần cố gắng"],
              },
              aiFeedback: { type: "string" },
              aiQuestionComments: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    questionId: { type: "string" },
                    isCorrect: { type: "boolean" },
                    comment: { type: "string" },
                  },
                  required: ["questionId", "isCorrect", "comment"],
                },
              },
            },
            required: [
              "aiSuggestedScore",
              "aiCompetencyLevel",
              "aiFeedback",
              "aiQuestionComments",
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "AI chưa trả về kết quả chấm bài." });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        aiSuggestedScore?: unknown;
        aiCompetencyLevel?: unknown;
        aiFeedback?: unknown;
        aiQuestionComments?: unknown;
      };

      const maxQ = questions.length;
      const numericScore = Number(parsed.aiSuggestedScore);
      const safeScore = Number.isFinite(numericScore)
        ? Math.max(0, Math.min(maxQ, Math.round(numericScore * 2) / 2))
        : questions.filter((q) => answersMap.get(q.id)?.correct).length;

      const allowedLevels = new Set(["Hoàn thành tốt", "Hoàn thành", "Cần cố gắng"]);
      const safeLevel =
        typeof parsed.aiCompetencyLevel === "string" &&
        allowedLevels.has(parsed.aiCompetencyLevel)
          ? parsed.aiCompetencyLevel
          : safeScore / maxQ >= 0.8
          ? "Hoàn thành tốt"
          : safeScore / maxQ >= 0.5
          ? "Hoàn thành"
          : "Cần cố gắng";

      const safeFeedback =
        typeof parsed.aiFeedback === "string"
          ? parsed.aiFeedback.trim().slice(0, 1450)
          : "Đã hoàn thành bài làm.";

      const safeComments = Array.isArray(parsed.aiQuestionComments)
        ? parsed.aiQuestionComments.slice(0, 15).map((item, idx) => {
            const c = (item ?? {}) as Record<string, unknown>;
            const fallbackQ = questions[idx];
            return {
              questionId:
                typeof c.questionId === "string"
                  ? c.questionId.slice(0, 64)
                  : fallbackQ?.id ?? `q-${idx}`,
              isCorrect: Boolean(c.isCorrect),
              comment:
                typeof c.comment === "string"
                  ? c.comment.trim().slice(0, 260)
                  : "",
            };
          })
        : [];

      res.json({
        aiSuggestedScore: safeScore,
        aiCompetencyLevel: safeLevel,
        aiFeedback: safeFeedback,
        aiQuestionComments: safeComments,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      console.error("MathBoost /api/grade error:", msg);
      res.status(500).json({
        error: "Không thể chấm bài bằng AI lúc này. Giáo viên vui lòng thử lại sau.",
      });
    }
  });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const viteReady = import("vite").then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          hmr: process.env.DISABLE_HMR !== "true",
          watch: process.env.DISABLE_HMR === "true" ? null : {},
        },
        appType: "spa",
      })
    );

    app.use(async (req, res, next) => {
      try {
        const vite = await viteReady;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MathBoost 4 server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error("Failed to start MathBoost 4 server:", err);
  process.exit(1);
});
