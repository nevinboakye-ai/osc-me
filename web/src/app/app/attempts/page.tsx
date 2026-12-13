import { Camera } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { store } from "@/lib/store";
import { summarise } from "@/lib/views";
import { AttemptCard, AttemptRow } from "@/components/app/AttemptRow";
import { Stagger, StaggerItem } from "@/components/app/motion";
import { ButtonLink, Card } from "@/components/ui";

export const metadata = { title: "My attempts" };

export default async function Attempts() {
  const user = await requireUser("student");
  const attempts = (await store().listAttempts(user.id)).map(summarise);
  return (
    <div>
      <div className="mb-5 flex items-end justify-between gap-4 sm:mb-8">
        <div>
          <h1 className="text-[30px] font-semibold tracking-[-0.03em] sm:text-[32px]">My attempts</h1>
          <p className="text-[14px] text-ink-500">{attempts.length} recording{attempts.length === 1 ? "" : "s"}</p>
        </div>
        <ButtonLink href="/app/new" className="hidden sm:inline-flex">New attempt</ButtonLink>
      </div>
      {attempts.length ? (
        <>
          <Stagger className="space-y-2.5 md:hidden">
            {attempts.map((a) => <StaggerItem key={a.id}><AttemptCard a={a} href={`/app/attempts/${a.id}`} /></StaggerItem>)}
          </Stagger>
          <Card className="hidden divide-y divide-line overflow-hidden md:block">{attempts.map((a) => <AttemptRow key={a.id} a={a} href={`/app/attempts/${a.id}`} />)}</Card>
        </>
      ) : (
        <Card className="flex flex-col items-center px-6 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Camera className="h-6 w-6" /></span>
          <p className="mt-4 text-[17px] font-semibold">No attempts yet</p>
          <p className="mt-1 max-w-[320px] text-[14.5px] text-ink-500">Record yourself examining a friend and get every step marked against what the camera saw.</p>
          <ButtonLink href="/app/new" className="mt-5">Start practising</ButtonLink>
        </Card>
      )}
    </div>
  );
}
