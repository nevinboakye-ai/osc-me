import { LogoMark } from "@/components/ui";

export default function Loading() {
  return (
    <div className="grid min-h-dvh place-items-center bg-ink-950">
      <div className="relative grid place-items-center">
        <span className="absolute h-16 w-16 rounded-[22px] bg-brand-400/30" style={{ animation: "pulse-ring 1.6s ease-out infinite" }} />
        <LogoMark tone="light" className="relative h-12 w-12" />
      </div>
    </div>
  );
}
