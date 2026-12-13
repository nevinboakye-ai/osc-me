import { describe, expect, it } from "vitest";
import { buildLedger, spatial } from "./ledger";
import { score } from "./score";
import type { Survey } from "@/lib/ai/schema";

const base: Survey["observations"][number] = {
  manoeuvre: "percussion_front", seen: true, start: "01:00", end: "01:30", sides: "both",
  zones: ["upper", "middle", "lower"], visibility: "clear", note: "Percusses",
};

describe("location hints", () => {
  it("keeps well-formed hints, normalised to 0-1", () => {
    const s = spatial({ frame: "01:10", region: [200, 300, 800, 700], contacts: [{ time: "01:05", point: [400, 420], side: "right", zone: "upper" }] }, 60, 90);
    expect(s.frameSec).toBe(70);
    expect(s.region).toEqual([0.2, 0.3, 0.8, 0.7]);
    expect(s.contacts).toEqual([{ sec: 65, y: 0.4, x: 0.42, side: "right", zone: "upper" }]);
  });

  it("drops malformed or out-of-window hints instead of failing", () => {
    const s = spatial({
      frame: "09:00",
      region: [500, 300, 400, 700],
      contacts: [
        { time: "05:00", point: [400, 420], side: "left", zone: "lower" },
        { time: "01:05", point: [400], side: "left", zone: "lower" },
        { time: "01:06", point: [400, 2000], side: "left", zone: "lower" },
      ],
    }, 60, 90);
    expect(s.frameSec).toBe(75);
    expect(s.region).toBeUndefined();
    expect(s.contacts).toBeUndefined();
  });

  it("never changes the marks", () => {
    const survey: Survey = { observations: [base], announcements: [], communication: [] };
    const withHints: Survey = { ...survey, observations: [{ ...base, frame: "01:10", region: [1, 2, 900, 900], contacts: [{ time: "01:01", point: [1, 1], side: "left", zone: "upper" }] }] };
    const a = score(buildLedger(survey, {}, 600));
    const b = score(buildLedger(withHints, {}, 600));
    expect(b.criteria).toEqual(a.criteria);
    expect(b.totals).toEqual(a.totals);
  });
});
