// Deterministic marking engine. No AI here: the same ledger always gives the same marks.
// Rules: a physical step needs a visible observation lasting MIN_CONTACT_SEC; speech never earns it;
// a step the camera could not see is not marked either way.
import { fmt } from "@/lib/ai/schema";
import {
  COMMUNICATION,
  COMMUNICATION_LABEL,
  COMMUNICATION_TODO,
  CRITERIA,
  PHYSICAL,
  RUBRIC_VERSION,
  ZONES,
  type CommunicationCriterion,
  type PhysicalCriterion,
  type Zone,
} from "@/lib/station/respiratory";
import type {
  CriterionResult,
  EngineResult,
  FeedbackItem,
  Ledger,
  LedgerAnnouncement,
  LedgerCommunication,
  LedgerObservation,
  PhysicalStatus,
} from "./types";

export const ENGINE_VERSION = "engine-1.0.0";
export const MIN_CONTACT_SEC = 3;

const dur = (o: LedgerObservation) => o.endSec - o.startSec;

function unionSides(obs: LedgerObservation[]): string {
  const s = new Set(obs.map((o) => o.sides));
  if (s.has("both") || (s.has("left") && s.has("right"))) return "both";
  if (s.has("left")) return "left";
  if (s.has("right")) return "right";
  if (s.has("not_applicable")) return "not_applicable";
  return "unclear";
}

function scorePhysical(c: PhysicalCriterion, ledger: Ledger): CriterionResult {
  const obs = ledger.observations.filter((o) => o.manoeuvre === c.manoeuvre);
  const visibleSeen = obs.filter((o) => o.seen && o.visibility !== "out_of_view");
  const minContact = c.manoeuvre === "positioning" ? 0 : MIN_CONTACT_SEC;
  const qualifying = visibleSeen.filter((o) => dur(o) >= minContact);
  const announced = ledger.speech.find(
    (s): s is LedgerAnnouncement => s.kind === "announcement" && s.manoeuvre === c.manoeuvre,
  );
  const base = { id: c.id, kind: "physical" as const, title: c.title, max: c.marks };

  if (qualifying.length) {
    const startSec = Math.min(...qualifying.map((o) => o.startSec));
    const endSec = Math.max(...qualifying.map((o) => o.endSec));
    const evidence = qualifying.map((o) => o.id);
    const sides = unionSides(qualifying);
    const zones = ZONES.filter((z) => qualifying.some((o) => o.zones.includes(z)));
    if (c.coverage === "sides_zones") {
      const missingZones = ZONES.filter((z) => !zones.includes(z)) as Zone[];
      const complete = sides === "both" && missingZones.length === 0;
      const gaps = [
        sides !== "both" ? (sides === "unclear" ? "sides unclear" : `${sides} side only`) : "",
        missingZones.length ? `no ${missingZones.join(" or ")} zone` : "",
      ].filter(Boolean);
      return {
        ...base, status: complete ? "seen" : "partial", awarded: complete ? c.marks : Math.max(0, c.marks - 1),
        evidence, startSec, endSec, sides, zones, missingZones,
        detail: complete ? `Seen on both sides in upper, middle and lower zones.` : `Seen, but ${gaps.join(", ")}.`,
      };
    }
    return { ...base, status: "seen", awarded: c.marks, evidence, startSec, endSec, sides, zones, detail: qualifying[0].note };
  }

  const hidden = obs.filter((o) => o.visibility === "out_of_view");
  if (hidden.length) {
    return {
      ...base, status: "not_visible", awarded: 0, evidence: hidden.map((o) => o.id),
      startSec: hidden[0].startSec, endSec: hidden[0].endSec,
      detail: "Happened out of the camera's view, so it was not marked either way.",
    };
  }
  if (visibleSeen.length) {
    const o = visibleSeen[0];
    return {
      ...base, status: "brief", awarded: 0, evidence: visibleSeen.map((x) => x.id), startSec: o.startSec, endSec: o.endSec,
      detail: `Contact seen for under ${MIN_CONTACT_SEC} seconds, which is too brief to credit.`,
    };
  }
  if (announced) {
    return {
      ...base, status: "said_not_seen", awarded: 0, evidence: [announced.id], startSec: announced.timeSec,
      detail: `Announced at ${fmt(announced.timeSec)}, but not seen being done.`,
    };
  }
  return { ...base, status: "not_seen", awarded: 0, evidence: [], detail: "Not seen in the recording." };
}

function scoreCommunication(c: CommunicationCriterion, ledger: Ledger): CriterionResult {
  const heard = c.items
    .map((item) => ledger.speech.find((s): s is LedgerCommunication => s.kind === "communication" && s.item === item && s.heard))
    .filter((s): s is LedgerCommunication => Boolean(s));
  const n = heard.length;
  const awarded = c.bands.find(([, need]) => n >= need)?.[0] ?? 0;
  const missingItems = c.items.filter((i) => !heard.some((h) => h.item === i));
  return {
    id: c.id, kind: "communication", title: c.title, max: c.marks, awarded,
    status: awarded === c.marks ? "heard" : awarded > 0 ? "partial" : "not_heard",
    evidence: heard.map((h) => h.id), startSec: heard[0]?.timeSec, missingItems,
    detail: missingItems.length
      ? `Not heard: ${missingItems.map((i) => COMMUNICATION_LABEL[i].toLowerCase()).join(", ")}.`
      : "All parts heard.",
  };
}

