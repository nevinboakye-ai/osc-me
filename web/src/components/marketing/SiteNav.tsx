import { ButtonLink, Logo } from "@/components/ui";

export function SiteNav({ signedIn, home }: { signedIn: boolean; home: string }) {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="mx-auto flex h-20 max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8">
        <Logo tone="light" />
        <nav className="hidden items-center gap-8 text-[14.5px] text-white/70 md:flex">
          <a href="#how" className="transition hover:text-white">How it works</a>
          <a href="#principle" className="transition hover:text-white">Seen, not said</a>
          <a href="#educators" className="transition hover:text-white">For educators</a>
          <a href="#faq" className="transition hover:text-white">Questions</a>
        </nav>
        <div className="flex items-center gap-2">
          {signedIn ? (
            <ButtonLink href={home} variant="light" className="h-10">Open dashboard</ButtonLink>
          ) : (
            <>
              <ButtonLink href="/signin" variant="ghost" className="h-10 text-white/80 hover:bg-white/10 hover:text-white">Sign in</ButtonLink>
              <ButtonLink href="/signup" variant="light" className="h-10">Get started</ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
