"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Check, Loader2, RotateCw, X } from "lucide-react";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import { assess, loadCoach, type Check as CoachCheck } from "@/lib/coach";
import { STATION } from "@/lib/station/respiratory";
import { cx } from "@/components/ui";
import type { Source } from "./NewAttempt";

export type Mode = "practice" | "exam";
const EXAM_SECONDS = STATION.minutes * 60;

function pickMime(): string {
  const options = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  return options.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) ?? "video/webm";
}
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

/**
 * Full-screen camera. Before recording it runs a framing check on the device; in practice mode it keeps
 * checking while recording and shows (never says aloud, so nothing is recorded) a warning when something
 * stays out of view. Exam mode shows only a countdown.
 */
export function Recorder({ mode, onReady, onClose }: { mode: Mode; onReady: (s: Source) => void; onClose: () => void }) {
  const live = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const coach = useRef<PoseLandmarker | null>(null);
  const warnSince = useRef<Record<string, number>>({});
  const [state, setState] = useState<"starting" | "ready" | "countdown" | "recording" | "denied">("starting");
  const [count, setCount] = useState(3);
  const [secs, setSecs] = useState(0);
  const [checks, setChecks] = useState<CoachCheck[]>([]);
  const [coachState, setCoachState] = useState<"loading" | "on" | "off">("loading");
  const [alert, setAlert] = useState<CoachCheck | null>(null);
  const [mounted, setMounted] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- portal target exists only after mount
  useEffect(() => setMounted(true), []);

  // Camera on mount; off on unmount.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 24, max: 30 }, facingMode: "environment" },
          audio: { echoCancellation: false, noiseSuppression: true },
        });
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (live.current) { live.current.srcObject = s; await live.current.play().catch(() => undefined); }
        setState("ready");
      } catch {
        setState("denied");
      }
    })();
    loadCoach().then((lm) => { coach.current = lm; setCoachState("on"); }).catch(() => setCoachState("off"));
    document.body.style.overflow = "hidden";
    return () => {
      cancelled = true;
      stream.current?.getTracks().forEach((t) => t.stop());
      document.body.style.overflow = "";
    };
  }, []);

  // Framing checks a few times a second. During exam-mode recording they stop entirely.
  useEffect(() => {
    if (state === "starting" || state === "denied") return;
    if (mode === "exam" && state === "recording") return;
    const t = setInterval(() => {
      const v = live.current;
      if (!v || v.readyState < 2) return;
      let next: CoachCheck[];
      try { next = assess(coach.current, v, performance.now()); } catch { return; }
      setChecks(next);
      const now = Date.now();
      let worst: CoachCheck | null = null;
      for (const c of next) {
        if (c.state === "warn") {
          warnSince.current[c.key] ??= now;
          if (now - warnSince.current[c.key] > 1800 && !worst) worst = c;
        } else delete warnSince.current[c.key];
      }
      setAlert((prev) => {
        if (worst && prev?.key !== worst.key && state === "recording") navigator.vibrate?.(60);
        return worst;
      });
    }, 280);
    return () => clearInterval(t);
  }, [state, mode]);

  // Clock. Exam mode stops itself at time.
  useEffect(() => {
    if (state !== "recording") return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [state]);
  useEffect(() => {
    if (mode === "exam" && state === "recording" && secs >= EXAM_SECONDS) rec.current?.stop();
  }, [mode, state, secs]);

  function begin() {
    if (!stream.current) return;
    const mime = pickMime();
    chunks.current = [];
    // 540p at ~420 kbps: about 12 minutes fits the upload limit without re-encoding. The AI watches at low resolution.
    const r = new MediaRecorder(stream.current, { mimeType: mime, videoBitsPerSecond: 420_000, audioBitsPerSecond: 64_000 });
    r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
    const started = Date.now();
    r.onstop = () => {
      const blob = new Blob(chunks.current, { type: mime.split(";")[0] });
      const url = URL.createObjectURL(blob);
      onReady({ blob, name: `${mode === "exam" ? "Exam run" : "Practice"} · ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`, mime: blob.type, url, duration: Math.round((Date.now() - started) / 1000) });
    };
    r.start(1000);
    rec.current = r;
    setSecs(0);
    setState("recording");
    navigator.vibrate?.(30);
  }

  // Countdown, then record.
  useEffect(() => {
    if (state !== "countdown") return;
    if (count === 0) { begin(); return; }
    const t = setTimeout(() => setCount((c) => c - 1), 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, count]);

  const allOk = checks.length > 0 && checks.every((c) => c.state !== "warn");
  const remaining = EXAM_SECONDS - secs;
  const showCoach = mode === "practice" || state !== "recording";

  if (!mounted) return null;
  return createPortal(
    <motion.div className="fixed inset-0 z-[80] flex flex-col bg-black text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <video ref={live} muted playsInline className="absolute inset-0 h-full w-full object-cover" />
      {/* Framing guide */}
      <div className={cx("pointer-events-none absolute inset-4 rounded-[28px] border-2 transition-colors duration-500 sm:inset-8",
        state === "recording" && mode === "practice" && alert ? "border-said shadow-[inset_0_0_80px_rgb(217_72_47/0.45)]" : "border-white/25")} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/70 to-transparent" />

      {/* Top bar */}
      <div className="relative flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+12px)]">
        <button onClick={() => { if (state === "recording") rec.current?.stop(); else onClose(); }} aria-label="Close"
          className="grid h-11 w-11 place-items-center rounded-full bg-black/40 backdrop-blur active:scale-90 transition"><X className="h-5 w-5" /></button>
        <div className={cx("flex items-center gap-2 rounded-full px-3.5 py-2 text-[15px] font-semibold backdrop-blur tnum transition-colors",
          state === "recording" ? (mode === "exam" && remaining <= 60 ? "bg-said" : "bg-black/50") : "bg-black/40")}>
          {state === "recording" && <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-said ring-2 ring-white/30" />}
          {state === "recording" ? (mode === "exam" ? mmss(remaining) : mmss(secs)) : mode === "exam" ? `Exam · ${STATION.minutes}:00` : "Practice"}
        </div>
        <span className="w-11" />
      </div>

      {/* Coach */}
      <div className="relative flex-1">
        <AnimatePresence>
          {showCoach && state === "ready" && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="absolute left-1/2 top-4 w-[min(92vw,360px)] -translate-x-1/2 rounded-3xl bg-black/55 p-4 backdrop-blur-xl ring-1 ring-white/10">
              <p className="flex items-center gap-2 text-[14px] font-semibold">
                {coachState === "loading" ? <Loader2 className="h-4 w-4 animate-spin text-brand-300" /> : allOk ? <Check className="h-4 w-4 text-[#7ee0b8]" /> : <AlertTriangle className="h-4 w-4 text-[#ffd27a]" />}
                {coachState === "loading" ? "Getting the framing check ready…" : allOk ? "Looking good. You're ready." : "Framing check"}
              </p>
              <ul className="mt-3 space-y-2">
                {checks.filter((c) => coachState !== "off" || c.state !== "pending").map((c) => (
                  <li key={c.key} className="flex items-start gap-2.5 text-[13.5px]">
                    <motion.span layout className={cx("mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full transition-colors",
                      c.state === "ok" ? "bg-seen" : c.state === "warn" ? "bg-[#ffd27a] text-ink-950" : "bg-white/15")}>
                      {c.state === "ok" ? <Check className="h-3 w-3" strokeWidth={3} /> : c.state === "warn" ? <span className="text-[11px] font-bold">!</span> : <span className="h-1 w-1 rounded-full bg-white/60" />}
                    </motion.span>
                    <span className="min-w-0">
                      <span className={cx("block", c.state === "ok" ? "text-white/70" : "text-white")}>{c.label}</span>
                      {c.state === "warn" && <span className="block text-[12.5px] text-white/60">{c.tip}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              {coachState === "off" && <p className="mt-2 text-[12px] text-white/50">Live checks aren’t available on this device. You can still record.</p>}
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {state === "recording" && mode === "practice" && alert && (
            <motion.div key={alert.key} initial={{ opacity: 0, y: -10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }}
              className="absolute left-1/2 top-4 flex w-[min(92vw,420px)] -translate-x-1/2 items-start gap-3 rounded-2xl bg-said/90 p-3.5 shadow-lift backdrop-blur" role="status">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <span className="text-[15px] font-semibold leading-snug">{alert.tip}</span>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {state === "countdown" && count > 0 && (
            <motion.div key={count} initial={{ opacity: 0, scale: 1.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 grid place-items-center text-[120px] font-semibold tracking-[-0.04em] drop-shadow-[0_8px_40px_rgba(0,0,0,0.5)]">
              {count}
            </motion.div>
          )}
        </AnimatePresence>
        {state === "starting" && <div className="absolute inset-0 grid place-items-center"><Loader2 className="h-8 w-8 animate-spin text-white/70" /></div>}
        {state === "denied" && (
          <div className="absolute inset-0 grid place-items-center p-8 text-center">
            <div className="max-w-[340px]">
              <p className="text-[18px] font-semibold">Camera access is blocked</p>
              <p className="mt-2 text-[14.5px] text-white/70">Allow camera and microphone for this site in your browser settings, then try again. Or close this and upload a video instead.</p>
              <button onClick={() => location.reload()} className="mt-5 inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-5 text-[15px] font-semibold text-ink-950 active:scale-95 transition"><RotateCw className="h-4 w-4" /> Try again</button>
            </div>
          </div>
        )}
      </div>

      {/* Shutter */}
      <div className="relative flex flex-col items-center gap-3 pb-[calc(env(safe-area-inset-bottom)+24px)]">
        {state === "ready" && <p className="text-[13px] text-white/70">{mode === "exam" ? `Recording stops automatically after ${STATION.minutes} minutes` : "Tap to start. Prop the phone up first."}</p>}
        {state === "recording" && <p className="text-[13px] text-white/70">Tap to finish</p>}
        <button
          disabled={state !== "ready" && state !== "recording"}
          onClick={() => (state === "recording" ? rec.current?.stop() : (setCount(3), setState("countdown")))}
          aria-label={state === "recording" ? "Stop recording" : "Start recording"}
          className="grid h-[84px] w-[84px] place-items-center rounded-full ring-[5px] ring-white/90 transition active:scale-90 disabled:opacity-40">
          <motion.span animate={state === "recording" ? { width: 32, height: 32, borderRadius: 8 } : { width: 66, height: 66, borderRadius: 33 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }} className="block bg-said" />
        </button>
      </div>
    </motion.div>,
    document.body,
  );
}
