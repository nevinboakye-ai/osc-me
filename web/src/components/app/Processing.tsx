"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Check, RotateCcw } from "lucide-react";
import { STAGES, type EarlyMark, type StageState } from "@/lib/store/types";
import { STATUS, TONE_COLOUR } from "@/components/report/model";
import { Button, cx, Spinner } from "@/components/ui";

interface Status { status: string; stages: StageState[]; error: string | null; early?: EarlyMark[] | null }

const GROUPS: [string, string[]][] = [
  ["Opening", ["intro", "pain_check"]],
  ["General, hands and neck", ["positioning", "hands_asterixis", "trachea"]],
  ["Front of chest", ["expansion_front", "percussion_front", "auscultation_front"]],
  ["Back of chest", ["expansion_back", "percussion_back", "auscultation_back"]],
  ["Closing", ["closing"]],
];

export function Processing({ id, initial, canRetry }: { id: string; initial: Status; canRetry: boolean }) {
  const router = useRouter();
  const [s, setS] = useState<Status>(initial);
  const [retrying, setRetrying] = useState(false);
  const [started] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (s.status === "complete") { router.refresh(); return; }
    if (s.status === "failed") return;
    const t = setInterval(async () => {
      setNow(Date.now());
      const r = await fetch(`/api/attempts/${id}`, { cache: "no-store" }).catch(() => null);
      if (r?.ok) setS(await r.json());
    }, 1500);
    return () => clearInterval(t);
  }, [id, s.status, router]);

  async function retry() {
    setRetrying(true);
    const r = await fetch(`/api/attempts/${id}/process`, { method: "POST" });
    const j = await r.json();
    setRetrying(false);
    if (r.ok) setS(j);
    else setS({ ...s, error: j.error });
  }

  const doneCount = s.stages.filter((x) => x.state === "done" || x.state === "skipped").length;
  const active = s.stages.find((x) => x.state === "active");
  const pct = (doneCount + (active ? 0.5 : 0)) / s.stages.length;
  const failed = s.status === "failed";
  const elapsed = Math.floor((now - started) / 1000);
  const early = s.early ?? null;
  const byId = Object.fromEntries((early ?? []).map((m) => [m.id, m]));
  const finalCount = early?.filter((m) => m.status !== null).length ?? 0;
  const activeLabel = STAGES.find((x) => x.key === active?.key)?.label;

  return (
    <div className="mx-auto max-w-[720px] space-y-4">
      <div className="relative overflow-hidden rounded-[28px] bg-ink-950 px-5 pb-6 pt-7 text-white shadow-lift sm:px-10 sm:pt-9">
        <div className="grain absolute inset-0" />
        <div className="absolute left-1/2 top-0 h-72 w-[560px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(20,137,143,0.45),transparent)]" />
        <div className="relative">
          <Scanner active={!failed} />
          <h1 className="mt-6 text-center text-[24px] font-semibold tracking-[-0.025em] sm:text-[28px]">{failed ? "Marking stopped" : "Marking your examination"}</h1>
          <AnimatePresence mode="wait">
            <motion.p key={failed ? "f" : activeLabel ?? "x"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              className="mx-auto mt-1.5 max-w-[440px] text-center text-[14.5px] text-white/65">
              {failed ? "No report was made, because we never show a guessed one." : `${activeLabel ?? "Starting"}${active?.detail ? ` · ${active.detail}` : ""}`}
            </motion.p>
          </AnimatePresence>
          <div className="mx-auto mt-5 h-1.5 max-w-[440px] overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-300" animate={{ width: `${Math.max(4, pct * 100)}%` }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
          </div>
          <div className="mx-auto mt-3 flex max-w-[440px] justify-between text-[12px] text-white/45 tnum">
            <span>Step {Math.min(s.stages.length, doneCount + 1)} of {s.stages.length}</span>
            <span>{elapsed > 3 ? `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}` : ""}</span>
          </div>
        </div>
      </div>

      {failed ? (
        <div className="rounded-2xl bg-said-soft p-5 text-[14.5px] text-ink-800 ring-1 ring-said/20">
          <p className="flex items-center gap-2 font-medium text-said"><AlertTriangle className="h-4 w-4" />{s.error ?? "Something went wrong."}</p>
          {canRetry && <Button className="mt-4 h-12 w-full sm:w-auto" onClick={retry} disabled={retrying}>{retrying ? <Spinner /> : <RotateCcw className="h-4 w-4" />} Try again</Button>}
        </div>
      ) : (
        <div className="rounded-3xl bg-white p-4 ring-1 ring-line shadow-soft sm:p-5">
          <div className="flex items-baseline justify-between gap-3 px-1">
            <h2 className="text-[16px] font-semibold">Results so far</h2>
            <span className="text-[12.5px] text-ink-500 tnum">{early ? `${finalCount} of ${early.length} final` : "Waiting for the first look"}</span>
          </div>
          <p className="mt-0.5 px-1 text-[13px] text-ink-500">Marks appear as soon as they’re certain. Steps being re-checked show a spinner.</p>
          <div className="mt-3 space-y-3">
            {GROUPS.map(([title, ids]) => (
              <div key={title}>
                <p className="mb-1 px-1 text-[12px] font-medium text-ink-400">{title}</p>
                <ul className="overflow-hidden rounded-2xl bg-mist/60 ring-1 ring-inset ring-line">
                  {ids.map((cid) => {
                    const m = byId[cid];
                    const st = m?.status ? STATUS[m.status] : null;
                    const label = m?.kind === "communication" && m.status === "partial" ? "Partly heard" : st?.label;
                    return (
                      <li key={cid} className="flex items-center gap-3 border-b border-line/70 px-3 py-2.5 last:border-0">
                        <span className="grid h-5 w-5 shrink-0 place-items-center">
                          <AnimatePresence mode="wait">
                            {st ? (
                              <motion.span key="d" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12, stiffness: 300 }}
                                className="h-3 w-3 rounded-full" style={{ background: st.tone === "neutral" ? "transparent" : TONE_COLOUR[st.tone], boxShadow: st.tone === "neutral" ? "inset 0 0 0 1.5px var(--color-ink-300)" : undefined }} />
                            ) : m ? (
                              <motion.span key="s" exit={{ opacity: 0 }}><Spinner className="h-3.5 w-3.5 text-brand-500" /></motion.span>
                            ) : (
                              <span className="h-2 w-2 rounded-full bg-ink-200" />
                            )}
                          </AnimatePresence>
                        </span>
                        <span className={cx("min-w-0 flex-1 truncate text-[14.5px]", m ? "font-medium text-ink-900" : "text-ink-400")}>
                          {m?.title ?? <span className="skeleton inline-block h-3.5 w-32 rounded" />}
                        </span>
                        <AnimatePresence mode="wait">
                          {m && (
                            <motion.span key={m.status ?? "wait"} initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }}
                              className="shrink-0 text-right text-[12.5px] text-ink-500">
                              {m.status === null ? "Checking…" : <><span className="hidden sm:inline">{label} · </span><span className="font-semibold text-ink-900 tnum">{m.awarded}/{m.max}</span></>}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-3 px-1 text-[12.5px] text-ink-400">You can leave this page. Your report will be waiting.</p>
        </div>
      )}

      <details className="group rounded-2xl bg-white ring-1 ring-line">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[14px] font-medium text-ink-700">
          What’s happening <span className="text-ink-400 transition group-open:rotate-180">⌄</span>
        </summary>
        <ol className="divide-y divide-line border-t border-line">
          {STAGES.map((st) => {
            const x = s.stages.find((y) => y.key === st.key) ?? { state: "pending" as const };
            return (
              <li key={st.key} className="flex items-center gap-3 px-4 py-3">
                <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full transition",
                  x.state === "done" && "bg-seen text-white", x.state === "skipped" && "bg-mist text-ink-400",
                  x.state === "active" && "bg-brand-50 text-brand-700 ring-1 ring-brand-100", x.state === "failed" && "bg-said-soft text-said",
                  x.state === "pending" && "bg-mist text-ink-300")}>
                  {x.state === "done" ? <Check className="h-3.5 w-3.5" /> : x.state === "active" ? <Spinner className="h-3.5 w-3.5" /> : x.state === "failed" ? <AlertTriangle className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                </span>
                <span className={cx("flex-1 text-[14px]", x.state === "pending" ? "text-ink-400" : "font-medium")}>{st.label}</span>
                {"detail" in x && x.detail && <span className="text-[12.5px] text-ink-500">{x.detail}</span>}
              </li>
            );
          })}
        </ol>
      </details>
    </div>
  );
}

function Scanner({ active }: { active: boolean }) {
  return (
    <div className="relative mx-auto h-28 w-full max-w-[440px] overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-inset ring-white/10 sm:h-36">
      <svg viewBox="0 0 460 144" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d="M160 128c-6-44 8-74 70-84 62 10 76 40 70 84Z" fill="rgba(127,211,210,0.14)" stroke="rgba(127,211,210,0.35)" />
        <circle cx="230" cy="30" r="16" fill="rgba(127,211,210,0.14)" stroke="rgba(127,211,210,0.35)" />
        {[[200, 80], [262, 82], [214, 106], [248, 104], [230, 62]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" fill="#7fd3d2" opacity={active ? undefined : 0.3}>
            {active && <animate attributeName="opacity" values="0.2;1;0.2" dur="1.8s" begin={`${i * 0.3}s`} repeatCount="indefinite" />}
          </circle>
        ))}
      </svg>
      {active && <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-brand-300/25 to-transparent" style={{ animation: "sweep 2.2s cubic-bezier(.45,0,.55,1) infinite" }} />}
    </div>
  );
}
