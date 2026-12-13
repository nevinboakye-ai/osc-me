"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, VideoOff } from "lucide-react";
import { Button, Spinner } from "@/components/ui";

export function AttemptActions({ id, hasVideo }: { id: string; hasVideo: boolean }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState<null | "video" | "all">(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run(kind: "video" | "all") {
    setBusy(true);
    setErr(null);
    const r = await fetch(kind === "video" ? `/api/attempts/${id}/recording` : `/api/attempts/${id}`, { method: "DELETE" });
    setBusy(false);
    if (!r.ok) return setErr((await r.json().catch(() => null))?.error ?? "Couldn't delete.");
    if (kind === "all") router.push("/app/attempts");
    setConfirm(null);
    router.refresh();
  }

  if (confirm) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-said-soft px-3 py-2 text-[14px] ring-1 ring-said/20">
        <span className="text-ink-800">{confirm === "video" ? "Delete the recording? The report stays." : "Delete this attempt and its recording? This can’t be undone."}</span>
        <Button variant="danger" className="h-9" disabled={busy} onClick={() => run(confirm)}>{busy ? <Spinner /> : "Delete"}</Button>
        <Button variant="ghost" className="h-9" onClick={() => setConfirm(null)}>Cancel</Button>
        {err && <span className="text-said">{err}</span>}
      </div>
    );
  }
  return (
    <div className="flex shrink-0 gap-2">
      {hasVideo && <Button variant="secondary" className="h-10 px-3 sm:px-4" onClick={() => setConfirm("video")} aria-label="Delete recording"><VideoOff className="h-4 w-4" /><span className="hidden sm:inline">Delete recording</span></Button>}
      <Button variant="secondary" className="h-10 px-3 sm:px-4" onClick={() => setConfirm("all")} aria-label="Delete attempt"><Trash2 className="h-4 w-4" /><span className="hidden sm:inline">Delete attempt</span></Button>
    </div>
  );
}
