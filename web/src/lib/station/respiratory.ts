// Respiratory station, mirroring content/stations/respiratory/v0.1/rubric.yaml.
// DRAFT: the rubric has not yet been clinically reviewed. The UI says so wherever marks are shown.

export const MANOEUVRES = [
  "positioning",
  "asterixis",
  "tracheal_position",
  "chest_expansion_front",
  "percussion_front",
  "auscultation_front",
  "chest_expansion_back",
  "percussion_back",
  "auscultation_back",
] as const;
export type Manoeuvre = (typeof MANOEUVRES)[number];

export const COMMUNICATION_ITEMS = [
  "introduces_self",
  "confirms_identity",
  "explains_exam",
  "gains_consent",
  "asks_pain",
  "thanks_patient",
  "offers_help_dressing",
  "summarises_findings",
  "suggests_investigations",
] as const;
export type CommunicationItem = (typeof COMMUNICATION_ITEMS)[number];

export const ZONES = ["upper", "middle", "lower"] as const;
export type Zone = (typeof ZONES)[number];

export type Coverage = "none" | "sides" | "sides_zones";

export interface PhysicalCriterion {
  id: string;
  kind: "physical";
  title: string;
  text: string;
  marks: number;
  manoeuvre: Manoeuvre;
  coverage: Coverage;
  /** What counts as done, shown to students and sent to the model. */
  doneWhen: string;
  verb: string;
  region: "general" | "hands" | "neck" | "front" | "back";
}

export interface CommunicationCriterion {
  id: string;
  kind: "communication";
  title: string;
  text: string;
  marks: number;
  items: CommunicationItem[];
  /** Items heard needed for each mark level, highest first. e.g. [[2, 4], [1, 2]] */
  bands: [marks: number, itemsNeeded: number][];
}

export type Criterion = PhysicalCriterion | CommunicationCriterion;

export const RUBRIC_VERSION = "respiratory-0.1.0-draft";

