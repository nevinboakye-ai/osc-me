import Link from "next/link";
import { ArrowRight, BookOpen, Camera, ChevronRight, Lightbulb, Mic, Sun, Timer } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { CRITERIA } from "@/lib/station/respiratory";
import { store } from "@/lib/store";
import { summarise } from "@/lib/views";
import { AttemptCard } from "@/components/app/AttemptRow";
import { CountUp, ScoreRing, TrendChart } from "@/components/app/viz";
import { Stagger, StaggerItem } from "@/components/app/motion";
import { Card } from "@/components/ui";

export const metadata = { title: "Home" };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/London" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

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
  const change = pcts.length > 1 ? pcts.at(-1)! - pcts.at(-2)! : null;

  // Steps most often not credited across completed attempts.
  const gaps = new Map<string, number>();
  for (const a of done) for (const c of a.result!.criteria) if (c.awarded < c.max) gaps.set(c.id, (gaps.get(c.id) ?? 0) + 1);
  const topGaps = [...gaps.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const aiReady = config.provider() === "replay" || Boolean(config.geminiKey());
  const first = user.name.split(" ")[0];
  const inProgress = summaries.find((s) => s.status === "processing" || s.status === "queued");

  return (
    <Stagger className="space-y-5 sm:space-y-6">
      <StaggerItem>
        <p className="text-[14px] text-ink-500">{greeting()},</p>
        <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.03em] sm:text-[34px]">{first}</h1>
      </StaggerItem>

      {!aiReady && (
        <StaggerItem>
          <div className="rounded-2xl bg-partial-soft px-4 py-3.5 text-[14.5px] text-ink-800 ring-1 ring-partial/20">
            The AI service isn’t connected yet, so new recordings can’t be marked. You can still explore the <Link href="/sample" className="font-medium underline">sample report</Link>.
          </div>
        </StaggerItem>
      )}

      {inProgress && (
        <StaggerItem>
          <Link href={`/app/attempts/${inProgress.id}`} className="flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3.5 text-[14.5px] text-brand-900 ring-1 ring-brand-100 active:scale-[0.99] transition">
            <span className="relative grid h-8 w-8 place-items-center"><span className="absolute inset-0 animate-ping rounded-full bg-brand-300/40" /><span className="h-2.5 w-2.5 rounded-full bg-brand-500" /></span>
            <span className="flex-1"><span className="font-semibold">Marking “{inProgress.title}”</span><span className="block text-[13px] text-brand-800/70">Tap to watch progress</span></span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </StaggerItem>
      )}

      {/* Hero: start practising, with the latest score */}
      <StaggerItem>
        <div className="relative overflow-hidden rounded-[28px] bg-ink-950 p-5 text-white shadow-lift sm:p-8">
          <div className="grain absolute inset-0 opacity-60" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-16 h-64 w-64 rounded-full bg-brand-700/30 blur-3xl" />
          <div className="relative flex items-center gap-5">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-brand-300">Respiratory station · 8 minutes</p>
              <h2 className="mt-2 text-[22px] font-semibold leading-snug tracking-[-0.02em] sm:text-[26px]">
                {done.length ? "Ready for another run-through?" : "Record your first examination"}
              </h2>
              <p className="mt-1.5 hidden text-[14.5px] text-white/60 sm:block">Every mark comes from what the camera sees your hands do, linked to the moment in your video.</p>
            </div>
            {latest !== undefined && (
              <ScoreRing value={latest / 100} size={92} stroke={9} dark>
                <span className="block text-[24px] font-semibold leading-none"><CountUp value={latest} suffix="%" /></span>
                <span className="mt-1 block text-[10.5px] text-white/55">latest</span>
              </ScoreRing>
            )}
          </div>
          <Link href="/app/new" className="relative mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[16px] font-semibold text-ink-950 shadow-[0_10px_40px_-12px_rgb(127_211_210/0.7)] transition hover:bg-brand-50 active:scale-[0.98] sm:w-auto sm:px-8">
            <Camera className="h-5 w-5" /> Start practising
          </Link>
        </div>
      </StaggerItem>

      {/* Stats */}
      <StaggerItem>
        <div className="grid grid-cols-3 gap-3">
          {[
            ["Attempts", attempts.length, ""],
            ["Best", best ?? null, "%"],
            ["Last change", change, " pts"],
          ].map(([label, v, suf]) => (
            <Card key={label as string} className="p-4">
              <p className="text-[12.5px] font-medium text-ink-500">{label as string}</p>
              <p className={`mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.02em] ${label === "Last change" && typeof v === "number" ? (v > 0 ? "text-seen" : v < 0 ? "text-said" : "") : ""}`}>
                {v === null ? "–" : <>{label === "Last change" && (v as number) > 0 ? "+" : ""}<CountUp value={v as number} suffix={suf as string} /></>}
              </p>
            </Card>
          ))}
        </div>
      </StaggerItem>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-6">
        <div className="min-w-0 space-y-5">
          {pcts.length > 1 && (
            <StaggerItem>
              <Card className="p-5">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-[16px] font-semibold">Your progress</h2>
                  <span className="text-[12.5px] text-ink-500">Physical score, last {Math.min(12, pcts.length)} attempts</span>
                </div>
                <div className="mt-4"><TrendChart points={pcts.slice(-12)} /></div>
              </Card>
            </StaggerItem>
          )}

          <StaggerItem>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-[17px] font-semibold">Recent attempts</h2>
              {attempts.length > 3 && <Link href="/app/attempts" className="text-[14px] font-medium text-brand-700">See all</Link>}
            </div>
            {summaries.length ? (
              <div className="space-y-2.5">
                {summaries.slice(0, 4).map((a) => <AttemptCard key={a.id} a={a} href={`/app/attempts/${a.id}`} />)}
              </div>
            ) : (
              <Card className="p-5 text-[14.5px] text-ink-600">
                Nothing yet. Your attempts will appear here, each with a score and a link to every mark. Want to see what a report looks like? <Link href="/sample" className="font-medium text-brand-700">Open the sample</Link>.
              </Card>
            )}
          </StaggerItem>
        </div>

        <div className="min-w-0 space-y-5">
          <StaggerItem>
            <h2 className="mb-2.5 text-[17px] font-semibold">Focus next</h2>
            {topGaps.length ? (
              <Card className="divide-y divide-line overflow-hidden">
                {topGaps.map(([id, n]) => (
                  <Link key={id} href={`/app/guide#${id}`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-mist/70 active:bg-mist">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-partial-soft text-partial"><Lightbulb className="h-4.5 w-4.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{CRITERIA.find((c) => c.id === id)?.title}</span>
                      <span className="block text-[12.5px] text-ink-500">Marks dropped in {n} of {done.length} attempt{done.length > 1 ? "s" : ""}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-ink-300" />
                  </Link>
                ))}
              </Card>
            ) : (
              <Card className="p-5 text-[14px] text-ink-500">After your first marked attempt, the steps where you drop marks will appear here, each linked to how to fix it.</Card>
            )}
          </StaggerItem>

          <StaggerItem>
            <Link href="/app/guide" className="group flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-line shadow-soft transition hover:ring-brand-300 active:scale-[0.99]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><BookOpen className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">Station guide</span>
                <span className="block text-[13px] text-ink-500">How to earn every mark</span>
              </span>
              <ArrowRight className="h-4 w-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-ink-600" />
            </Link>
          </StaggerItem>

          <StaggerItem>
            <h2 className="mb-2.5 text-[17px] font-semibold">Before you record</h2>
            <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:overflow-visible lg:px-0">
              {[
                [Camera, "Phone sideways at chest height, about 2 metres away."],
                [Timer, "Hold each step for a few seconds. Under 3 seconds isn’t credited."],
                [Sun, "Good light, and the patient’s back in view when you examine it."],
                [Mic, "Talk as normal. Speech helps us find steps but never earns a physical mark."],
              ].map(([Icon, t], i) => {
                const I = Icon as typeof Camera;
                return (
                  <div key={i} className="flex w-[240px] shrink-0 snap-start gap-3 rounded-2xl bg-white p-4 text-[14px] text-ink-700 ring-1 ring-line shadow-soft lg:w-auto">
                    <I className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-600" />{t as string}
                  </div>
                );
              })}
            </div>
          </StaggerItem>
        </div>
      </div>
    </Stagger>
  );
}
