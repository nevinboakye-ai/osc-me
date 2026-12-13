"use client";

import { useId } from "react";
import { ZONES, type Zone } from "@/lib/station/respiratory";
import { cx } from "@/components/ui";
import { sideOnScreen, type Cell, type Side } from "./coverage";

const BANDS: Record<Zone, [number, number]> = { upper: [60, 104], middle: [104, 146], lower: [146, 192] };
// The lung on the left of the picture; the other is its mirror image.
const LUNG = "M95 60 C76 58 60 80 57 118 C55 150 58 176 64 190 C76 188 90 182 95 172 Z";
const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${200 - Number(x)} ${y}`);

export type BodyTarget = "neck" | "lowerRibs" | null;

/**
 * Schematic torso, front or back, with upper, middle and lower zones on each side.
 * Green = the evidence shows contact there. Amber hatching = needed for full marks but not seen.
 */
export function BodyMap({
  view, covered, required = false, target = null, targetTone = "seen", dark = false, className, label = true, pulse,
}: {
  view: "front" | "back";
  covered: Set<Cell>;
  /** Whether every zone on both sides is needed (percussion, auscultation). */
  required?: boolean;
  target?: BodyTarget;
  targetTone?: "seen" | "partial" | "said" | "neutral";
  dark?: boolean;
  className?: string;
  label?: boolean;
  /** A cell to pulse, e.g. the latest contact during playback. */
  pulse?: Cell | null;
}) {
  const uid = useId().replace(/:/g, "");
  const ink = dark ? "rgb(255 255 255 / 0.16)" : "var(--color-ink-200)";
  const body = dark ? "rgb(255 255 255 / 0.05)" : "var(--color-mist)";
  const text = dark ? "rgb(255 255 255 / 0.55)" : "var(--color-ink-500)";
  const lungs: Record<"screen-left" | "screen-right", string> = { "screen-left": LUNG, "screen-right": mirror(LUNG) };
  const toneColour = { seen: "var(--color-seen)", partial: "var(--color-partial)", said: "var(--color-said)", neutral: dark ? "rgb(255 255 255 / 0.5)" : "var(--color-ink-300)" }[targetTone];

  const cells = ZONES.flatMap((z) => (["right", "left"] as Side[]).map((s) => ({ z, s, key: `${s}:${z}` as Cell, screen: sideOnScreen(s, view) })));

  return (
    <svg viewBox="0 0 200 236" className={cx("select-none", className)} role="img"
      aria-label={`${view === "front" ? "Front" : "Back"} of chest. Covered: ${[...covered].map((c) => c.replace(":", " ")).join(", ") || "none"}.`}>
      <defs>
        {(["screen-left", "screen-right"] as const).map((k) => (
          <clipPath key={k} id={`${uid}-${k}`}><path d={lungs[k]} /></clipPath>
        ))}
        <pattern id={`${uid}-miss`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--color-partial)" fillOpacity={dark ? 0.12 : 0.1} />
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-partial)" strokeOpacity=".7" strokeWidth="1.6" />
        </pattern>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" stopColor="var(--color-seen)" stopOpacity=".55" />
          <stop offset="1" stopColor="var(--color-seen)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Silhouette */}
      <circle cx="100" cy="20" r="15" fill={body} stroke={ink} strokeWidth="1.5" />
      <path d="M90 34 L90 44 Q100 48 110 44 L110 34" fill={body} stroke={ink} strokeWidth="1.5" />
      <path d="M100 44 C70 44 46 48 38 60 C30 74 34 110 38 150 C40 180 42 204 46 220 Q100 232 154 220 C158 204 160 180 162 150 C166 110 170 74 162 60 C154 48 130 44 100 44 Z"
        fill={body} stroke={ink} strokeWidth="1.5" />
      {view === "back" ? (
        <path d="M100 50 L100 220" stroke={ink} strokeWidth="1.2" strokeDasharray="2 4" />
      ) : (
        <path d="M92 52 Q100 56 108 52 M100 56 L100 150" stroke={ink} strokeWidth="1.2" fill="none" />
      )}

      {/* Zones */}
      {cells.map(({ z, key, screen }) => {
        const [y0, y1] = BANDS[z];
        const on = covered.has(key);
        const fill = on ? "var(--color-seen)" : required ? `url(#${uid}-miss)` : "transparent";
        return (
          <g key={key} clipPath={`url(#${uid}-${screen})`}>
            <rect x={screen === "screen-left" ? 40 : 100} y={y0} width="60" height={y1 - y0} fill={fill} fillOpacity={on ? (dark ? 0.75 : 0.8) : 1}
              style={{ transition: "fill-opacity 300ms var(--ease-out-expo)" }} />
            {pulse === key && (
              <circle cx={screen === "screen-left" ? 76 : 124} cy={(y0 + y1) / 2} r="18" fill={`url(#${uid}-glow)`}
                style={{ transformOrigin: `${screen === "screen-left" ? 76 : 124}px ${(y0 + y1) / 2}px`, animation: "pulse-ring 1.4s ease-out infinite" }} />
            )}
          </g>
        );
      })}
      {(["screen-left", "screen-right"] as const).map((k) => (
        <path key={k} d={lungs[k]} fill="none" stroke={dark ? "rgb(255 255 255 / 0.35)" : "var(--color-ink-300)"} strokeWidth="1.3" />
      ))}
      {/* Zone dividers */}
      {[104, 146].map((y) => (
        <line key={y} x1="54" x2="146" y1={y} y2={y} stroke={dark ? "rgb(255 255 255 / 0.18)" : "var(--color-ink-200)"} strokeDasharray="3 3" />
      ))}

      {target === "neck" && <TargetDot cx={100} cy={46} colour={toneColour} />}
      {target === "lowerRibs" && (
        <g>
          <TargetDot cx={70} cy={178} colour={toneColour} />
          <TargetDot cx={130} cy={178} colour={toneColour} />
          <path d="M78 178 H122" stroke={toneColour} strokeWidth="1.5" strokeDasharray="3 3" />
        </g>
      )}

      {label && (
        <g fontSize="11" fontWeight="600" fill={text} fontFamily="var(--font-sans)">
          <text x="22" y="120" textAnchor="middle">{sideOnScreen("right", view) === "screen-left" ? "R" : "L"}</text>
          <text x="178" y="120" textAnchor="middle">{sideOnScreen("right", view) === "screen-left" ? "L" : "R"}</text>
        </g>
      )}
    </svg>
  );
}

function TargetDot({ cx, cy, colour }: { cx: number; cy: number; colour: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="9" fill={colour} fillOpacity=".18" />
      <circle cx={cx} cy={cy} r="4.5" fill={colour} />
    </g>
  );
}
