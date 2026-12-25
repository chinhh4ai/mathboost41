import { CheckCircle2, FlaskConical, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { formatNumber, onlyDigits } from "../../shared/grade.ts";
import type { BarModelSpec, SolutionItem } from "../../shared/types.ts";

/** Đáp số dạng điền khuyết: "Ngăn trên: [____] quyển". Ô chỉ nhận chữ số. */
export function AnswerBlanks({ slots, values, onChange, results, disabled, idPrefix }: {
  slots: { label: string; unit: string }[];
  values: string[];
  onChange: (values: string[]) => void;
  results?: boolean[];
  disabled?: boolean;
  idPrefix: string;
}) {
  return (
    <div className="space-y-2.5">
      {slots.map((slot, i) => {
        const state = results?.[i];
        const id = `${idPrefix}-${i}`;
        return (
          <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <label htmlFor={id} className="text-base font-semibold text-slate-900 sm:min-w-40">{slot.label}:</label>
            <span className="inline-flex items-center gap-2.5">
              <input
                id={id}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                disabled={disabled}
                value={formatNumber(values[i] ?? "")}
                onChange={(e) => onChange(slots.map((_, j) => (j === i ? onlyDigits(e.target.value) : values[j] ?? "")))}
                placeholder="…………"
                className={`w-36 rounded-t-md border-0 border-b-2 bg-slate-50 px-3 py-2 text-center text-lg font-semibold tabular-nums disabled:opacity-100 ${
                  state === undefined ? "border-brand" : state ? "border-emerald-600 bg-emerald-50" : "border-rose-600 bg-rose-50"
                }`}
              />
              <span className="text-base text-slate-700">{slot.unit}</span>
              {state === true && <CheckCircle2 className="size-5 text-emerald-700" aria-label="Đúng" />}
              {state === false && <XCircle className="size-5 text-rose-700" aria-label="Chưa đúng" />}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Bài giải trình bày như trong vở ô li. */
export function SolutionSheet({ items, answer, check }: { items: SolutionItem[]; answer: string; check?: string }) {
  return (
    <div>
      <div className="o-li rounded-xl border border-slate-200 px-4 py-4 text-[15px] font-medium text-[#1b3f73] sm:px-6">
        <p className="text-center font-bold underline underline-offset-4">Bài giải</p>
        {items.map((s, i) => (
          <div key={i} className="mt-2">
            <p>{s.label}</p>
            <p className="pl-6 font-semibold sm:pl-10">{s.expression}</p>
          </div>
        ))}
        <div className="mt-3 flex gap-2 pl-6 sm:pl-16">
          <span className="font-bold whitespace-nowrap underline underline-offset-4">Đáp số:</span>
          <span>{answer.split("; ").map((line) => <span key={line} className="block">{line}</span>)}</span>
        </div>
      </div>
      {check && <p className="mt-2 text-sm text-slate-600"><b>Thử lại:</b> {check}</p>}
    </div>
  );
}

export function BarModel({ spec }: { spec: BarModelSpec }) {
  const max = Math.max(spec.topParts, spec.bottomParts, 1);
  const rows = [
    { label: spec.topLabel, parts: spec.topParts, ask: spec.topAskLabel, fill: "bg-[#dceeff] border-[#9ec5ec]" },
    { label: spec.bottomLabel, parts: spec.bottomParts, ask: spec.bottomAskLabel, fill: "bg-[#dcf5e5] border-[#a5dfba]" },
  ];
  const small = Math.min(spec.topParts, spec.bottomParts);
  return (
    <figure className="rounded-xl border border-slate-200 bg-slate-50 p-4" aria-label="Sơ đồ đoạn thẳng">
      <figcaption className="mb-3 flex justify-between text-sm font-semibold text-slate-700">
        <span>Sơ đồ đoạn thẳng</span>
        {spec.totalLabel && <span className="text-brand">Tổng: {spec.totalLabel}</span>}
      </figcaption>
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[88px_1fr] items-center gap-3 sm:grid-cols-[120px_1fr]">
            <span className="text-sm font-medium text-slate-800">{r.label}</span>
            <div className="flex h-8 w-full">
              <div className={`flex items-center justify-center rounded-md border text-xs font-semibold text-slate-700 ${r.fill}`} style={{ width: `${(small / max) * 100}%` }}>{r.ask}</div>
              {spec.diffLabel && r.parts > small && (
                <div className="ml-0.5 flex min-w-fit items-center justify-center rounded-md border border-[#ecc882] bg-[#fdecc8] px-1.5 text-xs font-semibold whitespace-nowrap text-amber-ink" style={{ width: `${((r.parts - small) / max) * 100}%` }}>{spec.diffLabel}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}

/** Nhãn cho dữ liệu sinh tự động. Gắn với cột is_demo trong cơ sở dữ liệu, xóa dữ liệu mẫu là hết. */
export function DemoTag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-amber-line bg-amber-soft px-1.5 py-0.5 text-xs font-semibold text-amber-ink">
      <FlaskConical className="size-3" aria-hidden /> Dữ liệu mẫu
    </span>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}
          className={`rounded-md px-3 py-1.5 text-sm font-semibold ${value === o.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">{children}</p> : null;
}

export function PageTitle({ title, children, ink = "text-brand", kicker }: { title: string; children?: ReactNode; ink?: string; kicker?: string }) {
  return (
    <div>
      {kicker && <p className={`mb-1 text-sm font-semibold ${ink}`}>{kicker}</p>}
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      {children && <p className="mt-2 max-w-2xl text-base text-slate-600">{children}</p>}
    </div>
  );
}
