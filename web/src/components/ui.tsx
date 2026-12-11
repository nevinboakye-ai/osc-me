import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export const cx = clsx;

export function LogoMark({ className = "h-7 w-7", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const stroke = tone === "dark" ? "#0b5d63" : "#7fd3d2";
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="9" fill={tone === "dark" ? "#05363a" : "rgba(255,255,255,0.08)"} />
      <path d="M6 16c2.8-4.6 6.1-7 10-7s7.2 2.4 10 7c-2.8 4.6-6.1 7-10 7s-7.2-2.4-10-7Z" fill="none" stroke={tone === "dark" ? "#7fd3d2" : stroke} strokeWidth="1.8" />
      <circle cx="16" cy="16" r="3.4" fill={tone === "dark" ? "#ffffff" : "#ffffff"} />
      <path d="M21.5 21.5l3 3" stroke={tone === "dark" ? "#3fb1b4" : stroke} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ tone = "dark", href = "/" }: { tone?: "dark" | "light"; href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="OSC.ME home">
      <LogoMark tone={tone} />
      <span className={cx("text-[17px] font-semibold tracking-[-0.02em]", tone === "dark" ? "text-ink-900" : "text-white")}>
        OSC<span className={tone === "dark" ? "text-brand-500" : "text-brand-300"}>.</span>ME
      </span>
    </Link>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "light" | "danger";
const variants: Record<Variant, string> = {
  primary: "bg-brand-700 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_1px_2px_rgb(5_54_58/0.3)] hover:bg-brand-800",
  secondary: "bg-white text-ink-900 ring-1 ring-inset ring-line shadow-soft hover:bg-mist",
  ghost: "text-ink-700 hover:bg-mist hover:text-ink-900",
  light: "bg-white text-ink-950 hover:bg-brand-50 shadow-[0_8px_30px_-10px_rgb(127_211_210/0.6)]",
  danger: "bg-white text-said ring-1 ring-inset ring-said/30 hover:bg-said-soft",
};
const base =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 h-11 text-[15px] font-medium transition-all duration-200 ease-[var(--ease-out-expo)] disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] whitespace-nowrap";

export function Button({ variant = "primary", className, ...p }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={cx(base, variants[variant], className)} {...p} />;
}

export function ButtonLink({ variant = "primary", className, ...p }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(base, variants[variant], className)} {...p} />;
}

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cx("rounded-2xl bg-white ring-1 ring-line shadow-soft", className)} {...p} />;
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("text-[13px] font-medium text-brand-600", className)}>{children}</p>;
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={cx("animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Field({ label, hint, error, ...p }: ComponentProps<"input"> & { label: string; hint?: string; error?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink-800">{label}</span>
      <input
        className={cx(
          "h-11 w-full rounded-xl bg-white px-3.5 text-[16px] text-ink-900 ring-1 ring-inset ring-line placeholder:text-ink-300 transition focus:outline-none focus:ring-2 focus:ring-brand-500",
          error && "ring-said",
        )}
        {...p}
      />
      {hint && !error && <span className="mt-1.5 block text-[13px] text-ink-500">{hint}</span>}
      {error && <span className="mt-1.5 block text-[13px] text-said">{error}</span>}
    </label>
  );
}

export function Pill({ tone = "neutral", children, className }: { tone?: "neutral" | "brand" | "seen" | "partial" | "said" | "hidden"; children: ReactNode; className?: string }) {
  const t = {
    neutral: "bg-mist text-ink-700 ring-line",
    brand: "bg-brand-50 text-brand-700 ring-brand-100",
    seen: "bg-seen-soft text-seen ring-seen/15",
    partial: "bg-partial-soft text-partial ring-partial/15",
    said: "bg-said-soft text-said ring-said/15",
    hidden: "bg-hidden-soft text-hidden ring-hidden/15",
  }[tone];
  return <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium ring-1 ring-inset whitespace-nowrap", t, className)}>{children}</span>;
}

export function EvidenceTag({ id, onClick }: { id: string; onClick?: () => void }) {
  const cls = "inline-flex items-center rounded-md bg-brand-50 px-1.5 py-px font-mono text-[11.5px] font-medium text-brand-700 ring-1 ring-inset ring-brand-100 whitespace-nowrap";
  if (!onClick || !/^[OS]-\d+$/.test(id)) return <span className={cls}>{id}</span>;
  return <button type="button" onClick={onClick} className={cx(cls, "hover:bg-brand-100")}>{id}</button>;
}
