import { ArrowRight, Camera, Check, Clock3, FileCheck2, Lock, Mic, ScanEye, ShieldCheck, Users, X } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { sampleReport } from "@/lib/sample";
import { ButtonLink, Logo } from "@/components/ui";
import { ProductShot } from "@/components/marketing/ProductShot";
import { SiteNav } from "@/components/marketing/SiteNav";

export default async function Home() {
  const user = await currentUser();
  const data = sampleReport();
  const home = user?.role === "educator" ? "/educator" : "/app";

  return (
    <main className="overflow-x-clip">
      {/* Hero */}
      <section className="relative bg-ink-950 text-white">
        <div className="grain pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute left-1/2 top-[-20%] h-[720px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(20,137,143,0.35),transparent)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink-950" />
        <SiteNav signedIn={Boolean(user)} home={home} />
        <div className="relative mx-auto max-w-[1240px] px-5 pb-24 pt-36 sm:px-8 sm:pt-44">
          <div className="max-w-[820px]">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-[13px] text-brand-300 ring-1 ring-inset ring-white/10">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-300" /> OSCE practice · Respiratory examination
            </p>
            <h1 className="mt-6 text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] text-balance sm:text-[64px] lg:text-[76px]">
              Feedback on what your hands actually did.
            </h1>
            <p className="mt-6 max-w-[640px] text-[17px] leading-relaxed text-white/65 sm:text-[19px]">
              Record your examination on one phone. OSC.ME watches the physical exam, marks only what it can see, and links
              every mark to the exact moment in your video.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href={user ? home : "/signup"} variant="light" className="h-12 px-5 text-[15.5px]">
                {user ? "Open your dashboard" : "Start practising"} <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/sample" variant="ghost" className="h-12 px-5 text-[15.5px] text-white/85 ring-1 ring-inset ring-white/15 hover:bg-white/10 hover:text-white">
                See a sample report
              </ButtonLink>
            </div>
          </div>
          <div className="mt-16 sm:mt-20">
            <ProductShot data={data} />
          </div>
        </div>
      </section>

      {/* Principles strip */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-6 px-5 py-10 sm:px-8 lg:grid-cols-4">
          {[
            [ScanEye, "Seen, not said", "Speech never earns a physical mark."],
            [Clock3, "Every mark timestamped", "One tap from the moment in your video."],
            [FileCheck2, "Fixed rules mark", "AI observes. Rules score. Always the same."],
            [Lock, "Private by default", "Your recording is yours. Delete it any time."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof ScanEye;
            return (
              <div key={t as string} className="flex gap-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><I className="h-5 w-5" /></span>
                <div>
                  <p className="text-[15px] font-semibold">{t as string}</p>
                  <p className="mt-0.5 text-[14px] text-ink-500">{d as string}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="bg-white">
        <div className="mx-auto max-w-[1240px] px-5 py-24 sm:px-8">
          <div className="max-w-[640px]">
            <p className="text-[13px] font-medium text-brand-600">How it works</p>
            <h2 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">From one recording to a marked examination in minutes.</h2>
          </div>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            <Step n="1" title="Record" text="Prop your phone at chest height, landscape, opposite your dominant hand. Examine a friend in a vest. Talk as you normally would.">
              <PhoneArt />
            </Step>
            <Step n="2" title="OSC.ME watches" text="The AI watches the whole examination, then looks closer wherever it is unsure. What you say only tells it where to look.">
              <ScanArt />
            </Step>
            <Step n="3" title="Review the evidence" text="See each step marked Seen, Partly seen, Said but not seen or Out of view, with a timestamp you can tap.">
              <ReviewArt />
            </Step>
          </div>
        </div>
      </section>

      {/* Principle */}
      <section id="principle" className="relative bg-mist">
        <div className="mx-auto grid max-w-[1240px] items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-2">
          <div>
            <p className="text-[13px] font-medium text-brand-600">Seen, not said</p>
            <h2 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">Saying “I’d now percuss the chest” doesn’t earn the mark.</h2>
            <p className="mt-5 text-[17px] leading-relaxed text-ink-700">
              Busy examiners can be swayed by a confident narration. AI that only listens is worse. OSC.ME credits a physical
              step only when the camera sees your hands do it, for at least three seconds. If the camera can’t see, we say so
              and tell you how to fix the angle. We never guess.
            </p>
            <ul className="mt-7 space-y-3 text-[15.5px]">
              {["Communication is marked from what you say, separately.", "Out-of-view steps aren’t marked either way.", "Every piece of feedback cites the evidence it comes from."].map((t) => (
                <li key={t} className="flex gap-3"><Check className="mt-0.5 h-5 w-5 shrink-0 text-seen" />{t}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <Compare time="05:12" said="“Next I’ll check chest expansion at the back.”" saw="Moves behind the patient. No hands placed on the back ribs." verdict="Said, not seen · 0 marks" tone="said" />
            <Compare time="02:20" said="“I’m going to assess chest expansion.”" saw="Both hands on the lower ribs, thumbs meeting, patient breathes in. Held 7 s." verdict="Seen · 1 mark" tone="seen" />
            <Compare time="05:20" said="“Percussing the back now.”" saw="Hands behind the patient, out of shot. Tapping audible only." verdict="Out of view · not marked" tone="hidden" />
          </div>
        </div>
      </section>

      {/* Evidence */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1240px] px-5 py-24 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-end">
            <div>
              <p className="text-[13px] font-medium text-brand-600">Built on evidence</p>
              <h2 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">Tested against human labels before it marked anyone.</h2>
            </div>
            <p className="text-[16.5px] leading-relaxed text-ink-700">
              In our first internal evaluation, we labelled every step by hand in 8 public demonstration videos, including 32 moments
              where a step was announced before it was done. These are early results on polished demonstrations, not yet on student recordings.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            <Stat value="59/59" label="steps that were performed were detected" />
            <Stat value="0/32" label="announced-only steps credited, with the 3-second contact rule" />
            <Stat value="93%" label="of chest zones identified correctly" />
          </div>
          <p className="mt-4 text-[13px] text-ink-500">Internal evaluation, November 2026, Gemini Flash. Small sample, and the 3-second rule was chosen on the same videos, so it is being re-tested on new ones. Validation on real student recordings is under way.</p>
        </div>
      </section>

      {/* Educators */}
      <section id="educators" className="relative overflow-hidden bg-ink-950 text-white">
        <div className="pointer-events-none absolute right-[-10%] top-[-30%] h-[600px] w-[600px] rounded-full bg-[radial-gradient(closest-side,rgba(20,137,143,0.3),transparent)]" />
        <div className="relative mx-auto grid max-w-[1240px] gap-12 px-5 py-24 sm:px-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-[13px] font-medium text-brand-300">For educators</p>
            <h2 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">Your judgement stays in charge.</h2>
            <p className="mt-5 text-[17px] leading-relaxed text-white/65">
              See your cohort’s attempts in one place, jump straight to the moments that matter, and override any mark with a reason.
              Students see your review alongside the AI’s evidence.
            </p>
            <ButtonLink href="/signup?role=educator" variant="light" className="mt-8 h-12 px-5">Create an educator account <ArrowRight className="h-4 w-4" /></ButtonLink>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              [Users, "Cohort overview", "Every attempt, its marks and what the camera missed."],
              [ScanEye, "Jump to evidence", "Each mark opens at the right second of the recording."],
              [ShieldCheck, "Override with a reason", "Change any mark. Your reason is shown to the student."],
              [Camera, "Spot filming problems", "Out-of-view steps are flagged, so students can re-film."],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Users;
              return (
                <div key={t as string} className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-inset ring-white/10">
                  <I className="h-5 w-5 text-brand-300" />
                  <p className="mt-4 text-[15.5px] font-semibold">{t as string}</p>
                  <p className="mt-1 text-[14px] text-white/55">{d as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-white">
        <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className="text-[13px] font-medium text-brand-600">Questions</p>
            <h2 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em]">Good to know</h2>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {[
              ["Is this an official OSCE mark?", "No. OSC.ME is for practice. The respiratory mark scheme is a draft that is being clinically reviewed, and marks are formative."],
              ["Which stations can I practise?", "The respiratory examination today. Cardiovascular is next."],
              ["What do I need?", "One phone on a stand or propped up, landscape, at chest height. A friend to examine, in a vest or sports top. About ten minutes."],
              ["What happens to my recording?", "It is stored privately and only you, and educators on your course, can watch it. It is sent to Google’s Gemini service for analysis and then removed there. You can delete your recording at any time and keep the report."],
              ["Why didn’t I get a mark I deserved?", "If your hands were out of view, the step isn’t marked either way. The report shows exactly what was seen and when, so you can check, and educators can override any mark."],
            ].map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[16.5px] font-medium">
                  {q}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-mist text-ink-500 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-[640px] text-[15.5px] leading-relaxed text-ink-700">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white px-5 pb-24 sm:px-8">
        <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[28px] bg-brand-900 px-8 py-16 text-white sm:px-14">
          <div className="grain pointer-events-none absolute inset-0" />
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-brand-400/30 blur-3xl" />
          <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">Practise like it’s being watched.</h2>
              <p className="mt-3 text-[17px] text-white/70">Because it is. Record your first respiratory examination today.</p>
            </div>
            <ButtonLink href={user ? home : "/signup"} variant="light" className="h-12 px-6 text-[15.5px]">{user ? "Open your dashboard" : "Create your account"} <ArrowRight className="h-4 w-4" /></ButtonLink>
          </div>
        </div>
      </section>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-5 py-10 text-[13.5px] text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo />
          <p>Prototype for formative practice. Not a substitute for supervised clinical teaching.</p>
        </div>
      </footer>
    </main>
  );
}

function Step({ n, title, text, children }: { n: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="group overflow-hidden rounded-[22px] bg-mist ring-1 ring-line">
      <div className="relative h-52 overflow-hidden bg-gradient-to-b from-white to-mist">{children}</div>
      <div className="p-6">
        <p className="text-[13px] font-medium text-brand-600 tnum">Step {n}</p>
        <p className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">{title}</p>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-700">{text}</p>
      </div>
    </div>
  );
}

function Compare({ time, said, saw, verdict, tone }: { time: string; said: string; saw: string; verdict: string; tone: "seen" | "said" | "hidden" }) {
  const c = { seen: "text-seen bg-seen-soft", said: "text-said bg-said-soft", hidden: "text-hidden bg-hidden-soft" }[tone];
  const Icon = tone === "seen" ? Check : tone === "said" ? X : Camera;
  return (
    <div className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[12.5px] text-ink-500">{time}</span>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium ${c}`}><Icon className="h-3.5 w-3.5" />{verdict}</span>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="flex gap-2.5 text-[14.5px] text-ink-700"><Mic className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" /><span>{said}</span></div>
        <div className="flex gap-2.5 text-[14.5px] text-ink-900"><ScanEye className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><span>{saw}</span></div>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-mist p-7 ring-1 ring-line">
      <p className="text-[52px] font-semibold leading-none tracking-[-0.04em] text-brand-800 tnum">{value}</p>
      <p className="mt-3 text-[15px] text-ink-700">{label}</p>
    </div>
  );
}

function PhoneArt() {
  return (
    <svg viewBox="0 0 360 208" className="absolute inset-0 h-full w-full" aria-hidden>
      <rect x="60" y="138" width="240" height="18" rx="6" fill="#d5ecec" />
      <path d="M150 140c-6-40 2-70 30-80 28 10 36 40 30 80Z" fill="#7fd3d2" />
      <circle cx="180" cy="48" r="16" fill="#3fb1b4" />
      <g transform="translate(250 60) rotate(-8)">
        <rect width="64" height="38" rx="8" fill="#0b1b1f" />
        <rect x="4" y="4" width="56" height="30" rx="5" fill="#14898f" opacity=".35" />
        <circle cx="54" cy="19" r="3" fill="#7fd3d2" />
        <rect x="26" y="38" width="10" height="60" rx="3" fill="#a9b8bb" />
      </g>
      <path d="M248 82 L205 95" stroke="#14898f" strokeWidth="1.5" strokeDasharray="4 4" />
    </svg>
  );
}

function ScanArt() {
  const bars = [[8, 10, "#0e8a62"], [26, 6, "#0e8a62"], [40, 18, "#b8760a"], [66, 22, "#0e8a62"], [96, 2, "#d9482f"], [104, 9, "#5f6e80"], [118, 20, "#0e8a62"]] as const;
  return (
    <svg viewBox="0 0 360 208" className="absolute inset-0 h-full w-full" aria-hidden>
      <rect x="30" y="40" width="300" height="110" rx="14" fill="#0b1b1f" />
      <path d="M50 110 C90 60, 120 130, 160 90 S 230 60, 260 100 S 300 120, 310 80" stroke="#3fb1b4" strokeWidth="2" fill="none" opacity=".6" />
      <rect x="50" y="160" width="260" height="14" rx="7" fill="#e2e9ea" />
      {bars.map(([x, w, c], i) => <rect key={i} x={50 + x * 1.95} y="162" width={w * 1.95} height="10" rx="4" fill={c} />)}
      <rect x="168" y="40" width="2" height="134" fill="#7fd3d2" />
      <rect x="120" y="40" width="50" height="110" fill="url(#sweep)" />
      <defs><linearGradient id="sweep" x1="0" x2="1"><stop offset="0" stopColor="#7fd3d2" stopOpacity="0" /><stop offset="1" stopColor="#7fd3d2" stopOpacity=".25" /></linearGradient></defs>
    </svg>
  );
}

function ReviewArt() {
  return (
    <svg viewBox="0 0 360 208" className="absolute inset-0 h-full w-full" aria-hidden>
      {[["Chest expansion, front", "#0e8a62", "02:20"], ["Percussion, front", "#b8760a", "02:43"], ["Chest expansion, back", "#d9482f", "05:12"], ["Percussion, back", "#5f6e80", "05:20"]].map(([t, c, time], i) => (
        <g key={t} transform={`translate(40 ${30 + i * 40})`}>
          <rect width="280" height="32" rx="10" fill="#fff" stroke="#e2e9ea" />
          <circle cx="18" cy="16" r="5" fill={c} />
          <text x="32" y="20.5" fontSize="12" fill="#0b1b1f" fontFamily="system-ui" fontWeight="500">{t}</text>
          <text x="262" y="20.5" fontSize="11" fill="#5b6f74" fontFamily="ui-monospace" textAnchor="end">{time}</text>
        </g>
      ))}
    </svg>
  );
}
