"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Camera, Check, ChevronDown, FileVideo, GraduationCap, RotateCcw, ShieldCheck, Sparkles, Timer, UploadCloud, X } from "lucide-react";
import { CRITERIA, PHYSICAL, STATION } from "@/lib/station/respiratory";
import { canCompress, compressVideo } from "@/lib/compress";
import { InfoPopover } from "@/components/report/InfoPopover";
import { CriterionGuide } from "@/components/report/CriterionGuide";
import { cx, Spinner } from "@/components/ui";
import { Recorder, type Mode } from "./Recorder";

export type Source = { blob: Blob; name: string; mime: string; url: string; duration?: number };
const STEPS = ["Brief", "Set up", "Capture", "Send"] as const;

const SETUP = [
  ["Phone sideways, at chest height, about 2 metres away", "A shelf, a stack of books or a tripod works."],
  ["On the side opposite your dominant hand", "So your body doesn't hide your hands."],
  ["The whole couch and both of you in frame", "Turn the patient for the back of the chest."],
  ["Patient in a vest or sports top", "Faces aren't needed."],
  ["Good light and a quiet room", "So what you say comes through clearly."],
] as const;

export function readDuration(url: string): Promise<number | undefined> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      if (Number.isFinite(v.duration)) return resolve(v.duration);
      // WebM from MediaRecorder reports Infinity until seeked to the end.
      v.currentTime = 1e9;
      v.ontimeupdate = () => { v.ontimeupdate = null; resolve(Number.isFinite(v.duration) ? v.duration : undefined); };
    };
    v.onerror = () => resolve(undefined);
    v.src = url;
  });
}

