import "server-only";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { store, type Attempt, type User } from "@/lib/store";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export function canView(u: User, a: Attempt) {
  return a.userId === u.id || u.role === "educator";
}

export async function loadForUser(id: string): Promise<{ user: User; attempt: Attempt } | NextResponse> {
  const user = await currentUser();
  if (!user) return fail("Please sign in.", 401);
  const attempt = await store().getAttempt(id);
  if (!attempt || !canView(user, attempt)) return fail("Not found.", 404);
  return { user, attempt };
}

/** What the browser may see about an attempt while it runs. */
export function statusView(a: Attempt) {
  return { id: a.id, status: a.status, stages: a.stages, error: a.error?.message ?? null, updatedAt: a.updatedAt, early: a.status === "processing" ? (a.early ?? null) : null };
}
