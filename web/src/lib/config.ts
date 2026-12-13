import "server-only";
import fs from "node:fs";
import path from "node:path";

// Also read the repository-root .env.local (used by the Python experiments) without overriding real env vars.
// Values are never logged.
let loaded = false;
function loadRootEnv() {
  if (loaded) return;
  loaded = true;
  for (const file of [path.resolve(/*turbopackIgnore: true*/ process.cwd(), "..", ".env.local")]) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      if (!line.includes("=") || line.trimStart().startsWith("#")) continue;
      const i = line.indexOf("=");
      const name = line.slice(0, i).trim().replace(/^\\+/, "");
      const value = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
      if (name && process.env[name] === undefined) process.env[name] = value;
    }
  }
}

export function env(name: string): string | undefined {
  loadRootEnv();
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
}

export const config = {
  geminiKey: () => env("GEMINI_API_KEY") ?? env("GEMINI_OSCME_API_KEY"),
  model: () => env("OSCME_MODEL") ?? "gemini-3.8-flash",
  /** "gemini" (default) or "replay" (tests only: replays recorded model output, and the report says so). */
  provider: () => (env("OSCME_PROVIDER") === "replay" ? "replay" : "gemini"),
  inviteCode: () => env("OSCME_INVITE_CODE"),
  sessionSecret: () => env("OSCME_SESSION_SECRET"),
  dataDir: () => env("OSCME_DATA_DIR") ?? path.resolve(/*turbopackIgnore: true*/ process.cwd(), ".data"),
  supabaseUrl: () => env("SUPABASE_URL"),
  supabaseServiceKey: () => env("SUPABASE_SERVICE_ROLE_KEY"),
  /** Largest upload accepted. Supabase's free plan caps each file at 50 MB; bigger videos are compressed in the browser first. */
  maxUploadBytes: () => {
    const mb = Number(env("OSCME_MAX_UPLOAD_MB"));
    if (Number.isFinite(mb) && mb > 0) return Math.round(mb * 1024 * 1024);
    return env("SUPABASE_URL") ? 50 * 1024 * 1024 : 1024 * 1024 * 1024;
  },
};
