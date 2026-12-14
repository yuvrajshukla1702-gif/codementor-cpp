import { useMemo } from "react";
import { plotPoints, WINDOW } from "@/lib/frame-times";

type Props = {
  times: number[];
  peak: number;
  budget: number;
  start: number;
  select: (start: number) => void;
};

export function FrameChart({ times, peak, budget, start, select }: Props) {
  const points = useMemo(() => plotPoints(times), [times]);
  const max = Math.ceil(Math.max(peak, budget) * 1.08 / 4000) * 4000;
  const y = (us: number) => 200 - 200 * us / max;
  const width = 800 / times.length;
  const path = "M0 " + y(points[0].time) +
    points.map(p => " L" + (p.index + 0.5) * width + " " + y(p.time)).join("") +
    " H800";
  const end = Math.min(start + WINDOW, times.length);
  const peakIndex = times.indexOf(peak);
  return (
    <div>
      <div className="mt-7 mb-3 ml-10 mr-2">
        <div className="relative h-52 sm:h-64">
          {[0, 1, 2, 3, 4].map(i => (
            <div key={i} className="absolute w-full border-t border-[var(--line)]" style={{ top: i * 25 + "%" }}>
              <span className="absolute right-[calc(100%+10px)] -translate-y-1/2 font-mono text-[10px] text-[var(--muted)]">
                {max / 4000 * (4 - i)}
              </span>
            </div>
          ))}
          <svg viewBox="0 0 800 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <linearGradient id="traceFill" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="var(--accent)" stopOpacity=".34" />
                <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={path + " V200 H0 Z"} fill="url(#traceFill)" />
            <rect x={start * width} width={(end - start) * width} height="200" fill="var(--accent-2)" opacity=".16" />
            <path d={"M" + start * width + " 0v200 M" + end * width + " 0v200"} stroke="var(--accent-2)" />
            <path className="lab-wave" pathLength="1" d={path} fill="none" stroke="var(--accent)" vectorEffect="non-scaling-stroke" strokeWidth="1.8" strokeLinejoin="round" />
            <path d={"M0 " + y(budget) + " H800"} stroke="var(--warn)" vectorEffect="non-scaling-stroke" strokeDasharray="5 5" strokeWidth="1.5" />
          </svg>
          <span className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-[var(--panel)] bg-[var(--accent)]"
            style={{ top: y(peak) / 2 + "%", left: (peakIndex + 0.5) * 100 / times.length + "%" }} />
          <button aria-label="Select frames for practice or press Enter for the next section"
            onClick={event => {
              if (event.detail === 0) {
                select(end === times.length ? 0 : end);
                return;
              }
              const bounds = event.currentTarget.getBoundingClientRect();
              const fraction = (event.clientX - bounds.left) / bounds.width;
              const frame = Math.max(0, Math.min(times.length - 1, Math.floor(fraction * times.length)));
              select(Math.floor(frame / WINDOW) * WINDOW);
            }}
            className="absolute inset-0 h-full w-full cursor-crosshair disabled:cursor-default"
            disabled={times.length <= WINDOW}
          />
        </div>
        <div className="mt-3 flex justify-between font-mono text-[11px] text-[var(--muted)]">
          <span>Frame 1</span>
          {times.length > 2 && <span>{Math.ceil(times.length / 2)}</span>}
          {times.length > 1 && <span>{times.length}</span>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--muted)]">
        <span className="flex items-center gap-2"><span className="h-0.5 w-4 bg-[var(--accent)]" />
          {points.length < times.length ? "Peak per " + Math.ceil(times.length / 800) + " frames" : "Frame time"} (ms)
        </span>
        <span className="flex items-center gap-2"><span className="w-4 border-t-2 border-dashed border-[var(--warn)]" />
          {(budget / 1000).toFixed(2)} ms budget
        </span>
        <span className="flex items-center gap-2"><span className="size-2.5 border border-[var(--accent-2)] bg-sky-400/20" />Practice frames</span>
      </div>
    </div>
  );
}
