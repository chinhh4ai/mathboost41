import { LessonTopic, MathProblem, ProblemCategory } from "../types";

export const CATEGORY_META: Record<
  ProblemCategory,
  { label: string; shortLabel: string; bg: string; border: string; ink: string }
> = {
  "tong-hieu": {
    label: "Tổng – Hiệu",
    shortLabel: "Tổng – Hiệu",
    bg: "bg-[#EEF6FF]",
    border: "border-[#CFE3FA]",
    ink: "text-[#175C8E]",
  },
  "tong-ti": {
    label: "Tổng – Tỉ số",
    shortLabel: "Tổng – Tỉ",
    bg: "bg-[#EDF9F1]",
    border: "border-[#CBEBD6]",
    ink: "text-[#176A41]",
  },
  "hieu-ti": {
    label: "Hiệu – Tỉ số",
    shortLabel: "Hiệu – Tỉ",
    bg: "bg-[#F4F0FF]",
    border: "border-[#DFD4FA]",
    ink: "text-[#5B31AD]",
  },
  "trung-binh-cong": {
    label: "Trung bình cộng",
    shortLabel: "Trung bình cộng",
    bg: "bg-[#FFF7E8]",
    border: "border-[#F3DEC0]",
    ink: "text-[#9A5509]",
  },
  "rut-ve-don-vi": {
    label: "Rút về đơn vị",
    shortLabel: "Rút về đơn vị",
    bg: "bg-[#FFF1F1]",
    border: "border-[#F7D4D6]",
    ink: "text-[#A03038]",
  },
  "hinh-hoc": {
    label: "Hình học có lời văn",
    shortLabel: "Hình học",
    bg: "bg-[#ECFAFA]",
    border: "border-[#C4EBEB]",
    ink: "text-[#0F6760]",
  },
};

export const DIFFICULTY_META = {
  easy: { label: "Cơ bản", dotColor: "bg-emerald-600", textColor: "text-emerald-800" },
  medium: { label: "Vận dụng", dotColor: "bg-amber-600", textColor: "text-amber-800" },
  advanced: { label: "Nâng cao", dotColor: "bg-rose-600", textColor: "text-rose-800" },
} as const;

export const POLYA_STEPS = [
  {
    step: "01",
    title: "Đọc kỹ và tóm tắt đề",
    detail: "Gạch chân dữ kiện đã cho, câu hỏi cần tìm và đơn vị đo.",
    question: "Bài toán cho biết gì và hỏi gì?",
  },
  {
    step: "02",
    title: "Phân tích và lập kế hoạch",
    detail: "Nhận diện dạng toán, vẽ sơ đồ đoạn thẳng nếu cần và chọn phép tính.",
    question: "Nên dùng dạng toán và cách giải nào?",
  },
  {
    step: "03",
    title: "Trình bày bài giải",
    detail: "Viết câu lời giải rõ ràng, thực hiện phép tính cẩn thận và kèm đơn vị.",
    question: "Mỗi bước tính giúp tìm đại lượng nào?",
  },
  {
    step: "04",
    title: "Kiểm tra lại và đáp số",
    detail: "Thử thay kết quả ngược lại vào đề bài để chắc chắn đúng trước khi kết luận.",
    question: "Kết quả đã hợp lý với đề bài chưa?",
  },
];

