import crypto from "node:crypto";
import { z } from "zod";
import { fail, json } from "@/lib/api";
import { hashPassword, setSession } from "@/lib/auth";
import { config } from "@/lib/config";
import { store } from "@/lib/store";
import { setupProblem } from "@/lib/setup";

const Body = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(8).max(200),
  role: z.enum(["student", "educator"]),
  invite: z.string().optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Please check your details. Passwords need at least 8 characters.");
  const b = parsed.data;
  const required = config.inviteCode();
  if (required && b.invite !== required) return fail("That invite code isn't right.", 403);
  try {
    const s = store();
    if (await s.getUserByEmail(b.email)) return fail("An account with that email already exists.", 409);
    const user = {
      id: crypto.randomUUID(), email: b.email, name: b.name, role: b.role,
      passHash: hashPassword(b.password), createdAt: new Date().toISOString(),
    };
    await s.createUser(user);
    await setSession(user.id);
    return json({ role: user.role });
  } catch (e) {
    console.error("signup failed:", setupProblem(e) ?? "unexpected error");
    return fail(setupProblem(e) ?? "Something went wrong creating your account. Please try again.", 500);
  }
}
