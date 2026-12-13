import fs from "node:fs";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { NextResponse } from "next/server";
import { fail, json, loadForUser } from "@/lib/api";
import { config } from "@/lib/config";
import { localVideoPath } from "@/lib/store/local";
import { store } from "@/lib/store";

type Ctx = { params: Promise<{ id: string }> };

// Local store only: the browser streams the recording here. Hosted, it goes straight to private storage.
export async function PUT(req: Request, ctx: Ctx) {
  const r = await loadForUser((await ctx.params).id);
  if (r instanceof Response) return r;
  const { user, attempt } = r;
  if (store().kind !== "local") return fail("Upload directly to storage.", 400);
  if (attempt.userId !== user.id || attempt.status !== "awaiting_upload" || !attempt.video) return fail("Upload not expected.", 409);
  if (!req.body) return fail("Empty upload.");
  const dest = localVideoPath(attempt.video.key.replace("/", "_"));
  let bytes = 0;
  const limit = new Transform({
    transform(chunk, _enc, cb) {
      bytes += chunk.length;
      if (bytes > config.maxUploadBytes()) cb(new Error("too large"));
      else cb(null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(req.body as never), limit, fs.createWriteStream(dest));
  } catch {
    fs.rmSync(dest, { force: true });
    return fail("The upload failed. Please try again.", 400);
  }
  await store().updateAttempt(attempt.id, (a) => {
    a.video!.key = a.video!.key.replace("/", "_");
    a.video!.size = bytes;
  });
  return json({ ok: true, size: bytes });
}

export async function GET(req: Request, ctx: Ctx) {
  const r = await loadForUser((await ctx.params).id);
  if (r instanceof Response) return r;
  const { attempt } = r;
  if (!attempt.video || attempt.video.deleted) return fail("Recording deleted.", 404);
  if (store().kind !== "local") return NextResponse.redirect(await store().videoPlaybackUrl(attempt), 307);

  const file = localVideoPath(attempt.video.key);
  if (!fs.existsSync(file)) return fail("Recording not found.", 404);
  const size = fs.statSync(file).size;
  const headers: Record<string, string> = {
    "Content-Type": attempt.video.mime, "Accept-Ranges": "bytes", "Cache-Control": "private, no-store",
  };
  const range = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    const stream = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
    return new Response(stream, { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) } });
  }
  return new Response(Readable.toWeb(fs.createReadStream(file)) as ReadableStream, { headers: { ...headers, "Content-Length": String(size) } });
}
