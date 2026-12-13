"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Info, X } from "lucide-react";
import { cx } from "@/components/ui";

/**
 * Small info button. Hover (on devices with a mouse) previews the panel; click or tap pins it open.
 * On narrow screens the panel is a bottom sheet. Escape, the close button or a click outside closes it.
 */
export function InfoPopover({ label, children, className, tone = "light" }: { label: string; children: ReactNode; className?: string; tone?: "light" | "dark" }) {
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<false | "hover" | "pinned">(false);
  const [pos, setPos] = useState<{ top: number; left: number; sheet: boolean } | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const place = useCallback(() => {
    const b = btn.current?.getBoundingClientRect();
    if (!b) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    if (vw < 640) return setPos({ top: 0, left: 0, sheet: true });
    const W = 380, H = Math.min(panel.current?.offsetHeight ?? 420, vh - 24);
    let left = b.right - W;
    if (left < 12) left = Math.min(b.left, vw - W - 12);
    let top = b.bottom + 8;
    if (top + H > vh - 12) top = Math.max(12, b.top - H - 8);
    setPos({ top, left: Math.max(12, left), sheet: false });
  }, []);

  // Measuring the DOM to position the panel is what layout effects are for.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useLayoutEffect(() => { if (open) place(); }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place]);

  const fineHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const enter = () => {
    if (!fineHover() || open === "pinned") return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpen((o) => o || "hover"), 180);
  };
  const leave = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    if (open === "hover") hoverTimer.current = setTimeout(() => setOpen((o) => (o === "hover" ? false : o)), 220);
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label={label}
        aria-expanded={Boolean(open)}
        onClick={(e) => { e.stopPropagation(); setOpen((o) => (o === "pinned" ? false : "pinned")); }}
        onPointerEnter={enter}
        onPointerLeave={leave}
        className={cx(
          "grid h-8 w-8 shrink-0 place-items-center rounded-full transition focus-visible:outline-2",
          tone === "light" ? "text-ink-400 hover:bg-brand-50 hover:text-brand-700" : "text-white/60 hover:bg-white/10 hover:text-white",
          open && (tone === "light" ? "bg-brand-50 text-brand-700" : "bg-white/10 text-white"),
          className,
        )}
      >
        <Info className="h-[17px] w-[17px]" />
      </button>
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {open && (
            <>
              {pos?.sheet && (
                <motion.div className="fixed inset-0 z-[60] bg-ink-950/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
              )}
              <motion.div
                ref={panel}
                role="dialog"
                aria-label={label}
                onPointerEnter={() => hoverTimer.current && clearTimeout(hoverTimer.current)}
                onPointerLeave={leave}
                initial={pos?.sheet ? { y: 40, opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={pos?.sheet ? { y: 40, opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                style={pos && !pos.sheet ? { top: pos.top, left: pos.left } : undefined}
                className={cx(
                  "fixed z-[61] overflow-y-auto bg-white text-left text-ink-900 shadow-lift ring-1 ring-line",
                  pos?.sheet ? "inset-x-0 bottom-0 max-h-[82vh] rounded-t-3xl pb-[max(env(safe-area-inset-bottom),16px)]" : "w-[380px] max-h-[calc(100vh-24px)] rounded-2xl",
                  !pos && "invisible",
                )}
              >
                {pos?.sheet && <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-ink-200" />}
                <button onClick={() => setOpen(false)} aria-label="Close" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-mist hover:text-ink-900">
                  <X className="h-4 w-4" />
                </button>
                {children}
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
