// Builds the evidence ledger from validated model output. Pure and deterministic.
import { toSeconds, type Observation, type Survey } from "@/lib/ai/schema";
import type { Manoeuvre } from "@/lib/station/respiratory";
import type { Ledger, LedgerObservation, LedgerSpeech } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function buildLedger(
  survey: Survey,
  verified: Partial<Record<Manoeuvre, Observation>> = {},
  durationSec?: number,
): Ledger {
  const clamp = (s: number) => (durationSec ? Math.min(Math.max(0, s), durationSec) : Math.max(0, s));
  const replaced = new Set(Object.keys(verified));
  const raw: { o: Observation; source: "survey" | "verify" }[] = [
    ...survey.observations.filter((o) => !replaced.has(o.manoeuvre)).map((o) => ({ o, source: "survey" as const })),
    ...Object.values(verified).filter(Boolean).map((o) => ({ o: o as Observation, source: "verify" as const })),
  ];
  const observations: LedgerObservation[] = raw
    .map(({ o, source }) => {
      let a = clamp(toSeconds(o.start));
      let b = clamp(toSeconds(o.end));
      if (b < a) [a, b] = [b, a];
      return { ...o, startSec: a, endSec: b, source, id: "" };
    })
    .sort((x, y) => x.startSec - y.startSec || x.manoeuvre.localeCompare(y.manoeuvre))
    .map((o, i) => ({ ...o, id: `O-${pad(i + 1)}` }));

  type NoId<T> = T extends unknown ? Omit<T, "id"> : never;
  const speechRaw: NoId<LedgerSpeech>[] = [
    ...survey.announcements.map((a) => ({ kind: "announcement" as const, manoeuvre: a.manoeuvre, timeSec: clamp(toSeconds(a.time)) })),
    ...survey.communication.map((c) => ({ kind: "communication" as const, item: c.item, heard: c.heard, timeSec: clamp(toSeconds(c.time)) })),
  ];
  // Keep the first announcement per manoeuvre and one entry per communication item.
  const seen = new Set<string>();
  const speech = speechRaw
    .sort((x, y) => x.timeSec - y.timeSec)
    .filter((s) => {
      const key = s.kind === "announcement" ? `a:${s.manoeuvre}` : `c:${s.item}:${s.heard}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((s, i) => ({ ...s, id: `S-${pad(i + 1)}` }) as LedgerSpeech);

  return { observations, speech };
}

/** Which manoeuvres deserve a closer look, and where. Speech only directs attention here. */
export function verificationTargets(survey: Survey, durationSec: number): { manoeuvre: Manoeuvre; startSec: number; endSec: number; reason: string }[] {
  const targets: { manoeuvre: Manoeuvre; startSec: number; endSec: number; reason: string }[] = [];
  const window = (t0: number, t1: number) => ({ startSec: Math.max(0, t0 - 8), endSec: Math.min(durationSec || t1 + 20, t1 + 20) });
  const manoeuvres = new Set<Manoeuvre>([
    ...survey.observations.map((o) => o.manoeuvre),
    ...survey.announcements.map((a) => a.manoeuvre),
  ]);
  for (const m of manoeuvres) {
    if (m === "positioning") continue;
    const obs = survey.observations.filter((o) => o.manoeuvre === m);
    const seen = obs.filter((o) => o.seen);
    const ann = survey.announcements.find((a) => a.manoeuvre === m);
    const longest = seen.reduce<Observation | null>((best, o) =>
      !best || toSeconds(o.end) - toSeconds(o.start) > toSeconds(best.end) - toSeconds(best.start) ? o : best, null);
    if (!seen.length && ann) {
      const t = toSeconds(ann.time);
      targets.push({ manoeuvre: m, ...window(t, t + 25), reason: "announced but not seen" });
    } else if (longest) {
      const a = toSeconds(longest.start), b = toSeconds(longest.end);
      const reasons = [
        b - a < 6 ? "short contact" : "",
        longest.visibility !== "clear" ? "view not clear" : "",
        seen.some((o) => o.sides === "unclear") ? "sides unclear" : "",
      ].filter(Boolean);
      if (reasons.length) targets.push({ manoeuvre: m, ...window(a, b), reason: reasons.join(", ") });
    }
  }
  return targets.slice(0, 6);
}

