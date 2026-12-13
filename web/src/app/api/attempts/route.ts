import crypto from "node:crypto";
import { z } from "zod";
import { fail, json } from "@/lib/api";
import { currentUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { freshStages } from "@/lib/pipeline";
import { store, type Attempt } from "@/lib/store";

const MIME = ["video/mp4", "video/quicktime", "video/webm", "video/x-matroska", "video/3gpp", "video/mpeg"];
const Body = z.object({
  title: z.string().trim().max(120).optional(),
  mime: z.string(),
  size: z.number().int().positive(),
  durationSec: z.number().positive().max(60 * 30).optional(),
});

const EXT: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm", "video/x-matroska": "mkv", "video/3gpp": "3gp", "video/mpeg": "mpeg" };

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail("Please sign in.", 401);
  if (user.role !== "student") return fail("Only student accounts can submit attempts.", 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("That recording couldn't be read.");
  const b = parsed.data;
  const mime = b.mime.split(";")[0].trim().toLowerCase();
  if (!MIME.includes(mime)) return fail("Please use an MP4, MOV or WebM video.");
  if (b.size > config.maxUploadBytes()) return fail(`That file is over ${Math.round(config.maxUploadBytes() / 1024 / 1024)} MB. Please try again: large videos are compressed before upload.`);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const count = (await store().listAttempts(user.id)).length;
  const attempt: Attempt = {
    id, userId: user.id, station: "respiratory", title: b.title || `Respiratory attempt ${count + 1}`,
    createdAt: now, updatedAt: now, status: "awaiting_upload", stages: freshStages(),
    video: { key: `${user.id}/${id}.${EXT[mime]}`, mime, size: b.size, durationSec: b.durationSec },
  };
  attempt.stages[0] = { key: "upload", state: "active", startedAt: now };
  await store().createAttempt(attempt);
  const upload = await store().videoUploadTarget(attempt, mime);
  return json({ id, upload });
}
