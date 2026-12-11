import { z } from "zod";
import { fail, json, loadForUser } from "@/lib/api";
import { CRITERIA } from "@/lib/station/respiratory";
import { store } from "@/lib/store";

const Body = z.object({
  comment: z.string().trim().max(2000),
  overrides: z.record(z.string(), z.object({ awarded: z.number().int().min(0), reason: z.string().trim().min(1).max(300) })),
});

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await loadForUser((await ctx.params).id);
  if (r instanceof Response) return r;
  if (r.user.role !== "educator") return fail("Only educators can review attempts.", 403);
  if (r.attempt.status !== "complete") return fail("This attempt hasn't been marked yet.", 409);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Every changed mark needs a short reason.");
  for (const [id, o] of Object.entries(parsed.data.overrides)) {
    const c = CRITERIA.find((x) => x.id === id);
    if (!c || o.awarded > c.marks) return fail(`Invalid mark for ${id}.`);
  }
  const updated = await store().updateAttempt(r.attempt.id, (a) => {
    a.review = { educatorId: r.user.id, educatorName: r.user.name, at: new Date().toISOString(), ...parsed.data };
  });
  return json({ ok: true, review: updated.review });
}
