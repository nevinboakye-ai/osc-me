import surveyJson from "@/lib/ai/fixtures/survey.json";
import verifyJson from "@/lib/ai/fixtures/verify.json";
import { ObservationSchema, SurveySchema, type Observation } from "@/lib/ai/schema";
import { buildLedger, verificationTargets } from "@/lib/engine/ledger";
import { score } from "@/lib/engine/score";
import type { Manoeuvre } from "@/lib/station/respiratory";
import type { ReportData } from "@/components/report/model";

/** A sample report: recorded observations run through the real ledger and engine. */
export function sampleReport(): ReportData {
  const survey = SurveySchema.parse(surveyJson);
  const duration = 510;
  const verified: Partial<Record<Manoeuvre, Observation>> = {};
  for (const t of verificationTargets(survey, duration)) {
    const v = (verifyJson as Record<string, unknown>)[t.manoeuvre];
    if (v) verified[t.manoeuvre] = ObservationSchema.parse(v);
  }
  const ledger = buildLedger(survey, verified, duration);
  return {
    id: "sample",
    title: "Sample attempt",
    createdAt: "2026-12-10T10:00:00.000Z",
    studentName: "Sample student",
    durationSec: duration,
    videoUrl: null,
    videoNote: "Sample: no video",
    result: score(ledger),
    ledger,
    meta: { model: "recorded sample", promptVersion: "survey-v1", costUsd: 0, calls: 0, sample: true },
  };
}
