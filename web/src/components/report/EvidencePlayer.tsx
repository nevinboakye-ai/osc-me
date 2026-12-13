"use client";

import { Fragment, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Eye, EyeOff, Keyboard, Maximize2, Minimize2, Pause, Play, Repeat, SkipBack, SkipForward, Volume2, VolumeX, VideoOff } from "lucide-react";
import { fmt } from "@/lib/ai/schema";
import { COMMUNICATION_LABEL, MANOEUVRE_LABEL } from "@/lib/station/respiratory";
import { cx } from "@/components/ui";
import { STATUS, TONE_COLOUR, type ReportData } from "./model";
import { BodyMap } from "./BodyMap";
import { coverageOf, criterionFor, viewOf, type Cell } from "./coverage";
import { VisionOverlay, activeSpatial } from "./VisionOverlay";

export interface PlayerHandle {
  seek(sec: number): void;
}

const SPEEDS = [0.5, 1, 1.5, 2];

export function EvidencePlayer({ data, selectedId, onSelect, ref }: { data: ReportData; selectedId: string; onSelect: (id: string) => void; ref?: Ref<PlayerHandle> }) {
  const shell = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [rect, setRect] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [overlay, setOverlay] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(false);
  const [muted, setMuted] = useState(false);
  const [fs, setFs] = useState(false);
  const [keys, setKeys] = useState(false);

  const { result, ledger } = data;
  const segs = useMemo(() => result.criteria.filter((c) => c.kind === "physical" && c.startSec !== undefined).sort((a, b) => (a.startSec ?? 0) - (b.startSec ?? 0)), [result]);
  const hasSpatial = ledger.observations.some((o) => o.region || o.contacts?.length);
  const lastEvent = Math.max(0, ...ledger.observations.map((o) => o.endSec), ...ledger.speech.map((s) => s.timeSec));
  const total = Math.max(videoDuration ?? data.durationSec ?? 0, lastEvent + 15, 60);
  const sel = result.criteria.find((c) => c.id === selectedId);

  useEffect(() => {
    const saved = localStorage.getItem("oscme:overlay");
    // Restoring a saved preference after hydration; reading it during render would mismatch the server HTML.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved !== null) setOverlay(saved === "1");
  }, []);
  useEffect(() => { localStorage.setItem("oscme:overlay", overlay ? "1" : "0"); }, [overlay]);

  const seekTo = useCallback((sec: number, play = false) => {
    const s = Math.max(0, Math.min(sec, total));
    setTime(s);
    const v = video.current;
    if (v) {
      v.currentTime = s;
      if (play) v.play().catch(() => undefined);
    }
  }, [total]);

  useImperativeHandle(ref, () => ({ seek: (sec: number) => seekTo(Math.max(0, sec - 1), true) }), [seekTo]);

  // Track the video element and where the picture sits inside it, for the overlay.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const measure = () => {
      const bw = v.clientWidth, bh = v.clientHeight;
      const vw = v.videoWidth || 16, vh = v.videoHeight || 9;
      const scale = Math.min(bw / vw, bh / vh);
      const w = vw * scale, h = vh * scale;
      setRect({ x: (bw - w) / 2, y: (bh - h) / 2, w, h });
    };
    const onTime = () => setTime(v.currentTime);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onMeta = () => { if (Number.isFinite(v.duration)) setVideoDuration(v.duration); measure(); };
    const ro = new ResizeObserver(measure);
    ro.observe(v);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("loadedmetadata", onMeta);
    // Smooth overlay animation while playing: timeupdate alone fires only ~4 times a second.
    let raf = 0;
    const tick = () => { if (!v.paused) setTime(v.currentTime); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("loadedmetadata", onMeta);
    };
  }, []);

  useEffect(() => { if (video.current) video.current.playbackRate = speed; }, [speed]);
  useEffect(() => { if (video.current) video.current.muted = muted; }, [muted]);

  // Loop the selected step.
  useEffect(() => {
    if (!loop || !sel || sel.startSec === undefined) return;
    const end = (sel.endSec ?? sel.startSec) + 1;
    // Driving the video element (an external system) from playback time.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (time > end || time < sel.startSec - 1.5) seekTo(Math.max(0, sel.startSec - 1), true);
  }, [loop, sel, time, seekTo]);

  useEffect(() => {
    const onFs = () => setFs(document.fullscreenElement === shell.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const current = segs.find((c) => time >= (c.startSec ?? 0) - 0.5 && time <= (c.endSec ?? c.startSec ?? 0) + 0.5);
  const caption = current ?? sel;
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => undefined);
    else v.pause();
  };
  const step = (dir: 1 | -1) => {
    const list = dir === 1 ? segs.filter((c) => (c.startSec ?? 0) > time + 0.5) : [...segs].reverse().filter((c) => (c.startSec ?? 0) < time - 1.5);
    const next = list[0];
    if (next) { onSelect(next.id); seekTo(Math.max(0, (next.startSec ?? 0) - 1), true); }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    const k = e.key.toLowerCase();
    if (k === " " || k === "k") { e.preventDefault(); toggle(); }
    else if (k === "arrowleft") { e.preventDefault(); seekTo(time - 5); }
    else if (k === "arrowright") { e.preventDefault(); seekTo(time + 5); }
    else if (k === "]" || k === "n") step(1);
    else if (k === "[" || k === "p") step(-1);
    else if (k === "o") setOverlay((o) => !o);
    else if (k === "l") setLoop((l) => !l);
    else if (k === "m") setMuted((m) => !m);
    else if (k === "f") fullscreen();
    else if (k === "?") setKeys((s) => !s);
  };
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    else shell.current?.requestFullscreen?.().catch(() => undefined);
  };

  // Mini body map for the zone step happening now.
  const hud = useMemo(() => {
    const o = activeSpatial(ledger.observations, time).find((x) => viewOf(x.manoeuvre) && criterionFor(x.manoeuvre)?.coverage === "sides_zones")
      ?? ledger.observations.find((x) => x.seen && viewOf(x.manoeuvre) && criterionFor(x.manoeuvre)?.coverage === "sides_zones" && time >= x.startSec - 0.5 && time <= x.endSec + 1);
    if (!o) return null;
    const crit = criterionFor(o.manoeuvre)!;
    const r = result.criteria.find((c) => c.id === crit.id);
    if (!r) return null;
    const covered = coverageOf(r, ledger, time);
    const latest = o.contacts?.filter((c) => c.sec <= time && c.zone !== "none" && c.side !== "midline").at(-1);
    return { title: crit.title, view: viewOf(o.manoeuvre)!, covered, ended: time > o.endSec, pulse: latest && time - latest.sec < 3 ? (`${latest.side}:${latest.zone}` as Cell) : null, count: covered.size };
  }, [ledger, result, time]);

  const announcements = ledger.speech.filter((s) => s.kind === "announcement");
  const heard = ledger.speech.filter((s) => s.kind === "communication" && s.heard);
  const saidNow = ledger.speech.find((s) => Math.abs(s.timeSec - time) < 2.5 && (s.kind === "announcement" || s.heard));

  return (
    <div ref={shell} tabIndex={0} onKeyDown={onKey} aria-label="Evidence player. Press ? for keyboard shortcuts."
      className={cx("group/player overflow-hidden bg-ink-950 outline-none ring-1 ring-black/5 focus-visible:ring-2 focus-visible:ring-brand-400", fs ? "flex h-full w-full flex-col" : "rounded-2xl shadow-lift")}>
      <div ref={stage} className={cx("relative bg-ink-950", fs ? "min-h-0 flex-1" : "aspect-video")}>
        {data.videoUrl ? (
          <>
            <video ref={video} src={data.videoUrl} className="h-full w-full cursor-pointer object-contain" playsInline preload="metadata" onClick={toggle} />
            {overlay && (
              <div className="pointer-events-none absolute" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
                <VisionOverlay w={rect.w} h={rect.h} t={time} observations={ledger.observations} criteria={result.criteria} />
              </div>
            )}
            {!playing && time < 0.5 && (
              <button onClick={toggle} className="absolute inset-0 grid place-items-center bg-black/25 transition hover:bg-black/15" aria-label="Play">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-white/90 text-ink-950 shadow-lift backdrop-blur"><Play className="ml-1 h-7 w-7" /></span>
              </button>
            )}
          </>
        ) : (
          <Placeholder note={data.videoNote} region={(caption && regionOf(caption.id)) || "front"} />
        )}

        {/* What the AI recorded at this moment */}
        <div className="pointer-events-none absolute left-3 right-3 top-3 flex flex-col items-start gap-1.5">
          <AnimatePresence mode="popLayout">
            {caption && (
              <motion.div key={caption.id} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}
                className="flex items-center gap-2 rounded-full bg-black/60 py-1.5 pl-2.5 pr-3.5 text-[12.5px] text-white backdrop-blur-md">
                <span className="h-2 w-2 rounded-full" style={{ background: TONE_COLOUR[STATUS[caption.status].tone] }} />
                <span className="font-medium">{caption.title}</span>
                <span className="text-white/60">{STATUS[caption.status].label}</span>
                {current && <span className="ml-0.5 rounded bg-white/15 px-1.5 py-px font-mono text-[10.5px] text-white/80">{current.evidence.filter((e) => e.startsWith("O-")).join(" ")}</span>}
              </motion.div>
            )}
            {saidNow && (
              <motion.div key={saidNow.id} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}
                className="flex items-center gap-2 rounded-full bg-brand-900/70 py-1 pl-2.5 pr-3 text-[12px] text-brand-100 backdrop-blur-md">
                <span className="text-brand-300">Heard</span>
                {saidNow.kind === "announcement" ? `“${MANOEUVRE_LABEL[saidNow.manoeuvre].toLowerCase()}”` : COMMUNICATION_LABEL[saidNow.item].toLowerCase()}
                <span className="font-mono text-[10.5px] text-brand-200/70">{saidNow.id}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Live zone map */}
        <AnimatePresence>
          {overlay && hud && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.25 }}
              className="pointer-events-none absolute bottom-3 right-3 hidden w-[132px] rounded-2xl bg-black/60 p-2.5 text-white backdrop-blur-md sm:block">
              <p className="truncate text-[11px] font-medium text-white/80">{hud.title}</p>
              <BodyMap view={hud.view} covered={hud.covered} required={hud.ended} dark pulse={hud.pulse} className="mt-1 w-full" />
              <p className="text-center text-[11px] tnum text-white/70"><span className="font-semibold text-white">{hud.count}</span> of 6 zones</p>
            </motion.div>
          )}
        </AnimatePresence>

        {overlay && hasSpatial && (
          <p className="pointer-events-none absolute bottom-3 left-3 hidden rounded-full bg-black/50 px-2.5 py-1 text-[11px] text-white/70 backdrop-blur sm:block">
            Positions are approximate and don&apos;t affect marks
          </p>
        )}

        <AnimatePresence>
          {keys && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center bg-black/70 backdrop-blur-sm" onClick={() => setKeys(false)}>
              <div className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 rounded-2xl bg-ink-900/90 p-5 text-[13px] text-white/80 ring-1 ring-white/10">
                {[["Space", "Play or pause"], ["← →", "Back or forward 5 s"], ["[  ]", "Previous or next step"], ["O", "Vision overlay on or off"], ["L", "Loop this step"], ["M", "Mute"], ["F", "Full screen"]].map(([k, d]) => (
                  <Fragment key={k}><kbd className="rounded-md bg-white/10 px-2 py-0.5 text-center font-mono text-[12px] text-white">{k}</kbd><span>{d}</span></Fragment>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="px-4 pb-4 pt-3">
        {/* Controls */}
        <div className="flex items-center gap-1 text-[12px] text-white/55 tnum">
          {data.videoUrl && (
            <>
              <Ctl label={playing ? "Pause" : "Play"} onClick={toggle} primary>{playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-px h-3.5 w-3.5" />}</Ctl>
              <Ctl label="Previous step" onClick={() => step(-1)}><SkipBack className="h-3.5 w-3.5" /></Ctl>
              <Ctl label="Next step" onClick={() => step(1)}><SkipForward className="h-3.5 w-3.5" /></Ctl>
            </>
          )}
          <span className="ml-1.5 text-white/80">{fmt(time)}</span><span className="text-white/35">/ {fmt(total)}</span>
          {data.videoUrl && (
            <span className="ml-auto flex items-center gap-1">
              <button onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} className="h-7 rounded-full px-2 font-medium text-white/70 hover:bg-white/10 hover:text-white" aria-label={`Playback speed ${speed}x`}>{speed}×</button>
              <Ctl label={loop ? "Stop looping this step" : "Loop this step"} onClick={() => setLoop(!loop)} on={loop}><Repeat className="h-3.5 w-3.5" /></Ctl>
              <Ctl label={overlay ? "Hide vision overlay" : "Show vision overlay"} onClick={() => setOverlay(!overlay)} on={overlay}>{overlay ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}</Ctl>
              <Ctl label={muted ? "Unmute" : "Mute"} onClick={() => setMuted(!muted)}>{muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}</Ctl>
              <span className="hidden sm:contents"><Ctl label="Keyboard shortcuts" onClick={() => setKeys(!keys)}><Keyboard className="h-3.5 w-3.5" /></Ctl></span>
              <Ctl label={fs ? "Exit full screen" : "Full screen"} onClick={fullscreen}>{fs ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}</Ctl>
            </span>
          )}
        </div>

        {/* Timeline: what was seen (top lane) and what was said (bottom lane) */}
        <div
          className="relative mt-2.5 cursor-pointer rounded-lg bg-white/[0.04] ring-1 ring-inset ring-white/10"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            seekTo(((e.clientX - r.left) / r.width) * total);
          }}
          role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(time)} aria-valuetext={fmt(time)} tabIndex={-1}
        >
          <div className="relative h-10">
            {segs.map((c) => {
              const tone = STATUS[c.status].tone;
              const left = ((c.startSec ?? 0) / total) * 100;
              const width = Math.max(0.9, (((c.endSec ?? c.startSec ?? 0) - (c.startSec ?? 0)) / total) * 100);
              const active = c.id === selectedId;
              return (
                <button
                  key={c.id}
                  onClick={(e) => { e.stopPropagation(); onSelect(c.id); seekTo(Math.max(0, (c.startSec ?? 0) - 1), true); }}
                  className={cx("absolute top-2 bottom-1.5 rounded-[5px] transition-all", active ? "ring-2 ring-white" : "hover:ring-1 hover:ring-white/60",
                    tone === "hidden" && "hatch bg-white/5 text-white/40",
                    tone === "said" && "bg-transparent ring-[1.5px] ring-inset ring-said",
                    tone === "neutral" && "bg-white/20")}
                  style={{ left: `${left}%`, width: `${tone === "said" ? 1.2 : width}%`, background: tone === "seen" || tone === "partial" ? TONE_COLOUR[tone] : undefined }}
                  aria-label={`${c.title}, ${STATUS[c.status].label}, ${fmt(c.startSec ?? 0)}`}
                  title={`${c.title} · ${STATUS[c.status].label} · ${fmt(c.startSec ?? 0)}`}
                />
              );
            })}
          </div>
          <div className="relative h-4 border-t border-white/[0.06]">
            {announcements.map((s) => (
              <span key={s.id} className="absolute top-1/2 h-2.5 w-[3px] -translate-y-1/2 rounded-full bg-brand-300/70" style={{ left: `${(s.timeSec / total) * 100}%` }}
                title={`${fmt(s.timeSec)} · said: ${s.kind === "announcement" ? MANOEUVRE_LABEL[s.manoeuvre].toLowerCase() : ""}`} />
            ))}
            {heard.map((s) => (
              <span key={s.id} className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/60" style={{ left: `${(s.timeSec / total) * 100}%` }}
                title={`${fmt(s.timeSec)} · ${s.kind === "communication" ? COMMUNICATION_LABEL[s.item] : ""}`} />
            ))}
          </div>
          <span className="pointer-events-none absolute -top-1 -bottom-1 w-0.5 rounded bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]" style={{ left: `${Math.min(100, (time / total) * 100)}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-white/55">
          <Legend swatch={<span className="h-2 w-3.5 rounded-sm bg-seen" />} label="Seen" />
          <Legend swatch={<span className="h-2 w-3.5 rounded-sm bg-partial" />} label="Partly" />
          <Legend swatch={<span className="h-2 w-3.5 rounded-sm ring-[1.5px] ring-inset ring-said" />} label="Said, not seen" />
          <Legend swatch={<span className="hatch h-2 w-3.5 rounded-sm text-white/50" />} label="Out of view" />
          <Legend swatch={<span className="h-2.5 w-[3px] rounded-full bg-brand-300/70" />} label="Step announced" />
          <Legend swatch={<span className="h-1.5 w-1.5 rounded-full bg-white/60" />} label="Communication heard" />
        </div>
      </div>
    </div>
  );
}

function Ctl({ label, onClick, children, on, primary }: { label: string; onClick: () => void; children: React.ReactNode; on?: boolean; primary?: boolean }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} aria-pressed={on}
      className={cx("grid h-7 w-7 place-items-center rounded-full transition",
        primary ? "bg-white text-ink-950 hover:bg-brand-100" : on ? "bg-brand-400/25 text-brand-200 hover:bg-brand-400/35" : "text-white/70 hover:bg-white/10 hover:text-white")}>
      {children}
    </button>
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
