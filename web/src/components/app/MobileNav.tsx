"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, FileText, Home, ListVideo, LogOut, Plus, Users, X } from "lucide-react";
import { cx, Logo } from "@/components/ui";

type Tab = { href: string; label: string; icon: typeof Home; exact?: boolean };

const STUDENT: Tab[] = [
  { href: "/app", label: "Home", icon: Home, exact: true },
  { href: "/app/attempts", label: "Attempts", icon: ListVideo },
  { href: "/app/guide", label: "Guide", icon: BookOpen },
  { href: "/sample", label: "Sample", icon: FileText },
];
const EDUCATOR: Tab[] = [
  { href: "/educator", label: "Cohort", icon: Users, exact: true },
  { href: "/sample", label: "Sample", icon: FileText },
];

/** Slim top bar on phones: logo, and an account button that opens a sheet. */
export function MobileTop({ home, user }: { home: string; user: { name: string; email: string; role: string; initials: string } }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- close the sheet on navigation
  useEffect(() => setOpen(false), [path]);

  return (
    <>
      <header className={cx("sticky top-0 z-30 flex h-14 items-center justify-between px-4 pt-[env(safe-area-inset-top)] transition-colors lg:hidden",
        scrolled ? "border-b border-line bg-white/80 backdrop-blur-xl" : "bg-mist")}>
        <Logo href={home} />
        <button onClick={() => setOpen(true)} aria-label="Account" className="grid h-9 w-9 place-items-center rounded-full bg-brand-800 text-[12.5px] font-semibold text-white active:scale-95 transition">
          {user.initials}
        </button>
      </header>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-ink-950/40 backdrop-blur-[2px] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div role="dialog" aria-label="Account"
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3 shadow-lift lg:hidden"
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 32, stiffness: 380 }}
              drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => { if (i.offset.y > 80 || i.velocity.y > 400) setOpen(false); }}>
              <div className="mx-auto h-1 w-10 rounded-full bg-ink-200" />
              <button onClick={() => setOpen(false)} aria-label="Close" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-ink-400"><X className="h-4 w-4" /></button>
              <div className="mt-5 flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-800 text-[15px] font-semibold text-white">{user.initials}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[16px] font-semibold">{user.name}</span>
                  <span className="block truncate text-[13.5px] text-ink-500">{user.email} · {user.role === "educator" ? "Educator" : "Student"}</span>
                </span>
              </div>
              <form action="/api/auth/signout" method="post" className="mt-6">
                <button className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-mist text-[15px] font-medium text-ink-800 active:scale-[0.98] transition">
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

/** Bottom tab bar on phones, with a raised record button in the middle for students. */
export function MobileBar({ role }: { role: string }) {
  const path = usePathname();
  const tabs = role === "educator" ? EDUCATOR : STUDENT;
  const half = Math.ceil(tabs.length / 2);
  const isActive = (t: Tab) => (t.exact ? path === t.href : path === t.href || path.startsWith(t.href + "/"));
  if (path === "/app/new") return null; // the recording flow takes the whole screen

  const item = (t: Tab) => {
    const active = isActive(t);
    const Icon = t.icon;
    return (
      <Link key={t.href} href={t.href} className="relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 active:scale-95 transition" aria-current={active ? "page" : undefined}>
        {active && <motion.span layoutId="tab-pill" className="absolute inset-x-2 inset-y-0.5 rounded-2xl bg-brand-50" transition={{ type: "spring", damping: 30, stiffness: 400 }} />}
        <Icon className={cx("relative h-[22px] w-[22px] transition-colors", active ? "text-brand-700" : "text-ink-400")} strokeWidth={active ? 2.2 : 1.8} />
        <span className={cx("relative text-[11px] font-medium transition-colors", active ? "text-brand-800" : "text-ink-500")}>{t.label}</span>
      </Link>
    );
  };

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Main">
      <div className="mx-auto flex h-[62px] max-w-[520px] items-stretch px-2">
        {tabs.slice(0, half).map(item)}
        {role !== "educator" && (
          <div className="flex w-[76px] shrink-0 items-start justify-center">
            <Link href="/app/new" aria-label="Record a new attempt"
              className="-mt-5 grid h-[60px] w-[60px] place-items-center rounded-full bg-brand-700 text-white shadow-[0_10px_30px_-8px_rgb(11_93_99/0.7),inset_0_1px_0_rgb(255_255_255/0.2)] ring-4 ring-mist active:scale-90 transition">
              <Plus className="h-7 w-7" strokeWidth={2.4} />
            </Link>
          </div>
        )}
        {tabs.slice(half).map(item)}
      </div>
    </nav>
  );
}
