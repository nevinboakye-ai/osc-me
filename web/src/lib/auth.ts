import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { config } from "@/lib/config";
import { store, type Role, type User } from "@/lib/store";

const COOKIE = "oscme_session";
const MAX_AGE = 60 * 60 * 24 * 14;

function secret(): string {
  const s = config.sessionSecret();
  if (s) return s;
  if (process.env.VERCEL) throw new Error("OSCME_SESSION_SECRET must be set when hosted");
  const file = path.join(config.dataDir(), "session-secret");
  if (!fs.existsSync(file)) {
    fs.mkdirSync(config.dataDir(), { recursive: true });
    fs.writeFileSync(file, crypto.randomBytes(32).toString("hex"), { mode: 0o600 });
  }
  return fs.readFileSync(file, "utf8").trim();
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [, saltB64, keyB64] = stored.split("$");
  if (!saltB64 || !keyB64) return false;
  const key = crypto.scryptSync(password, Buffer.from(saltB64, "base64url"), 64);
  const expected = Buffer.from(keyB64, "base64url");
  return expected.length === key.length && crypto.timingSafeEqual(key, expected);
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function makeToken(uid: string): string {
  const payload = Buffer.from(JSON.stringify({ uid, exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readToken(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const good = sign(payload);
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof uid === "string" && exp > Date.now() ? uid : null;
  } catch {
    return null;
  }
}

export async function setSession(uid: string) {
  (await cookies()).set(COOKIE, makeToken(uid), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const uid = readToken((await cookies()).get(COOKIE)?.value);
  return uid ? store().getUser(uid) : null;
}

export async function requireUser(role?: Role): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/signin");
  if (role && user.role !== role) redirect(user.role === "educator" ? "/educator" : "/app");
  return user;
}

export function publicUser(u: User) {
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}
