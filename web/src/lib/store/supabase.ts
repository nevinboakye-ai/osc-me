import "server-only";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "@/lib/config";
import type { Attempt, Store, User } from "./types";

// Hosted store: Postgres tables hold JSON documents; recordings live in a private Storage bucket.
// Only the server talks to Supabase, with the service role key. RLS is enabled with no policies,
// so the public anon key can read nothing. See supabase/migrations.
const BUCKET = "recordings";
const SIGNED_URL_SECONDS = 60 * 10;

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  if (!client) {
    client = createClient(config.supabaseUrl()!, config.supabaseServiceKey()!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(`Database error: ${r.error.message}`);
  return r.data;
}

export const supabaseStore: Store = {
  kind: "supabase",
  async getUserByEmail(email) {
    const rows = check(await sb().from("users").select("doc").eq("email", email.toLowerCase()).limit(1));
    return (rows?.[0]?.doc as User) ?? null;
  },
  async getUser(id) {
    const rows = check(await sb().from("users").select("doc").eq("id", id).limit(1));
    return (rows?.[0]?.doc as User) ?? null;
  },
  async createUser(user) {
    check(await sb().from("users").insert({ id: user.id, email: user.email, doc: user }));
  },
  async listUsers() {
    const rows = check(await sb().from("users").select("doc"));
    return (rows ?? []).map((r) => r.doc as User);
  },
  async createAttempt(a) {
    check(await sb().from("attempts").insert({ id: a.id, user_id: a.userId, created_at: a.createdAt, doc: a }));
  },
  async getAttempt(id) {
    const rows = check(await sb().from("attempts").select("doc").eq("id", id).limit(1));
    return (rows?.[0]?.doc as Attempt) ?? null;
  },
  async updateAttempt(id, fn) {
    const cur = await this.getAttempt(id);
    if (!cur) throw new Error("not found");
    const next = fn(cur) ?? cur;
    next.updatedAt = new Date().toISOString();
    check(await sb().from("attempts").update({ doc: next }).eq("id", id));
    return next;
  },
  async listAttempts(userId) {
    let q = sb().from("attempts").select("doc").order("created_at", { ascending: false });
    if (userId) q = q.eq("user_id", userId);
    return (check(await q) ?? []).map((r) => r.doc as Attempt);
  },
  async deleteAttempt(id) {
    check(await sb().from("attempts").delete().eq("id", id));
  },
  async videoUploadTarget(a, mime) {
    const key = a.video!.key;
    const r = await sb().storage.from(BUCKET).createSignedUploadUrl(key, { upsert: true });
    if (r.error || !r.data) throw new Error("Could not prepare upload");
    return { method: "PUT", url: r.data.signedUrl, headers: { "Content-Type": mime, "x-upsert": "true" } };
  },
  async videoStat(key) {
    const dir = path.posix.dirname(key);
    const r = await sb().storage.from(BUCKET).list(dir === "." ? "" : dir, { search: path.posix.basename(key) });
    const f = r.data?.find((x) => x.name === path.posix.basename(key));
    return f ? { size: Number((f.metadata as { size?: number } | null)?.size ?? 0) } : null;
  },
  async videoPlaybackUrl(a) {
    const r = await sb().storage.from(BUCKET).createSignedUrl(a.video!.key, SIGNED_URL_SECONDS);
    if (r.error || !r.data) throw new Error("Could not sign video URL");
    return r.data.signedUrl;
  },
  async videoToTempFile(key) {
    const r = await sb().storage.from(BUCKET).createSignedUrl(key, 120);
    if (r.error || !r.data) throw new Error("Could not read recording");
    const res = await fetch(r.data.signedUrl);
    if (!res.ok || !res.body) throw new Error("Could not download recording");
    const out = path.join(os.tmpdir(), `oscme-${path.posix.basename(key)}`);
    await pipeline(Readable.fromWeb(res.body as never), fs.createWriteStream(out));
    return out;
  },
  async deleteVideo(key) {
    await sb().storage.from(BUCKET).remove([key]);
  },
};
