import Link from "next/link";
import { ArrowRight, BookOpen, Camera, Mic, Sparkles, Timer } from "lucide-react";
import { InfoPopover } from "@/components/report/InfoPopover";
import { CriterionGuide } from "@/components/report/CriterionGuide";
import { requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { CRITERIA } from "@/lib/station/respiratory";
import { store } from "@/lib/store";
import { summarise } from "@/lib/views";
import { AttemptRow } from "@/components/app/AttemptRow";
import { ButtonLink, Card } from "@/components/ui";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireUser("student");
  const attempts = await store().listAttempts(user.id);
  const done = attempts.filter((a) => a.status === "complete" && a.result);
  const summaries = attempts.map(summarise);
  const pcts = done
    .map(summarise)
    .reverse()
    .map((s) => (s.physical && s.physical.assessable ? Math.round((s.physical.awarded / s.physical.assessable) * 100) : 0));
  const latest = pcts.at(-1);
  const best = pcts.length ? Math.max(...pcts) : undefined;

  // Steps most often not credited across completed attempts.
  const gaps = new Map<string, number>();
  for (const a of done) for (const c of a.result!.criteria) if (c.kind === "physical" && c.awarded < c.max && c.status !== "not_visible") gaps.set(c.id, (gaps.get(c.id) ?? 0) + 1);
  const topGaps = [...gaps.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const aiReady = config.provider() === "replay" || Boolean(config.geminiKey());
  const first = user.name.split(" ")[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[14px] text-ink-500">Respiratory station</p>
          <h1 className="mt-1 text-[32px] font-semibold tracking-[-0.03em]">Good to see you, {first}</h1>
        </div>
        <ButtonLink href="/app/new" className="h-11">Record a new attempt <ArrowRight className="h-4 w-4" /></ButtonLink>
      </div>

      {!aiReady && (
        <div className="rounded-2xl bg-partial-soft px-5 py-4 text-[14.5px] text-ink-800 ring-1 ring-partial/20">
          The AI service isn’t connected yet, so new recordings can’t be marked. You can still explore the <Link href="/sample" className="font-medium underline">sample report</Link>.
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="p-6">
          <p className="text-[13px] font-medium text-ink-500">Attempts</p>
          <p className="mt-3 text-[40px] font-semibold leading-none tracking-[-0.03em] tnum">{attempts.length}</p>
          <p className="mt-2 text-[13.5px] text-ink-500">{done.length} marked</p>
        </Card>
        <Card className="p-6">
          <p className="text-[13px] font-medium text-ink-500">Latest physical score</p>
          <p className="mt-3 text-[40px] font-semibold leading-none tracking-[-0.03em] tnum">{latest !== undefined ? `${latest}%` : "–"}</p>
          <p className="mt-2 text-[13.5px] text-ink-500">{best !== undefined ? `Best so far ${best}%` : "of steps the camera could see"}</p>
        </Card>
        <Card className="p-6">
          <p className="text-[13px] font-medium text-ink-500">Progress</p>
          {pcts.length ? (
            <div className="mt-4 flex h-[56px] items-end gap-1.5" aria-label="Physical score by attempt">
              {pcts.slice(-12).map((p, i) => (
                <span key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-brand-700 to-brand-400" style={{ height: `${Math.max(6, p)}%` }} title={`${p}%`} />
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[14px] text-ink-500">Your scores will chart here after your first marked attempt.</p>
          )}
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[18px] font-semibold">Recent attempts</h2>
            {attempts.length > 0 && <Link href="/app/attempts" className="text-[14px] font-medium text-brand-700 hover:underline">View all</Link>}
          </div>
          {summaries.length ? (
            <Card className="divide-y divide-line overflow-hidden">
              {summaries.slice(0, 5).map((a) => <AttemptRow key={a.id} a={a} href={`/app/attempts/${a.id}`} />)}
            </Card>
          ) : (
            <Card className="relative overflow-hidden p-8">
              <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-100 blur-3xl" />
              <div className="relative max-w-[460px]">
                <h3 className="text-[20px] font-semibold tracking-[-0.02em]">Record your first attempt</h3>
                <p className="mt-2 text-[15px] text-ink-700">It takes about ten minutes. You’ll get every step marked against what the camera saw, with timestamps.</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <ButtonLink href="/app/new">Start <ArrowRight className="h-4 w-4" /></ButtonLink>
                  <ButtonLink href="/sample" variant="secondary">See a sample report</ButtonLink>
                </div>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="mb-3 text-[18px] font-semibold">Steps to work on</h2>
            <Card className="p-5">
              {topGaps.length ? (
                <ul className="space-y-3">
                  {topGaps.map(([id, n]) => (
                    <li key={id} className="flex items-center gap-2 text-[14.5px]">
                      <span className="font-medium">{CRITERIA.find((c) => c.id === id)?.title}</span>
                      <InfoPopover label={`How to earn the marks for ${CRITERIA.find((c) => c.id === id)?.title.toLowerCase()}`} className="-my-1 h-7 w-7"><CriterionGuide id={id} compact /></InfoPopover>
                      <span className="ml-auto text-ink-500 tnum">missed in {n} of {done.length}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-ink-500">Nothing yet. After a marked attempt, the steps you most often miss will appear here.</p>
              )}
            </Card>
          </div>
          <Link href="/app/guide" className="group flex items-center gap-4 rounded-2xl bg-ink-950 p-5 text-white shadow-lift transition hover:bg-ink-900">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/20 text-brand-300"><BookOpen className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Station guide</span>
              <span className="block text-[13.5px] text-white/60">Technique, what to say and camera tips for every mark</span>
            </span>
            <ArrowRight className="h-4 w-4 text-white/50 transition group-hover:translate-x-0.5 group-hover:text-white" />
          </Link>
          <div>
            <h2 className="mb-3 text-[18px] font-semibold">Filming tips</h2>
            <Card className="space-y-4 p-5 text-[14px]">
              {[
                [Camera, "Landscape, chest height, on the side opposite your dominant hand."],
                [Timer, "Hold each step for a few seconds. Contact under 3 seconds isn’t credited."],
                [Mic, "Talk as normal. It helps us find steps, but never earns a mark on its own."],
                [Sparkles, "Keep the patient’s back in view when you examine it, or turn them towards the phone."],
              ].map(([Icon, t], i) => {
                const I = Icon as typeof Camera;
                return <p key={i} className="flex gap-3 text-ink-700"><I className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{t as string}</p>;
              })}
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
