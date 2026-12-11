import { requireUser } from "@/lib/auth";
import { store } from "@/lib/store";
import { summarise } from "@/lib/views";
import { AttemptRow } from "@/components/app/AttemptRow";
import { ButtonLink, Card } from "@/components/ui";

export const metadata = { title: "My attempts" };

export default async function Attempts() {
  const user = await requireUser("student");
  const attempts = (await store().listAttempts(user.id)).map(summarise);
  return (
    <div>
      <div className="mb-8 flex items-end justify-between gap-4">
        <h1 className="text-[32px] font-semibold tracking-[-0.03em]">My attempts</h1>
        <ButtonLink href="/app/new">New attempt</ButtonLink>
      </div>
      {attempts.length ? (
        <Card className="divide-y divide-line overflow-hidden">{attempts.map((a) => <AttemptRow key={a.id} a={a} href={`/app/attempts/${a.id}`} />)}</Card>
      ) : (
        <Card className="p-10 text-center text-[15px] text-ink-500">No attempts yet.</Card>
      )}
    </div>
  );
}
