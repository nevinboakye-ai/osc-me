import type { CriterionResult, EngineResult, Ledger } from "@/lib/engine/types";
import type { Review } from "@/lib/store/types";

export interface ReportData {
  id: string;
  title: string;
  createdAt: string;
  studentName?: string;
  durationSec?: number;
  videoUrl: string | null;
  videoNote?: string;
  result: EngineResult;
  ledger: Ledger;
  review?: Review;
  meta: { model: string; promptVersion: string; costUsd: number; calls: number; sample?: boolean };
  /** The same student's previous completed attempt, for progress. */
  previous?: PreviousAttempt;
}

export interface PreviousAttempt {
  id: string;
  createdAt: string;
  physical: number;
  assessable: number;
  communication: number;
  criteria: Record<string, number>;
}

export type Tone = "seen" | "partial" | "said" | "hidden" | "neutral";

export const STATUS: Record<string, { label: string; tone: Tone; short: string }> = {
  seen: { label: "Seen", tone: "seen", short: "Seen" },
  partial: { label: "Partly seen", tone: "partial", short: "Partly" },
  brief: { label: "Too brief", tone: "partial", short: "Brief" },
  said_not_seen: { label: "Said, not seen", tone: "said", short: "Said only" },
  not_seen: { label: "Not seen", tone: "neutral", short: "Not seen" },
  not_visible: { label: "Out of view", tone: "hidden", short: "Out of view" },
  heard: { label: "Heard", tone: "seen", short: "Heard" },
  not_heard: { label: "Not heard", tone: "neutral", short: "Not heard" },
};

export const TONE_COLOUR: Record<Tone, string> = {
  seen: "var(--color-seen)",
  partial: "var(--color-partial)",
  said: "var(--color-said)",
  hidden: "var(--color-hidden)",
  neutral: "var(--color-ink-300)",
};

export function effective(c: CriterionResult, review?: Review) {
  const o = review?.overrides?.[c.id];
  return o ? { awarded: o.awarded, overridden: true, reason: o.reason } : { awarded: c.awarded, overridden: false, reason: "" };
}

export function totals(r: EngineResult, review?: Review) {
  const sum = (kind: "physical" | "communication") =>
    r.criteria.filter((c) => c.kind === kind).reduce((a, c) => a + effective(c, review).awarded, 0);
  return { physical: sum("physical"), communication: sum("communication") };
}
