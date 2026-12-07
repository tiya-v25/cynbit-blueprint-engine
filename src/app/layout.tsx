import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Blueprint Engine · Cynbit Technologies",
    template: "%s · Cynbit Blueprint Engine",
  },
  description:
    "Scope your software or AI project in two minutes and get an instant blueprint: phases, team, stack, timeline and an indicative budget range.",
  robots: { index: false, follow: false },
};

function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Blueprint Engine home">
      <span className="grid size-9 place-items-center rounded-xl bg-brand font-display text-[15px] font-extrabold text-white">
        C
      </span>
      <span className="leading-tight">
        <span className="block font-display text-[15px] font-extrabold tracking-tight text-ink">Cynbit</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">Blueprint Engine</span>
      </span>
    </Link>
  );
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
          Skip to content
        </a>
        <header className="no-print sticky top-0 z-30 border-b border-line/80 bg-mist/85 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
            <Wordmark />
            <nav className="flex items-center gap-2 text-sm font-semibold">
              <a href="https://www.cynbit.in/case-studies" className="hidden rounded-full px-4 py-2 text-muted hover:text-ink sm:block">
                Case studies
              </a>
              <Link href="/blueprint" className="btn-primary !px-5 !py-2.5 !text-sm">
                Get my blueprint
              </Link>
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="no-print mt-24 border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-[13px] text-muted sm:flex-row sm:justify-between">
            <p>Prototype improvement for cynbit.in, built for the Full Stack Developer Intern assessment.</p>
            <p>
              Estimates are indicative. <a className="underline hover:text-ink" href="https://www.cynbit.in/contact">cynbit.in/contact</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