export const LESSON_TOPICS: LessonTopic[] = [
  {
    id: "tong-hieu",
    title: "Tìm hai số khi biết Tổng và Hiệu",
    shortTitle: "Tổng – Hiệu",
    summary:
      "Dạng toán quen thuộc lớp 4 giúp em tìm hai đại lượng khi biết tổng của chúng và biết đại lượng này hơn đại lượng kia bao nhiêu.",
    whenToRecognize: [
      "Đề bài cho tổng hai số (cả hai, tất cả, cộng lại bằng...).",
      "Đề bài cho hiệu hai số (nhiều hơn, ít hơn, hơn kém nhau...).",
      "Chú ý bài toán ẩn tổng (nửa chu vi hình chữ nhật = dài + rộng).",
    ],
    formulaSteps: [
      "Số bé = (Tổng − Hiệu) ÷ 2",
      "Số lớn = (Tổng + Hiệu) ÷ 2",
      "Hoặc tìm một số trước rồi lấy Tổng trừ số đó để ra số còn lại.",
    ],
    exampleTitle: "Ví dụ minh họa: Hai lớp trồng cây",
    exampleProblem:
      "Hai lớp 4A và 4B trồng được tất cả 64 cây. Lớp 4A trồng nhiều hơn lớp 4B là 8 cây. Hỏi lớp 4A trồng được bao nhiêu cây?",
    exampleSolution: [
      "Tổng số cây = 64 cây; Hiệu số cây = 8 cây (lớp 4A là số lớn).",
      "Số cây lớp 4A trồng được là: (64 + 8) ÷ 2 = 36 (cây).",
      "Thử lại: Lớp 4B là 64 − 36 = 28 cây; 36 − 28 = 8 cây (đúng).",
      "Đáp số: 36 cây.",
    ],
    commonMistake:
      "Hay quên chia 2 sau khi lấy Tổng + Hiệu hoặc nhầm giữa số lớn và số bé.",
  },
  {
    id: "tong-ti",
    title: "Tìm hai số khi biết Tổng và Tỉ số",
    shortTitle: "Tổng – Tỉ",
    summary:
      "Dùng sơ đồ đoạn thẳng chia thành các phần bằng nhau để tìm hai số khi biết tổng và số lần gấp nhau giữa chúng.",
    whenToRecognize: [
      "Có tổng hai số (cả hai bao, tất cả quyển vở...).",
      "Có tỉ số như: gấp đôi, gấp 3 lần, bằng 2/3, tỉ số là 3 : 5.",
    ],
    formulaSteps: [
      "Bước 1: Vẽ sơ đồ đoạn thẳng theo tỉ số.",
      "Bước 2: Tìm tổng số phần bằng nhau.",
      "Bước 3: Giá trị 1 phần = Tổng ÷ Tổng số phần bằng nhau.",
      "Bước 4: Tìm từng số bằng cách nhân giá trị 1 phần với số phần.",
    ],
    exampleTitle: "Ví dụ minh họa: Quyển vở của An và Bình",
    exampleProblem:
      "An và Bình có tất cả 45 quyển vở. Số vở của Bình gấp đôi số vở của An. Hỏi An có bao nhiêu quyển vở?",
    exampleSolution: [
      "Tỉ số giữa số vở của An và Bình là 1 : 2.",
      "Tổng số phần bằng nhau là: 1 + 2 = 3 (phần).",
      "Số vở của An là: 45 ÷ 3 × 1 = 15 (quyển).",
      "Đáp số: 15 quyển vở.",
    ],
    commonMistake:
      "Quên cộng tổng số phần bằng nhau mà lấy luôn tổng chia cho tử số hoặc mẫu số.",
  },
  {
    id: "hieu-ti",
    title: "Tìm hai số khi biết Hiệu và Tỉ số",
    shortTitle: "Hiệu – Tỉ",
    summary:
      "So sánh phần hơn kém trên sơ đồ đoạn thẳng để tìm giá trị 1 phần, từ đó suy ra từng đại lượng.",
    whenToRecognize: [
      "Đề bài cho hiệu (hơn/kém nhau bao nhiêu đơn vị).",
      "Đề bài cho tỉ số (gấp mấy lần hoặc phân số).",
      "Trong bài toán tuổi: hiệu số tuổi của hai người không bao giờ thay đổi theo thời gian.",
    ],
    formulaSteps: [
      "Bước 1: Vẽ sơ đồ đoạn thẳng theo tỉ số.",
      "Bước 2: Tìm hiệu số phần bằng nhau.",
      "Bước 3: Giá trị 1 phần = Hiệu ÷ Hiệu số phần bằng nhau.",
      "Bước 4: Nhân giá trị 1 phần với số phần của mỗi số.",
    ],
    exampleTitle: "Ví dụ minh họa: Tuổi mẹ và con",
    exampleProblem:
      "Hiện nay mẹ hơn con 28 tuổi và tuổi mẹ gấp 5 lần tuổi con. Hỏi con hiện nay bao nhiêu tuổi?",
    exampleSolution: [
      "Coi tuổi con là 1 phần thì tuổi mẹ là 5 phần.",
      "Hiệu số phần bằng nhau là: 5 − 1 = 4 (phần).",
      "Tuổi con hiện nay là: 28 ÷ 4 × 1 = 7 (tuổi).",
      "Đáp số: 7 tuổi.",
    ],
    commonMistake:
      "Nhầm sang dạng Tổng – Tỉ nên cộng số phần thay vì trừ số phần.",
  },
  {
    id: "trung-binh-cong",
    title: "Tìm số trung bình cộng",
    shortTitle: "Trung bình cộng",
    summary:
      "San đều các số lượng để biết nếu chia đều thì mỗi nhóm, mỗi ngày hoặc mỗi bạn sẽ có bao nhiêu.",
    whenToRecognize: [
      "Xuất hiện cụm từ: trung bình mỗi ngày, trung bình cộng, bình quân...",
      "Hoặc cho trung bình cộng rồi yêu cầu tìm tổng hay tìm một số chưa biết.",
    ],
    formulaSteps: [
      "Số trung bình cộng = (Tổng các số hạng) ÷ (Số các số hạng).",
      "Bài toán ngược: Tổng các số = Trung bình cộng × Số các số hạng.",
    ],
    exampleTitle: "Ví dụ minh họa: Đọc sách trong 3 ngày",
    exampleProblem:
      "Ngày thứ nhất Hà đọc 18 trang, ngày thứ hai đọc 24 trang, ngày thứ ba đọc 15 trang. Hỏi trung bình mỗi ngày Hà đọc bao nhiêu trang sách?",
    exampleSolution: [
      "Tổng số trang sách Hà đọc trong 3 ngày: 18 + 24 + 15 = 57 (trang).",
      "Trung bình mỗi ngày Hà đọc là: 57 ÷ 3 = 19 (trang).",
      "Đáp số: 19 trang sách.",
    ],
    commonMistake:
      "Chia sai số lượng số hạng (ví dụ có 3 ngày nhưng chia 2 hoặc quên nhân trước khi tìm số còn thiếu).",
  },
  {
    id: "rut-ve-don-vi",
    title: "Bài toán rút về đơn vị",
    shortTitle: "Rút về đơn vị",
    summary:
      "Từ thông tin về nhiều nhóm giống nhau, ta tìm giá trị của 1 nhóm (1 đơn vị) rồi nhân hoặc chia để trả lời câu hỏi.",
    whenToRecognize: [
      "Các hộp, bao, thùng, xe, ngày đều chứa hoặc làm số lượng như nhau.",
      "Đề hỏi giá trị của một số lượng khác (mua 7 quyển thì hết bao nhiêu tiền...).",
    ],
    formulaSteps: [
      "Bước 1 (Rút về đơn vị): Tìm giá trị của 1 đơn vị bằng phép chia.",
      "Bước 2: Tìm giá trị của nhiều đơn vị bằng phép nhân (hoặc tìm số nhóm bằng phép chia).",
    ],
    exampleTitle: "Ví dụ minh họa: Mua bút chì",
    exampleProblem:
      "Mua 4 cây bút chì cùng loại hết 28 000 đồng. Hỏi mua 7 cây bút chì như thế hết bao nhiêu tiền?",
    exampleSolution: [
      "Giá tiền 1 cây bút chì là: 28 000 ÷ 4 = 7 000 (đồng).",
      "Giá tiền 7 cây bút chì là: 7 000 × 7 = 49 000 (đồng).",
      "Đáp số: 49 000 đồng.",
    ],
    commonMistake:
      "Không tìm giá trị 1 đơn vị trước mà thực hiện nhân chia lộn xộn.",
  },
  {
    id: "hinh-hoc",
    title: "Hình học có lời văn",
    shortTitle: "Hình học",
    summary:
      "Kết hợp công thức chu vi, diện tích hình chữ nhật và hình vuông với các bước giải toán có lời văn (đặc biệt là cùng đơn vị đo).",
    whenToRecognize: [
      "Bài toán về mảnh vườn, sân chơi, tấm bìa, khung tranh hình chữ nhật hoặc hình vuông.",
      "Thường nhắc tới chu vi, nửa chu vi, diện tích, hàng rào, trồng cây.",
    ],
    formulaSteps: [
      "Chu vi hình chữ nhật = (Dài + Rộng) × 2  |  Nửa chu vi = Chu vi ÷ 2 = Dài + Rộng.",
      "Diện tích hình chữ nhật = Dài × Rộng.",
      "Chu vi hình vuông = Cạnh × 4  |  Diện tích hình vuông = Cạnh × Cạnh.",
      "Luôn kiểm tra hai kích thước đã cùng đơn vị đo chưa!",
    ],
    exampleTitle: "Ví dụ minh họa: Mảnh vườn hình chữ nhật",
    exampleProblem:
      "Một mảnh vườn hình chữ nhật có chiều dài 18 m, chiều rộng bằng 1/2 chiều dài. Tính diện tích mảnh vườn đó.",
    exampleSolution: [
      "Chiều rộng mảnh vườn là: 18 ÷ 2 = 9 (m).",
      "Diện tích mảnh vườn là: 18 × 9 = 162 (m²).",
      "Đáp số: 162 m².",
    ],
    commonMistake:
      "Quên đổi đơn vị đo hoặc quên chia 2 chu vi trước khi áp dụng dạng Tổng – Hiệu.",
  },
];

