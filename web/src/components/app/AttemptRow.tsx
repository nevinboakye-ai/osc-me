import Link from "next/link";
import { ChevronRight, UserRoundCheck } from "lucide-react";
import { Pill, Spinner } from "@/components/ui";
import { when, type AttemptSummary } from "@/lib/views";

export function AttemptRow({ a, href, who }: { a: AttemptSummary; href: string; who?: string }) {
  const pct = a.physical && a.physical.assessable ? Math.round((a.physical.awarded / a.physical.assessable) * 100) : null;
  return (
    <Link href={href} className="group flex items-center gap-4 px-5 py-4 transition hover:bg-mist/70">
      <Score pct={pct} status={a.status} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{who ? `${who} · ` : ""}{a.title}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-500">
          <span className="tnum">{when(a.createdAt)}</span>
          {a.status === "complete" && a.physical && <span className="tnum">· Physical {a.physical.awarded}/{a.physical.assessable} · Communication {a.communication?.awarded}/{a.communication?.max}</span>}
        </span>
      </span>
      <span className="hidden flex-wrap justify-end gap-1.5 sm:flex">
        {a.status === "processing" || a.status === "queued" ? <Pill tone="brand"><Spinner className="h-3 w-3" />Marking</Pill> : null}
        {a.status === "awaiting_upload" && <Pill>Not uploaded</Pill>}
        {a.status === "failed" && <Pill tone="said">Failed</Pill>}
        {a.saidNotSeen > 0 && <Pill tone="said">{a.saidNotSeen} said only</Pill>}
        {a.outOfView > 0 && <Pill tone="hidden">{a.outOfView} out of view</Pill>}
        {a.reviewed && <Pill tone="brand"><UserRoundCheck className="h-3 w-3" />Reviewed</Pill>}
      </span>
      <ChevronRight className="h-4 w-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-ink-500" />
    </Link>
  );
}

function Score({ pct, status }: { pct: number | null; status: string }) {
  if (pct === null) {
    return <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-mist text-[12px] text-ink-400 ring-1 ring-inset ring-line">{status === "failed" ? "!" : "–"}</span>;
  }
  const tone = pct >= 80 ? "bg-seen-soft text-seen" : pct >= 50 ? "bg-partial-soft text-partial" : "bg-said-soft text-said";
  return <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[14px] font-semibold tnum ${tone}`}>{pct}%</span>;
}

/** Touch-friendly attempt card for phones and the dashboard. */
export function AttemptCard({ a, href, who }: { a: AttemptSummary; href: string; who?: string }) {
  const pct = a.physical && a.physical.assessable ? Math.round((a.physical.awarded / a.physical.assessable) * 100) : null;
  const marking = a.status === "processing" || a.status === "queued";
  return (
    <Link href={href} className="group flex items-center gap-3.5 rounded-2xl bg-white p-3.5 ring-1 ring-line shadow-soft transition hover:ring-brand-200 active:scale-[0.99]">
      <Score pct={pct} status={a.status} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{who ? `${who} · ` : ""}{a.title}</span>
        <span className="mt-0.5 block truncate text-[12.5px] text-ink-500 tnum">
          {when(a.createdAt)}
          {a.status === "complete" && a.communication ? ` · Talk ${a.communication.awarded}/${a.communication.max}` : ""}
        </span>
        <span className="mt-1.5 flex flex-wrap gap-1">
          {marking && <Pill tone="brand"><Spinner className="h-3 w-3" />Marking</Pill>}
          {a.status === "awaiting_upload" && <Pill>Not uploaded</Pill>}
          {a.status === "failed" && <Pill tone="said">Failed</Pill>}
          {a.saidNotSeen > 0 && <Pill tone="said">{a.saidNotSeen} said only</Pill>}
          {a.outOfView > 0 && <Pill tone="hidden">{a.outOfView} out of view</Pill>}
          {a.reviewed && <Pill tone="brand"><UserRoundCheck className="h-3 w-3" />Reviewed</Pill>}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5" />
    </Link>
  );
}
