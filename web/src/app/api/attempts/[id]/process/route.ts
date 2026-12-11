import { after } from "next/server";
import { fail, json, loadForUser, statusView } from "@/lib/api";
import { config } from "@/lib/config";
import { claim, runAttempt } from "@/lib/pipeline";
import { store } from "@/lib/store";

export const maxDuration = 300;

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await loadForUser((await ctx.params).id);
  if (r instanceof Response) return r;
  const { user, attempt } = r;
  if (attempt.userId !== user.id) return fail("Only the student who recorded this can submit it.", 403);
  if (config.provider() === "gemini" && !config.geminiKey()) return fail("The AI service isn't set up yet, so recordings can't be marked.", 503);
  if (!attempt.video || attempt.video.deleted) return fail("No recording found.", 400);
  const stat = await store().videoStat(attempt.video.key);
  if (!stat || stat.size === 0) return fail("The upload didn't finish. Please try again.", 400);
  if (attempt.status === "awaiting_upload") {
    await store().updateAttempt(attempt.id, (a) => { a.status = "queued"; a.video!.size = stat.size; });
  }
  const claimed = await claim(attempt.id);
  if (claimed) after(() => runAttempt(attempt.id));
  return json(statusView((await store().getAttempt(attempt.id))!));
}
