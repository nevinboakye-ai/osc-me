import "server-only";

// Turns configuration errors into a plain explanation for whoever is setting the site up.
// Only fixed sentences are returned: never error text that could contain keys or user data.
export function setupProblem(e: unknown): string | null {
  const m = e instanceof Error ? e.message : String(e);
  if (m.startsWith("Setup: ")) return `Site setup problem: ${m.slice(7)}.`;
  if (m.includes("OSCME_SESSION_SECRET")) return "Site setup problem: OSCME_SESSION_SECRET is not set in Vercel.";
  if (/relation .* does not exist|Could not find the table|schema cache/i.test(m))
    return "Site setup problem: the database tables are missing. Run 0001_init.sql in the Supabase SQL Editor.";
  if (/Invalid API key|JWT|apikey|Unauthorized|invalid.*key/i.test(m))
    return "Site setup problem: Supabase rejected the key. SUPABASE_SERVICE_ROLE_KEY must be the service_role or secret key.";
  if (/row-level security/i.test(m))
    return "Site setup problem: Supabase is using a public key. SUPABASE_SERVICE_ROLE_KEY must be the service_role or secret key.";
  if (/fetch failed|ENOTFOUND|getaddrinfo|Invalid URL|Invalid supabaseUrl/i.test(m))
    return "Site setup problem: the website can't reach Supabase. Check SUPABASE_URL is the https://….supabase.co Project URL.";
  if (/permission denied/i.test(m))
    return "Site setup problem: the database blocked the website. Run 0002_grants.sql in the Supabase SQL Editor.";
  if (/Invalid schema|PGRST106|schema must be one of/i.test(m))
    return "Site setup problem: Supabase's Data API isn't exposing the public schema. Add 'public' under Project Settings > Data API > Exposed schemas.";
  if (m.startsWith("Database error:")) return "Site setup problem: the database refused the request. Check 0001_init.sql was run in this Supabase project.";
  return null;
}
