export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || "Có lỗi xảy ra, vui lòng thử lại.");
  return data as T;
}

export const messageOf = (err: unknown) => (err instanceof Error ? err.message : "Có lỗi xảy ra.");
export const pct = (x: number | null | undefined) => (x === null || x === undefined ? "–" : `${Math.round(x * 100)}%`);

const TZ = "Asia/Ho_Chi_Minh";
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
export const fmtDateTime = (iso: string) =>
  `${new Date(iso).toLocaleTimeString("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })} ${fmtDate(iso)}`;

export function downloadCsv(name: string, rows: (string | number)[][]) {
  // Thêm ' trước ô bắt đầu bằng ký tự công thức để Excel không chạy nội dung học sinh nhập.
  const cell = (v: string | number) => {
    const s = typeof v === "string" && /^[=+\-@\t]/.test(v) ? `'${v}` : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const blob = new Blob([`\ufeff${rows.map((r) => r.map(cell).join(",")).join("\r\n")}`], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
