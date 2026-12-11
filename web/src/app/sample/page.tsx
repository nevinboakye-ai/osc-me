import { ArrowLeft } from "lucide-react";
import { sampleReport } from "@/lib/sample";
import { Report } from "@/components/report/Report";
import { ButtonLink, Logo } from "@/components/ui";

export const metadata = { title: "Sample report" };

export default function SamplePage() {
  const data = sampleReport();
  return (
    <div className="min-h-dvh bg-mist">
      <header className="border-b border-line bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-5 sm:px-8">
          <Logo />
          <ButtonLink href="/signup" className="h-10">Try it yourself</ButtonLink>
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8">
        <ButtonLink href="/" variant="ghost" className="-ml-3 h-9 px-3 text-[14px]"><ArrowLeft className="h-4 w-4" /> Home</ButtonLink>
        <h1 className="mt-4 text-[34px] font-semibold tracking-[-0.03em]">Respiratory examination</h1>
        <p className="mt-1 text-[15px] text-ink-500">Sample report · 8 min 30 s</p>
        <div className="mt-8"><Report data={data} /></div>
      </main>
    </div>
  );
}
