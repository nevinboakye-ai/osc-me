"use client";

import Link from "next/link";
import { InfoPopover } from "@/components/report/InfoPopover";
import { canCompress, compressVideo } from "@/lib/compress";
import { CriterionGuide } from "@/components/report/CriterionGuide";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Camera, Check, CircleDot, Info, FileVideo, RotateCcw, Square, UploadCloud } from "lucide-react";
import { PHYSICAL, STATION } from "@/lib/station/respiratory";
import { Button, Card, cx, Spinner } from "@/components/ui";

type Source = { blob: Blob; name: string; mime: string; url: string; duration?: number };
const STEPS = ["Brief", "Set up", "Record"] as const;

function pickMime(): string {
  const options = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  return options.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) ?? "video/webm";
}

function readDuration(url: string): Promise<number | undefined> {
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
  const [consent, setConsent] = useState(false);
  const [source, setSource] = useState<Source | null>(null);
  const [title, setTitle] = useState("");
  const [phase, setPhase] = useState<"idle" | "compressing" | "uploading" | "starting">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!source) return;
    setError(null);
    setProgress(0);
    try {
      let blob = source.blob;
      let mime = source.mime.split(";")[0];
      if (blob.size > maxUploadBytes * 0.97) {
        if (!(await canCompress())) {
          throw new Error(`This video is ${(blob.size / 1024 / 1024).toFixed(0)} MB, over the ${Math.round(maxUploadBytes / 1024 / 1024)} MB limit, and this browser can't shrink it. Try Chrome or Edge on a computer, or use "Record here".`);
        }
        setPhase("compressing");
        blob = await compressVideo(blob, maxUploadBytes, setProgress);
        mime = "video/mp4";
        if (blob.size > maxUploadBytes) throw new Error("This video is too long to fit even after compressing. Please keep recordings under about 15 minutes.");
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
      const started = await fetch(`/api/attempts/${c.id}/process`, { method: "POST" });
      const s = await started.json();
      if (!started.ok) throw new Error(s.error ?? "Couldn't start marking.");
      router.push(`/app/attempts/${c.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPhase("idle");
    }
  }

  return (
    <div className="mx-auto max-w-[920px]">
      <ol className="mb-8 flex items-center gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12.5px] font-semibold transition",
              i < step ? "bg-brand-700 text-white" : i === step ? "bg-white text-brand-800 ring-2 ring-brand-600" : "bg-white text-ink-400 ring-1 ring-line")}>
              {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={cx("text-[14px] font-medium", i === step ? "text-ink-900" : "text-ink-500")}>{s}</span>
            {i < STEPS.length - 1 && <span className={cx("mx-2 h-px flex-1", i < step ? "bg-brand-600" : "bg-line")} />}
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
          {step === 0 && (
            <Card className="overflow-hidden">
              <div className="bg-ink-950 p-8 text-white">
                <p className="text-[13px] font-medium text-brand-300">{STATION.name} · {STATION.minutes} minutes</p>
                <p className="mt-3 max-w-[640px] text-[22px] font-medium leading-snug tracking-[-0.015em]">{STATION.brief}</p>
              </div>
              <div className="p-8">
                <h2 className="text-[17px] font-semibold">What the camera needs to see</h2>
                <p className="mt-1 text-[14.5px] text-ink-500">Each physical step counts only when your hands are seen doing it for at least 3 seconds.</p>
                <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  {PHYSICAL.map((c) => (
                    <li key={c.id} className="text-[14px]">
                      <span className="flex items-center gap-1 font-medium">{c.title}
                        <InfoPopover label={`How to earn the marks for ${c.title.toLowerCase()}`} className="-my-1.5 h-7 w-7"><CriterionGuide id={c.id} compact /></InfoPopover>
                        <span className="ml-auto text-ink-400 tnum">{c.marks} mark{c.marks > 1 ? "s" : ""}</span></span>
                      <span className="mt-0.5 block text-ink-500">{c.doneWhen}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-[13px] text-ink-400">Draft mark scheme, not yet clinically reviewed. Communication is marked separately from what you say. Tap <Info className="inline h-3.5 w-3.5" /> for technique and tips, or read the <Link href="/app/guide" className="font-medium text-brand-700 hover:underline">full station guide</Link>.</p>
                <div className="mt-8 flex justify-end"><Button onClick={() => setStep(1)}>Continue <ArrowRight className="h-4 w-4" /></Button></div>
              </div>
            </Card>
          )}

          {step === 1 && (
            <Card className="grid overflow-hidden md:grid-cols-[1fr_1.1fr]">
              <div className="relative min-h-[280px] bg-gradient-to-br from-brand-50 to-white">
                <SetupArt />
              </div>
              <div className="p-8">
                <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Set up your phone</h2>
                <ul className="mt-5 space-y-3.5 text-[14.5px] text-ink-700">
                  {[
                    "Landscape, at chest height, about 2 metres away.",
                    "On the side opposite your dominant hand, so your hands stay in view.",
                    "Patient and both your hands in frame, front and back. Turn the patient for the back.",
                    "Your partner in a vest or sports top. Faces aren’t needed.",
                    "Good light, and a quiet room so what you say is clear.",
                  ].map((t) => <li key={t} className="flex gap-3"><Check className="mt-0.5 h-4.5 w-4.5 shrink-0 text-seen" />{t}</li>)}
                </ul>
                <label className="mt-7 flex cursor-pointer gap-3 rounded-xl bg-mist p-4 text-[14px] ring-1 ring-inset ring-line">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-brand-700" />
                  <span>The person I’m examining has agreed to be recorded, and to the recording being analysed by AI (Google Gemini) for my feedback.</span>
                </label>
                <div className="mt-8 flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(0)}><ArrowLeft className="h-4 w-4" /> Back</Button>
                  <Button disabled={!consent} onClick={() => setStep(2)}>Continue <ArrowRight className="h-4 w-4" /></Button>
                </div>
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card className="p-6 sm:p-8">
              {!source ? (
                <Capture onReady={setSource} />
              ) : (
                <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
                  <video src={source.url} controls playsInline className="aspect-video w-full rounded-2xl bg-ink-950" />
                  <div className="flex flex-col">
                    <p className="text-[13px] font-medium text-ink-500">Ready to mark</p>
                    <p className="mt-1 truncate text-[16px] font-semibold">{source.name}</p>
                    <p className="text-[13.5px] text-ink-500 tnum">
                      {(source.blob.size / 1024 / 1024).toFixed(1)} MB{source.duration ? ` · ${Math.floor(source.duration / 60)} min ${Math.round(source.duration % 60)} s` : ""}
                    </p>
                    <label className="mt-5 block">
                      <span className="mb-1.5 block text-[13.5px] font-medium">Name this attempt (optional)</span>
                      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Practice with Sam" className="h-11 w-full rounded-xl px-3.5 text-[16px] ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-brand-500" />
                    </label>
                    {phase !== "idle" && (
                      <div className="mt-5">
                        <div className="flex justify-between text-[13px] text-ink-500 tnum">
                          <span>{phase === "compressing" ? "Shrinking the video on your device" : phase === "uploading" ? "Uploading securely" : "Starting marking"}</span>
                          <span>{Math.round(progress * 100)}%</span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-mist">
                          <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
                        </div>
                      </div>
                    )}
                    {error && <p className="mt-4 rounded-xl bg-said-soft px-3.5 py-2.5 text-[14px] text-said" role="alert">{error}</p>}
                    {!aiReady && <p className="mt-4 rounded-xl bg-partial-soft px-3.5 py-2.5 text-[14px] text-ink-800">The AI service isn’t connected yet, so this can’t be marked.</p>}
                    <div className="mt-auto flex gap-2 pt-6">
                      <Button variant="secondary" disabled={phase !== "idle"} onClick={() => { URL.revokeObjectURL(source.url); setSource(null); }}><RotateCcw className="h-4 w-4" /> Change</Button>
                      <Button className="flex-1" disabled={phase !== "idle" || !aiReady} onClick={submit}>
                        {phase === "idle" ? <>Mark my examination <ArrowRight className="h-4 w-4" /></> : <><Spinner /> Please keep this page open</>}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
              {!source && <div className="mt-6"><Button variant="ghost" onClick={() => setStep(1)}><ArrowLeft className="h-4 w-4" /> Back</Button></div>}
            </Card>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Capture({ onReady }: { onReady: (s: Source) => void }) {
  const [tab, setTab] = useState<"upload" | "record">("upload");
  const [drag, setDrag] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function pickFile(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith("video/")) return setErr("Please choose a video file.");
    const url = URL.createObjectURL(f);
    onReady({ blob: f, name: f.name, mime: f.type, url, duration: await readDuration(url) });
  }

  return (
    <div>
      <div className="inline-flex rounded-xl bg-mist p-1 ring-1 ring-inset ring-line">
        {([["upload", "Upload a video", UploadCloud], ["record", "Record here", Camera]] as const).map(([k, label, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={cx("flex h-10 items-center gap-2 rounded-lg px-4 text-[14px] font-medium transition", tab === k ? "bg-white shadow-soft ring-1 ring-line" : "text-ink-500 hover:text-ink-900")}>
            <Icon className="h-4 w-4" />{label}
          </button>
        ))}
      </div>
      {tab === "upload" ? (
        <label
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pickFile(e.dataTransfer.files[0]); }}
          className={cx("mt-5 flex min-h-[300px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition",
            drag ? "border-brand-500 bg-brand-50" : "border-line bg-mist/50 hover:border-brand-300 hover:bg-brand-50/50")}
        >
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand-700 shadow-soft ring-1 ring-line"><FileVideo className="h-6 w-6" /></span>
          <span className="mt-4 text-[16px] font-semibold">Drop your recording here, or choose a file</span>
          <span className="mt-1 text-[14px] text-ink-500">MP4, MOV or WebM. Large videos are shrunk on your device before upload. On a phone this can open your camera.</span>
          <input type="file" accept="video/*" capture="environment" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
          {err && <span className="mt-3 text-[14px] text-said">{err}</span>}
        </label>
      ) : (
        <Recorder onReady={onReady} />
      )}
    </div>
  );
}

function Recorder({ onReady }: { onReady: (s: Source) => void }) {
  const live = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const [state, setState] = useState<"off" | "ready" | "recording">("off");
  const [secs, setSecs] = useState(0);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => {
    if (state !== "recording") return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [state]);

  async function start() {
    setErr(null);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 24, max: 30 }, facingMode: "environment" }, audio: true });
      if (live.current) { live.current.srcObject = stream.current; await live.current.play(); }
      setState("ready");
    } catch {
      setErr("Camera access was blocked. Allow camera and microphone in your browser settings, or upload a video instead.");
    }
  }

  function record() {
    if (!stream.current) return;
    const mime = pickMime();
    chunks.current = [];
    const r = new MediaRecorder(stream.current, { mimeType: mime, videoBitsPerSecond: 420_000, audioBitsPerSecond: 64_000 });
    r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    r.onstop = () => {
      const blob = new Blob(chunks.current, { type: mime.split(";")[0] });
      stream.current?.getTracks().forEach((t) => t.stop());
      const url = URL.createObjectURL(blob);
      onReady({ blob, name: `Recording ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`, mime: blob.type, url, duration: secs || undefined });
    };
    r.start(1000);
    rec.current = r;
    setSecs(0);
    setState("recording");
  }

  return (
    <div className="mt-5">
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-ink-950">
        <video ref={live} muted playsInline className="h-full w-full object-cover" />
        {state === "off" && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
            <div>
              <Camera className="mx-auto h-8 w-8 text-brand-300" />
              <p className="mt-3 text-[15px] text-white/80">Use this device’s camera. Best on a laptop or a phone on a stand.</p>
              <Button variant="light" className="mt-5" onClick={start}>Turn on camera</Button>
              {err && <p className="mx-auto mt-4 max-w-[420px] text-[13.5px] text-said">{err}</p>}
            </div>
          </div>
        )}
        {state !== "off" && (
          <>
            <div className="pointer-events-none absolute inset-6 rounded-xl border border-white/25" />
            <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-[13px] text-white backdrop-blur tnum">
              <span className={cx("h-2 w-2 rounded-full", state === "recording" ? "animate-pulse bg-said" : "bg-white/50")} />
              {state === "recording" ? `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}` : "Camera ready"}
            </div>
          </>
        )}
      </div>
      {state !== "off" && (
        <div className="mt-4 flex justify-center">
          {state === "ready" ? (
            <Button onClick={record} className="h-12 px-6"><CircleDot className="h-4 w-4" /> Start recording</Button>
          ) : (
            <Button variant="danger" onClick={() => rec.current?.stop()} className="h-12 px-6"><Square className="h-4 w-4" /> Stop</Button>
          )}
        </div>
      )}
    </div>
  );
}

function SetupArt() {
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden>
      <rect x="110" y="90" width="200" height="110" rx="20" fill="#fff" stroke="#d5ecec" strokeWidth="2" />
      <ellipse cx="180" cy="145" rx="40" ry="30" fill="#7fd3d2" />
      <circle cx="132" cy="145" r="17" fill="#3fb1b4" />
      <circle cx="235" cy="232" r="20" fill="#0b5d63" />
      <text x="235" y="272" textAnchor="middle" fontSize="13" fill="#2f4449" fontFamily="system-ui">You</text>
      <g transform="translate(176 22)">
        <rect width="48" height="28" rx="6" fill="#0b1b1f" />
        <circle cx="40" cy="14" r="3" fill="#7fd3d2" />
      </g>
      <path d="M200 50 L150 120 M200 50 L250 120" stroke="#14898f" strokeWidth="1.5" strokeDasharray="5 5" />
      <text x="232" y="40" fontSize="13" fill="#2f4449" fontFamily="system-ui">Phone, landscape</text>
    </svg>
  );
}
