"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { AlertTriangle, Check, RotateCcw } from "lucide-react";
import { STAGES, type StageState } from "@/lib/store/types";
import { Button, cx, Spinner } from "@/components/ui";

interface Status { status: string; stages: StageState[]; error: string | null }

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
  const pct = doneCount / s.stages.length;
  const failed = s.status === "failed";
  const elapsed = Math.floor((now - started) / 1000);

  return (
    <div className="mx-auto max-w-[760px]">
      <div className="relative overflow-hidden rounded-[28px] bg-ink-950 px-8 pb-8 pt-10 text-white shadow-lift sm:px-12">
        <div className="grain absolute inset-0" />
        <div className="absolute left-1/2 top-0 h-72 w-[560px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(20,137,143,0.45),transparent)]" />
        <div className="relative">
          <Scanner active={!failed} />
          <h1 className="mt-8 text-center text-[28px] font-semibold tracking-[-0.025em]">{failed ? "Marking stopped" : "Marking your examination"}</h1>
          <p className="mx-auto mt-2 max-w-[460px] text-center text-[15px] text-white/60">
            {failed ? "No report was made, because we never show a guessed one." : "This usually takes one to three minutes. You can leave this page; your report will be waiting."}
          </p>
          <div className="mx-auto mt-8 h-1.5 max-w-[460px] overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-300" animate={{ width: `${Math.max(4, pct * 100)}%` }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
          </div>
        </div>
      </div>

      <ol className="mt-6 divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line shadow-soft">
        {STAGES.map((st) => {
          const x = s.stages.find((y) => y.key === st.key) ?? { state: "pending" as const };
          return (
            <li key={st.key} className="flex items-center gap-4 px-5 py-4">
              <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full transition",
                x.state === "done" && "bg-seen text-white",
                x.state === "skipped" && "bg-mist text-ink-400",
                x.state === "active" && "bg-brand-50 text-brand-700 ring-1 ring-brand-100",
                x.state === "failed" && "bg-said-soft text-said",
                x.state === "pending" && "bg-mist text-ink-300")}>
                {x.state === "done" ? <Check className="h-4 w-4" /> : x.state === "active" ? <Spinner /> : x.state === "failed" ? <AlertTriangle className="h-4 w-4" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
              </span>
              <span className={cx("flex-1 text-[15px]", x.state === "pending" ? "text-ink-400" : "font-medium")}>{st.label}</span>
              {"detail" in x && x.detail && <span className="text-[13.5px] text-ink-500">{x.detail}</span>}
            </li>
          );
        })}
      </ol>

      {failed ? (
        <div className="mt-6 rounded-2xl bg-said-soft p-5 text-[14.5px] text-ink-800 ring-1 ring-said/20">
          <p className="font-medium text-said">{s.error ?? "Something went wrong."}</p>
          {canRetry && <Button className="mt-4" onClick={retry} disabled={retrying}>{retrying ? <Spinner /> : <RotateCcw className="h-4 w-4" />} Try again</Button>}
        </div>
      ) : (
        <p className="mt-5 text-center text-[13px] text-ink-400 tnum">{elapsed > 3 ? `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")} elapsed` : " "}</p>
      )}
    </div>
  );
}

function Scanner({ active }: { active: boolean }) {
  return (
    <div className="relative mx-auto h-36 w-full max-w-[460px] overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-inset ring-white/10">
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
