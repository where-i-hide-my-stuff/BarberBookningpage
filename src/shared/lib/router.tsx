import { useSyncExternalStore, type ComponentProps, type MouseEvent } from "react";

// A tiny client-side router: real paths (/ and /book), working Back button, Cmd/Ctrl+click.

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("popstate", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("popstate", callback);
  };
}

export function navigate(to: string) {
  window.history.pushState(null, "", to);
  listeners.forEach((l) => l());
  window.scrollTo(0, 0);
}

export const usePathname = () =>
  useSyncExternalStore(subscribe, () => window.location.pathname, () => "/");

export function Link({ href, onClick, ...props }: ComponentProps<"a">) {
  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    const modified = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
    if (e.defaultPrevented || modified || props.target === "_blank" || !href?.startsWith("/")) return;
    e.preventDefault();
    navigate(href);
  }
  return <a href={href} onClick={handleClick} {...props} />;
}
