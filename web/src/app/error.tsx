"use client";

import { Button, Logo } from "@/components/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-mist px-6">
      <div className="max-w-[420px] text-center">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-10 text-[26px] font-semibold tracking-[-0.02em]">Something went wrong</h1>
        <p className="mt-2 text-[15.5px] text-ink-700">Nothing you did. Please try again.</p>
        <Button className="mt-6" onClick={reset}>Try again</Button>
      </div>
    </div>
  );
}
