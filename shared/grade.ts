import type { AnswerSlot, CompetencyLevel } from "./types.ts";

/** Chỉ giữ chữ số: "45 000" và "45.000" đều là 45000. */
export function onlyDigits(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 12);
}

/** Hiển thị số theo cách viết trong vở lớp 4: cách nhau bằng khoảng trắng. */
export function formatNumber(value: number | string): string {
  const digits = typeof value === "number" ? String(value) : onlyDigits(value);
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/** Đúng/sai của từng ô. */
export function checkSlots(slots: AnswerSlot[], values: string[]): boolean[] {
  return slots.map((slot, i) => {
    const digits = onlyDigits(values[i] ?? "");
    return digits !== "" && Number(digits) === slot.value;
  });
}

/** Câu 2 đáp số chỉ đúng khi cả hai ô đều đúng. */
export function isCorrect(slots: AnswerSlot[], values: string[]): boolean {
  return slots.length > 0 && checkSlots(slots, values).every(Boolean);
}

/** Mức đánh giá: từ 80% là Hoàn thành tốt, từ 50% là Hoàn thành. */
export function levelOf(ratio: number): CompetencyLevel {
  if (ratio >= 0.8) return "Hoàn thành tốt";
  if (ratio >= 0.5) return "Hoàn thành";
  return "Cần cố gắng";
}

export function answerText(slots: AnswerSlot[]): string {
  return slots
    .map((s) => `${slots.length > 1 ? `${s.label}: ` : ""}${formatNumber(s.value)}${s.unit ? ` ${s.unit}` : ""}`)
    .join("; ");
}
