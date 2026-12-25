import { useId, useRef, useState } from "react";
import type { CompetencyLevel } from "../../shared/types.ts";
import { pct } from "../lib/api.ts";

const BLUE = "#257de0";
export const LEVEL_COLOR: Record<CompetencyLevel, string> = { "Hoàn thành tốt": "#008a17", "Hoàn thành": "#257de0", "Cần cố gắng": "#f47230" };
export const LEVELS = Object.keys(LEVEL_COLOR) as CompetencyLevel[];

/** Tỉ lệ đúng theo tuần: một đường, di chuột hoặc phím mũi tên để xem từng tuần. */
export function TrendChart({ data }: { data: { label: string; accuracy: number | null; count: number; participants: number }[] }) {
  const [at, setAt] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const title = useId();
  const W = 720, H = 240, L = 44, R = 52, T = 14, B = 30;
  const x = (i: number) => L + (data.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (data.length - 1));
  const y = (v: number) => T + (1 - v) * (H - T - B);
  const pts = data.map((d, i) => [x(i), y(d.accuracy ?? 0)] as const);
  const line = pts.map(([a, b], i) => `${i ? "L" : "M"}${a},${b}`).join("");
  const every = Math.ceil(data.length / 8);
  const last = data.length - 1;
  const d = at === null ? null : data[at];
  return (
    <div className="relative">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-labelledby={title} tabIndex={0}
        onPointerMove={(e) => {
          const r = svg.current!.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          setAt(pts.reduce((best, p, i) => (Math.abs(p[0] - px) < Math.abs(pts[best][0] - px) ? i : best), 0));
        }}
        onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onFocus={() => setAt(last)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setAt((i) => Math.max(0, (i ?? last) - 1));
          if (e.key === "ArrowRight") setAt((i) => Math.min(last, (i ?? last) + 1));
        }}>
        <title id={title}>{`Tỉ lệ làm đúng theo tuần, từ ${pct(data[0].accuracy)} đến ${pct(data[last].accuracy)}`}</title>
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v ? "#e7e7e7" : "#c2c2c2"} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#666">{v * 100}%</text>
          </g>
        ))}
        {data.map((w, i) => i % every === 0 && <text key={w.label} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fill="#666">{w.label}</text>)}
        <path d={`${line}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`} fill={BLUE} opacity="0.1" />
        <path d={line} fill="none" stroke={BLUE} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {at !== null && <line x1={x(at)} x2={x(at)} y1={T} y2={y(0)} stroke="#666" />}
        {[...new Set([last, at ?? last])].map((i) => <circle key={i} cx={pts[i][0]} cy={pts[i][1]} r="5" fill={BLUE} stroke="#fff" strokeWidth="2" />)}
        <text x={x(last) + 10} y={pts[last][1] + 4} fontSize="14" fontWeight="600" fill="#191919">{pct(data[last].accuracy)}</text>
      </svg>
      {d && at !== null && (
        <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm whitespace-nowrap shadow-md"
          style={{ left: `${Math.min(84, Math.max(16, (x(at) / W) * 100))}%` }}>
          <b className="text-base">{pct(d.accuracy)}</b> làm đúng
          <span className="block text-slate-600">Tuần từ {d.label}: {d.count} bài của {d.participants} em</span>
        </div>
      )}
    </div>
  );
}

export function BarList({ data, unit }: { data: { key: string; label: string; accuracy: number | null; count: number }[]; unit: string }) {
  return (
    <ul className="space-y-3.5">
      {data.map((d) => (
        <li key={d.key} title={`${d.label}: ${pct(d.accuracy)} đúng, ${d.count} ${unit}`}>
          <p className="mb-1 flex items-baseline justify-between gap-3 text-sm"><span className="font-medium">{d.label}</span><span className="text-slate-600 tabular-nums">{d.count} {unit}</span></p>
          <div className="flex items-center gap-2">
            <div className="h-4 flex-1"><div className="h-4 rounded-r-sm" style={{ width: `${(d.accuracy ?? 0) * 100}%`, background: BLUE }} /></div>
            <b className="w-11 text-right text-sm tabular-nums">{pct(d.accuracy)}</b>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function LevelBars({ data }: { data: { key: string; label: string; counts: Record<CompetencyLevel, number>; total: number }[] }) {
  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {LEVELS.map((l) => <li key={l} className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm" style={{ background: LEVEL_COLOR[l] }} aria-hidden />{l}</li>)}
      </ul>
      <ul className="space-y-3">
        {data.map((m) => (
          <li key={m.key} className="grid grid-cols-[76px_1fr] items-center gap-3 text-sm">
            <span className="font-medium">{m.label}</span>
            <div className="flex h-7 gap-0.5">
              {LEVELS.filter((l) => m.counts[l]).map((l) => (
                <div key={l} tabIndex={0} title={`${l}: ${m.counts[l]}/${m.total} em`} aria-label={`${l}: ${m.counts[l]} trên ${m.total} em`}
                  className="flex items-center rounded-sm pl-2 text-sm font-semibold text-white hover:brightness-110" style={{ width: `${(m.counts[l] / m.total) * 100}%`, background: LEVEL_COLOR[l], color: l === "Cần cố gắng" ? "#191919" : "#fff" }}>
                  {m.counts[l] / m.total > 0.05 && m.counts[l]}
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <span className="text-slate-500">–</span>;
  const p = values.map((v, i) => [2 + (i * 72) / (values.length - 1), 20 - v * 16]);
  return (
    <svg width="78" height="22" aria-hidden>
      <polyline points={p.map((q) => q.join(",")).join(" ")} fill="none" stroke="#9a9a9a" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx={p.at(-1)![0]} cy={p.at(-1)![1]} r="2.5" fill={BLUE} />
    </svg>
  );
}

export function LevelTag({ level }: { level: CompetencyLevel | null }) {
  if (!level) return <span className="text-slate-500">Chưa có</span>;
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><span className="size-2.5 rounded-full" style={{ background: LEVEL_COLOR[level] }} aria-hidden />{level}</span>;
}
