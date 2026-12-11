"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { fmt } from "@/lib/ai/schema";
import type { ReportData } from "@/components/report/model";
import { STATUS, TONE_COLOUR } from "@/components/report/model";
import { EvidencePlayer } from "@/components/report/EvidencePlayer";
import { cx } from "@/components/ui";

export function ProductShot({ data }: { data: ReportData }) {
  const phys = data.result.criteria.filter((c) => c.kind === "physical");
  const [sel, setSel] = useState(phys.find((c) => c.status === "said_not_seen")?.id ?? phys[0].id);
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, rotateX: 8 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
      style={{ transformPerspective: 1600 }}
      className="relative"
    >
      <div className="absolute -inset-x-10 -inset-y-8 rounded-[40px] bg-brand-400/20 blur-3xl" />
      <div className="relative overflow-hidden rounded-[22px] bg-white/[0.04] p-2 ring-1 ring-white/15 backdrop-blur-xl">
        <div className="flex items-center gap-1.5 px-3 pb-2 pt-1">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" /><span className="h-2.5 w-2.5 rounded-full bg-white/15" /><span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-3 text-[12px] text-white/40">Respiratory station · sample report</span>
        </div>
        <div className="grid gap-2 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <EvidencePlayer data={data} selectedId={sel} onSelect={setSel} />
          <div className="rounded-2xl bg-white p-2 text-ink-900">
            <div className="flex items-baseline justify-between px-3 pb-2 pt-2">
              <p className="text-[13px] font-medium text-ink-500">Physical examination</p>
              <p className="text-[22px] font-semibold tracking-[-0.03em] tnum">
                {data.result.totals.physical.awarded}<span className="text-ink-300">/{data.result.totals.physical.assessableMax}</span>
              </p>
            </div>
            <ul className="divide-y divide-line">
              {phys.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => setSel(c.id)}
                    className={cx("flex w-full items-center gap-2.5 rounded-lg px-3 py-[7px] text-left transition", sel === c.id ? "bg-brand-50" : "hover:bg-mist")}
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TONE_COLOUR[STATUS[c.status].tone] }} />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{c.title}</span>
                    <span className="text-[12px] text-ink-500 tnum">{c.startSec !== undefined ? fmt(c.startSec) : "–"}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
