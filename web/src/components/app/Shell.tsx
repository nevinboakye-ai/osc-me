import { LogOut } from "lucide-react";
import { Logo } from "@/components/ui";
import { NavLinks, type NavItem } from "./NavLinks";

export function Shell({ user, nav, children }: { user: { name: string; email: string; role: string }; nav: NavItem[]; children: React.ReactNode }) {
  const initials = user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="min-h-dvh bg-mist lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white px-4 py-5 lg:flex">
        <div className="px-2"><Logo href={user.role === "educator" ? "/educator" : "/app"} /></div>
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
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-white/85 px-4 backdrop-blur lg:hidden">
          <Logo href={user.role === "educator" ? "/educator" : "/app"} />
          <form action="/api/auth/signout" method="post"><button className="grid h-10 w-10 place-items-center rounded-lg text-ink-500 hover:bg-mist" aria-label="Sign out"><LogOut className="h-4 w-4" /></button></form>
        </header>
        <div className="border-b border-line bg-white px-3 lg:hidden"><NavLinks items={nav} className="flex gap-1 overflow-x-auto py-2" /></div>
        <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-8 sm:py-10">{children}</main>
      </div>
    </div>
  );
}
