import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { store } from "@/lib/store";
import { summarise } from "@/lib/views";
import { AttemptRow } from "@/components/app/AttemptRow";
import { Card, cx } from "@/components/ui";

export const metadata = { title: "Cohort" };

export default async function Cohort({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await requireUser("educator");
  const { view = "review" } = await searchParams;
  const [attempts, users] = await Promise.all([store().listAttempts(), store().listUsers()]);
  const students = users.filter((u) => u.role === "student");
  const name = (id: string) => users.find((u) => u.id === id)?.name ?? "Student";
  const all = attempts.map(summarise);
  const complete = all.filter((a) => a.status === "complete");
  const needsReview = complete.filter((a) => !a.reviewed);
  const shown = view === "all" ? all : view === "reviewed" ? complete.filter((a) => a.reviewed) : needsReview;
  const avg = complete.length
    ? Math.round((complete.reduce((s, a) => s + (a.physical!.assessable ? a.physical!.awarded / a.physical!.assessable : 0), 0) / complete.length) * 100)
    : null;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[14px] text-ink-500">Respiratory station</p>
        <h1 className="mt-1 text-[32px] font-semibold tracking-[-0.03em]">Cohort</h1>
      </div>
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ["Students", students.length],
          ["Marked attempts", complete.length],
          ["Awaiting your review", needsReview.length],
          ["Average physical score", avg !== null ? `${avg}%` : "–"],
        ].map(([l, v]) => (
          <Card key={l as string} className="p-5">
            <p className="text-[13px] font-medium text-ink-500">{l}</p>
            <p className="mt-3 text-[34px] font-semibold leading-none tracking-[-0.03em] tnum">{v}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-3 inline-flex rounded-xl bg-white p-1 ring-1 ring-line">
            {[["review", `Needs review (${needsReview.length})`], ["reviewed", "Reviewed"], ["all", "All"]].map(([k, l]) => (
              <Link key={k} href={`/educator?view=${k}`} className={cx("rounded-lg px-3.5 py-2 text-[14px] font-medium transition", view === k ? "bg-brand-50 text-brand-800" : "text-ink-500 hover:text-ink-900")}>{l}</Link>
            ))}
          </div>
          {shown.length ? (
            <Card className="divide-y divide-line overflow-hidden">
              {shown.map((a) => <AttemptRow key={a.id} a={a} who={name(a.studentId)} href={`/educator/attempts/${a.id}`} />)}
            </Card>
          ) : (
            <Card className="p-10 text-center text-[15px] text-ink-500">{view === "review" ? "Nothing waiting for review." : "No attempts here yet."}</Card>
          )}
        </div>
        <div>
          <h2 className="mb-3 text-[18px] font-semibold">Students</h2>
          <Card className="divide-y divide-line">
            {students.length ? students.map((s) => {
              const mine = complete.filter((a) => a.studentId === s.id);
              const last = mine[0];
              const pct = last?.physical?.assessable ? Math.round((last.physical.awarded / last.physical.assessable) * 100) : null;
              return (
                <div key={s.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-[12.5px] font-semibold text-brand-800">{s.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-medium">{s.name}</span>
                    <span className="block text-[13px] text-ink-500">{mine.length} marked attempt{mine.length === 1 ? "" : "s"}</span>
                  </span>
                  <span className="text-[14px] font-semibold tnum">{pct !== null ? `${pct}%` : "–"}</span>
                </div>
              );
            }) : <p className="p-5 text-[14px] text-ink-500">No students yet. Students join by creating an account.</p>}
          </Card>
        </div>
      </section>
    </div>
  );
}