export function NewAttempt({ aiReady, maxUploadBytes }: { aiReady: boolean; maxUploadBytes: number }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [mode, setMode] = useState<Mode>("practice");
  const [ticks, setTicks] = useState<boolean[]>(() => SETUP.map(() => false));
  const [consent, setConsent] = useState(false);
  const [source, setSource] = useState<Source | null>(null);
  const [recording, setRecording] = useState(false);
  const [title, setTitle] = useState("");
  const [phase, setPhase] = useState<"idle" | "compressing" | "uploading" | "starting">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const ready = (s: Source) => { setSource(s); setRecording(false); go(3); };

  // Warn before leaving mid-upload.
  useEffect(() => {
    if (phase === "idle") return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [phase]);

  async function submit() {
    if (!source) return;
    setError(null);
    setProgress(0);
    try {
      let blob = source.blob;
      let mime = source.mime.split(";")[0];
      if (blob.size > maxUploadBytes * 0.97) {
        if (!(await canCompress())) {
          throw new Error(`This video is ${(blob.size / 1024 / 1024).toFixed(0)} MB, over the ${Math.round(maxUploadBytes / 1024 / 1024)} MB limit, and this browser can't shrink it. Try Chrome or Edge on a computer, or record in the app instead.`);
        }
        setPhase("compressing");
        blob = await compressVideo(blob, maxUploadBytes, setProgress);
        mime = "video/mp4";
        if (blob.size > maxUploadBytes) throw new Error("This video is too long to fit even after shrinking. Please keep recordings under about 15 minutes.");
        setProgress(0);
      }
      setPhase("uploading");
      const created = await fetch("/api/attempts", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim() || undefined, mime, size: blob.size, durationSec: source.duration ? Math.round(source.duration) : undefined }),
      });
      const c = await created.json();
      if (!created.ok) throw new Error(c.error ?? "Couldn't start the upload.");
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(c.upload.method, c.upload.url);
        for (const [k, v] of Object.entries(c.upload.headers as Record<string, string>)) xhr.setRequestHeader(k, v);
        xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(e.loaded / e.total);
        xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error("The upload failed. Please try again.")));
        xhr.onerror = () => reject(new Error("The upload was interrupted. Check your connection and try again."));
        xhr.send(blob);
      });
      setPhase("starting");
      setProgress(1);
      const started = await fetch(`/api/attempts/${c.id}/process`, { method: "POST" });
      const s = await started.json();
      if (!started.ok) throw new Error(s.error ?? "Couldn't start marking.");
      router.push(`/app/attempts/${c.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPhase("idle");
    }
  }

  const canNext = step === 0 ? true : step === 1 ? consent : false;

  return (
    <div className="mx-auto max-w-[760px]">
      {/* Progress */}
      <div className="flex items-center gap-3">
        {step > 0 && phase === "idle" ? (
          <button onClick={() => go(step === 3 ? 2 : step - 1)} className="-ml-2 grid h-10 w-10 place-items-center rounded-full text-ink-700 hover:bg-white active:scale-95 transition" aria-label="Back"><ArrowLeft className="h-5 w-5" /></button>
        ) : (
          <Link href="/app" className="-ml-2 grid h-10 w-10 place-items-center rounded-full text-ink-700 hover:bg-white active:scale-95 transition" aria-label="Cancel"><X className="h-5 w-5" /></Link>
        )}
        <div className="flex flex-1 gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
          {STEPS.map((s, i) => (
            <span key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-200/70">
              <motion.span className="block h-full rounded-full bg-brand-600" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />
            </span>
          ))}
        </div>
        <span className="w-12 text-right text-[12.5px] font-medium text-ink-500 tnum">{step + 1}/{STEPS.length}</span>
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={step} custom={dir}
          initial={{ opacity: 0, x: dir * 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -28 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="pb-28 pt-5 sm:pb-8">

          {step === 0 && (
            <div className="space-y-5">
              <div className="relative overflow-hidden rounded-[28px] bg-ink-950 p-6 text-white shadow-lift sm:p-8">
                <div className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-brand-500/30 blur-3xl" />
                <p className="relative text-[13px] font-medium text-brand-300">{STATION.name} · {STATION.minutes} minutes</p>
                <p className="relative mt-3 text-[19px] font-medium leading-snug tracking-[-0.01em] sm:text-[22px]">{STATION.brief}</p>
              </div>

              <div>
                <h2 className="text-[17px] font-semibold">How do you want to practise?</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {([
                    ["practice", GraduationCap, "Practice", "Live camera tips while you record, so nothing is missed."],
                    ["exam", Timer, "Exam conditions", "No tips. An 8-minute countdown, then it stops."],
                  ] as const).map(([k, Icon, t, d]) => (
                    <button key={k} onClick={() => setMode(k)} aria-pressed={mode === k}
                      className={cx("relative flex items-start gap-3 rounded-2xl bg-white p-4 text-left ring-1 transition active:scale-[0.98]",
                        mode === k ? "ring-2 ring-brand-600 shadow-soft" : "ring-line hover:ring-brand-200")}>
                      <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl transition", mode === k ? "bg-brand-700 text-white" : "bg-mist text-ink-500")}><Icon className="h-5 w-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold">{t}</span>
                        <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-500">{d}</span>
                      </span>
                      <span className={cx("grid h-5 w-5 shrink-0 place-items-center rounded-full ring-2 transition", mode === k ? "bg-brand-600 ring-brand-600 text-white" : "ring-ink-200")}>
                        {mode === k && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <Checklist />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Set up your phone</h2>
                <p className="mt-1 text-[14.5px] text-ink-500">Tap each one as you do it. Anything out of view can’t be marked.</p>
              </div>
              <div className="relative h-44 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-50 to-white ring-1 ring-line sm:h-56"><SetupArt /></div>
              <ul className="space-y-2">
                {SETUP.map(([t, d], i) => (
                  <li key={t}>
                    <button onClick={() => setTicks((x) => x.map((v, j) => (j === i ? !v : v)))} aria-pressed={ticks[i]}
                      className={cx("flex w-full items-center gap-3.5 rounded-2xl bg-white p-4 text-left ring-1 transition active:scale-[0.99]", ticks[i] ? "ring-seen/30" : "ring-line")}>
                      <motion.span animate={ticks[i] ? { scale: [1, 1.25, 1] } : { scale: 1 }} transition={{ duration: 0.3 }}
                        className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors", ticks[i] ? "bg-seen text-white" : "ring-2 ring-inset ring-ink-200")}>
                        {ticks[i] && <Check className="h-4 w-4" strokeWidth={3} />}
                      </motion.span>
                      <span className="min-w-0">
                        <span className={cx("block text-[15px] font-medium transition-colors", ticks[i] && "text-ink-500")}>{t}</span>
                        <span className="block text-[13px] text-ink-500">{d}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <label className={cx("flex cursor-pointer items-start gap-3.5 rounded-2xl p-4 ring-1 transition", consent ? "bg-brand-50 ring-brand-200" : "bg-white ring-line")}>
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-brand-700)]" />
                <span className="text-[14.5px] text-ink-800">
                  <span className="flex items-center gap-1.5 font-semibold"><ShieldCheck className="h-4 w-4 text-brand-700" /> Consent</span>
                  The person I’m examining has agreed to be recorded, and to the recording being analysed by AI (Google Gemini) for my feedback. Recordings are private to me and can be deleted at any time.
                </span>
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Record or upload</h2>
                <p className="mt-1 text-[14.5px] text-ink-500">{mode === "practice" ? "Recording here gives you live camera tips." : "Exam conditions: no tips, 8-minute countdown."}</p>
              </div>
              <button onClick={() => setRecording(true)} className="group relative flex w-full items-center gap-4 overflow-hidden rounded-3xl bg-ink-950 p-5 text-left text-white shadow-lift active:scale-[0.99] transition">
                <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-500/30 blur-2xl" />
                <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-said text-white shadow-[0_8px_24px_-6px_rgb(217_72_47/0.6)]"><Camera className="h-6 w-6" /></span>
                <span className="relative min-w-0 flex-1">
                  <span className="block text-[17px] font-semibold">Record now</span>
                  <span className="block text-[13.5px] text-white/60">{mode === "practice" ? "With live framing checks" : "Starts an 8-minute countdown"}</span>
                </span>
                <ArrowRight className="relative h-5 w-5 text-white/60 transition group-hover:translate-x-0.5" />
              </button>
              <UploadBox onReady={ready} />
            </div>
          )}

          {step === 3 && source && (
            <div className="space-y-5">
              <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Ready to mark</h2>
              <video src={source.url} controls playsInline className="aspect-video w-full rounded-3xl bg-ink-950 shadow-lift" />
              <div className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><FileVideo className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{source.name}</span>
                  <span className="block text-[13px] text-ink-500 tnum">
                    {(source.blob.size / 1024 / 1024).toFixed(1)} MB{source.duration ? ` · ${Math.floor(source.duration / 60)} min ${Math.round(source.duration % 60)} s` : ""}
                    {source.blob.size > maxUploadBytes * 0.97 ? " · will be shrunk before upload" : ""}
                  </span>
                </span>
                {phase === "idle" && (
                  <button onClick={() => { URL.revokeObjectURL(source.url); setSource(null); go(2); }} className="flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13.5px] font-medium text-ink-700 ring-1 ring-line hover:bg-mist active:scale-95 transition">
                    <RotateCcw className="h-3.5 w-3.5" /> Redo
                  </button>
                )}
              </div>
              <label className="block">
                <span className="mb-1.5 block text-[14px] font-medium">Name this attempt <span className="font-normal text-ink-400">(optional)</span></span>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Practice with Sam" disabled={phase !== "idle"}
                  className="h-12 w-full rounded-2xl bg-white px-4 text-[16px] ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-brand-500" />
              </label>
              {phase !== "idle" && <SendProgress phase={phase} progress={progress} />}
              {error && <p className="rounded-2xl bg-said-soft px-4 py-3 text-[14px] text-said" role="alert">{error}</p>}
              {!aiReady && <p className="rounded-2xl bg-partial-soft px-4 py-3 text-[14px] text-ink-800">The AI service isn’t connected yet, so this can’t be marked.</p>}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Sticky action bar */}
      {(step < 2 || step === 3) && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/85 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur-xl sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <div className="mx-auto flex max-w-[760px] justify-end">
            {step < 2 ? (
              <button disabled={!canNext} onClick={() => go(step + 1)}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-700 text-[16px] font-semibold text-white shadow-[0_10px_30px_-12px_rgb(11_93_99/0.8)] transition active:scale-[0.98] disabled:opacity-40 sm:w-auto sm:px-8">
                {step === 1 && !consent ? "Confirm consent to continue" : "Continue"} <ArrowRight className="h-5 w-5" />
              </button>
            ) : (
              <button disabled={phase !== "idle" || !aiReady} onClick={submit}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-700 text-[16px] font-semibold text-white shadow-[0_10px_30px_-12px_rgb(11_93_99/0.8)] transition active:scale-[0.98] disabled:opacity-60 sm:w-auto sm:px-8">
                {phase === "idle" ? <><Sparkles className="h-5 w-5" /> Mark my examination</> : <><Spinner /> Keep this page open</>}
              </button>
            )}
          </div>
        </div>
      )}

      <AnimatePresence>
        {recording && <Recorder mode={mode} onReady={ready} onClose={() => setRecording(false)} />}
      </AnimatePresence>
    </div>
  );
}

function Checklist() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-4 text-left" aria-expanded={open}>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">What the camera needs to see</span>
          <span className="block text-[13px] text-ink-500">{PHYSICAL.length} physical steps · {CRITERIA.reduce((a, c) => a + c.marks, 0)} marks in total</span>
        </span>
        <ChevronDown className={cx("h-5 w-5 text-ink-400 transition", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
            <ul className="divide-y divide-line border-t border-line">
              {CRITERIA.map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-2 pl-4 pr-2">
                  <span className="min-w-0 flex-1 text-[14.5px] font-medium">{c.title}<span className="ml-2 text-[12.5px] font-normal text-ink-400">{c.kind === "physical" ? "seen" : "heard"}</span></span>
                  <span className="text-[13px] text-ink-400 tnum">{c.marks}</span>
                  <InfoPopover label={`How to earn the marks for ${c.title.toLowerCase()}`}><CriterionGuide id={c.id} compact /></InfoPopover>
                </li>
              ))}
            </ul>
            <p className="border-t border-line px-4 py-3 text-[12.5px] text-ink-400">Draft mark scheme, not yet clinically reviewed. Full details in the <Link href="/app/guide" className="font-medium text-brand-700">station guide</Link>.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function UploadBox({ onReady }: { onReady: (s: Source) => void }) {
  const [drag, setDrag] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function pick(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith("video/") && !/\.(mp4|mov|webm|m4v)$/i.test(f.name)) return setErr("Please choose a video file.");
    setErr(null);
    const url = URL.createObjectURL(f);
    onReady({ blob: f, name: f.name, mime: f.type || "video/mp4", url, duration: await readDuration(url) });
  }
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
      className={cx("flex cursor-pointer items-center gap-4 rounded-3xl border-2 border-dashed p-5 transition active:scale-[0.99]",
        drag ? "border-brand-500 bg-brand-50" : "border-ink-200 bg-white hover:border-brand-300")}>
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><UploadCloud className="h-6 w-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold">Upload a video</span>
        <span className="block text-[13.5px] text-ink-500">From your camera roll or files. Big videos are shrunk on your device first.</span>
        {err && <span className="mt-1 block text-[13.5px] text-said">{err}</span>}
      </span>
      <input type="file" accept="video/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
    </label>
  );
}

function SendProgress({ phase, progress }: { phase: "compressing" | "uploading" | "starting"; progress: number }) {
  const steps = [["compressing", "Shrinking on your device"], ["uploading", "Uploading securely"], ["starting", "Starting the marking"]] as const;
  const idx = steps.findIndex(([k]) => k === phase);
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
      <div className="flex items-center justify-between text-[14px]">
        <span className="font-medium">{steps[idx][1]}</span>
        <span className="text-ink-500 tnum">{Math.round(progress * 100)}%</span>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-mist">
        <motion.div className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-brand-600 to-brand-400" animate={{ width: `${Math.max(3, progress * 100)}%` }} transition={{ duration: 0.4 }}>
          <span className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.5),transparent)]" style={{ animation: "sweep 1.4s linear infinite" }} />
        </motion.div>
      </div>
      <p className="mt-2 text-[12.5px] text-ink-500">Keep this page open until marking starts. After that you can leave.</p>
    </div>
  );
}

function SetupArt() {
  return (
    <svg viewBox="0 0 400 220" className="absolute inset-0 h-full w-full" aria-hidden>
      <rect x="100" y="80" width="200" height="90" rx="18" fill="#fff" stroke="#d5ecec" strokeWidth="2" />
      <ellipse cx="170" cy="125" rx="38" ry="26" fill="#7fd3d2" />
      <circle cx="124" cy="125" r="15" fill="#3fb1b4" />
      <circle cx="238" cy="190" r="17" fill="#0b5d63" />
      <text x="270" y="195" fontSize="12" fill="#2f4449" fontFamily="system-ui">You</text>
      <g transform="translate(176 14)">
        <rect width="48" height="28" rx="6" fill="#0b1b1f" />
        <circle cx="40" cy="14" r="3" fill="#7fd3d2" />
      </g>
      <path d="M200 42 L130 110 M200 42 L280 110" stroke="#14898f" strokeWidth="1.5" strokeDasharray="5 5">
        <animate attributeName="stroke-dashoffset" values="0;-20" dur="1.2s" repeatCount="indefinite" />
      </path>
      <text x="232" y="32" fontSize="12" fill="#2f4449" fontFamily="system-ui">Phone, sideways</text>
    </svg>
  );
}
