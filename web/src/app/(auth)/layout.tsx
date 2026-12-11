import { ScanEye } from "lucide-react";
import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
        <p className="text-[12.5px] text-ink-400">Prototype for formative practice.</p>
      </div>
      <div className="relative hidden overflow-hidden bg-ink-950 lg:block">
        <div className="grain absolute inset-0" />
        <div className="absolute -left-20 top-1/4 h-[520px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(20,137,143,0.45),transparent)]" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <div className="mb-auto mt-10 space-y-3">
            {[
              ["02:20", "Chest expansion, front", "Seen", "#0e8a62"],
              ["02:43", "Percussion, front", "Partly seen", "#b8760a"],
              ["05:12", "Chest expansion, back", "Said, not seen", "#d9482f"],
            ].map(([t, n, s, c], i) => (
              <div key={n} className="flex max-w-[420px] items-center gap-3 rounded-2xl bg-white/[0.05] px-4 py-3.5 ring-1 ring-inset ring-white/10 backdrop-blur" style={{ marginLeft: `${i * 28}px` }}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                <span className="flex-1 text-[14.5px] font-medium">{n}</span>
                <span className="text-[12.5px] text-white/55">{s}</span>
                <span className="font-mono text-[12px] text-white/40">{t}</span>
              </div>
            ))}
          </div>
          <ScanEye className="h-7 w-7 text-brand-300" />
          <p className="mt-5 max-w-[460px] text-[28px] font-semibold leading-[1.15] tracking-[-0.025em]">
            Marks for what the camera sees your hands do. Never for what you say you’d do.
          </p>
          <p className="mt-4 text-[15px] text-white/55">Every mark links to the moment in your recording.</p>
        </div>
      </div>
    </div>
  );
}
