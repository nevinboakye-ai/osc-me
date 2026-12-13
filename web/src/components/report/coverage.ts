import type { CriterionResult, Ledger, LedgerObservation } from "@/lib/engine/types";
import { PHYSICAL, ZONES, type Manoeuvre, type PhysicalCriterion, type Zone } from "@/lib/station/respiratory";

export type Side = "left" | "right";
export type Cell = `${Side}:${Zone}`;
export const SIDES: Side[] = ["right", "left"];
export const CELLS: Cell[] = ZONES.flatMap((z) => SIDES.map((s) => `${s}:${z}` as Cell));

export const criterionFor = (m: Manoeuvre): PhysicalCriterion | undefined => PHYSICAL.find((c) => c.manoeuvre === m);
export const viewOf = (m: Manoeuvre): "front" | "back" | null =>
  m.endsWith("_front") ? "front" : m.endsWith("_back") ? "back" : null;

/** Cells (patient side x zone) the evidence shows were covered, optionally only up to a moment in the video. */
export function cellsFromObservation(o: LedgerObservation, upToSec = Infinity): Set<Cell> {
  const out = new Set<Cell>();
  if (!o.seen || o.visibility === "out_of_view") return out;
  if (o.contacts?.length) {
    for (const c of o.contacts) {
      if (c.sec > upToSec || c.zone === "none" || c.side === "midline") continue;
      out.add(`${c.side}:${c.zone}`);
    }
    return out;
  }
  if (upToSec < o.startSec) return out;
  const sides: Side[] = o.sides === "both" ? ["left", "right"] : o.sides === "left" || o.sides === "right" ? [o.sides] : [];
  for (const s of sides) for (const z of o.zones) out.add(`${s}:${z}`);
  return out;
}

export function coverageOf(c: CriterionResult, ledger: Ledger, upToSec = Infinity): Set<Cell> {
  const out = new Set<Cell>();
  for (const o of ledger.observations) if (c.evidence.includes(o.id)) for (const cell of cellsFromObservation(o, upToSec)) out.add(cell);
  return out;
}

/** In the video, where the patient's own right appears depends on which way they face the camera. */
export function sideOnScreen(side: Side, view: "front" | "back"): "screen-left" | "screen-right" {
  const facingCamera = view === "front";
  return (side === "right") === facingCamera ? "screen-left" : "screen-right";
}
