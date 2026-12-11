import "server-only";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { config } from "@/lib/config";
import type { Attempt, Store, User } from "./types";

// Single-process JSON store for local use. Writes are serialised and atomic (write temp, then rename).
interface Db {
  users: User[];
  attempts: Attempt[];
}

const g = globalThis as unknown as { __oscmeLocal?: { db: Db | null; chain: Promise<unknown> } };
g.__oscmeLocal ??= { db: null, chain: Promise.resolve() };
const state = g.__oscmeLocal;

const dir = () => config.dataDir();
const dbFile = () => path.join(dir(), "db.json");
export const videoDir = () => path.join(dir(), "videos");

async function load(): Promise<Db> {
  if (state.db) return state.db;
  await fsp.mkdir(videoDir(), { recursive: true });
  try {
    state.db = JSON.parse(await fsp.readFile(dbFile(), "utf8")) as Db;
  } catch {
    state.db = { users: [], attempts: [] };
  }
  return state.db;
}

async function persist(db: Db) {
  const tmp = `${dbFile()}.${process.pid}.tmp`;
  await fsp.writeFile(tmp, JSON.stringify(db));
  await fsp.rename(tmp, dbFile());
}

function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = state.chain.then(fn, fn);
  state.chain = run.catch(() => undefined);
  return run;
}

const clone = <T,>(x: T): T => structuredClone(x);

export function localVideoPath(key: string) {
  const safe = path.basename(key);
  return path.join(videoDir(), safe);
}

export const localStore: Store = {
  kind: "local",
  async getUserByEmail(email) {
    const db = await load();
    return clone(db.users.find((u) => u.email === email.toLowerCase()) ?? null);
  },
  async getUser(id) {
    const db = await load();
    return clone(db.users.find((u) => u.id === id) ?? null);
  },
  createUser: (user) =>
    serial(async () => {
      const db = await load();
      if (db.users.some((u) => u.email === user.email)) throw new Error("exists");
      db.users.push(user);
      await persist(db);
    }),
  async listUsers() {
    return clone((await load()).users);
  },
  createAttempt: (a) =>
    serial(async () => {
      const db = await load();
      db.attempts.push(a);
      await persist(db);
    }),
  async getAttempt(id) {
    return clone((await load()).attempts.find((a) => a.id === id) ?? null);
  },
  updateAttempt: (id, fn) =>
    serial(async () => {
      const db = await load();
      const i = db.attempts.findIndex((a) => a.id === id);
      if (i < 0) throw new Error("not found");
      const draft = clone(db.attempts[i]);
      const next = fn(draft) ?? draft;
      next.updatedAt = new Date().toISOString();
      db.attempts[i] = next;
      await persist(db);
      return clone(next);
    }),
  async listAttempts(userId) {
    const all = (await load()).attempts.filter((a) => !userId || a.userId === userId);
    return clone(all).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  deleteAttempt: (id) =>
    serial(async () => {
      const db = await load();
      db.attempts = db.attempts.filter((a) => a.id !== id);
      await persist(db);
    }),
  async videoUploadTarget(a, mime) {
    return { method: "PUT", url: `/api/attempts/${a.id}/video`, headers: { "Content-Type": mime } };
  },
  async videoStat(key) {
    try {
      const st = await fsp.stat(localVideoPath(key));
      return { size: st.size };
    } catch {
      return null;
    }
  },
  async videoPlaybackUrl(a) {
    return `/api/attempts/${a.id}/video`;
  },
  async videoToTempFile(key) {
    return localVideoPath(key);
  },
  async deleteVideo(key) {
    const p = localVideoPath(key);
    if (fs.existsSync(p)) await fsp.unlink(p);
  },
};
