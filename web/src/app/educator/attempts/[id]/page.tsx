import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { statusView } from "@/lib/api";
import { store } from "@/lib/store";
import { reportData, when } from "@/lib/views";
import { Processing } from "@/components/app/Processing";
import { Report } from "@/components/report/Report";
import { ReviewPanel } from "@/components/report/ReviewPanel";
import { ButtonLink, Card } from "@/components/ui";

export const metadata = { title: "Review attempt" };

export default async function ReviewAttempt({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("educator");
  const a = await store().getAttempt((await params).id);
  if (!a) notFound();
  const student = await store().getUser(a.userId);
  return (
    <div>
      <ButtonLink href="/educator" variant="ghost" className="-ml-3 h-9 px-3 text-[14px]"><ArrowLeft className="h-4 w-4" /> Cohort</ButtonLink>
      <div className="mb-8 mt-3">
        <p className="text-[14.5px] font-medium text-brand-700">{student?.name ?? "Student"}</p>
        <h1 className="mt-1 text-[32px] font-semibold tracking-[-0.03em]">{a.title}</h1>
        <p className="mt-1 text-[14.5px] text-ink-500 tnum">Respiratory examination · {when(a.createdAt)}</p>
      </div>
      {a.status === "complete" && a.result && a.ledger ? (
        <Report data={reportData(a, student?.name)} reviewSlot={<ReviewPanel id={a.id} criteria={a.result.criteria} review={a.review} />} />
      ) : a.status === "awaiting_upload" ? (
        <Card className="p-8 text-[15px] text-ink-700">The student’s upload didn’t finish.</Card>
      ) : (
        <Processing id={a.id} initial={statusView(a)} canRetry={false} />
      )}
    </div>
  );
}
