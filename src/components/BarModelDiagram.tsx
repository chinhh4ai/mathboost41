import { BarModelSpec } from "../types";

interface BarModelDiagramProps {
  spec: BarModelSpec;
}

export function BarModelDiagram({ spec }: BarModelDiagramProps) {
  const maxParts = Math.max(spec.topParts, spec.bottomParts, 1);
  const topWidthPct = Math.round((spec.topParts / maxParts) * 100);
  const bottomWidthPct = Math.round((spec.bottomParts / maxParts) * 100);
  const isDiscreteRatio = spec.type === "sum-ratio" || spec.type === "diff-ratio" || spec.type === "unit";

  return (
    <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <span className="text-xs font-medium text-slate-600">
          Sơ đồ đoạn thẳng minh họa
        </span>
        {spec.totalLabel && (
          <span className="text-xs font-mono font-semibold text-[#175C8E] tabular-nums">
            {spec.totalLabel}
          </span>
        )}
      </div>

      <div className="space-y-3.5">
        {/* Top Row */}
        <div className="grid grid-cols-[96px_1fr] sm:grid-cols-[120px_1fr] items-center gap-3">
          <span className="text-sm font-medium text-slate-700 truncate" title={spec.topLabel}>
            {spec.topLabel}
          </span>
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="h-8 flex overflow-hidden rounded-md border border-[#9EC5EC] bg-[#DCEEFF] transition-all duration-200"
              style={{ width: `${topWidthPct}%`, minWidth: "48px" }}
            >
              {isDiscreteRatio &&
                Array.from({ length: Math.max(1, Math.round(spec.topParts)) }).map((_, i) => (
                  <div
                    key={i}
                    className={`flex-1 h-full ${i > 0 ? "border-l border-[#9EC5EC]" : ""}`}
                  />
                ))}
            </div>
            {spec.diffLabel && spec.topParts > spec.bottomParts && (
              <span className="text-xs font-mono font-medium text-[#9A5509] whitespace-nowrap tabular-nums">
                + {spec.diffLabel}
              </span>
            )}
          </div>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-[96px_1fr] sm:grid-cols-[120px_1fr] items-center gap-3">
          <span className="text-sm font-medium text-slate-700 truncate" title={spec.bottomLabel}>
            {spec.bottomLabel}
          </span>
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="h-8 flex overflow-hidden rounded-md border border-[#A5DFBA] bg-[#DCF5E5] transition-all duration-200"
              style={{ width: `${bottomWidthPct}%`, minWidth: "48px" }}
            >
              {isDiscreteRatio &&
                Array.from({ length: Math.max(1, Math.round(spec.bottomParts)) }).map((_, i) => (
                  <div
                    key={i}
                    className={`flex-1 h-full ${i > 0 ? "border-l border-[#A5DFBA]" : ""}`}
                  />
                ))}
            </div>
            {spec.diffLabel && spec.bottomParts >= spec.topParts && (
              <span className="text-xs font-mono font-medium text-[#9A5509] whitespace-nowrap tabular-nums">
                + {spec.diffLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      {spec.highlightText && (
        <p className="mt-3 text-xs font-mono text-slate-600 tabular-nums">
          Ghi nhớ: {spec.highlightText}
        </p>
      )}
    </div>
  );
}
