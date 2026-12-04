import type { ReactNode } from "react";
import { Button } from "@/shared/ui/button";
import { Link } from "@/shared/lib/router";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to Content
      </a>

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <Link
          href="/"
          translate="no"
          className="rounded-md font-display text-xl font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Blade &amp; Co.
        </Link>
        <Button asChild>
          <Link href="/book">Book Now</Link>
        </Button>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-6">
        {children}
      </main>

      <footer className="mx-auto w-full max-w-5xl px-6 py-10 text-sm text-muted-foreground">
        <span translate="no">Blade &amp; Co.</span> &middot; Sharp cuts. Clean lines.
      </footer>
    </div>
  );
}
