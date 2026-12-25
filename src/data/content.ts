import type { Difficulty, MathProblem, ProblemCategory, SolutionItem } from "../../shared/types.ts";
import lessonsJson from "./lessons.json";
import problemsJson from "./problems.json";

export interface Lesson {
  id: ProblemCategory;
  title: string;
  shortTitle: string;
  curriculumRef: string;
  summary: string;
  whenToRecognize: string[];
  formulaSteps: string[];
  exampleProblem: string;
  exampleSolutionItems: SolutionItem[];
  exampleAnswerLines: { label?: string; value: string }[];
  exampleCheckNote: string;
  commonMistake: string;
}

export const LESSONS = lessonsJson as unknown as Lesson[];
export const PROBLEMS = problemsJson as MathProblem[];

export const CATEGORY: Record<ProblemCategory, { label: string; card: string; ink: string }> = {
  "ba-buoc-tinh": { label: "Ba bước tính", card: "bg-grape-soft border-grape-line", ink: "text-grape" },
  "tong-hieu": { label: "Tổng – Hiệu", card: "bg-brand-soft border-brand-line", ink: "text-brand" },
  "trung-binh-cong": { label: "Trung bình cộng", card: "bg-amber-soft border-amber-line", ink: "text-amber-ink" },
};
export const CATEGORY_IDS = Object.keys(CATEGORY) as ProblemCategory[];
export const DIFFICULTY: Record<Difficulty, string> = { easy: "Cơ bản", medium: "Vận dụng", advanced: "Nâng cao" };

export const FOUR_STEPS = [
  { title: "Đọc kĩ và tóm tắt đề", detail: "Gạch chân dữ kiện, câu hỏi; vẽ sơ đồ đoạn thẳng.", ask: "Bài toán cho biết gì và hỏi gì?" },
  { title: "Phân tích và lập kế hoạch", detail: "Nhận diện dạng toán, đối chiếu sơ đồ để chọn phép tính.", ask: "Nên dùng dạng toán và cách giải nào?" },
  { title: "Trình bày bài giải", detail: "Viết câu lời giải, phép tính kèm đơn vị.", ask: "Mỗi bước tính giúp tìm đại lượng nào?" },
  { title: "Kiểm tra lại và ghi đáp số", detail: "Thử lại kết quả với đề bài.", ask: "Kết quả đã hợp lí với đề bài chưa?" },
];
