"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileText, LayoutGrid, ListVideo, PlusCircle, Users } from "lucide-react";
import { cx } from "@/components/ui";

const ICONS = { grid: LayoutGrid, plus: PlusCircle, list: ListVideo, file: FileText, users: Users, book: BookOpen };
export interface NavItem { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean }

export function NavLinks({ items, className }: { items: NavItem[]; className?: string }) {
  const path = usePathname();
  return (
    <nav className={className}>
      {items.map((it) => {
        const Icon = ICONS[it.icon];
        const active = it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/");
        return (
          <Link
            key={it.href} href={it.href}
            className={cx("flex h-10 shrink-0 items-center gap-3 rounded-xl px-3 text-[14.5px] font-medium transition",
              active ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-mist hover:text-ink-900")}
          >
            <Icon className={cx("h-[18px] w-[18px]", active ? "text-brand-600" : "text-ink-400")} />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
