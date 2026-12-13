import type { Observation } from "@/lib/ai/schema";
import type { CommunicationItem, Manoeuvre, Zone } from "@/lib/station/respiratory";

/** Approximate location hints from the model, normalised 0-1 of the video frame. Display only: never used for marks. */
export interface LedgerSpatial {
  frameSec?: number;
  /** [top, left, bottom, right], 0-1 */
  region?: [number, number, number, number];
  contacts?: { sec: number; y: number; x: number; side: "left" | "right" | "midline"; zone: Zone | "none" }[];
}

export interface LedgerObservation extends Omit<Observation, "frame" | "region" | "contacts">, LedgerSpatial {
  id: string; // O-01
  startSec: number;
  endSec: number;
  source: "survey" | "verify";
}

export interface LedgerAnnouncement {
  id: string; // S-01
  kind: "announcement";
  manoeuvre: Manoeuvre;
  timeSec: number;
}

export interface LedgerCommunication {
  id: string; // S-02
  kind: "communication";
  item: CommunicationItem;
  heard: boolean;
  timeSec: number;
}

export type LedgerSpeech = LedgerAnnouncement | LedgerCommunication;

export interface Ledger {
  observations: LedgerObservation[];
  speech: LedgerSpeech[];
}

export type PhysicalStatus = "seen" | "partial" | "brief" | "said_not_seen" | "not_seen" | "not_visible";
export type CommunicationStatus = "heard" | "partial" | "not_heard";

export interface CriterionResult {
  id: string;
  kind: "physical" | "communication";
  title: string;
  max: number;
  awarded: number;
  status: PhysicalStatus | CommunicationStatus;
  evidence: string[];
  detail: string;
  startSec?: number;
  endSec?: number;
  sides?: string;
  zones?: Zone[];
  missingZones?: Zone[];
  missingItems?: CommunicationItem[];
}

export interface FeedbackItem {
  tone: "fix" | "camera" | "strength";
  criterionId: string;
  text: string;
  evidence: string[];
  atSec?: number;
}

export interface EngineResult {
  engineVersion: string;
  rubricVersion: string;
  minContactSec: number;
  criteria: CriterionResult[];
  totals: {
    physical: { awarded: number; max: number; assessableMax: number };
    communication: { awarded: number; max: number };
    overall: { awarded: number; max: number };
  };
  counts: Record<PhysicalStatus, number>;
  feedback: FeedbackItem[];
}
