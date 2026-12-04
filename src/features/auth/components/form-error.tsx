import { ApiError } from "@/shared/api/http";

/** Shows the server's message when it sent one, otherwise a network-level fallback. */
export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  const message =
    error instanceof ApiError ? error.message : "Couldn’t reach the server. Check your connection and try again.";
  return (
    <p role="alert" className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm">
      {message}
    </p>
  );
}
