import { fail, json, loadForUser } from "@/lib/api";
import { store } from "@/lib/store";

// Delete the recording but keep the report.
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await loadForUser((await ctx.params).id);
  if (r instanceof Response) return r;
  if (r.attempt.userId !== r.user.id) return fail("Only the student who recorded this can delete it.", 403);
  if (r.attempt.status === "processing") return fail("Wait until marking has finished.", 409);
  if (r.attempt.video && !r.attempt.video.deleted) await store().deleteVideo(r.attempt.video.key);
  await store().updateAttempt(r.attempt.id, (a) => { if (a.video) a.video.deleted = true; });
  return json({ ok: true });
}
