import type { PreviousAttempt, ReportData } from "@/components/report/model";
import { effective } from "@/components/report/model";
import { totals } from "@/components/report/model";
import type { Attempt } from "@/lib/store/types";

export interface AttemptSummary {
  id: string;
  title: string;
  createdAt: string;
  status: Attempt["status"];
  physical?: { awarded: number; assessable: number; max: number };
  communication?: { awarded: number; max: number };
  outOfView: number;
  saidNotSeen: number;
  reviewed: boolean;
  durationSec?: number;
  studentId: string;
}

export function summarise(a: Attempt): AttemptSummary {
  const r = a.result;
  const t = r ? totals(r, a.review) : null;
  return {
    id: a.id, title: a.title, createdAt: a.createdAt, status: a.status, studentId: a.userId,
    physical: r && t ? { awarded: t.physical, assessable: r.totals.physical.assessableMax, max: r.totals.physical.max } : undefined,
    communication: r && t ? { awarded: t.communication, max: r.totals.communication.max } : undefined,
    outOfView: r?.counts.not_visible ?? 0,
    saidNotSeen: r?.counts.said_not_seen ?? 0,
    reviewed: Boolean(a.review),
    durationSec: a.video?.durationSec,
  };
}

export function when(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + ", " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}


/** The latest completed attempt by the same student before this one. */
export function previousOf(a: Attempt, all: Attempt[]): PreviousAttempt | undefined {
  const p = all
    .filter((x) => x.userId === a.userId && x.id !== a.id && x.status === "complete" && x.result && x.createdAt < a.createdAt)
    .sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0];
  if (!p?.result) return undefined;
  const t = totals(p.result, p.review);
  return {
    id: p.id, createdAt: p.createdAt, physical: t.physical, assessable: p.result.totals.physical.assessableMax, communication: t.communication,
    criteria: Object.fromEntries(p.result.criteria.map((c) => [c.id, effective(c, p.review).awarded])),
  };
}

export function reportData(a: Attempt, studentName?: string, previous?: PreviousAttempt): ReportData {
  const videoGone = !a.video || a.video.deleted;
  return {
    id: a.id, title: a.title, createdAt: a.createdAt, studentName,
    durationSec: a.video?.durationSec,
    videoUrl: videoGone ? null : `/api/attempts/${a.id}/video`,
    videoNote: videoGone ? "Recording deleted. The report is kept." : undefined,
    result: a.result!, ledger: a.ledger!, review: a.review,
    meta: {
      model: a.analysis?.model ?? "unknown", promptVersion: a.analysis?.promptVersion ?? "",
      costUsd: a.analysis?.costUsd ?? 0, calls: a.analysis?.calls.length ?? 0,
    },
    previous,
  };
}
