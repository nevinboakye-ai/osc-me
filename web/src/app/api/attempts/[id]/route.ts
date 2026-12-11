import { fail, json, loadForUser, statusView } from "@/lib/api";
import { STALE_AFTER_MS } from "@/lib/pipeline";
import { store } from "@/lib/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const r = await loadForUser((await ctx.params).id);
  if (r instanceof Response) return r;
  let a = r.attempt;
  if (a.status === "processing" && Date.now() - Date.parse(a.heartbeatAt ?? a.updatedAt) > STALE_AFTER_MS) {
    a = await store().updateAttempt(a.id, (x) => {
      x.status = "failed";
      x.error = { message: "Processing was interrupted. Please try again.", at: new Date().toISOString() };
    });
  }
  return json(statusView(a));
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const r = await loadForUser((await ctx.params).id);
  if (r instanceof Response) return r;
  if (r.attempt.userId !== r.user.id) return fail("Only the student who recorded this can delete it.", 403);
  if (r.attempt.video && !r.attempt.video.deleted) await store().deleteVideo(r.attempt.video.key);
  await store().deleteAttempt(r.attempt.id);
  return json({ ok: true });
}
