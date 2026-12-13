import "server-only";
import { config } from "@/lib/config";
import { localStore } from "./local";
import { supabaseStore } from "./supabase";
import type { Store } from "./types";

export function store(): Store {
  if (config.supabaseUrl() && config.supabaseServiceKey()) return supabaseStore;
  // Hosted servers have no writable disk, so the local store cannot work there.
  if (process.env.VERCEL) throw new Error("Setup: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be set in Vercel");
  return localStore;
}
export * from "./types";
