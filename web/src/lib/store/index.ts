import "server-only";
import { config } from "@/lib/config";
import { localStore } from "./local";
import { supabaseStore } from "./supabase";
import type { Store } from "./types";

export function store(): Store {
  return config.supabaseUrl() && config.supabaseServiceKey() ? supabaseStore : localStore;
}
export * from "./types";
