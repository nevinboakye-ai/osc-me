import "server-only";
import fsp from "node:fs/promises";
import { provider } from "@/lib/ai/provider";
import type { Observation } from "@/lib/ai/schema";
import { PROMPT_VERSION } from "@/lib/ai/prompts";
import { buildLedger, verificationTargets } from "@/lib/engine/ledger";
import { score } from "@/lib/engine/score";
import { PHYSICAL, type Manoeuvre } from "@/lib/station/respiratory";
import type { EarlyMark } from "@/lib/store/types";
import type { Survey } from "@/lib/ai/schema";

/** Marks for every step that will not change: everything except steps still waiting for a re-check. */
function earlyMarks(survey: Survey, verified: Partial<Record<Manoeuvre, Observation>>, pending: Set<Manoeuvre>, durationSec?: number): EarlyMark[] {
  const r = score(buildLedger(survey, verified, durationSec));
  return r.criteria.map((c) => {
    const m = PHYSICAL.find((p) => p.id === c.id)?.manoeuvre;
    const waiting = m !== undefined && pending.has(m);
    return { id: c.id, title: c.title, kind: c.kind, status: waiting ? null : c.status, awarded: waiting ? null : c.awarded, max: c.max };
  });
}
import { STAGES, store, type AiCall, type Attempt, type StageKey } from "@/lib/store";

export const STALE_AFTER_MS = 8 * 60_000;

export function freshStages(): Attempt["stages"] {
  return STAGES.map((s) => ({ key: s.key, state: "pending" as const }));
}

function setStage(a: Attempt, key: StageKey, state: Attempt["stages"][number]["state"], detail?: string) {
  const now = new Date().toISOString();
  a.heartbeatAt = now;
  a.stages = a.stages.map((s) =>
    s.key !== key ? s : { ...s, state, detail: detail ?? s.detail, startedAt: state === "active" ? now : s.startedAt, endedAt: state === "done" || state === "skipped" || state === "failed" ? now : undefined },
  );
}

/** Claim the attempt for processing. Returns false if it is already running or done. */
export async function claim(id: string): Promise<boolean> {
  let ok = false;
  await store().updateAttempt(id, (a) => {
    const stale = a.status === "processing" && Date.now() - Date.parse(a.heartbeatAt ?? a.updatedAt) > STALE_AFTER_MS;
    if (a.status === "queued" || a.status === "failed" || stale) {
      ok = true;
      a.status = "processing";
      a.error = undefined;
      a.early = undefined;
      a.stages = freshStages();
      setStage(a, "upload", "done");
      setStage(a, "prepare", "active");
    }
  });
  return ok;
}

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) {
      const k = i++;
      out[k] = await fn(items[k]);
    }
  }));
  return out;
}

export async function runAttempt(id: string): Promise<void> {
  const s = store();
  const update = (fn: (a: Attempt) => void) => s.updateAttempt(id, fn);
  let current: StageKey = "prepare";
  let cleanup: (() => Promise<void>) | null = null;
  let tempPath: string | null = null;
  try {
    const attempt = await s.getAttempt(id);
    if (!attempt?.video) throw new Error("No recording was uploaded.");
    const ai = provider();
    const calls: AiCall[] = [];

    tempPath = await s.videoToTempFile(attempt.video.key);
    const handle = await ai.prepare(tempPath, attempt.video.mime);
    cleanup = handle.cleanup;
    await update((a) => { setStage(a, "prepare", "done"); setStage(a, "survey", "active"); });
    current = "survey";

    const survey = await ai.survey(handle, attempt.video.durationSec);
    calls.push(survey.call);
    const targets = verificationTargets(survey.data, attempt.video.durationSec ?? 0);
    const pending = new Set(targets.map((t) => t.manoeuvre));
    await update((a) => {
      a.early = earlyMarks(survey.data, {}, pending, attempt.video?.durationSec);
      setStage(a, "survey", "done", `${survey.data.observations.length} observations`);
      setStage(a, "verify", targets.length ? "active" : "skipped", targets.length ? `${targets.length} moments` : "Nothing needed a closer look");
    });
    current = "verify";

    const verified: Partial<Record<Manoeuvre, Observation>> = {};
    let done = 0;
    await pool(targets, 3, async (t) => {
      const r = await ai.verify(handle, t.manoeuvre, t.startSec, t.endSec, t.reason);
      calls.push(r.call);
      verified[t.manoeuvre] = { ...r.data, manoeuvre: t.manoeuvre };
      pending.delete(t.manoeuvre);
      done++;
      const early = earlyMarks(survey.data, verified, pending, attempt.video?.durationSec);
      await update((a) => { a.early = early; setStage(a, "verify", "active", `${done} of ${targets.length} moments checked`); });
    });
    if (targets.length) await update((a) => setStage(a, "verify", "done", `${targets.length} moments checked`));

    current = "score";
    await update((a) => setStage(a, "score", "active"));
    const ledger = buildLedger(survey.data, verified, attempt.video.durationSec);
    const result = score(ledger);
    await update((a) => { setStage(a, "score", "done"); setStage(a, "feedback", "active"); });
    current = "feedback";

    const costUsd = Math.round(calls.reduce((x, c) => x + c.costUsd, 0) * 1e6) / 1e6;
    await update((a) => {
      setStage(a, "feedback", "done", `${result.feedback.length} points`);
      a.status = "complete";
      a.analysis = { model: ai.model, promptVersion: PROMPT_VERSION, survey: survey.data, verifyTargets: targets, calls, costUsd };
      a.ledger = ledger;
      a.result = result;
      a.early = undefined;
    });
    console.info(JSON.stringify({ event: "attempt_complete", attemptId: id, costUsd, calls: calls.length }));
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    console.error(JSON.stringify({ event: "attempt_failed", attemptId: id, stage: current, error: message.slice(0, 200) }));
    await update((a) => {
      setStage(a, current, "failed");
      a.status = "failed";
      a.early = undefined; // never leave partial marks on a failed attempt
      a.error = { message, at: new Date().toISOString() };
    }).catch(() => undefined);
  } finally {
    if (cleanup) await cleanup().catch(() => undefined);
    if (tempPath && s.kind === "supabase") await fsp.unlink(tempPath).catch(() => undefined);
  }
}
