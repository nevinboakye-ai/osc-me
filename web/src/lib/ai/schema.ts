import { z } from "zod";
import { COMMUNICATION_ITEMS, MANOEUVRES, ZONES } from "@/lib/station/respiratory";

const mmss = z.string().regex(/^\d{1,3}:\d{2}$/, "MM:SS");

export const ObservationSchema = z.object({
  manoeuvre: z.enum(MANOEUVRES),
  seen: z.boolean().describe("True only if the manoeuvre is visibly performed on screen, never because it was mentioned"),
  start: mmss.describe("MM:SS of the first frame of contact, from the start of the full video"),
  end: mmss.describe("MM:SS when the contact ends"),
  sides: z.enum(["left", "right", "both", "not_applicable", "unclear"]),
  zones: z.array(z.enum(ZONES)),
  visibility: z.enum(["clear", "partial", "out_of_view"]).describe("How much of the hands and contact point the camera shows"),
  note: z.string().max(240).describe("One short sentence on what is visible"),
  // Display-only location hints. They never affect marks, and a malformed value is dropped rather than failing the report.
  frame: mmss.optional().catch(undefined)
    .describe("MM:SS of one representative frame during the contact, for 'region'"),
  region: z.array(z.number()).optional().catch(undefined)
    .describe("At 'frame': box around the part of the patient being examined (front of chest, back, neck or hands) as [ymin, xmin, ymax, xmax], normalised 0-1000"),
  contacts: z.array(z.object({
    time: mmss.describe("MM:SS of this contact"),
    point: z.array(z.number()).describe("[y, x] normalised 0-1000: where the fingers, hand or stethoscope touch the patient"),
    side: z.enum(["left", "right", "midline"]).describe("The PATIENT's side"),
    zone: z.enum([...ZONES, "none"]),
  })).optional().catch(undefined)
    .describe("Each separate point of contact you can see, in time order, at most 12"),
});
export type Observation = z.infer<typeof ObservationSchema>;

export const AnnouncementSchema = z.object({
  manoeuvre: z.enum(MANOEUVRES),
  time: mmss.describe("MM:SS when the examiner says they will do, or are doing, this manoeuvre"),
});

export const CommunicationSchema = z.object({
  item: z.enum(COMMUNICATION_ITEMS),
  heard: z.boolean(),
  time: mmss.describe("MM:SS when it was said; 00:00 if not heard"),
});

export const SurveySchema = z.object({
  observations: z.array(ObservationSchema),
  announcements: z.array(AnnouncementSchema),
  communication: z.array(CommunicationSchema),
});
export type Survey = z.infer<typeof SurveySchema>;

export const VerifySchema = z.object({
  observation: ObservationSchema,
});
export type Verify = z.infer<typeof VerifySchema>;

export function toSeconds(t: string): number {
  const [m, s] = t.split(":").map(Number);
  return m * 60 + s;
}

export function fmt(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
