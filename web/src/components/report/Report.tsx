"use client";

import { useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Camera, CheckCircle2, ChevronDown, Info, MessageSquareQuote, ShieldCheck, Sparkles, UserRoundCheck } from "lucide-react";
import { fmt } from "@/lib/ai/schema";
import type { CriterionResult } from "@/lib/engine/types";
import { CRITERIA, MANOEUVRE_LABEL, COMMUNICATION_LABEL, type PhysicalCriterion } from "@/lib/station/respiratory";
import { cx, EvidenceTag, Pill } from "@/components/ui";
import { effective, STATUS, TONE_COLOUR, totals, type ReportData } from "./model";
import { EvidencePlayer, type PlayerHandle } from "./EvidencePlayer";
import { CountUp, ScoreRing } from "@/components/app/viz";
import { InfoPopover } from "./InfoPopover";
import { CriterionGuide, bodyTargetOf } from "./CriterionGuide";
import { BodyMap } from "./BodyMap";
import { coverageOf } from "./coverage";

const GROUPS: { key: string; title: string; ids: string[] }[] = [
  { key: "comm-open", title: "Opening", ids: ["intro", "pain_check"] },
  { key: "general", title: "General and hands", ids: ["positioning", "hands_asterixis"] },
  { key: "neck", title: "Neck", ids: ["trachea"] },
  { key: "front", title: "Front of chest", ids: ["expansion_front", "percussion_front", "auscultation_front"] },
  { key: "back", title: "Back of chest", ids: ["expansion_back", "percussion_back", "auscultation_back"] },
  { key: "comm-close", title: "Closing", ids: ["closing"] },
];

