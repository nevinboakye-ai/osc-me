import { ButtonLink, Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-mist px-6">
      <div className="text-center">
        <div className="flex justify-center"><Logo /></div>
        <p className="mt-10 text-[64px] font-semibold leading-none tracking-[-0.04em] text-brand-800">404</p>
        <p className="mt-3 text-[17px] text-ink-700">We couldn’t find that page.</p>
        <ButtonLink href="/" className="mt-6">Back to home</ButtonLink>
      </div>
    </div>
  );
}
