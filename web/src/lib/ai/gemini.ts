import "server-only";
import { GoogleGenAI, MediaResolution } from "@google/genai";
import { z } from "zod";
import { config } from "@/lib/config";
import type { AiCall } from "@/lib/store";
import { surveyPrompt, verifyPrompt } from "./prompts";
import { ObservationSchema, SurveySchema } from "./schema";
import type { Provider } from "./provider";

// USD per million tokens (input, output). gemini-3.8-flash doubles from 2027-01-01.
function price(model: string, at = new Date()): [number, number] {
  if (model.startsWith("gemini-3.8-flash")) return at < new Date("2027-01-01") ? [0.75, 3.75] : [1.5, 7.5];
  if (model.startsWith("gemini-3.5-flash-lite")) return [0.3, 2.5];
  if (model.startsWith("gemini-3.1-flash-lite")) return [0.25, 1.5];
  return [1.5, 7.5]; // unknown: assume the higher price so cost is never under-reported
}

// Keep to the JSON Schema subset the API accepts.
function toApiSchema(schema: z.ZodType): unknown {
  const strip = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(strip);
    if (node && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) {
        if (["$schema", "pattern", "maxLength", "additionalProperties", "$id"].includes(k)) continue;
        out[k] = strip(v);
      }
      return out;
    }
    return node;
  };
  return strip(z.toJSONSchema(schema));
}

const SURVEY_SCHEMA = toApiSchema(SurveySchema);
const VERIFY_SCHEMA = toApiSchema(z.object({ observation: ObservationSchema }));

function logCall(call: AiCall) {
  // Cost and token counts only. Never prompts, transcripts or video content.
  console.info(JSON.stringify({ event: "ai_call", ...call }));
}

export function geminiProvider(): Provider {
  const key = config.geminiKey();
  if (!key) throw new Error("No Gemini API key is configured.");
  const ai = new GoogleGenAI({ apiKey: key });
  const model = config.model();

  async function ask<T>(purpose: string, parts: object[], schema: unknown, parse: (x: unknown) => T): Promise<{ data: T; call: AiCall }> {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      const t0 = Date.now();
      try {
        const res = await ai.models.generateContent({
          model,
          contents: [{ role: "user", parts }],
          config: {
            responseMimeType: "application/json",
            responseJsonSchema: schema,
            mediaResolution: MediaResolution.MEDIA_RESOLUTION_LOW,
            temperature: 0,
          },
        });
        const u = res.usageMetadata;
        const inputTokens = u?.promptTokenCount ?? 0;
        const outputTokens = (u?.candidatesTokenCount ?? 0) + (u?.thoughtsTokenCount ?? 0);
        const [pi, po] = price(model);
        const call: AiCall = {
          purpose, model, inputTokens, outputTokens, ms: Date.now() - t0,
          costUsd: Math.round(((inputTokens * pi + outputTokens * po) / 1e6) * 1e6) / 1e6,
        };
        logCall(call);
        const data = parse(JSON.parse(res.text ?? ""));
        return { data, call };
      } catch (e) {
        lastError = e;
      }
    }
    // A failed validation means no report, never a guessed one.
    throw new Error(`The AI response for ${purpose} could not be validated. ${lastError instanceof Error ? lastError.name : ""}`.trim());
  }

  return {
    name: "gemini",
    model,
    async prepare(localPath, mimeType) {
      const file = await ai.files.upload({ file: localPath, config: { mimeType } });
      const deadline = Date.now() + 5 * 60_000;
      let f = file;
      while (f.state !== "ACTIVE") {
        if (f.state === "FAILED") throw new Error("The video could not be processed by the AI service.");
        if (Date.now() > deadline) throw new Error("The AI service took too long to prepare the video.");
        await new Promise((r) => setTimeout(r, 2500));
        f = await ai.files.get({ name: file.name! });
      }
      return {
        uri: f.uri!,
        mimeType: f.mimeType ?? mimeType,
        cleanup: async () => {
          try {
            await ai.files.delete({ name: file.name! });
          } catch {
            /* files also expire after 48 hours */
          }
        },
      };
    },
    survey(v, durationSec) {
      return ask("survey", [{ fileData: { fileUri: v.uri, mimeType: v.mimeType } }, { text: surveyPrompt(durationSec) }], SURVEY_SCHEMA, (x) =>
        SurveySchema.parse(x),
      );
    },
    verify(v, manoeuvre, startSec, endSec, reason) {
      return ask(
        `verify:${manoeuvre}`,
        [
          { fileData: { fileUri: v.uri, mimeType: v.mimeType }, videoMetadata: { startOffset: `${Math.floor(startSec)}s`, endOffset: `${Math.ceil(endSec)}s` } },
          { text: verifyPrompt(manoeuvre, reason) },
        ],
        VERIFY_SCHEMA,
        (x) => z.object({ observation: ObservationSchema }).parse(x).observation,
      );
    },
  };
}
