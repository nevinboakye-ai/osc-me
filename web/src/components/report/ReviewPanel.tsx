"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus } from "lucide-react";
import type { CriterionResult } from "@/lib/engine/types";
import type { Review } from "@/lib/store/types";
import { Button, Card, Spinner } from "@/components/ui";

export function ReviewPanel({ id, criteria, review }: { id: string; criteria: CriterionResult[]; review?: Review }) {
  const router = useRouter();
  const [marks, setMarks] = useState<Record<string, number>>(() => Object.fromEntries(criteria.map((c) => [c.id, review?.overrides[c.id]?.awarded ?? c.awarded])));
  const [reasons, setReasons] = useState<Record<string, string>>(() => Object.fromEntries(criteria.map((c) => [c.id, review?.overrides[c.id]?.reason ?? ""])));
  const [comment, setComment] = useState(review?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const changed = criteria.filter((c) => marks[c.id] !== c.awarded);
  const missingReason = changed.some((c) => !reasons[c.id]?.trim());

  async function save() {
    setBusy(true);
    setMsg(null);
    const overrides = Object.fromEntries(changed.map((c) => [c.id, { awarded: marks[c.id], reason: reasons[c.id].trim() }]));
    const r = await fetch(`/api/attempts/${id}/review`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ comment, overrides }) });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: (await r.json().catch(() => null))?.error ?? "Couldn't save." });
    setMsg({ ok: true, text: "Review saved. The student can see it now." });
    router.refresh();
  }

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-line bg-brand-50/60 px-6 py-5">
        <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Your review</h2>
        <p className="mt-1 text-[14px] text-ink-600 text-ink-700">Change any mark where you disagree with the evidence. Each change needs a short reason, which the student will see.</p>
      </div>
      <ul className="divide-y divide-line">
        {criteria.map((c) => {
          const diff = marks[c.id] !== c.awarded;
          return (
            <li key={c.id} className="grid gap-3 px-6 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="text-[14.5px] font-medium">{c.title}</p>
                <p className="text-[13px] text-ink-500">Engine: {c.awarded}/{c.max}</p>
                {diff && (
                  <input
                    value={reasons[c.id]} onChange={(e) => setReasons({ ...reasons, [c.id]: e.target.value })}
                    placeholder="Reason for the change" aria-label={`Reason for changing ${c.title}`}
                    className="mt-2 h-10 w-full rounded-lg px-3 text-[15px] ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                )}
              </div>
              <div className="flex items-center gap-1.5 self-start sm:self-center">
                <button aria-label="Decrease" onClick={() => setMarks({ ...marks, [c.id]: Math.max(0, marks[c.id] - 1) })} className="grid h-9 w-9 place-items-center rounded-lg ring-1 ring-inset ring-line hover:bg-mist"><Minus className="h-4 w-4" /></button>
                <span className={`w-14 text-center text-[15px] font-semibold tnum ${diff ? "text-brand-700" : ""}`}>{marks[c.id]}/{c.max}</span>
                <button aria-label="Increase" onClick={() => setMarks({ ...marks, [c.id]: Math.min(c.max, marks[c.id] + 1) })} className="grid h-9 w-9 place-items-center rounded-lg ring-1 ring-inset ring-line hover:bg-mist"><Plus className="h-4 w-4" /></button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-line p-6">
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-medium">Comment for the student</span>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} className="w-full rounded-xl p-3.5 text-[15px] ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-brand-500" placeholder="What went well, and what to focus on next time" />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={save} disabled={busy || missingReason}>{busy ? <Spinner /> : <Check className="h-4 w-4" />} Save review</Button>
          {missingReason && <span className="text-[13.5px] text-ink-500">Add a reason for each changed mark.</span>}
          {msg && <span className={`text-[14px] ${msg.ok ? "text-seen" : "text-said"}`}>{msg.text}</span>}
        </div>
      </div>
    </Card>
  );
}
