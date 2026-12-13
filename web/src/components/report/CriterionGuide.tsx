import { Camera, CheckCircle2, CircleAlert, ListOrdered, MessageSquareQuote, Target } from "lucide-react";
import type { CriterionResult, Ledger } from "@/lib/engine/types";
import { GUIDANCE, COMMUNICATION_PHRASE } from "@/lib/station/guidance";
import { CRITERIA, COMMUNICATION_LABEL, type Criterion } from "@/lib/station/respiratory";
import { cx } from "@/components/ui";
import { BodyMap, type BodyTarget } from "./BodyMap";
import { coverageOf, viewOf } from "./coverage";
import { STATUS } from "./model";

export function bodyTargetOf(c: Criterion): { view: "front" | "back"; target: BodyTarget; zones: boolean } | null {
  if (c.kind !== "physical") return null;
  if (c.manoeuvre === "tracheal_position") return { view: "front", target: "neck", zones: false };
  const v = viewOf(c.manoeuvre);
  if (!v) return null;
  return { view: v, target: c.coverage === "sides_zones" ? null : "lowerRibs", zones: c.coverage === "sides_zones" };
}

/** Everything a student needs to earn a criterion's marks. With a result, it also says what happened this time. */
export function CriterionGuide({ id, result, ledger, compact = false }: { id: string; result?: CriterionResult; ledger?: Ledger; compact?: boolean }) {
  const c = CRITERIA.find((x) => x.id === id)!;
  const g = GUIDANCE[id];
  const body = bodyTargetOf(c);
  const covered = result && ledger ? coverageOf(result, ledger) : new Set<never>();
  const tone = result ? STATUS[result.status].tone : "neutral";

  return (
    <div className={cx("space-y-4", compact ? "p-5 pr-12" : "")}>
      <div>
        <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-brand-600">{c.kind === "physical" ? "Must be seen" : "Must be heard"} · {c.marks} mark{c.marks > 1 ? "s" : ""}</p>
        <h3 className="mt-1 text-[17px] font-semibold tracking-[-0.01em]">{c.title}</h3>
        <p className="mt-1 text-[14px] leading-relaxed text-ink-700">{g.why}</p>
      </div>

      {result && (
        <div className={cx("rounded-xl px-3.5 py-2.5 text-[13.5px]",
          tone === "seen" ? "bg-seen-soft text-seen" : tone === "partial" ? "bg-partial-soft text-partial" : tone === "said" ? "bg-said-soft text-said" : tone === "hidden" ? "bg-hidden-soft text-hidden" : "bg-mist text-ink-700")}>
          <span className="font-semibold">This attempt: {result.awarded}/{result.max}.</span>{" "}
          <span className="text-ink-800">{nextStep(result)}</span>
        </div>
      )}

      {body && (
        <div className="flex items-center gap-4 rounded-xl bg-mist p-3">
          <BodyMap view={body.view} covered={covered} required={body.zones && Boolean(result) && result?.status !== "not_visible"} target={body.target}
            targetTone={result ? (tone === "hidden" ? "neutral" : (tone as "seen")) : "seen"} className="h-[118px] w-auto shrink-0" />
          <div className="text-[13px] text-ink-700">
            <p className="flex items-center gap-1.5 font-medium text-ink-900"><Target className="h-3.5 w-3.5 text-brand-600" /> Where</p>
            <p className="mt-1">{c.kind === "physical" ? c.doneWhen : ""}</p>
            {result && body.zones && <p className="mt-1.5 text-ink-500"><span className="inline-block h-2 w-2 rounded-sm bg-seen" /> seen · <span className="hatch inline-block h-2 w-2 rounded-sm text-partial" /> still needed</p>}
          </div>
        </div>
      )}

      <Section icon={CheckCircle2} title="For full marks">
        <ul className="space-y-1">{g.fullMarks.map((t) => <li key={t} className="flex gap-2"><span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-ink-400" />{t}</li>)}</ul>
      </Section>

      <Section icon={ListOrdered} title="How to do it">
        <ol className="space-y-1">{g.steps.map((t, i) => <li key={t} className="flex gap-2"><span className="w-4 shrink-0 font-semibold text-ink-400 tnum">{i + 1}</span>{t}</li>)}</ol>
      </Section>

      {(g.say || c.kind === "communication") && (
        <Section icon={MessageSquareQuote} title={c.kind === "physical" ? "What you might say" : "What to say"}>
          {c.kind === "communication" ? (
            <ul className="space-y-1.5">
              {c.items.map((it) => (
                <li key={it} className="flex gap-2">
                  <span className={cx("mt-[5px] h-2 w-2 shrink-0 rounded-full", result ? (result.missingItems?.includes(it) ? "ring-[1.5px] ring-inset ring-ink-300" : "bg-seen") : "bg-ink-200")} />
                  <span><span className="font-medium text-ink-900">{COMMUNICATION_LABEL[it]}.</span> <span className="italic text-ink-600">{COMMUNICATION_PHRASE[it]}</span></span>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <p className="italic text-ink-700">{g.say}</p>
              <p className="mt-1.5 text-[12.5px] text-ink-500">Saying it helps the examiner follow you. It never earns a physical mark on its own.</p>
            </>
          )}
        </Section>
      )}

      {g.camera && <Section icon={Camera} title="So the camera can see it"><p>{g.camera}</p></Section>}

      <Section icon={CircleAlert} title="Where marks are usually lost">
        <ul className="space-y-1">{g.pitfalls.map((t) => <li key={t} className="flex gap-2"><span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-ink-400" />{t}</li>)}</ul>
      </Section>

      <p className="border-t border-line pt-3 text-[12px] text-ink-400">Draft guidance, not yet clinically reviewed. Follow your medical school&apos;s teaching where it differs.</p>
    </div>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof Camera; title: string; children: React.ReactNode }) {
  return (
    <div className="text-[13.5px] leading-relaxed text-ink-700">
      <p className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold text-ink-900"><Icon className="h-3.5 w-3.5 text-brand-600" />{title}</p>
      {children}
    </div>
  );
}

function nextStep(r: CriterionResult): string {
  switch (r.status) {
    case "seen": case "heard": return "Full marks. Keep doing it this way.";
    case "partial":
      if (r.kind === "communication") return `Next time also ${r.missingItems?.map((i) => COMMUNICATION_LABEL[i].toLowerCase()).join(", ")}.`;
      return [r.sides && r.sides !== "both" ? "Compare both sides." : "", r.missingZones?.length ? `Add the ${r.missingZones.join(" and ")} zone${r.missingZones.length > 1 ? "s" : ""}.` : ""].filter(Boolean).join(" ") || "Cover every zone on both sides.";
    case "brief": return "It was seen, but for under 3 seconds. Slow down and hold the contact.";
    case "said_not_seen": return "You said it, but the camera never saw your hands do it.";
    case "not_visible": return "It happened out of view, so it couldn't be marked. Check your framing.";
    case "not_heard": return "This wasn't heard. Say it clearly.";
    default: return "This wasn't seen. Make sure you do it in view of the camera.";
  }
}