export const CRITERIA: Criterion[] = [
  {
    id: "intro", kind: "communication", title: "Introduction and consent",
    text: "Introduces self, confirms patient identity, explains the examination and gains consent",
    marks: 2, items: ["introduces_self", "confirms_identity", "explains_exam", "gains_consent"], bands: [[2, 4], [1, 2]],
  },
  {
    id: "pain_check", kind: "communication", title: "Asks about pain",
    text: "Asks about pain before starting", marks: 1, items: ["asks_pain"], bands: [[1, 1]],
  },
  {
    id: "positioning", kind: "physical", title: "Positioning", manoeuvre: "positioning", coverage: "none",
    text: "Positions patient at 45 degrees with adequate exposure", marks: 1, verb: "position the patient",
    doneWhen: "The patient is seen sitting back at roughly 45 degrees with the chest exposed or in a vest.", region: "general",
  },
  {
    id: "hands_asterixis", kind: "physical", title: "Asterixis", manoeuvre: "asterixis", coverage: "none",
    text: "Tests for asterixis (arms outstretched, wrists dorsiflexed)", marks: 1, verb: "test for asterixis",
    doneWhen: "The patient's arms are outstretched with the wrists cocked back, held for several seconds.", region: "hands",
  },
  {
    id: "trachea", kind: "physical", title: "Tracheal position", manoeuvre: "tracheal_position", coverage: "none",
    text: "Assesses tracheal position at the sternal notch", marks: 1, verb: "check the trachea",
    doneWhen: "The examiner's finger or fingers are in contact with the suprasternal notch.", region: "neck",
  },
  {
    id: "expansion_front", kind: "physical", title: "Chest expansion, front", manoeuvre: "chest_expansion_front", coverage: "none",
    text: "Assesses chest expansion anteriorly", marks: 1, verb: "check chest expansion at the front",
    doneWhen: "Both hands flat on the lower front ribs, thumbs meeting, while the patient breathes in.", region: "front",
  },
  {
    id: "percussion_front", kind: "physical", title: "Percussion, front", manoeuvre: "percussion_front", coverage: "sides_zones",
    text: "Percusses anterior chest, upper, middle and lower zones, comparing both sides", marks: 2, verb: "percuss the front of the chest",
    doneWhen: "A finger strikes a finger placed on the front of the chest, in upper, middle and lower zones on both sides.", region: "front",
  },
  {
    id: "auscultation_front", kind: "physical", title: "Auscultation, front", manoeuvre: "auscultation_front", coverage: "sides_zones",
    text: "Auscultates anterior chest, upper, middle and lower zones, comparing both sides", marks: 2, verb: "listen to the front of the chest",
    doneWhen: "The stethoscope head touches the front of the chest in upper, middle and lower zones on both sides.", region: "front",
  },
  {
    id: "expansion_back", kind: "physical", title: "Chest expansion, back", manoeuvre: "chest_expansion_back", coverage: "none",
    text: "Assesses chest expansion posteriorly", marks: 1, verb: "check chest expansion at the back",
    doneWhen: "Both hands flat on the lower back ribs, thumbs meeting, while the patient breathes in.", region: "back",
  },
  {
    id: "percussion_back", kind: "physical", title: "Percussion, back", manoeuvre: "percussion_back", coverage: "sides_zones",
    text: "Percusses posterior chest, upper, middle and lower zones, comparing both sides", marks: 2, verb: "percuss the back of the chest",
    doneWhen: "A finger strikes a finger placed on the back of the chest, in upper, middle and lower zones on both sides.", region: "back",
  },
  {
    id: "auscultation_back", kind: "physical", title: "Auscultation, back", manoeuvre: "auscultation_back", coverage: "sides_zones",
    text: "Auscultates posterior chest, upper, middle and lower zones, comparing both sides", marks: 2, verb: "listen to the back of the chest",
    doneWhen: "The stethoscope head touches the back of the chest in upper, middle and lower zones on both sides.", region: "back",
  },
  {
    id: "closing", kind: "communication", title: "Closing",
    text: "Thanks patient, offers to help them dress, summarises findings and suggests further investigations",
    marks: 2, items: ["thanks_patient", "offers_help_dressing", "summarises_findings", "suggests_investigations"], bands: [[2, 3], [1, 1]],
  },
];

export const PHYSICAL = CRITERIA.filter((c): c is PhysicalCriterion => c.kind === "physical");
export const COMMUNICATION = CRITERIA.filter((c): c is CommunicationCriterion => c.kind === "communication");

export const MANOEUVRE_LABEL: Record<Manoeuvre, string> = Object.fromEntries(
  PHYSICAL.map((c) => [c.manoeuvre, c.title]),
) as Record<Manoeuvre, string>;

export const COMMUNICATION_LABEL: Record<CommunicationItem, string> = {
  introduces_self: "Introduces self and role",
  confirms_identity: "Confirms patient identity",
  explains_exam: "Explains the examination",
  gains_consent: "Gains consent",
  asks_pain: "Asks about pain",
  thanks_patient: "Thanks the patient",
  offers_help_dressing: "Offers help to dress",
  summarises_findings: "Summarises findings",
  suggests_investigations: "Suggests further investigations",
};

/** Imperative phrasing for feedback: "Remember to ..." */
export const COMMUNICATION_TODO: Record<CommunicationItem, string> = {
  introduces_self: "introduce yourself and your role",
  confirms_identity: "confirm the patient's identity",
  explains_exam: "explain the examination",
  gains_consent: "gain consent",
  asks_pain: "ask whether the patient has any pain before you start",
  thanks_patient: "thank the patient",
  offers_help_dressing: "offer to help them get dressed",
  summarises_findings: "summarise your findings",
  suggests_investigations: "suggest further investigations",
};

export const STATION = {
  id: "respiratory",
  name: "Respiratory examination",
  minutes: 8,
  brief:
    "You are a foundation doctor on a respiratory ward. Examine this patient's respiratory system. Talk the examiner through what you are doing. You have 8 minutes.",
};
