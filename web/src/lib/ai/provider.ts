import "server-only";
import surveyFixture from "./fixtures/survey.json";
import verifyFixture from "./fixtures/verify.json";
import { config } from "@/lib/config";
import type { Manoeuvre } from "@/lib/station/respiratory";
import type { AiCall } from "@/lib/store";
import { ObservationSchema, SurveySchema, type Observation, type Survey } from "./schema";
import { geminiProvider } from "./gemini";

export interface VideoHandle {
  uri: string;
  mimeType: string;
  cleanup(): Promise<void>;
}

export interface Provider {
  name: string;
  model: string;
  prepare(localPath: string, mimeType: string): Promise<VideoHandle>;
  survey(v: VideoHandle, durationSec?: number): Promise<{ data: Survey; call: AiCall }>;
  verify(v: VideoHandle, manoeuvre: Manoeuvre, startSec: number, endSec: number, reason: string): Promise<{ data: Observation; call: AiCall }>;
}

// Replays recorded model output. Only for automated tests (OSCME_PROVIDER=replay); reports made this way say so.
const replayProvider: Provider = {
  name: "replay",
  model: "replay-fixture",
  async prepare(localPath, mimeType) {
    return { uri: localPath, mimeType, cleanup: async () => {} };
  },
  async survey() {
    const data = SurveySchema.parse(surveyFixture);
    await new Promise((r) => setTimeout(r, 4000));
    return { data, call: { purpose: "survey", model: "replay-fixture", inputTokens: 0, outputTokens: 0, costUsd: 0, ms: 4000 } };
  },
  async verify(_v, manoeuvre, startSec) {
    const all = verifyFixture as Record<string, unknown>;
    const mm = `${String(Math.floor(startSec / 60)).padStart(2, "0")}:${String(Math.floor(startSec % 60)).padStart(2, "0")}`;
    const data = ObservationSchema.parse(all[manoeuvre] ?? {
      manoeuvre, seen: false, start: mm, end: mm, sides: "unclear", zones: [], visibility: "clear", note: "Not seen in this clip.",
    });
    await new Promise((r) => setTimeout(r, 1500));
    return { data, call: { purpose: `verify:${manoeuvre}`, model: "replay-fixture", inputTokens: 0, outputTokens: 0, costUsd: 0, ms: 1500 } };
  },
};

export function provider(): Provider {
  return config.provider() === "replay" ? replayProvider : geminiProvider();
}
