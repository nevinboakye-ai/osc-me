"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, GraduationCap, Stethoscope } from "lucide-react";
import { Button, cx, Field, Spinner } from "@/components/ui";

export function AuthForm({ mode, inviteRequired = false, initialRole = "student" }: { mode: "signin" | "signup"; inviteRequired?: boolean; initialRole?: "student" | "educator" }) {
  const router = useRouter();
  const [role, setRole] = useState<"student" | "educator">(initialRole);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const body = Object.fromEntries(f.entries());
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, role }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) {
      setError(data?.error ?? "Something went wrong. Please try again.");
      setBusy(false);
      return;
    }
    router.push(data.role === "educator" ? "/educator" : "/app");
    router.refresh();
  }

  return (
    <div>
      <h1 className="text-[30px] font-semibold tracking-[-0.03em]">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
      <p className="mt-2 text-[15px] text-ink-500">
        {mode === "signin" ? "Sign in to see your attempts and feedback." : "Start practising your respiratory examination."}
      </p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        {mode === "signup" && (
          <>
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-mist p-1.5 ring-1 ring-inset ring-line" role="radiogroup" aria-label="Account type">
              {([["student", "Student", GraduationCap], ["educator", "Educator", Stethoscope]] as const).map(([k, label, Icon]) => (
                <button
                  key={k} type="button" role="radio" aria-checked={role === k} onClick={() => setRole(k)}
                  className={cx("flex h-11 items-center justify-center gap-2 rounded-xl text-[14.5px] font-medium transition", role === k ? "bg-white text-ink-900 shadow-soft ring-1 ring-line" : "text-ink-500 hover:text-ink-900")}
                >
                  <Icon className="h-4 w-4" />{label}
                </button>
              ))}
            </div>
            <Field label="Full name" name="name" autoComplete="name" required />
          </>
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={mode === "signup" ? 8 : undefined} hint={mode === "signup" ? "At least 8 characters." : undefined} required />
        {mode === "signup" && inviteRequired && <Field label="Invite code" name="invite" autoComplete="off" hint="OSC.ME is invite-only while in prototype." required />}
        {error && <p className="rounded-xl bg-said-soft px-3.5 py-2.5 text-[14px] text-said" role="alert">{error}</p>}
        <Button type="submit" disabled={busy} className="h-12 w-full text-[15.5px]">
          {busy ? <Spinner /> : <>{mode === "signin" ? "Sign in" : "Create account"} <ArrowRight className="h-4 w-4" /></>}
        </Button>
      </form>
      <p className="mt-6 text-center text-[14.5px] text-ink-500">
        {mode === "signin" ? <>New to OSC.ME? <Link href="/signup" className="font-medium text-brand-700 hover:underline">Create an account</Link></> : <>Already have an account? <Link href="/signin" className="font-medium text-brand-700 hover:underline">Sign in</Link></>}
      </p>
    </div>
  );
}
