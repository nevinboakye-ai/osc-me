import type { Survey } from "@/lib/ai/schema";
import type { EngineResult, Ledger } from "@/lib/engine/types";

export type Role = "student" | "educator";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  passHash: string;
  createdAt: string;
}

export const STAGES = [
  { key: "upload", label: "Uploading your recording" },
  { key: "prepare", label: "Preparing the video" },
  { key: "survey", label: "Watching the whole examination" },
  { key: "verify", label: "Looking closer at key moments" },
  { key: "score", label: "Marking with fixed rules" },
  { key: "feedback", label: "Writing your feedback" },
] as const;
export type StageKey = (typeof STAGES)[number]["key"];

export interface StageState {
  key: StageKey;
  state: "pending" | "active" | "done" | "skipped" | "failed";
  detail?: string;
  startedAt?: string;
  endedAt?: string;
}

export interface AiCall {
  purpose: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  ms: number;
}

export interface Review {
  educatorId: string;
  educatorName: string;
  at: string;
  comment: string;
  overrides: Record<string, { awarded: number; reason: string }>;
}

export interface EarlyMark {
  id: string;
  title: string;
  kind: "physical" | "communication";
  /** null while the step is still being re-checked. */
  status: string | null;
  awarded: number | null;
  max: number;
}

export interface Attempt {
  id: string;
  userId: string;
  station: "respiratory";
  title: string;
  createdAt: string;
  updatedAt: string;
  status: "awaiting_upload" | "queued" | "processing" | "complete" | "failed";
  heartbeatAt?: string;
  stages: StageState[];
  video?: { key: string; mime: string; size: number; durationSec?: number; deleted?: boolean };
  analysis?: {
    model: string;
    promptVersion: string;
    survey: Survey;
    verifyTargets: { manoeuvre: string; startSec: number; endSec: number; reason: string }[];
    calls: AiCall[];
    costUsd: number;
  };
  /** Marks that are already final while the rest are still being checked. Shown on the processing screen. */
  early?: EarlyMark[];
  ledger?: Ledger;
  result?: EngineResult;
  review?: Review;
  error?: { message: string; at: string };
}

export interface VideoTarget {
  method: "PUT";
  url: string;
  headers: Record<string, string>;
}

export interface Store {
  kind: "local" | "supabase";
  getUserByEmail(email: string): Promise<User | null>;
  getUser(id: string): Promise<User | null>;
  createUser(user: User): Promise<void>;
  listUsers(): Promise<User[]>;

  createAttempt(a: Attempt): Promise<void>;
  getAttempt(id: string): Promise<Attempt | null>;
  updateAttempt(id: string, fn: (a: Attempt) => Attempt | void): Promise<Attempt>;
  listAttempts(userId?: string): Promise<Attempt[]>;
  deleteAttempt(id: string): Promise<void>;

  /** Where the browser should PUT the recording. */
  videoUploadTarget(a: Attempt, mime: string): Promise<VideoTarget>;
  /** Check the uploaded object exists and return its size. */
  videoStat(key: string): Promise<{ size: number } | null>;
  /** A URL the browser can play (supports range requests). */
  videoPlaybackUrl(a: Attempt): Promise<string>;
  /** Copy the recording to a local temporary file for analysis. Returns the path. */
  videoToTempFile(key: string): Promise<string>;
  deleteVideo(key: string): Promise<void>;
}
