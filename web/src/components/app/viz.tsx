"use client";

import { useEffect, useId, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";

/** Number that counts up from zero when it first appears. */
export function CountUp({ value, duration = 1.1, suffix = "" }: { value: number; duration?: number; suffix?: string }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => `${Math.round(v)}${suffix}`);
  useEffect(() => {
    const c = animate(mv, value, { duration, ease: [0.16, 1, 0.3, 1] });
    return () => c.stop();
  }, [mv, value, duration]);
  return <motion.span className="tnum">{rounded}</motion.span>;
}

/** Circular score with an animated sweep. value is 0..1. */
export function ScoreRing({ value, size = 112, stroke = 10, dark = false, children }: { value: number; size?: number; stroke?: number; dark?: boolean; children?: React.ReactNode }) {
  const id = useId().replace(/:/g, "");
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={dark ? "rgb(255 255 255 / 0.1)" : "var(--color-mist)"} strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(1, value))) }}
          transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.1 }} />
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={dark ? "#7fd3d2" : "#3fb1b4"} />
            <stop offset="1" stopColor={dark ? "#14898f" : "#0b5d63"} />
          </linearGradient>
        </defs>
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}

/** Smooth line of scores (0-100) with a gradient fill that draws itself in. */
export function TrendChart({ points, height = 96 }: { points: number[]; height?: number }) {
  const id = useId().replace(/:/g, "");
  const [w, setW] = useState(320);
  const ref = (el: HTMLDivElement | null) => { if (el && el.clientWidth && el.clientWidth !== w) setW(el.clientWidth); };
  if (points.length === 0) return null;
  const pad = 8;
  const xs = points.map((_, i) => (points.length === 1 ? w / 2 : pad + (i * (w - pad * 2)) / (points.length - 1)));
  const ys = points.map((p) => pad + (1 - p / 100) * (height - pad * 2));
  let d = `M${xs[0]} ${ys[0]}`;
  for (let i = 1; i < xs.length; i++) {
    const mx = (xs[i - 1] + xs[i]) / 2;
    d += ` C${mx} ${ys[i - 1]} ${mx} ${ys[i]} ${xs[i]} ${ys[i]}`;
  }
  const area = `${d} L${xs.at(-1)} ${height} L${xs[0]} ${height} Z`;
  return (
    <div ref={ref} className="w-full">
      <svg viewBox={`0 0 ${w} ${height}`} className="block w-full overflow-visible" style={{ height }} aria-label={`Scores: ${points.join("%, ")}%`}>
        <defs>
          <linearGradient id={`${id}-a`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#14898f" stopOpacity=".28" />
            <stop offset="1" stopColor="#14898f" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[25, 50, 75].map((g) => <line key={g} x1="0" x2={w} y1={pad + (1 - g / 100) * (height - pad * 2)} y2={pad + (1 - g / 100) * (height - pad * 2)} stroke="var(--color-line)" strokeDasharray="3 4" />)}
        <motion.path d={area} fill={`url(#${id}-a)`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.5 }} />
        <motion.path d={d} fill="none" stroke="#0e7279" strokeWidth="2.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} />
        {xs.map((x, i) => (
          <motion.circle key={i} cx={x} cy={ys[i]} r={i === xs.length - 1 ? 5 : 3.5} fill="white" stroke="#0e7279" strokeWidth="2.5"
            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + (i / xs.length) * 0.9, type: "spring", damping: 14 }} style={{ transformOrigin: `${x}px ${ys[i]}px` }} />
        ))}
      </svg>
    </div>
  );
}