export const MATH_PROBLEMS: MathProblem[] = [
  // Tổng – Hiệu (3)
  {
    id: "th-1",
    title: "Số học sinh lớp 4A",
    category: "tong-hieu",
    difficulty: "easy",
    prompt:
      "Lớp 4A có 36 học sinh. Số học sinh nữ nhiều hơn số học sinh nam là 4 bạn. Hỏi lớp 4A có bao nhiêu học sinh nữ?",
    answerNumber: 20,
    answerUnit: "học sinh",
    answerLabel: "Số học sinh nữ",
    givenFacts: ["Tổng số học sinh: 36 học sinh", "Nữ nhiều hơn nam: 4 học sinh"],
    questionAsked: "Tìm số học sinh nữ (số lớn).",
    hints: [
      "Đây là dạng toán Tìm hai số khi biết Tổng và Hiệu. Số nào là số lớn?",
      "Vì nữ nhiều hơn nam nên số học sinh nữ = (Tổng + Hiệu) ÷ 2.",
      "Em hãy tính (36 + 4) ÷ 2 rồi kiểm tra xem số nam có bằng 16 không nhé.",
    ],
    solutionSteps: [
      "Số học sinh nữ của lớp 4A là: (36 + 4) ÷ 2 = 20 (học sinh).",
      "Kiểm tra: Số nam là 36 − 20 = 16 (học sinh); 20 − 16 = 4 (học sinh).",
    ],
    finalAnswerText: "20 học sinh",
    barModel: {
      type: "sum-diff",
      topLabel: "Nữ",
      topParts: 5,
      bottomLabel: "Nam",
      bottomParts: 4,
      totalLabel: "Tổng: 36 học sinh",
      diffLabel: "4 học sinh",
    },
    secondaryQuestion: "Vậy lớp 4A có bao nhiêu học sinh nam?",
  },
  {
    id: "th-2",
    title: "Thư viện hai ngăn sách",
    category: "tong-hieu",
    difficulty: "medium",
    prompt:
      "Hai ngăn sách của thư viện có tất cả 128 quyển sách. Nếu ngăn trên có ít hơn ngăn dưới 16 quyển sách thì ngăn trên có bao nhiêu quyển sách?",
    answerNumber: 56,
    answerUnit: "quyển",
    answerLabel: "Số sách ngăn trên",
    givenFacts: ["Tổng số sách: 128 quyển", "Ngăn trên ít hơn ngăn dưới: 16 quyển"],
    questionAsked: "Tìm số sách ở ngăn trên (số bé).",
    hints: [
      "Ngăn trên có ít hơn ngăn dưới nên ngăn trên là số bé.",
      "Áp dụng công thức: Số bé = (Tổng − Hiệu) ÷ 2.",
      "Tính 128 − 16 trước, sau đó chia cho 2.",
    ],
    solutionSteps: [
      "Số quyển sách ở ngăn trên là: (128 − 16) ÷ 2 = 56 (quyển).",
      "Kiểm tra: Ngăn dưới có 56 + 16 = 72 quyển; 56 + 72 = 128 quyển.",
    ],
    finalAnswerText: "56 quyển sách",
    barModel: {
      type: "sum-diff",
      topLabel: "Ngăn trên",
      topParts: 3.5,
      bottomLabel: "Ngăn dưới",
      bottomParts: 4.5,
      totalLabel: "Tổng: 128 quyển",
      diffLabel: "16 quyển",
    },
  },
  {
    id: "th-3",
    title: "Hai mảnh vườn thu hoạch cam",
    category: "tong-hieu",
    difficulty: "advanced",
    prompt:
      "Hai đội thu hoạch được tất cả 1 tấn 4 tạ cam. Đội Một thu hoạch nhiều hơn đội Hai là 2 tạ cam. Hỏi đội Một thu hoạch được bao nhiêu tạ cam?",
    answerNumber: 8,
    answerUnit: "tạ",
    answerLabel: "Số cam đội Một",
    givenFacts: ["Tổng: 1 tấn 4 tạ cam (cần đổi ra tạ)", "Hiệu: 2 tạ cam"],
    questionAsked: "Tìm số tạ cam của đội Một (số lớn).",
    hints: [
      "Trước tiên, em hãy đổi 1 tấn 4 tạ sang cùng đơn vị tạ (1 tấn = 10 tạ).",
      "Ta có Tổng = 14 tạ và Hiệu = 2 tạ.",
      "Số lớn = (14 + 2) ÷ 2.",
    ],
    solutionSteps: [
      "Đổi: 1 tấn 4 tạ = 14 tạ.",
      "Đội Một thu hoạch được số tạ cam là: (14 + 2) ÷ 2 = 8 (tạ).",
      "Kiểm tra: Đội Hai là 6 tạ; 8 + 6 = 14 tạ, 8 − 6 = 2 tạ.",
    ],
    finalAnswerText: "8 tạ cam",
    barModel: {
      type: "sum-diff",
      topLabel: "Đội Một",
      topParts: 4,
      bottomLabel: "Đội Hai",
      bottomParts: 3,
      totalLabel: "Tổng: 14 tạ",
      diffLabel: "2 tạ",
    },
  },

  // Tổng – Tỉ (3)
  {
    id: "tt-1",
    title: "Hộp bút màu của Mai",
    category: "tong-ti",
    difficulty: "easy",
    prompt:
      "Mai có tất cả 36 chiếc bút màu gồm bút xanh và bút đỏ. Số bút xanh gấp 3 lần số bút đỏ. Hỏi Mai có bao nhiêu chiếc bút đỏ?",
    answerNumber: 9,
    answerUnit: "chiếc",
    answerLabel: "Số bút đỏ",
    givenFacts: ["Tổng số bút: 36 chiếc", "Bút xanh gấp 3 lần bút đỏ (tỉ số 3 : 1)"],
    questionAsked: "Tìm số bút đỏ.",
    hints: [
      "Coi số bút đỏ là 1 phần thì số bút xanh là mấy phần?",
      "Tổng số phần bằng nhau là 1 + 3 = 4 phần.",
      "Giá trị 1 phần (cũng chính là số bút đỏ) = 36 ÷ 4.",
    ],
    solutionSteps: [
      "Tổng số phần bằng nhau là: 1 + 3 = 4 (phần).",
      "Số chiếc bút đỏ là: 36 ÷ 4 × 1 = 9 (chiếc).",
      "Kiểm tra: Bút xanh là 27 chiếc; 9 + 27 = 36 chiếc.",
    ],
    finalAnswerText: "9 chiếc bút đỏ",
    barModel: {
      type: "sum-ratio",
      topLabel: "Bút đỏ",
      topParts: 1,
      bottomLabel: "Bút xanh",
      bottomParts: 3,
      totalLabel: "Tổng: 36 chiếc",
    },
  },
  {
    id: "tt-2",
    title: "Hai bao gạo cửa hàng",
    category: "tong-ti",
    difficulty: "medium",
    prompt:
      "Hai bao gạo nặng tất cả 84 kg. Số gạo ở bao thứ nhất bằng 2/5 số gạo ở bao thứ hai. Hỏi bao thứ hai nặng bao nhiêu ki-lô-gam?",
    answerNumber: 60,
    answerUnit: "kg",
    answerLabel: "Bao thứ hai",
    givenFacts: ["Tổng: 84 kg", "Tỉ số bao thứ nhất và bao thứ hai là 2 : 5"],
    questionAsked: "Tìm khối lượng bao thứ hai.",
    hints: [
      "Bao thứ nhất chiếm 2 phần, bao thứ hai chiếm 5 phần.",
      "Tổng số phần bằng nhau là 2 + 5 = 7 phần.",
      "Tìm giá trị 1 phần: 84 ÷ 7, sau đó nhân với 5 để tìm bao thứ hai.",
    ],
    solutionSteps: [
      "Tổng số phần bằng nhau là: 2 + 5 = 7 (phần).",
      "Giá trị 1 phần là: 84 ÷ 7 = 12 (kg).",
      "Bao thứ hai nặng số ki-lô-gam là: 12 × 5 = 60 (kg).",
    ],
    finalAnswerText: "60 kg",
    barModel: {
      type: "sum-ratio",
      topLabel: "Bao thứ nhất",
      topParts: 2,
      bottomLabel: "Bao thứ hai",
      bottomParts: 5,
      totalLabel: "Tổng: 84 kg",
    },
  },
  {
    id: "tt-3",
    title: "Cây ăn quả trong vườn",
    category: "tong-ti",
    difficulty: "advanced",
    prompt:
      "Trong vườn có tất cả 120 cây bưởi và cây ổi. Số cây bưởi bằng 1/2 số cây ổi. Hỏi số cây ổi trong vườn là bao nhiêu cây?",
    answerNumber: 80,
    answerUnit: "cây",
    answerLabel: "Số cây ổi",
    givenFacts: ["Tổng: 120 cây", "Cây bưởi bằng 1/2 cây ổi (tỉ số 1 : 2)"],
    questionAsked: "Tìm số cây ổi.",
    hints: [
      "Vẽ sơ đồ: cây bưởi 1 phần, cây ổi 2 phần.",
      "Tổng số phần bằng nhau là 1 + 2 = 3 phần.",
      "Số cây ổi = (120 ÷ 3) × 2.",
    ],
    solutionSteps: [
      "Tổng số phần bằng nhau là: 1 + 2 = 3 (phần).",
      "Số cây ổi trong vườn là: 120 ÷ 3 × 2 = 80 (cây).",
      "Kiểm tra: Cây bưởi là 40 cây; 40 + 80 = 120 cây.",
    ],
    finalAnswerText: "80 cây ổi",
    barModel: {
      type: "sum-ratio",
      topLabel: "Cây bưởi",
      topParts: 1,
      bottomLabel: "Cây ổi",
      bottomParts: 2,
      totalLabel: "Tổng: 120 cây",
    },
  },

  // Hiệu – Tỉ (3)
  {
    id: "ht-1",
    title: "Tuổi bố và tuổi con",
    category: "hieu-ti",
    difficulty: "easy",
    prompt:
      "Bố hơn con 30 tuổi. Biết tuổi bố gấp 4 lần tuổi con. Hỏi hiện nay con bao nhiêu tuổi?",
    answerNumber: 10,
    answerUnit: "tuổi",
    answerLabel: "Tuổi con",
    givenFacts: ["Hiệu số tuổi: 30 tuổi", "Tuổi bố gấp 4 lần tuổi con (4 : 1)"],
    questionAsked: "Tìm tuổi con hiện nay.",
    hints: [
      "Coi tuổi con là 1 phần thì tuổi bố là 4 phần.",
      "Hiệu số phần bằng nhau là 4 − 1 = 3 phần.",
      "Tuổi con = 30 ÷ 3 × 1.",
    ],
    solutionSteps: [
      "Hiệu số phần bằng nhau là: 4 − 1 = 3 (phần).",
      "Tuổi con hiện nay là: 30 ÷ 3 × 1 = 10 (tuổi).",
      "Kiểm tra: Tuổi bố là 40 tuổi; 40 − 10 = 30 tuổi.",
    ],
    finalAnswerText: "10 tuổi",
    barModel: {
      type: "diff-ratio",
      topLabel: "Bố",
      topParts: 4,
      bottomLabel: "Con",
      bottomParts: 1,
      diffLabel: "30 tuổi",
    },
  },
  {
    id: "ht-2",
    title: "Hai đoạn dây thép",
    category: "hieu-ti",
    difficulty: "medium",
    prompt:
      "Đoạn dây thứ nhất dài hơn đoạn dây thứ hai 24 m. Biết đoạn thứ hai bằng 3/5 đoạn thứ nhất. Hỏi đoạn dây thứ nhất dài bao nhiêu mét?",
    answerNumber: 60,
    answerUnit: "m",
    answerLabel: "Đoạn dây thứ nhất",
    givenFacts: ["Hiệu chiều dài: 24 m", "Tỉ số đoạn thứ hai và đoạn thứ nhất là 3 : 5"],
    questionAsked: "Tìm chiều dài đoạn dây thứ nhất.",
    hints: [
      "Đoạn thứ nhất chiếm 5 phần, đoạn thứ hai chiếm 3 phần.",
      "Hiệu số phần bằng nhau là 5 − 3 = 2 phần.",
      "Giá trị 1 phần là 24 ÷ 2 = 12 m. Sau đó nhân với 5.",
    ],
    solutionSteps: [
      "Hiệu số phần bằng nhau là: 5 − 3 = 2 (phần).",
      "Giá trị 1 phần là: 24 ÷ 2 = 12 (m).",
      "Đoạn dây thứ nhất dài là: 12 × 5 = 60 (m).",
    ],
    finalAnswerText: "60 m",
    barModel: {
      type: "diff-ratio",
      topLabel: "Đoạn thứ nhất",
      topParts: 5,
      bottomLabel: "Đoạn thứ hai",
      bottomParts: 3,
      diffLabel: "24 m",
    },
  },
  {
    id: "ht-3",
    title: "Bao đường và bao muối",
    category: "hieu-ti",
    difficulty: "advanced",
    prompt:
      "Một bao đường nặng hơn một bao muối là 27 kg. Biết khối lượng bao đường gấp 4 lần bao muối. Hỏi bao đường nặng bao nhiêu ki-lô-gam?",
    answerNumber: 36,
    answerUnit: "kg",
    answerLabel: "Khối lượng bao đường",
    givenFacts: ["Hiệu: 27 kg", "Bao đường gấp 4 lần bao muối (4 : 1)"],
    questionAsked: "Tìm khối lượng bao đường.",
    hints: [
      "Hiệu số phần bằng nhau là 4 − 1 = 3 phần.",
      "Tìm khối lượng bao muối (1 phần): 27 ÷ 3.",
      "Bao đường chiếm 4 phần nên nhân giá trị 1 phần với 4.",
    ],
    solutionSteps: [
      "Hiệu số phần bằng nhau là: 4 − 1 = 3 (phần).",
      "Khối lượng bao muối là: 27 ÷ 3 = 9 (kg).",
      "Khối lượng bao đường là: 9 × 4 = 36 (kg).",
    ],
    finalAnswerText: "36 kg",
    barModel: {
      type: "diff-ratio",
      topLabel: "Bao đường",
      topParts: 4,
      bottomLabel: "Bao muối",
      bottomParts: 1,
      diffLabel: "27 kg",
    },
  },

  // Trung bình cộng (3)
  {
    id: "tbc-1",
    title: "Số ngôi sao thi đua",
    category: "trung-binh-cong",
    difficulty: "easy",
    prompt:
      "Ba tổ của lớp 4B lần lượt đạt được 14 ngôi sao, 18 ngôi sao và 16 ngôi sao. Hỏi trung bình mỗi tổ đạt được bao nhiêu ngôi sao?",
    answerNumber: 16,
    answerUnit: "ngôi sao",
    answerLabel: "Trung bình mỗi tổ",
    givenFacts: ["Tổ 1: 14 sao", "Tổ 2: 18 sao", "Tổ 3: 16 sao"],
    questionAsked: "Tính trung bình mỗi tổ đạt bao nhiêu ngôi sao.",
    hints: [
      "Tìm tổng số ngôi sao của cả 3 tổ trước.",
      "Sau đó lấy tổng chia cho 3 (vì có 3 tổ).",
    ],
    solutionSteps: [
      "Tổng số ngôi sao của cả ba tổ là: 14 + 18 + 16 = 48 (ngôi sao).",
      "Trung bình mỗi tổ đạt được là: 48 ÷ 3 = 16 (ngôi sao).",
    ],
    finalAnswerText: "16 ngôi sao",
    barModel: {
      type: "average",
      topLabel: "Tổng 3 tổ",
      topParts: 6,
      bottomLabel: "San đều mỗi tổ",
      bottomParts: 2,
      totalLabel: "48 ÷ 3 = 16 sao",
    },
  },
  {
    id: "tbc-2",
    title: "Quãng đường đạp xe",
    category: "trung-binh-cong",
    difficulty: "medium",
    prompt:
      "Trong 4 ngày, trung bình mỗi ngày chú Hùng đi được 25 km. Biết 3 ngày đầu chú lần lượt đi được 20 km, 28 km và 22 km. Hỏi ngày thứ tư chú đi được bao nhiêu ki-lô-mét?",
    answerNumber: 30,
    answerUnit: "km",
    answerLabel: "Ngày thứ tư",
    givenFacts: ["Trung bình 4 ngày: 25 km/ngày", "3 ngày đầu: 20 km, 28 km, 22 km"],
    questionAsked: "Tìm quãng đường ngày thứ tư.",
    hints: [
      "Đây là bài toán ngược của trung bình cộng: trước tiên hãy tìm tổng quãng đường cả 4 ngày.",
      "Tổng 4 ngày = 25 × 4 = 100 km.",
      "Trừ đi tổng 3 ngày đầu (20 + 28 + 22) sẽ ra ngày thứ tư.",
    ],
    solutionSteps: [
      "Tổng quãng đường chú Hùng đi trong 4 ngày là: 25 × 4 = 100 (km).",
      "Tổng quãng đường 3 ngày đầu là: 20 + 28 + 22 = 70 (km).",
      "Ngày thứ tư chú Hùng đi được là: 100 − 70 = 30 (km).",
    ],
    finalAnswerText: "30 km",
  },
  {
    id: "tbc-3",
    title: "Điểm kiểm tra của Lan",
    category: "trung-binh-cong",
    difficulty: "advanced",
    prompt:
      "Lan đã có điểm 3 bài kiểm tra Toán là 8, 9 và 7. Để điểm trung bình cả 4 bài kiểm tra đạt 8 điểm thì bài thứ tư Lan cần đạt mấy điểm?",
    answerNumber: 8,
    answerUnit: "điểm",
    answerLabel: "Điểm bài thứ tư",
    givenFacts: ["Điểm 3 bài đầu: 8, 9, 7", "Trung bình mong muốn của 4 bài: 8 điểm"],
    questionAsked: "Tìm điểm bài thứ tư.",
    hints: [
      "Tổng điểm cần có của 4 bài kiểm tra là 8 × 4 = 32 điểm.",
      "Cộng điểm 3 bài đã có rồi lấy 32 trừ đi tổng đó.",
    ],
    solutionSteps: [
      "Tổng điểm của 4 bài để trung bình đạt 8 là: 8 × 4 = 32 (điểm).",
      "Tổng điểm 3 bài đầu là: 8 + 9 + 7 = 24 (điểm).",
      "Bài thứ tư Lan cần đạt là: 32 − 24 = 8 (điểm).",
    ],
    finalAnswerText: "8 điểm",
  },

  // Rút về đơn vị (3)
  {
    id: "rv-1",
    title: "Xếp bánh vào hộp",
    category: "rut-ve-don-vi",
    difficulty: "easy",
    prompt:
      "Người ta xếp đều 48 chiếc bánh vào 6 hộp như nhau. Hỏi 9 hộp bánh như thế có tất cả bao nhiêu chiếc bánh?",
    answerNumber: 72,
    answerUnit: "chiếc bánh",
    answerLabel: "Số bánh trong 9 hộp",
    givenFacts: ["6 hộp có 48 chiếc bánh", "Các hộp xếp đều như nhau"],
    questionAsked: "Tìm số bánh trong 9 hộp.",
    hints: [
      "Bước 1 (Rút về đơn vị): Tìm xem 1 hộp có bao nhiêu chiếc bánh.",
      "Bước 2: Nhân số bánh trong 1 hộp với 9.",
    ],
    solutionSteps: [
      "Số chiếc bánh trong mỗi hộp là: 48 ÷ 6 = 8 (chiếc).",
      "Số chiếc bánh trong 9 hộp là: 8 × 9 = 72 (chiếc).",
    ],
    finalAnswerText: "72 chiếc bánh",
    barModel: {
      type: "unit",
      topLabel: "6 hộp",
      topParts: 6,
      bottomLabel: "1 hộp",
      bottomParts: 1,
      totalLabel: "48 ÷ 6 = 8 chiếc/hộp",
    },
  },
  {
    id: "rv-2",
    title: "Mua vở ở nhà sách",
    category: "rut-ve-don-vi",
    difficulty: "medium",
    prompt:
      "Minh mua 5 quyển vở hết 45 000 đồng. Hỏi với 72 000 đồng thì Minh mua được bao nhiêu quyển vở cùng loại?",
    answerNumber: 8,
    answerUnit: "quyển vở",
    answerLabel: "Số quyển vở mua được",
    givenFacts: ["5 quyển vở: 45 000 đồng", "Có tất cả: 72 000 đồng"],
    questionAsked: "Tìm số quyển vở mua được.",
    hints: [
      "Tìm giá tiền 1 quyển vở trước: 45 000 ÷ 5.",
      "Lấy số tiền Minh có (72 000) chia cho giá tiền 1 quyển vở.",
    ],
    solutionSteps: [
      "Giá tiền 1 quyển vở là: 45 000 ÷ 5 = 9 000 (đồng).",
      "Số quyển vở Minh mua được là: 72 000 ÷ 9 000 = 8 (quyển).",
    ],
    finalAnswerText: "8 quyển vở",
  },
  {
    id: "rv-3",
    title: "Chuyến xe chở gạo",
    category: "rut-ve-don-vi",
    difficulty: "advanced",
    prompt:
      "3 xe tải như nhau chở được 180 bao gạo. Hỏi cần thêm mấy xe tải như thế để chở được 300 bao gạo? (Lưu ý: đề hỏi số xe cần THÊM)",
    answerNumber: 2,
    answerUnit: "xe",
    answerLabel: "Số xe cần thêm",
    givenFacts: ["3 xe chở 180 bao gạo", "Tổng cần chở: 300 bao gạo"],
    questionAsked: "Tìm số xe tải cần THÊM.",
    hints: [
      "Tìm số bao gạo 1 xe chở được: 180 ÷ 3 = 60 bao.",
      "Tìm tổng số xe cần để chở 300 bao: 300 ÷ 60.",
      "Đừng quên trừ đi 3 xe đã có vì đề hỏi số xe cần THÊM!",
    ],
    solutionSteps: [
      "Mỗi xe tải chở được là: 180 ÷ 3 = 60 (bao).",
      "Để chở 300 bao cần tất cả số xe là: 300 ÷ 60 = 5 (xe).",
      "Số xe tải cần thêm là: 5 − 3 = 2 (xe).",
    ],
    finalAnswerText: "2 xe tải",
  },

  // Hình học có lời văn (3)
  {
    id: "hh-1",
    title: "Hàng rào sân trường hình vuông",
    category: "hinh-hoc",
    difficulty: "easy",
    prompt:
      "Một bồn hoa hình vuông có cạnh dài 12 m. Tính chu vi của bồn hoa đó.",
    answerNumber: 48,
    answerUnit: "m",
    answerLabel: "Chu vi bồn hoa",
    givenFacts: ["Bồn hoa hình vuông", "Độ dài cạnh: 12 m"],
    questionAsked: "Tính chu vi bồn hoa.",
    hints: [
      "Hình vuông có 4 cạnh bằng nhau.",
      "Chu vi hình vuông = Cạnh × 4.",
    ],
    solutionSteps: [
      "Chu vi bồn hoa hình vuông là: 12 × 4 = 48 (m).",
    ],
    finalAnswerText: "48 m",
    barModel: {
      type: "geometry",
      topLabel: "Cạnh",
      topParts: 4,
      bottomLabel: "Chu vi = 4 cạnh",
      bottomParts: 4,
      highlightText: "12 m × 4 = 48 m",
    },
  },
  {
    id: "hh-2",
    title: "Diện tích tấm bảng hình chữ nhật",
    category: "hinh-hoc",
    difficulty: "medium",
    prompt:
      "Một tấm bảng hình chữ nhật có chu vi là 60 dm, chiều dài là 18 dm. Tính diện tích tấm bảng đó theo đơn vị đề-xi-mét vuông.",
    answerNumber: 216,
    answerUnit: "dm²",
    answerLabel: "Diện tích tấm bảng",
    givenFacts: ["Chu vi: 60 dm", "Chiều dài: 18 dm"],
    questionAsked: "Tính diện tích tấm bảng (dm²).",
    hints: [
      "Muốn tính diện tích, em cần tìm chiều rộng trước.",
      "Nửa chu vi = Chu vi ÷ 2 = 60 ÷ 2 = 30 dm.",
      "Chiều rộng = Nửa chu vi − Chiều dài. Sau đó Diện tích = Dài × Rộng.",
    ],
    solutionSteps: [
      "Nửa chu vi tấm bảng là: 60 ÷ 2 = 30 (dm).",
      "Chiều rộng tấm bảng là: 30 − 18 = 12 (dm).",
      "Diện tích tấm bảng là: 18 × 12 = 216 (dm²).",
    ],
    finalAnswerText: "216 dm²",
  },
  {
    id: "hh-3",
    title: "Mảnh đất Tổng – Hiệu",
    category: "hinh-hoc",
    difficulty: "advanced",
    prompt:
      "Một mảnh đất hình chữ nhật có chu vi 84 m. Chiều dài hơn chiều rộng 10 m. Tính chiều dài mảnh đất đó.",
    answerNumber: 26,
    answerUnit: "m",
    answerLabel: "Chiều dài mảnh đất",
    givenFacts: ["Chu vi: 84 m", "Chiều dài hơn chiều rộng: 10 m"],
    questionAsked: "Tìm chiều dài mảnh đất.",
    hints: [
      "Trước tiên, tìm nửa chu vi (chính là Tổng của chiều dài và chiều rộng): 84 ÷ 2.",
      "Sau đó giải bài toán Tổng – Hiệu với Tổng = 42 m và Hiệu = 10 m.",
      "Chiều dài (số lớn) = (42 + 10) ÷ 2.",
    ],
    solutionSteps: [
      "Nửa chu vi mảnh đất là: 84 ÷ 2 = 42 (m).",
      "Chiều dài mảnh đất là: (42 + 10) ÷ 2 = 26 (m).",
      "Kiểm tra: Chiều rộng là 16 m; (26 + 16) × 2 = 84 m.",
    ],
    finalAnswerText: "26 m",
  },
];

export const AI_STARTER_PROMPTS = [
  "Hai lớp 4A và 4B góp được 72 quyển sách. Lớp 4A góp nhiều hơn lớp 4B 12 quyển. Em phải làm sao để tìm số sách mỗi lớp?",
  "Trung bình cộng của 3 số là 15. Biết số thứ nhất là 12, số thứ hai là 18. Cô gợi ý giúp em tìm số thứ ba nhé!",
  "Một mảnh vườn hình chữ nhật có chu vi 56 m, chiều dài gấp 3 lần chiều rộng. Em nên vẽ sơ đồ như thế nào?",
  "Mẹ mua 4 kg cam hết 96 000 đồng. Hỏi mua 7 kg cam hết bao nhiêu tiền? Em làm bước 1 trước có đúng không?",
];
