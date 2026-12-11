import { describe, expect, it } from "vitest";
import type { Survey } from "@/lib/ai/schema";
import { buildLedger, verificationTargets } from "./ledger";
import { score } from "./score";

const obs = (manoeuvre: string, start: string, end: string, extra: Partial<Survey["observations"][number]> = {}) => ({
  manoeuvre, seen: true, start, end, sides: "both", zones: ["upper", "middle", "lower"], visibility: "clear", note: "", ...extra,
}) as Survey["observations"][number];

const survey = (s: Partial<Survey>): Survey => ({ observations: [], announcements: [], communication: [], ...s });
const crit = (r: ReturnType<typeof score>, id: string) => r.criteria.find((c) => c.id === id)!;

describe("engine", () => {
  it("credits a visible manoeuvre lasting at least 3 s", () => {
    const r = score(buildLedger(survey({ observations: [obs("tracheal_position", "01:00", "01:05", { sides: "not_applicable", zones: [] })] })));
    expect(crit(r, "trachea")).toMatchObject({ status: "seen", awarded: 1, evidence: ["O-01"] });
  });

  it("never credits speech alone (seen, not said)", () => {
    const r = score(buildLedger(survey({ announcements: [{ manoeuvre: "chest_expansion_back", time: "05:12" }] })));
    expect(crit(r, "expansion_back")).toMatchObject({ status: "said_not_seen", awarded: 0, evidence: ["S-01"] });
    expect(r.feedback[0].text).toContain("Saying a step never earns the mark");
  });

  it("does not credit contact shorter than 3 s", () => {
    const r = score(buildLedger(survey({ observations: [obs("tracheal_position", "03:58", "03:59", { sides: "not_applicable", zones: [] })] })));
    expect(crit(r, "trachea")).toMatchObject({ status: "brief", awarded: 0 });
  });

  it("does not mark a step the camera could not see, even if the model says seen", () => {
    const r = score(buildLedger(survey({ observations: [obs("percussion_back", "09:48", "10:04", { visibility: "out_of_view" })] })));
    expect(crit(r, "percussion_back")).toMatchObject({ status: "not_visible", awarded: 0 });
    expect(r.totals.physical.assessableMax).toBe(r.totals.physical.max - 2);
    expect(r.feedback.find((f) => f.criterionId === "percussion_back")?.tone).toBe("camera");
  });

  it("gives partial marks for missing zones or one side, unioning separate observations", () => {
    const r = score(buildLedger(survey({ observations: [
      obs("percussion_front", "02:43", "03:00", { sides: "left", zones: ["upper", "middle"] }),
      obs("percussion_front", "03:01", "03:25", { sides: "right", zones: ["upper", "middle"] }),
    ] })));
    expect(crit(r, "percussion_front")).toMatchObject({ status: "partial", awarded: 1, sides: "both", missingZones: ["lower"] });
    const both = score(buildLedger(survey({ observations: [obs("auscultation_front", "03:40", "04:30")] })));
    expect(crit(both, "auscultation_front")).toMatchObject({ status: "seen", awarded: 2 });
  });

  it("marks communication from speech with bands", () => {
    const r = score(buildLedger(survey({ communication: [
      { item: "introduces_self", heard: true, time: "00:04" },
      { item: "gains_consent", heard: true, time: "00:09" },
      { item: "asks_pain", heard: false, time: "00:00" },
    ] })));
    expect(crit(r, "intro")).toMatchObject({ awarded: 1, status: "partial" });
    expect(crit(r, "pain_check")).toMatchObject({ awarded: 0, status: "not_heard" });
  });

  it("is deterministic and every feedback item cites evidence", () => {
    const s = survey({
      observations: [obs("asterixis", "00:41", "00:57", { sides: "not_applicable", zones: [] }), obs("percussion_front", "02:43", "03:25", { zones: ["upper"] })],
      announcements: [{ manoeuvre: "chest_expansion_back", time: "05:12" }],
    });
    const a = score(buildLedger(s)), b = score(buildLedger(s));
    expect(a).toEqual(b);
    for (const f of a.feedback) expect(f.evidence.length).toBeGreaterThan(0);
    expect(a.totals.overall.max).toBe(18);
  });

  it("verification replaces survey observations for that manoeuvre", () => {
    const s = survey({ observations: [obs("tracheal_position", "03:58", "03:59", { sides: "not_applicable", zones: [] })] });
    const v = { tracheal_position: obs("tracheal_position", "04:00", "04:06", { sides: "not_applicable", zones: [] }) };
    const r = score(buildLedger(s, v));
    expect(crit(r, "trachea")).toMatchObject({ status: "seen", startSec: 240 });
  });

  it("picks verification targets from speech and short contacts", () => {
    const t = verificationTargets(survey({
      observations: [obs("tracheal_position", "03:58", "03:59", { sides: "not_applicable", zones: [] }), obs("auscultation_front", "03:40", "04:30")],
      announcements: [{ manoeuvre: "chest_expansion_back", time: "05:12" }],
    }), 510);
    expect(t.map((x) => x.manoeuvre).sort()).toEqual(["chest_expansion_back", "tracheal_position"]);
  });
});