const CRITERION_BY_ID = Object.fromEntries(CRITERIA.map((c) => [c.id, c]));

function feedbackFor(r: CriterionResult): FeedbackItem | null {
  const c = CRITERION_BY_ID[r.id];
  const ev = r.evidence;
  if (r.kind === "communication") {
    if (r.status === "heard") return null;
    const items = (r.missingItems ?? []).map((i) => COMMUNICATION_TODO[i]);
    const list = items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0];
    return {
      tone: "fix", criterionId: r.id, evidence: ev.length ? ev : ["no matching speech"], atSec: r.startSec,
      text: `${c.title}: remember to ${list}.${ev.length ? "" : " This wasn't heard in the recording."}`,
    };
  }
  const pc = c as PhysicalCriterion;
  switch (r.status as PhysicalStatus) {
    case "said_not_seen":
      return { tone: "fix", criterionId: r.id, evidence: ev, atSec: r.startSec,
        text: `You said you would ${pc.verb} at ${fmt(r.startSec ?? 0)}, but your hands were not seen doing it. Saying a step never earns the mark.` };
    case "partial": {
      const action = pc.manoeuvre.startsWith("percussion") ? "percuss" : "listen over";
      const gaps = [
        r.missingZones?.length ? `didn't ${action} the ${r.missingZones.join(" or ")} zone${r.missingZones.length > 1 ? "s" : ""}` : "",
        r.sides && r.sides !== "both" ? (r.sides === "unclear" ? "couldn't be seen covering both sides" : `only covered the patient's ${r.sides} side`) : "",
      ].filter(Boolean).join(" and ");
      return { tone: "fix", criterionId: r.id, evidence: ev, atSec: r.startSec,
        text: `${pc.title}: you ${gaps}. Cover upper, middle and lower zones and compare both sides.` };
    }
    case "brief":
      return { tone: "fix", criterionId: r.id, evidence: ev, atSec: r.startSec,
        text: `${pc.title} at ${fmt(r.startSec ?? 0)} was too quick to credit. Hold the position for a few seconds so it is clearly seen.` };
    case "not_seen":
      return { tone: "fix", criterionId: r.id, evidence: ["no matching observation"],
        text: `${pc.title} was not seen. ${pc.doneWhen}` };
    case "not_visible":
      return { tone: "camera", criterionId: r.id, evidence: ev, atSec: r.startSec,
        text: `${pc.title} at ${fmt(r.startSec ?? 0)} happened out of the camera's view, so it could not be marked. ${pc.region === "back" ? "Place the phone so it can see the patient's back as well as the front." : "Keep your hands between the phone and the patient."}` };
    default:
      return null;
  }
}

export function score(ledger: Ledger): EngineResult {
  const results = [
    ...CRITERIA.map((c) => (c.kind === "physical" ? scorePhysical(c, ledger) : scoreCommunication(c, ledger))),
  ];
  const physical = results.filter((r) => r.kind === "physical");
  const comm = results.filter((r) => r.kind === "communication");
  const sum = (rs: CriterionResult[], k: "awarded" | "max") => rs.reduce((a, r) => a + r[k], 0);
  const counts = { seen: 0, partial: 0, brief: 0, said_not_seen: 0, not_seen: 0, not_visible: 0 } as Record<PhysicalStatus, number>;
  for (const r of physical) counts[r.status as PhysicalStatus]++;

  const order: Record<string, number> = { said_not_seen: 0, partial: 1, brief: 2, not_seen: 3, not_visible: 4, not_heard: 5 };
  const fixes = results
    .map((r) => ({ r, f: feedbackFor(r) }))
    .filter((x): x is { r: CriterionResult; f: FeedbackItem } => x.f !== null)
    .sort((a, b) => (order[a.r.status] ?? 6) - (order[b.r.status] ?? 6))
    .map((x) => x.f);
  const strengths: FeedbackItem[] = physical
    .filter((r) => r.status === "seen" && r.evidence.length)
    .slice(0, 3)
    .map((r) => ({
      tone: "strength", criterionId: r.id, evidence: r.evidence, atSec: r.startSec,
      text: `${r.title} was clearly seen${r.zones?.length === 3 ? ", covering all three zones on both sides" : ""}.`,
    }));

  return {
    engineVersion: ENGINE_VERSION,
    rubricVersion: RUBRIC_VERSION,
    minContactSec: MIN_CONTACT_SEC,
    criteria: results,
    totals: {
      physical: {
        awarded: sum(physical, "awarded"), max: sum(physical, "max"),
        assessableMax: sum(physical.filter((r) => r.status !== "not_visible"), "max"),
      },
      communication: { awarded: sum(comm, "awarded"), max: sum(comm, "max") },
      overall: { awarded: sum(results, "awarded"), max: sum(results, "max") },
    },
    counts,
    feedback: [...fixes, ...strengths],
  };
}

export { PHYSICAL, COMMUNICATION };
