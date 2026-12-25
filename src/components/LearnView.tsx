import { useState } from "react";
import { ArrowRight, Check, Layers, RotateCcw } from "lucide-react";
import { NavTab, ProblemCategory } from "../types";
import { CATEGORY_META, LESSON_TOPICS, POLYA_STEPS } from "../data/mathContent";

interface LearnViewProps {
  completedLessons: ProblemCategory[];
  onToggleLesson: (id: ProblemCategory) => void;
  onPracticeCategory: (cat: ProblemCategory) => void;
  onNavigate: (tab: NavTab) => void;
}

type SimMode = "sum-diff" | "sum-ratio" | "average";

const BANNER_IMAGE = "/src/assets/images/learn_bar_model_art_1798076587922.jpg";

export function LearnView({
  completedLessons,
  onToggleLesson,
  onPracticeCategory,
  onNavigate,
}: LearnViewProps) {
  const [selectedId, setSelectedId] = useState<ProblemCategory>("tong-hieu");
  const [bannerFailed, setBannerFailed] = useState(false);

  // Interactive Bar Model Sandbox state
  const [simMode, setSimMode] = useState<SimMode>("sum-diff");
  const [totalVal, setTotalVal] = useState(48);
  const [diffVal, setDiffVal] = useState(12);
  const [ratioA, setRatioA] = useState(1);
  const [ratioB, setRatioB] = useState(3);
  const [avg1, setAvg1] = useState(12);
  const [avg2, setAvg2] = useState(18);
  const [avg3, setAvg3] = useState(15);

  const activeLesson =
    LESSON_TOPICS.find((t) => t.id === selectedId) ?? LESSON_TOPICS[0];
  const isDone = completedLessons.includes(activeLesson.id);
  const meta = CATEGORY_META[activeLesson.id];

  // Ensure valid even sum-diff results
  const safeDiff = Math.min(diffVal, Math.max(0, totalVal - 4));
  const adjustedDiff = (totalVal - safeDiff) % 2 === 0 ? safeDiff : Math.max(0, safeDiff - 1);
  const smallerNum = (totalVal - adjustedDiff) / 2;
  const largerNum = smallerNum + adjustedDiff;

  // Sum-ratio calculations
  const totalParts = ratioA + ratioB;
  const ratioTotalMultiple = Math.max(totalParts * 4, Math.round(totalVal / totalParts) * totalParts);
  const onePart = ratioTotalMultiple / totalParts;
  const valA = onePart * ratioA;
  const valB = onePart * ratioB;

  // Average calculations
  const avgSum = avg1 + avg2 + avg3;
  const avgVal = avgSum / 3;
  const avgMax = Math.max(avg1, avg2, avg3, 1);

  const handleResetSim = () => {
    setTotalVal(48);
    setDiffVal(12);
    setRatioA(1);
    setRatioB(3);
    setAvg1(12);
    setAvg2(18);
    setAvg3(15);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10 pb-16">
      {/* Header Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-sm font-semibold text-[#9A5509] mb-2">
            Học cùng MathBoost · Kiến thức cần nhớ
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Hiểu bản chất dạng toán bằng sơ đồ
          </h1>
          <p className="mt-3 text-[15px] text-slate-600 leading-relaxed max-w-xl">
            Khám phá 6 dạng toán có lời văn trọng tâm lớp 4, kéo thanh trượt thử
            nghiệm sơ đồ đoạn thẳng trực quan và đánh dấu những bài em đã nhớ kỹ.
          </p>
          <p className="mt-4 text-xs text-slate-500 tabular-nums">
            Tiến độ ghi nhớ: {completedLessons.length} / {LESSON_TOPICS.length} chuyên đề
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-[190px] rounded-2xl overflow-hidden border border-[#F3DEC0] bg-[#FFF7E8]">
            {!bannerFailed ? (
              <img
                src={BANNER_IMAGE}
                alt="Minh họa các thanh gỗ mô phỏng sơ đồ đoạn thẳng cùng thước kẻ và vở ô li"
                referrerPolicy="no-referrer"
                onError={() => setBannerFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                <Layers className="w-10 h-10 text-[#9A5509] mb-2" />
                <p className="text-sm font-semibold text-[#9A5509]">
                  Mô hình sơ đồ đoạn thẳng lớp 4
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Bar Model Sandbox (Two-zone layout) */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Mô phỏng trực quan sơ đồ đoạn thẳng
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Kéo các thanh trượt để xem đoạn thẳng và phép tính thay đổi theo thời gian thực.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: "sum-diff", label: "Tổng – Hiệu" },
                  { id: "sum-ratio", label: "Tổng – Tỉ" },
                  { id: "average", label: "Trung bình" },
                ] as { id: SimMode; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSimMode(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    simMode === tab.id
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleResetSim}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              aria-label="Đặt lại mô phỏng"
              title="Đặt lại số mặc định"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive Visual Stage */}
          <div className="lg:col-span-7 rounded-xl bg-[#F8FAFC] border border-slate-200 p-5 space-y-5">
            {simMode === "sum-diff" && (
              <>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-semibold">Sơ đồ Tổng – Hiệu</span>
                  <span className="font-mono font-semibold text-[#175C8E] tabular-nums">
                    Tổng = {totalVal} · Hiệu = {adjustedDiff}
                  </span>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-semibold text-slate-800">Số lớn</span>
                      <span className="font-mono font-semibold text-[#175C8E] tabular-nums">
                        {largerNum}
                      </span>
                    </div>
                    <div className="h-9 bg-slate-200/70 rounded-md overflow-hidden flex">
                      <div
                        className="h-full bg-[#DCEEFF] border-r border-[#89B8E6] transition-all duration-150"
                        style={{ width: `${(smallerNum / Math.max(largerNum, 1)) * 100}%` }}
                      />
                      <div
                        className="h-full bg-[#FDECC8] flex items-center justify-center text-[11px] font-mono font-semibold text-[#9A5509] tabular-nums transition-all duration-150"
                        style={{ width: `${(adjustedDiff / Math.max(largerNum, 1)) * 100}%` }}
                      >
                        {adjustedDiff > 0 ? `+${adjustedDiff}` : ""}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-semibold text-slate-800">Số bé</span>
                      <span className="font-mono font-semibold text-[#176A41] tabular-nums">
                        {smallerNum}
                      </span>
                    </div>
                    <div className="h-9 bg-slate-200/70 rounded-md overflow-hidden flex">
                      <div
                        className="h-full bg-[#DCF5E5] transition-all duration-150"
                        style={{ width: `${(smallerNum / Math.max(largerNum, 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-mono tabular-nums">
                  <div className="text-slate-700">
                    Số bé = ({totalVal} − {adjustedDiff}) ÷ 2 ={" "}
                    <strong className="text-[#176A41]">{smallerNum}</strong>
                  </div>
                  <div className="text-slate-700">
                    Số lớn = ({totalVal} + {adjustedDiff}) ÷ 2 ={" "}
                    <strong className="text-[#175C8E]">{largerNum}</strong>
                  </div>
                </div>
              </>
            )}

            {simMode === "sum-ratio" && (
              <>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-semibold">Sơ đồ Tổng – Tỉ</span>
                  <span className="font-mono font-semibold text-[#176A41] tabular-nums">
                    Tổng = {ratioTotalMultiple} · Tỉ số = {ratioA} : {ratioB}
                  </span>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-semibold text-slate-800">
                        Số thứ nhất ({ratioA} phần)
                      </span>
                      <span className="font-mono font-semibold text-[#175C8E] tabular-nums">
                        {valA}
                      </span>
                    </div>
                    <div className="flex gap-1 h-9">
                      {Array.from({ length: ratioA }).map((_, i) => (
                        <div
                          key={i}
                          className="h-full rounded-md bg-[#DCEEFF] border border-[#9EC5EC] flex items-center justify-center text-xs font-mono text-[#175C8E] tabular-nums"
                          style={{ width: `${100 / Math.max(ratioA, ratioB)}%` }}
                        >
                          {onePart}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-semibold text-slate-800">
                        Số thứ hai ({ratioB} phần)
                      </span>
                      <span className="font-mono font-semibold text-[#176A41] tabular-nums">
                        {valB}
                      </span>
                    </div>
                    <div className="flex gap-1 h-9">
                      {Array.from({ length: ratioB }).map((_, i) => (
                        <div
                          key={i}
                          className="h-full rounded-md bg-[#DCF5E5] border border-[#A5DFBA] flex items-center justify-center text-xs font-mono text-[#176A41] tabular-nums"
                          style={{ width: `${100 / Math.max(ratioA, ratioB)}%` }}
                        >
                          {onePart}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-200 text-sm font-mono text-slate-700 space-y-1 tabular-nums">
                  <p>
                    Tổng số phần = {ratioA} + {ratioB} = <strong>{totalParts}</strong> phần
                  </p>
                  <p>
                    Giá trị 1 phần = {ratioTotalMultiple} ÷ {totalParts} ={" "}
                    <strong className="text-[#175C8E]">{onePart}</strong>
                  </p>
                </div>
              </>
            )}

            {simMode === "average" && (
              <>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-semibold">San đều để tìm Trung bình cộng</span>
                  <span className="font-mono font-semibold text-[#9A5509] tabular-nums">
                    Trung bình = {Number.isInteger(avgVal) ? avgVal : avgVal.toFixed(1)}
                  </span>
                </div>
                <div className="relative h-44 flex items-end justify-around gap-6 pt-6 pb-2 border-b border-slate-300">
                  {/* Average reference line */}
                  <div
                    className="absolute inset-x-0 border-t-2 border-dashed border-[#9A5509] pointer-events-none transition-all duration-150"
                    style={{
                      bottom: `${Math.min(92, (avgVal / avgMax) * 85)}%`,
                    }}
                  >
                    <span className="absolute right-0 -top-5 text-[11px] font-mono font-semibold text-[#9A5509] bg-[#F8FAFC] px-1 tabular-nums">
                      TB: {Number.isInteger(avgVal) ? avgVal : avgVal.toFixed(1)}
                    </span>
                  </div>

                  {[
                    { label: "Nhóm 1", value: avg1, color: "bg-[#DCEEFF] border-[#9EC5EC]" },
                    { label: "Nhóm 2", value: avg2, color: "bg-[#DCF5E5] border-[#A5DFBA]" },
                    { label: "Nhóm 3", value: avg3, color: "bg-[#FDECC8] border-[#ECC882]" },
                  ].map((bar) => (
                    <div key={bar.label} className="flex-1 flex flex-col items-center justify-end h-full">
                      <span className="text-xs font-mono font-semibold text-slate-800 mb-1 tabular-nums">
                        {bar.value}
                      </span>
                      <div
                        className={`w-full max-w-[72px] rounded-t-md border ${bar.color} transition-all duration-150`}
                        style={{ height: `${Math.max(8, (bar.value / avgMax) * 85)}%` }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex justify-around text-xs font-medium text-slate-600">
                  <span>Nhóm 1</span>
                  <span>Nhóm 2</span>
                  <span>Nhóm 3</span>
                </div>
                <p className="pt-3 border-t border-slate-200 text-sm font-mono text-slate-700 tabular-nums">
                  ({avg1} + {avg2} + {avg3}) ÷ 3 = {avgSum} ÷ 3 ={" "}
                  <strong className="text-[#9A5509]">
                    {Number.isInteger(avgVal) ? avgVal : avgVal.toFixed(1)}
                  </strong>
                </p>
              </>
            )}
          </div>

          {/* Right: Sliders */}
          <div className="lg:col-span-5 space-y-5">
            {simMode === "sum-diff" && (
              <>
                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">Tổng hai số</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {totalVal}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={120}
                    step={2}
                    value={totalVal}
                    onChange={(e) => setTotalVal(Number(e.target.value))}
                    className="w-full accent-[#175C8E]"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">Hiệu (số lớn − số bé)</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {adjustedDiff}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={Math.max(4, totalVal - 8)}
                    step={2}
                    value={Math.min(adjustedDiff, Math.max(4, totalVal - 8))}
                    onChange={(e) => setDiffVal(Number(e.target.value))}
                    className="w-full accent-[#9A5509]"
                  />
                </label>

                <p className="text-sm text-slate-600 leading-relaxed pt-2">
                  Khi nhìn vào sơ đồ, phần nhô ra của <strong>Số lớn</strong> chính
                  là <strong>Hiệu</strong>. Nếu bớt đi phần đó thì còn lại đúng 2
                  lần <strong>Số bé</strong>.
                </p>
              </>
            )}

            {simMode === "sum-ratio" && (
              <>
                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">Tổng mong muốn (ước lượng)</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {ratioTotalMultiple}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={120}
                    step={4}
                    value={totalVal}
                    onChange={(e) => setTotalVal(Number(e.target.value))}
                    className="w-full accent-[#176A41]"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">Số phần của số thứ nhất</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {ratioA} phần
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={ratioA}
                    onChange={(e) => setRatioA(Number(e.target.value))}
                    className="w-full accent-[#175C8E]"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">Số phần của số thứ hai</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {ratioB} phần
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={ratioB}
                    onChange={(e) => setRatioB(Number(e.target.value))}
                    className="w-full accent-[#176A41]"
                  />
                </label>

                <p className="text-sm text-slate-600 leading-relaxed pt-1">
                  Đếm tất cả các ô bằng nhau ở cả hai dòng để tìm{" "}
                  <strong>tổng số phần bằng nhau</strong>, rồi chia Tổng cho số
                  phần đó.
                </p>
              </>
            )}

            {simMode === "average" && (
              <>
                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">Nhóm 1</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {avg1}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={30}
                    step={1}
                    value={avg1}
                    onChange={(e) => setAvg1(Number(e.target.value))}
                    className="w-full accent-[#175C8E]"
                  />
                </label>
                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">Nhóm 2</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {avg2}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={30}
                    step={1}
                    value={avg2}
                    onChange={(e) => setAvg2(Number(e.target.value))}
                    className="w-full accent-[#176A41]"
                  />
                </label>
                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">Nhóm 3</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {avg3}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={30}
                    step={1}
                    value={avg3}
                    onChange={(e) => setAvg3(Number(e.target.value))}
                    className="w-full accent-[#9A5509]"
                  />
                </label>
                <p className="text-sm text-slate-600 leading-relaxed pt-1">
                  Đường nét đứt thể hiện mức cao khi ta <strong>san đều</strong> cả
                  3 cột cho bằng nhau.
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Topic Picker + Full Lesson Content */}
      <section className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Sổ tay 6 chuyên đề trọng tâm lớp 4
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Chọn từng dạng toán để xem dấu hiệu nhận biết, công thức và lỗi thường gặp.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {LESSON_TOPICS.map((topic) => {
            const active = topic.id === selectedId;
            const done = completedLessons.includes(topic.id);
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedId(topic.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[#175C8E] border-[#175C8E] text-white"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {done && <Check className="w-3.5 h-3.5" />}
                {topic.shortTitle}
              </button>
            );
          })}
        </div>

        <article className={`rounded-2xl border ${meta.border} bg-white p-6 sm:p-8`}>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className={`text-xs font-semibold ${meta.ink} mb-1`}>
                Chuyên đề · {meta.label}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                {activeLesson.title}
              </h3>
              <p className="mt-2 text-[15px] text-slate-600 leading-relaxed max-w-2xl">
                {activeLesson.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleLesson(activeLesson.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isDone
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                  : "bg-white border-slate-300 text-slate-800 hover:bg-slate-50"
              }`}
            >
              <Check className="w-4 h-4" />
              {isDone ? "Đã ghi nhớ bài này" : "Đánh dấu đã nhớ"}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2.5">
                  Dấu hiệu nhận biết
                </h4>
                <ul className="space-y-2 text-[15px] text-slate-700 list-disc pl-5">
                  {activeLesson.whenToRecognize.map((item, i) => (
                    <li key={i} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2.5">
                  Cách giải cần nhớ
                </h4>
                <div className={`rounded-xl ${meta.bg} border ${meta.border} p-4 space-y-2`}>
                  {activeLesson.formulaSteps.map((step, i) => (
                    <p key={i} className="text-sm font-medium text-slate-800 leading-relaxed">
                      {step}
                    </p>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#FFF7E8] border border-[#F3DEC0] p-4">
                <p className="text-xs font-bold text-[#9A5509] mb-1">
                  Lưu ý lỗi hay gặp
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeLesson.commonMistake}
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">
                  {activeLesson.exampleTitle}
                </h4>
                <p className="text-[15px] font-medium text-slate-800 bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 leading-relaxed">
                  {activeLesson.exampleProblem}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-bold text-slate-900">
                  Bài giải mẫu
                </h4>
                <ol className="space-y-2 text-[15px] text-slate-700 list-decimal pl-5">
                  {activeLesson.exampleSolution.map((line, i) => (
                    <li key={i} className="leading-relaxed">
                      {line}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="pt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onPracticeCategory(activeLesson.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#175C8E] text-white text-sm font-semibold hover:bg-[#124B74] transition-colors cursor-pointer"
                >
                  Luyện dạng toán này
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("tutor")}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Hỏi thêm Trợ lý AI
                </button>
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* Polya Reference Footer */}
      <section className="border-t border-slate-200 pt-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">
          Nhắc nhanh quy trình 4 bước trước khi đặt bút
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {POLYA_STEPS.map((s) => (
            <div key={s.step} className="rounded-xl bg-white border border-slate-200 p-4">
              <span className="font-mono text-xs font-semibold text-[#175C8E]">
                Bước {s.step}
              </span>
              <p className="mt-1 text-sm font-bold text-slate-900">{s.title}</p>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
