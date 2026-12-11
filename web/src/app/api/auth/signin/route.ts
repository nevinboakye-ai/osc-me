import { z } from "zod";
import { fail, json } from "@/lib/api";
import { setSession, verifyPassword } from "@/lib/auth";
import { store } from "@/lib/store";

const Body = z.object({ email: z.string().trim().toLowerCase(), password: z.string() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Enter your email and password.");
  const user = await store().getUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passHash)) return fail("Email or password is incorrect.", 401);
  await setSession(user.id);
  return json({ role: user.role });
}
