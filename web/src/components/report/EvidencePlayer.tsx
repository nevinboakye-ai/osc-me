"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Pause, Play, VideoOff } from "lucide-react";
import { fmt } from "@/lib/ai/schema";
import { cx } from "@/components/ui";
import { STATUS, TONE_COLOUR, type ReportData } from "./model";

export interface PlayerHandle {
  seek(sec: number): void;
}

export function EvidencePlayer({ data, selectedId, onSelect, ref }: { data: ReportData; selectedId: string; onSelect: (id: string) => void; ref?: Ref<PlayerHandle> }) {
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);

  const segs = data.result.criteria.filter((c) => c.kind === "physical" && c.startSec !== undefined);
  const lastEvent = Math.max(
    0,
    ...data.ledger.observations.map((o) => o.endSec),
    ...data.ledger.speech.map((s) => s.timeSec),
  );
  const total = Math.max(videoDuration ?? data.durationSec ?? 0, lastEvent + 15, 60);

  useImperativeHandle(ref, () => ({
    seek(sec: number) {
      setTime(sec);
      const v = video.current;
      if (v) {
        v.currentTime = Math.max(0, sec - 1);
        v.play().catch(() => undefined);
      }
    },
  }));

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const onTime = () => setTime(v.currentTime);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onMeta = () => Number.isFinite(v.duration) && setVideoDuration(v.duration);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("loadedmetadata", onMeta);
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("loadedmetadata", onMeta);
    };
  }, []);

  const current = segs.find((c) => time >= (c.startSec ?? 0) - 0.5 && time <= (c.endSec ?? c.startSec ?? 0) + 0.5);
  const sel = data.result.criteria.find((c) => c.id === selectedId);
  const caption = current ?? sel;

  return (
    <div className="overflow-hidden rounded-2xl bg-ink-950 shadow-lift ring-1 ring-black/5">
      <div className="relative aspect-video bg-ink-950">
        {data.videoUrl ? (
          <video ref={video} src={data.videoUrl} className="h-full w-full object-contain" playsInline controls preload="metadata" />
        ) : (
          <Placeholder note={data.videoNote} region={(caption && regionOf(caption.id)) || "front"} />
        )}
        {caption && (
          <div className="pointer-events-none absolute left-3 right-3 top-3 flex">
            <div className="flex items-center gap-2 rounded-full bg-black/55 py-1.5 pl-2.5 pr-3.5 text-[12.5px] text-white backdrop-blur-md">
              <span className="h-2 w-2 rounded-full" style={{ background: TONE_COLOUR[STATUS[caption.status].tone] }} />
              <span className="font-medium">{caption.title}</span>
              <span className="text-white/60">{STATUS[caption.status].label}</span>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 pb-4 pt-3">
        <div className="flex items-center justify-between text-[12px] text-white/50 tnum">
          <span className="flex items-center gap-2">
            {data.videoUrl && (
              <button
                onClick={() => (video.current?.paused ? video.current.play() : video.current?.pause())}
                className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
            )}
            {fmt(time)}
          </span>
          <span>Evidence timeline</span>
          <span>{fmt(total)}</span>
        </div>
        <div
          className="relative mt-2.5 h-12 cursor-pointer rounded-lg bg-white/[0.04] ring-1 ring-inset ring-white/10"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const sec = ((e.clientX - r.left) / r.width) * total;
            setTime(sec);
            if (video.current) video.current.currentTime = sec;
          }}
        >
          {data.ledger.speech.filter((s) => s.kind === "announcement").map((s) => (
            <span key={s.id} className="absolute top-0 h-full w-px bg-brand-300/40" style={{ left: `${(s.timeSec / total) * 100}%` }} title={`Said at ${fmt(s.timeSec)}`} />
          ))}
          {segs.map((c) => {
            const tone = STATUS[c.status].tone;
            const left = ((c.startSec ?? 0) / total) * 100;
            const width = Math.max(0.9, (((c.endSec ?? c.startSec ?? 0) - (c.startSec ?? 0)) / total) * 100);
            const active = c.id === selectedId;
            return (
              <button
                key={c.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(c.id);
                  setTime(c.startSec ?? 0);
                  if (video.current) { video.current.currentTime = Math.max(0, (c.startSec ?? 0) - 1); video.current.play().catch(() => undefined); }
                }}
                className={cx("absolute top-2 bottom-2 rounded-[5px] transition-all", active ? "ring-2 ring-white" : "hover:ring-1 hover:ring-white/60",
                  tone === "hidden" && "hatch text-white/40 bg-white/5",
                  tone === "said" && "bg-transparent ring-[1.5px] ring-inset ring-said",
                  tone === "neutral" && "bg-white/20")}
                style={{ left: `${left}%`, width: `${tone === "said" ? 1.2 : width}%`, background: tone === "seen" || tone === "partial" ? TONE_COLOUR[tone] : undefined }}
                aria-label={`${c.title}, ${STATUS[c.status].label}, ${fmt(c.startSec ?? 0)}`}
              />
            );
          })}
          <span className="pointer-events-none absolute -top-1 -bottom-1 w-0.5 rounded bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)] transition-[left] duration-150" style={{ left: `${Math.min(100, (time / total) * 100)}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-white/55">
          <Legend swatch={<span className="h-2 w-3.5 rounded-sm bg-seen" />} label="Seen" />
          <Legend swatch={<span className="h-2 w-3.5 rounded-sm bg-partial" />} label="Partly" />
          <Legend swatch={<span className="h-2 w-3.5 rounded-sm ring-[1.5px] ring-inset ring-said" />} label="Said, not seen" />
          <Legend swatch={<span className="hatch h-2 w-3.5 rounded-sm text-white/50" />} label="Out of view" />
          <Legend swatch={<span className="h-3 w-px bg-brand-300/60" />} label="Announced" />
        </div>
      </div>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: React.ReactNode; label: string }) {
  return <span className="inline-flex items-center gap-1.5">{swatch}{label}</span>;
}

function regionOf(id: string): "front" | "back" | "neck" | "hands" {
  if (id.includes("back")) return "back";
  if (id === "trachea") return "neck";
  if (id === "hands_asterixis" || id === "positioning") return "hands";
  return "front";
}

function Placeholder({ note, region }: { note?: string; region: "front" | "back" | "neck" | "hands" }) {
  const focus = { front: [300, 205], back: [300, 210], neck: [300, 132], hands: [200, 178] }[region];
  return (
    <div className="absolute inset-0">
      <svg viewBox="0 0 600 338" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <radialGradient id="ph-bg" cx="50%" cy="40%" r="75%"><stop offset="0" stopColor="#0f2a2f" /><stop offset="1" stopColor="#061214" /></radialGradient>
          <linearGradient id="ph-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b6f74" /><stop offset="1" stopColor="#1d4549" /></linearGradient>
        </defs>
        <rect width="600" height="338" fill="url(#ph-bg)" />
        <rect x="120" y="250" width="360" height="22" rx="8" fill="#12292d" />
        <path d="M245 252c-8-58 4-104 55-116 51 12 63 58 55 116Z" fill="url(#ph-body)" />
        <circle cx="300" cy="108" r="26" fill="#2c5559" />
        <path d="M120 178c40-10 70-6 110 14" stroke="#2c5559" strokeWidth="14" strokeLinecap="round" fill="none" />
        <circle cx={focus[0]} cy={focus[1]} r="26" fill="none" stroke="#7fd3d2" strokeOpacity=".9" strokeWidth="2" />
        <circle cx={focus[0]} cy={focus[1]} r="26" fill="none" stroke="#7fd3d2" strokeOpacity=".4" strokeWidth="2" style={{ transformOrigin: `${focus[0]}px ${focus[1]}px`, animation: "pulse-ring 1.8s ease-out infinite" }} />
      </svg>
      <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-[12px] text-white/80 backdrop-blur">
        <VideoOff className="h-3.5 w-3.5" /> {note ?? "No video for this report"}
      </div>
    </div>
  );
}