export function Report({ data, reviewSlot }: { data: ReportData; reviewSlot?: React.ReactNode }) {
  const { result, ledger, review } = data;
  const player = useRef<PlayerHandle>(null);
  const firstPhysical = result.criteria.find((c) => c.kind === "physical" && c.status !== "seen") ?? result.criteria[0];
  const [selected, setSelected] = useState<string>(firstPhysical.id);
  const byId = useMemo(() => Object.fromEntries(result.criteria.map((c) => [c.id, c])), [result]);
  const t = totals(result, review);
  const sel = byId[selected];

  const evidenceTime = (id: string): number | undefined => {
    const o = ledger.observations.find((x) => x.id === id);
    if (o) return o.startSec;
    return ledger.speech.find((x) => x.id === id)?.timeSec;
  };
  const jump = (sec?: number) => sec !== undefined && player.current?.seek(sec);
  const playerBox = useRef<HTMLDivElement>(null);
  const select = (c: CriterionResult) => {
    setSelected(c.id);
    jump(c.startSec);
    if (window.innerWidth < 1024) playerBox.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const physMax = result.totals.physical.max;
  const assessable = result.totals.physical.assessableMax;
  const pct = assessable ? t.physical / assessable : 0;

  return (
    <div className="space-y-8">
      {data.meta.sample && (
        <div className="flex items-start gap-3 rounded-2xl bg-brand-50 px-4 py-3 text-[14px] text-brand-900 ring-1 ring-brand-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Sample report. These marks come from recorded AI observations run through the real marking engine. There is no video for this sample.</p>
        </div>
      )}

      {/* Summary */}
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-[28px] bg-ink-950 p-5 text-white shadow-lift sm:p-7">
        <div className="grain absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="relative grid gap-5 lg:grid-cols-[auto_1fr_1.2fr] lg:items-center lg:gap-8">
          <div className="flex items-center gap-4">
            <ScoreRing value={pct} size={104} stroke={10} dark>
              <span className="block text-[28px] font-semibold leading-none tracking-[-0.03em]"><CountUp value={Math.round(pct * 100)} suffix="%" /></span>
            </ScoreRing>
            <div>
              <p className="text-[13px] font-medium text-brand-300">Physical examination</p>
              <p className="mt-1 text-[30px] font-semibold leading-none tracking-[-0.03em] tnum">{t.physical}<span className="text-white/40">/{assessable}</span></p>
              <p className="mt-1.5 text-[12.5px] text-white/55">from what the camera could see{assessable < physMax ? ` · ${physMax - assessable} out of view` : ""}</p>
              {data.previous && <Delta now={t.physical} before={data.previous.physical} dark />}
            </div>
          </div>
          <div className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-inset ring-white/10">
            <p className="text-[13px] font-medium text-white/60">Communication</p>
            <p className="mt-1 text-[26px] font-semibold leading-none tracking-[-0.03em] tnum">{t.communication}<span className="text-white/40">/{result.totals.communication.max}</span></p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full bg-brand-300" initial={{ width: 0 }} animate={{ width: `${(t.communication / result.totals.communication.max) * 100}%` }} transition={{ duration: 1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }} />
            </div>
            {data.previous && <Delta now={t.communication} before={data.previous.communication} dark />}
          </div>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13.5px] sm:grid-cols-3 lg:grid-cols-2">
            {([
              ["seen", "Seen in full"], ["partial", "Partly seen"], ["said_not_seen", "Said, not seen"],
              ["brief", "Too brief"], ["not_visible", "Out of view"], ["not_seen", "Not seen"],
            ] as const).map(([k, label], i) => (
              <motion.li key={k} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.05 }} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TONE_COLOUR[STATUS[k].tone] }} />
                <span className="truncate text-white/70">{label}</span>
                <span className="ml-auto font-semibold tnum">{result.counts[k]}</span>
              </motion.li>
            ))}
          </ul>
        </div>
      </motion.section>

      {review && (
        <div className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-line shadow-soft">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700"><UserRoundCheck className="h-4.5 w-4.5" /></span>
          <div className="text-[14.5px]">
            <p className="font-medium">Reviewed by {review.educatorName} · {new Date(review.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</p>
            {review.comment && <p className="mt-1 text-ink-700">{review.comment}</p>}
            {Object.keys(review.overrides).length > 0 && (
              <p className="mt-1 text-ink-500">{Object.keys(review.overrides).length} mark{Object.keys(review.overrides).length > 1 ? "s" : ""} changed by your tutor. Marked below.</p>
            )}
          </div>
        </div>
      )}

      <Priorities data={data} onPick={(c) => select(c)} />

      {/* Player + criteria */}
      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div ref={playerBox} className="scroll-mt-16 space-y-4 lg:sticky lg:top-6">
          <EvidencePlayer ref={player} data={data} selectedId={selected} onSelect={(id) => setSelected(id)} />
          {sel && <SelectedDetail c={sel} data={data} onJump={jump} evidenceTime={evidenceTime} />}
        </div>

        <div className="space-y-5">
          {GROUPS.map((g) => (
            <div key={g.key}>
              <p className="mb-2 px-1 text-[12.5px] font-medium text-ink-500">{g.title}</p>
              <ul className="overflow-hidden rounded-2xl bg-white ring-1 ring-line shadow-soft divide-y divide-line">
                {g.ids.map((id) => {
                  const c = byId[id];
                  const s = labelFor(c);
                  const e = effective(c, review);
                  const active = selected === id;
                  return (
                    <li key={id} className={cx("flex items-center pr-2 transition", active ? "bg-brand-50/70" : "hover:bg-mist/70")}>
                      <button
                        onClick={() => select(c)}
                        className="group flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 pr-2 text-left"
                        aria-pressed={active}
                      >
                        <StatusDot tone={s.tone} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-medium">{c.title}</span>
                          <span className="block truncate text-[13px] text-ink-500">
                            {c.startSec !== undefined ? <span className="tnum">{fmt(c.startSec)} · </span> : null}
                            {s.label}
                          </span>
                        </span>
                        <span className="text-right">
                          <span className={cx("block text-[15px] font-semibold tnum", e.overridden && "text-brand-700")}>
                            {e.awarded}<span className="text-ink-300">/{c.max}</span>
                          </span>
                          {e.overridden ? <span className="block text-[11.5px] text-brand-600">tutor</span> : data.previous && <RowDelta now={e.awarded} before={data.previous.criteria[id]} />}
                        </span>
                      </button>
                      <InfoPopover label={`How to earn the marks for ${c.title.toLowerCase()}`}>
                        <CriterionGuide id={id} result={c} ledger={ledger} compact />
                      </InfoPopover>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <Coverage data={data} onPick={(id) => select(byId[id])} />

      {/* Feedback */}
      <section>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em]">What to work on</h2>
        <p className="mt-1 text-[14.5px] text-ink-500">Every point links to the evidence it comes from. Tap a tag to jump to that moment.</p>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {result.feedback.map((f, i) => {
            const Icon = f.tone === "strength" ? CheckCircle2 : f.tone === "camera" ? Camera : AlertTriangle;
            const colour = f.tone === "strength" ? "text-seen bg-seen-soft" : f.tone === "camera" ? "text-hidden bg-hidden-soft" : "text-said bg-said-soft";
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.04 }}
                className="flex gap-3.5 rounded-2xl bg-white p-4 ring-1 ring-line shadow-soft"
              >
                <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-xl", colour)}><Icon className="h-[18px] w-[18px]" /></span>
                <div className="min-w-0">
                  <p className="text-[14.5px] leading-relaxed text-ink-800">{f.text}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {f.evidence.map((id) => (
                      <EvidenceTag key={id} id={id} onClick={() => { setSelected(f.criterionId); jump(evidenceTime(id)); }} />
                    ))}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {reviewSlot}

      <Ledger data={data} onJump={jump} />

      <section className="grid gap-4 rounded-2xl bg-mist p-6 text-[14px] text-ink-700 md:grid-cols-3">
        <div className="flex gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p><span className="font-medium text-ink-900">Seen, not said.</span> A physical step only counts when the camera sees your hands do it for at least {result.minContactSec} seconds. Saying it never earns the mark.</p>
        </div>
        <div className="flex gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p><span className="font-medium text-ink-900">AI observes, rules mark.</span> The AI only writes observations. Fixed rules ({result.engineVersion}) turn them into marks, so the same evidence always gets the same mark.</p>
        </div>
        <div className="flex gap-3">
          <MessageSquareQuote className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p><span className="font-medium text-ink-900">Formative only.</span> Draft mark scheme ({result.rubricVersion}), not yet clinically reviewed. Model {data.meta.model}, {data.meta.calls} AI calls, about ${data.meta.costUsd.toFixed(3)}.</p>
        </div>
      </section>
    </div>
  );
}

function labelFor(c: CriterionResult) {
  if (c.kind === "communication" && c.status === "partial") return { ...STATUS.partial, label: "Partly heard" };
  return STATUS[c.status];
}

export function StatusDot({ tone }: { tone: keyof typeof TONE_COLOUR }) {
  if (tone === "hidden") return <span className="hatch h-3 w-3 shrink-0 rounded-full text-hidden ring-1 ring-hidden" />;
  if (tone === "neutral") return <span className="h-3 w-3 shrink-0 rounded-full ring-[1.5px] ring-inset ring-ink-300" />;
  if (tone === "said") return <span className="h-3 w-3 shrink-0 rounded-full ring-2 ring-inset ring-said" />;
  return <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: TONE_COLOUR[tone] }} />;
}

function SelectedDetail({ c, data, onJump, evidenceTime }: { c: CriterionResult; data: ReportData; onJump: (s?: number) => void; evidenceTime: (id: string) => number | undefined }) {
  const crit = CRITERIA.find((x) => x.id === c.id)!;
  const s = labelFor(c);
  const e = effective(c, data.review);
  const obs = data.ledger.observations.filter((o) => c.evidence.includes(o.id));
  const body = bodyTargetOf(crit);
  return (
    <motion.div key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="rounded-2xl bg-white p-5 ring-1 ring-line shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-[17px] font-semibold tracking-[-0.01em]">{c.title}</h3>
        <Pill tone={s.tone === "neutral" ? "neutral" : s.tone}>{s.label}</Pill>
        <span className="ml-auto text-[15px] font-semibold tnum">{e.awarded}/{c.max}</span>
        <InfoPopover label={`How to earn the marks for ${c.title.toLowerCase()}`}>
          <CriterionGuide id={c.id} result={c} ledger={data.ledger} compact />
        </InfoPopover>
      </div>
      <div className="mt-2 flex items-start gap-4">
        <p className="flex-1 text-[14.5px] text-ink-700">{c.detail}</p>
        {body && (
          <BodyMap view={body.view} covered={coverageOf(c, data.ledger)} required={body.zones && c.status !== "not_visible"} target={body.target}
            targetTone={s.tone === "hidden" ? "neutral" : (s.tone as "seen")} className="h-[96px] w-auto shrink-0" />
        )}
      </div>
      {e.overridden && <p className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-[13.5px] text-brand-900">Tutor set this to {e.awarded}/{c.max}: {e.reason}</p>}
      {obs.length > 0 && (
        <ul className="mt-3 space-y-2">
          {obs.map((o) => (
            <li key={o.id} className="flex items-start gap-2.5 text-[13.5px]">
              <EvidenceTag id={o.id} onClick={() => onJump(o.startSec)} />
              <span className="text-ink-700">
                <button onClick={() => onJump(o.startSec)} className="font-medium text-ink-900 tnum hover:text-brand-700">{fmt(o.startSec)}–{fmt(o.endSec)}</button>
                {" · "}{o.note}
                {o.zones.length > 0 && <span className="text-ink-500"> · {o.sides} side{o.sides === "both" ? "s" : ""}, {o.zones.join(", ")}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {c.kind === "physical" && obs.length === 0 && c.evidence.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">{c.evidence.map((id) => <EvidenceTag key={id} id={id} onClick={() => onJump(evidenceTime(id))} />)}</div>
      )}
      <p className="mt-3 border-t border-line pt-3 text-[13px] text-ink-500">
        <span className="font-medium text-ink-700">Counts as done when: </span>
        {crit.kind === "physical" ? (crit as PhysicalCriterion).doneWhen : crit.text}
      </p>
    </motion.div>
  );
}

function Ledger({ data, onJump }: { data: ReportData; onJump: (s?: number) => void }) {
  const [open, setOpen] = useState(false);
  const rows = [
    ...data.ledger.observations.map((o) => ({ id: o.id, t: o.startSec, what: MANOEUVRE_LABEL[o.manoeuvre], kind: o.seen ? `Seen · ${o.visibility.replace("_", " ")}` : "Not seen", note: o.note, src: o.source })),
    ...data.ledger.speech.map((s) => ({
      id: s.id, t: s.timeSec,
      what: s.kind === "announcement" ? `Said: ${MANOEUVRE_LABEL[s.manoeuvre].toLowerCase()}` : COMMUNICATION_LABEL[s.item],
      kind: s.kind === "announcement" ? "Speech" : s.heard ? "Heard" : "Not heard", note: "", src: "survey",
    })),
  ].sort((a, b) => a.t - b.t);
  return (
    <section className="rounded-2xl bg-white ring-1 ring-line shadow-soft">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-5 py-4 text-left" aria-expanded={open}>
        <span>
          <span className="block text-[16px] font-semibold">Evidence ledger</span>
          <span className="block text-[13.5px] text-ink-500">{data.ledger.observations.length} observations and {data.ledger.speech.length} speech events behind these marks</span>
        </span>
        <ChevronDown className={cx("h-5 w-5 text-ink-400 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[640px] text-left text-[13.5px]">
            <thead className="text-ink-500">
              <tr className="[&>th]:px-5 [&>th]:py-2.5 [&>th]:font-medium"><th>ID</th><th>Time</th><th>What</th><th>Type</th><th>Note</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id} className="[&>td]:px-5 [&>td]:py-2.5 align-top">
                  <td><EvidenceTag id={r.id} /></td>
                  <td><button onClick={() => onJump(r.t)} className="tnum font-medium hover:text-brand-700">{fmt(r.t)}</button></td>
                  <td className="font-medium">{r.what}</td>
                  <td className="text-ink-500 whitespace-nowrap">{r.kind}{r.src === "verify" ? " · re-checked" : ""}</td>
                  <td className="text-ink-700">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Delta({ now, before, dark }: { now: number; before: number; dark?: boolean }) {
  const d = now - before;
  const Icon = d > 0 ? ArrowUpRight : d < 0 ? ArrowDownRight : ArrowRight;
  return (
    <p className={cx("mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium tnum",
      d > 0 ? (dark ? "bg-seen/25 text-[#7ee0b8]" : "bg-seen-soft text-seen") : d < 0 ? (dark ? "bg-said/25 text-[#ffb3a3]" : "bg-said-soft text-said") : dark ? "bg-white/10 text-white/70" : "bg-mist text-ink-500")}>
      <Icon className="h-3.5 w-3.5" />
      {d === 0 ? "Same as last attempt" : `${d > 0 ? "+" : ""}${d} since last attempt`}
    </p>
  );
}

function RowDelta({ now, before }: { now: number; before?: number }) {
  if (before === undefined || before === now) return null;
  const up = now > before;
  return <span className={cx("block text-[11.5px] font-medium tnum", up ? "text-seen" : "text-said")}>{up ? "▲" : "▼"} {Math.abs(now - before)}</span>;
}

/** The three steps worth the most marks to fix next time, biggest first. */
function Priorities({ data, onPick }: { data: ReportData; onPick: (c: CriterionResult) => void }) {
  const items = data.result.criteria
    .map((c) => ({ c, lost: c.max - effective(c, data.review).awarded }))
    .filter((x) => x.lost > 0)
    .sort((a, b) => b.lost - a.lost || (a.c.kind === "physical" ? -1 : 1))
    .slice(0, 3);
  if (!items.length) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-seen-soft p-4 text-[15px] text-seen ring-1 ring-seen/15">
        <CheckCircle2 className="h-5 w-5" /> Full marks on everything the camera could see. Next, try it with a different volunteer.
      </div>
    );
  }
  const gain = items.reduce((a, x) => a + x.lost, 0);
  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-line shadow-soft">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Your next three priorities</h2>
        <p className="text-[13.5px] text-ink-500">Fixing these is worth up to <span className="font-semibold text-ink-900">+{gain} marks</span></p>
      </div>
      <ol className="-mx-5 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {items.map(({ c, lost }, i) => {
          const f = data.result.feedback.find((x) => x.criterionId === c.id && x.tone !== "strength");
          const s = labelFor(c);
          return (
            <li key={c.id} className="flex w-[78%] shrink-0 snap-start md:w-auto">
              <button onClick={() => onPick(c)} className="group flex w-full flex-col rounded-xl bg-mist/70 p-4 text-left ring-1 ring-transparent transition hover:bg-white hover:ring-line hover:shadow-soft">
                <span className="flex items-center gap-2 text-[12.5px] text-ink-500">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-ink-900 text-[11px] font-semibold text-white">{i + 1}</span>
                  <StatusDot tone={s.tone} /> {s.label}
                  <span className="ml-auto font-semibold text-ink-900 tnum">+{lost}</span>
                </span>
                <span className="mt-2 text-[15px] font-semibold">{c.title}</span>
                <span className="mt-1 line-clamp-3 text-[13.5px] leading-relaxed text-ink-700">{f?.text ?? c.detail}</span>
                <span className="mt-auto pt-3 text-[13px] font-medium text-brand-700 group-hover:underline">Watch the moment <ArrowRight className="inline h-3.5 w-3.5" /></span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Front and back zone maps for percussion and auscultation. */
function Coverage({ data, onPick }: { data: ReportData; onPick: (id: string) => void }) {
  const maps = [
    ["percussion_front", "auscultation_front"],
    ["percussion_back", "auscultation_back"],
  ];
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Zone coverage</h2>
          <p className="mt-1 text-[14.5px] text-ink-500">Where the camera saw you percuss and listen. Full marks need upper, middle and lower zones on both sides.</p>
        </div>
        <p className="flex items-center gap-3 text-[12.5px] text-ink-500">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-seen" />Seen</span>
          <span className="inline-flex items-center gap-1.5"><span className="hatch h-2.5 w-2.5 rounded-sm text-partial" />Not seen</span>
        </p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {maps.flat().map((id) => {
          const c = data.result.criteria.find((x) => x.id === id)!;
          const covered = coverageOf(c, data.ledger);
          const view = id.endsWith("back") ? "back" : "front";
          const s = labelFor(c);
          return (
            <button key={id} onClick={() => onPick(id)} className="group rounded-2xl bg-white p-4 text-left ring-1 ring-line shadow-soft transition hover:ring-brand-300">
              <div className="flex items-center gap-2">
                <StatusDot tone={s.tone} />
                <span className="truncate text-[14px] font-medium">{c.title}</span>
              </div>
              <BodyMap view={view} covered={covered} required={c.status !== "not_visible"} className={cx("mx-auto mt-2 h-[150px] w-auto", c.status === "not_visible" && "opacity-50")} />
              <p className="mt-1 text-center text-[12.5px] text-ink-500 tnum">
                {c.status === "not_visible" ? "Out of view" : <><span className="font-semibold text-ink-900">{covered.size}</span> of 6 zones · {effective(c, data.review).awarded}/{c.max}</>}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
