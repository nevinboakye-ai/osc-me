import { ArrowRight, Camera, Eye, Mic } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { CRITERIA, STATION } from "@/lib/station/respiratory";
import { CriterionGuide } from "@/components/report/CriterionGuide";
import { ButtonLink, Card } from "@/components/ui";

export const metadata = { title: "Station guide" };

const GROUPS: { title: string; ids: string[] }[] = [
  { title: "Opening", ids: ["intro", "pain_check"] },
  { title: "General and hands", ids: ["positioning", "hands_asterixis"] },
  { title: "Neck", ids: ["trachea"] },
  { title: "Front of chest", ids: ["expansion_front", "percussion_front", "auscultation_front"] },
  { title: "Back of chest", ids: ["expansion_back", "percussion_back", "auscultation_back"] },
  { title: "Closing", ids: ["closing"] },
];

export default async function Guide() {
  await requireUser("student");
  const total = CRITERIA.reduce((a, c) => a + c.marks, 0);
  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl bg-ink-950 p-8 text-white shadow-lift md:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl" />
        <p className="text-[13px] font-medium text-brand-300">{STATION.name} · {STATION.minutes} minutes · {total} marks</p>
        <h1 className="mt-3 max-w-[640px] text-[32px] font-semibold leading-tight tracking-[-0.03em]">How to earn every mark</h1>
        <p className="mt-3 max-w-[640px] text-[15.5px] leading-relaxed text-white/70">
          Each step below shows what OSC.ME needs to see or hear, how to do it, and where students usually lose marks.
        </p>
        <div className="mt-6 grid max-w-[760px] gap-3 sm:grid-cols-3">
          {[
            [Eye, "Seen, not said", "Physical steps count only when your hands are seen doing them for at least 3 seconds."],
            [Mic, "Say it clearly", "Communication marks come from what you say. Speak up and face the patient."],
            [Camera, "Stay in shot", "Anything out of view can't be marked. Check the back of the chest is visible too."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Eye;
            return (
              <div key={t as string} className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
                <I className="h-4.5 w-4.5 text-brand-300" />
                <p className="mt-2 text-[14px] font-semibold">{t as string}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-white/60">{d as string}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-10 space-y-10">
        {GROUPS.map((g) => (
          <section key={g.title}>
            <h2 className="mb-3 text-[13px] font-medium uppercase tracking-[0.06em] text-ink-500">{g.title}</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              {g.ids.map((id) => (
                <Card key={id} id={id} className="scroll-mt-6 p-6"><CriterionGuide id={id} /></Card>
              ))}
            </div>
          </section>
        ))}
      </div>

      <Card className="mt-10 flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="text-[15px] font-medium">Ready to try it?</p>
        <ButtonLink href="/app/new">Start a new attempt <ArrowRight className="h-4 w-4" /></ButtonLink>
      </Card>
    </div>
  );
}
