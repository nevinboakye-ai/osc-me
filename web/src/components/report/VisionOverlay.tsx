"use client";

import { useId } from "react";
import type { CriterionResult, LedgerObservation } from "@/lib/engine/types";
import { ZONES, type Manoeuvre } from "@/lib/station/respiratory";
import { STATUS, TONE_COLOUR } from "./model";
import { cellsFromObservation, criterionFor, sideOnScreen, viewOf, type Cell, type Side } from "./coverage";

const TARGET: Record<Manoeuvre, string> = {
  positioning: "Patient at about 45°",
  asterixis: "Arms out, wrists cocked back",
  tracheal_position: "Suprasternal notch",
  chest_expansion_front: "Lower ribs, thumbs meeting",
  chest_expansion_back: "Lower ribs, thumbs meeting",
  percussion_front: "All 3 zones, both sides",
  auscultation_front: "All 3 zones, both sides",
  percussion_back: "All 3 zones, both sides",
  auscultation_back: "All 3 zones, both sides",
};

/** Observations to draw at this moment: those with location hints, around their time window. */
export function activeSpatial(observations: LedgerObservation[], t: number) {
  return observations.filter((o) => (o.region || o.contacts?.length) && o.seen && t >= o.startSec - 0.6 && t <= o.endSec + 1.2);
}

/**
 * Draws where the AI located the patient and each contact, over the video's picture area (w x h pixels).
 * Approximate and display-only: marks come from the observations, never from these positions.
 */
export function VisionOverlay({ w, h, t, observations, criteria }: { w: number; h: number; t: number; observations: LedgerObservation[]; criteria: CriterionResult[] }) {
  const uid = useId().replace(/:/g, "");
  const active = activeSpatial(observations, t);
  if (!active.length || w < 10) return null;

  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs>
        <pattern id={`${uid}-miss`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="var(--color-partial)" fillOpacity=".18" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="var(--color-partial)" strokeOpacity=".85" strokeWidth="2" />
        </pattern>
        <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {active.map((o) => {
        const crit = criterionFor(o.manoeuvre);
        const result = criteria.find((c) => c.id === crit?.id);
        const tone = result ? STATUS[result.status].tone : "seen";
        const colour = TONE_COLOUR[tone === "neutral" ? "seen" : tone];
        const view = viewOf(o.manoeuvre);
        const zoned = crit?.coverage === "sides_zones" && view;
        const ended = t > o.endSec;
        const box = o.region ? { x: o.region[1] * w, y: o.region[0] * h, bw: (o.region[3] - o.region[1]) * w, bh: (o.region[2] - o.region[0]) * h } : null;
        const contacts = (o.contacts ?? []).filter((c) => c.sec <= t + 0.2);
        const latest = contacts.at(-1);
        const done = cellsFromObservation(o, t);

        return (
          <g key={o.id} style={{ animation: "fade-in 400ms var(--ease-out-expo) both" }}>
            {box && (
              <>
                {zoned ? (
                  <ZoneGrid box={box} view={view} done={done} ended={ended} miss={`url(#${uid}-miss)`} />
                ) : (
                  <rect x={box.x} y={box.y} width={box.bw} height={box.bh} rx="10" fill={colour} fillOpacity=".10" />
                )}
                <Corners {...box} colour={zoned ? "rgb(255 255 255 / 0.9)" : colour} />
                <foreignObject x={Math.max(0, Math.min(box.x, w - 300))} y={Math.max(2, box.y - 30)} width="300" height="28">
                  <div className="flex">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-black/60 px-2.5 py-1 text-[11.5px] font-medium text-white backdrop-blur-md">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: colour }} />
                      Target: {TARGET[o.manoeuvre]}
                    </span>
                  </div>
                </foreignObject>
              </>
            )}
            {contacts.length > 1 && (
              <polyline points={contacts.map((c) => `${c.x * w},${c.y * h}`).join(" ")} fill="none" stroke="white" strokeOpacity=".45" strokeWidth="1.5" strokeDasharray="4 4" />
            )}
            {contacts.map((c, i) => {
              const isLatest = c === latest && t - c.sec < 4 && !ended;
              return (
                <g key={i} transform={`translate(${c.x * w} ${c.y * h})`}>
                  {isLatest && <circle r="16" fill="none" stroke="white" strokeWidth="2" style={{ animation: "pulse-ring 1.4s ease-out infinite" }} />}
                  <circle r={isLatest ? 8 : 6} fill={zoned ? "var(--color-brand-400)" : colour} stroke="white" strokeWidth="2" filter={`url(#${uid}-glow)`} style={{ animation: "pop-in 300ms var(--ease-out-expo) both" }} />
                  {zoned && <text y="-11" textAnchor="middle" fontSize="10" fontWeight="700" fill="white" style={{ paintOrder: "stroke", stroke: "rgb(0 0 0 / 0.6)", strokeWidth: 3 }}>{i + 1}</text>}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

function ZoneGrid({ box, view, done, ended, miss }: { box: { x: number; y: number; bw: number; bh: number }; view: "front" | "back"; done: Set<Cell>; ended: boolean; miss: string }) {
  const rowH = box.bh / 3, colW = box.bw / 2;
  return (
    <g>
      {ZONES.map((z, zi) =>
        (["right", "left"] as Side[]).map((s) => {
          const col = sideOnScreen(s, view) === "screen-left" ? 0 : 1;
          const key = `${s}:${z}` as Cell;
          const on = done.has(key);
          const x = box.x + col * colW, y = box.y + zi * rowH;
          return (
            <g key={key}>
              <rect x={x + 2} y={y + 2} width={colW - 4} height={rowH - 4} rx="8"
                fill={on ? "var(--color-seen)" : ended ? miss : "white"} fillOpacity={on ? 0.32 : ended ? 1 : 0.04}
                stroke={on ? "var(--color-seen)" : ended ? "var(--color-partial)" : "white"} strokeOpacity={on ? 0.95 : ended ? 0.9 : 0.45}
                strokeWidth={on ? 2 : 1.2} strokeDasharray={on ? undefined : "5 4"} style={{ transition: "all 350ms var(--ease-out-expo)" }} />
              {ended && !on && (
                <text x={x + colW / 2} y={y + rowH / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="white" style={{ paintOrder: "stroke", stroke: "rgb(0 0 0 / 0.55)", strokeWidth: 3 }}>Missed</text>
              )}
            </g>
          );
        }),
      )}
      {(["right", "left"] as Side[]).map((s) => {
        const col = sideOnScreen(s, view) === "screen-left" ? 0 : 1;
        return (
          <text key={s} x={box.x + col * colW + colW / 2} y={box.y + box.bh + 15} textAnchor="middle" fontSize="11" fontWeight="600" fill="white"
            style={{ paintOrder: "stroke", stroke: "rgb(0 0 0 / 0.55)", strokeWidth: 3 }}>
            {colW >= 96 ? `Patient's ${s}` : s === "right" ? "R" : "L"}
          </text>
        );
      })}
    </g>
  );
}

function Corners({ x, y, bw, bh, colour }: { x: number; y: number; bw: number; bh: number; colour: string }) {
  const l = Math.min(18, bw / 4, bh / 4);
  const d = [
    `M${x} ${y + l} V${y} H${x + l}`, `M${x + bw - l} ${y} H${x + bw} V${y + l}`,
    `M${x + bw} ${y + bh - l} V${y + bh} H${x + bw - l}`, `M${x + l} ${y + bh} H${x} V${y + bh - l}`,
  ].join(" ");
  return <path d={d} fill="none" stroke={colour} strokeWidth="2.5" strokeLinecap="round" />;
}
