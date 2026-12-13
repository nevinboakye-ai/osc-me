import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { statusView } from "@/lib/api";
import { store } from "@/lib/store";
import { previousOf, reportData, when } from "@/lib/views";
import { AttemptActions } from "@/components/app/AttemptActions";
import { Processing } from "@/components/app/Processing";
import { Report } from "@/components/report/Report";
import { ButtonLink, Card } from "@/components/ui";

export const metadata = { title: "Attempt" };

export default async function AttemptPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("student");
  const a = await store().getAttempt((await params).id);
  if (!a || a.userId !== user.id) notFound();

  return (
    <div>
      <ButtonLink href="/app/attempts" variant="ghost" className="-ml-3 h-9 px-3 text-[14px]"><ArrowLeft className="h-4 w-4" /> My attempts</ButtonLink>
      <div className="mb-5 mt-1 flex items-start justify-between gap-3 sm:mb-8 sm:mt-3 sm:items-end">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em] sm:text-[32px]">{a.title}</h1>
          <p className="mt-1 text-[13.5px] text-ink-500 tnum sm:text-[14.5px]">Respiratory examination · {when(a.createdAt)}</p>
        </div>
        {a.status !== "processing" && a.status !== "queued" && <AttemptActions id={a.id} hasVideo={Boolean(a.video && !a.video.deleted)} />}
      </div>
      {a.status === "complete" && a.result && a.ledger ? (
        <Report data={reportData(a, user.name, previousOf(a, await store().listAttempts(user.id)))} />
      ) : a.status === "awaiting_upload" ? (
        <Card className="p-8 text-[15px] text-ink-700">The upload for this attempt didn’t finish. Delete it and record a new attempt.</Card>
      ) : (
        <Processing id={a.id} initial={statusView(a)} canRetry />
      )}
    </div>
  );
}
