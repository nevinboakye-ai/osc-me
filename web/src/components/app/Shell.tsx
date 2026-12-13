import { LogOut } from "lucide-react";
import { Logo } from "@/components/ui";
import { NavLinks, type NavItem } from "./NavLinks";
import { MobileBar, MobileTop } from "./MobileNav";

export function Shell({ user, nav, children }: { user: { name: string; email: string; role: string }; nav: NavItem[]; children: React.ReactNode }) {
  const initials = user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const home = user.role === "educator" ? "/educator" : "/app";
  return (
    <div className="min-h-dvh bg-mist lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white px-4 py-5 lg:flex">
        <div className="px-2"><Logo href={home} /></div>
        <p className="mt-8 px-3 text-[12px] font-medium text-ink-400">{user.role === "educator" ? "Educator" : "Student"}</p>
        <NavLinks items={nav} className="mt-2 flex flex-col gap-0.5" />
        <div className="mt-auto rounded-2xl bg-mist p-3 ring-1 ring-inset ring-line">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-800 text-[13px] font-semibold text-white">{initials}</span>
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-medium">{user.name}</span>
              <span className="block truncate text-[12.5px] text-ink-500">{user.email}</span>
            </span>
          </div>
          <form action="/api/auth/signout" method="post" className="mt-3">
            <button className="flex h-9 w-full items-center justify-center gap-2 rounded-lg text-[13.5px] text-ink-700 ring-1 ring-inset ring-line hover:bg-white">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </form>
        </div>
      </aside>
      <div className="min-w-0">
        <MobileTop home={home} user={{ ...user, initials }} />
        <main className="mx-auto max-w-[1240px] px-4 pb-[calc(env(safe-area-inset-bottom)+104px)] pt-5 sm:px-8 sm:pt-8 lg:pb-12 lg:pt-10">{children}</main>
        <MobileBar role={user.role} />
      </div>
    </div>
  );
}
