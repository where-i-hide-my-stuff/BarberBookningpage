import type { ReactNode } from "react";
import { useLogout } from "@/features/auth";
import { useMe } from "@/entities/user";
import { Link, navigate } from "@/shared/lib/router";
import { Button } from "@/shared/ui/button";

export function Layout({ children }: { children: ReactNode }) {
  const me = useMe();
  const logout = useLogout();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to Content
      </a>

      <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-6">
        <Link
          href="/"
          translate="no"
          className="rounded-md font-display text-xl font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Blade &amp; Co.
        </Link>

        <nav aria-label="Main" className="flex flex-wrap items-center gap-1 sm:gap-2">
          {me.data ? (
            <>
              {me.data.role === "admin" && (
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin">Admin</Link>
                </Button>
              )}
              <Button asChild variant="ghost" size="sm">
                <Link href="/appointments">My Appointments</Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={logout.isPending}
                onClick={() => logout.mutate(undefined, { onSuccess: () => navigate("/") })}
              >
                {logout.isPending ? "Logging Out…" : "Log Out"}
              </Button>
            </>
          ) : (
            !me.isPending && (
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Log In</Link>
              </Button>
            )
          )}
          <Button asChild>
            <Link href="/book">Book Now</Link>
          </Button>
        </nav>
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
