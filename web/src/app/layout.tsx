import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "OSC.ME · Feedback on what your hands actually did", template: "%s · OSC.ME" },
  description:
    "OSC.ME watches your OSCE practice recording and gives feedback on the physical examination, with every mark linked to the moment in your video.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#061214", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
