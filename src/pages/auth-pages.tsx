import { useQueryState } from "nuqs";
import { LoginForm, RegisterForm } from "@/features/auth";
import { useMe } from "@/entities/user";
import { Link, navigate } from "@/shared/lib/router";
import { Button } from "@/shared/ui/button";

/** Only same-site paths, so a crafted ?next= link cannot send someone to another website. */
const safeNext = (next: string | null) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/");

function useNext() {
  const [next] = useQueryState("next");
  return { target: safeNext(next), suffix: next ? `?next=${encodeURIComponent(safeNext(next))}` : "" };
}

function AlreadySignedIn() {
  return (
    <div className="mx-auto max-w-md py-6">
      <h1 className="font-display text-3xl font-bold">You&rsquo;re Logged In</h1>
      <Button asChild className="mt-6">
        <Link href="/appointments">View My Appointments</Link>
      </Button>
    </div>
  );
}

export function LoginPage() {
  const me = useMe();
  const { target, suffix } = useNext();
  if (me.data) return <AlreadySignedIn />;

  return (
    <div className="mx-auto max-w-md py-6">
      <h1 className="font-display text-3xl font-bold">Log In</h1>
      <div className="mt-6">
        <LoginForm onSuccess={() => navigate(target)} />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        New here?{" "}
        <Link href={`/register${suffix}`} className="text-primary underline underline-offset-4 hover:text-primary-hover">
          Create an Account
        </Link>
      </p>
    </div>
  );
}

export function RegisterPage() {
  const me = useMe();
  const { target, suffix } = useNext();
  if (me.data) return <AlreadySignedIn />;

  return (
    <div className="mx-auto max-w-md py-6">
      <h1 className="font-display text-3xl font-bold">Create an Account</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Book faster and manage your appointments in one place.
      </p>
      <div className="mt-6">
        <RegisterForm onSuccess={() => navigate(target)} />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={`/login${suffix}`} className="text-primary underline underline-offset-4 hover:text-primary-hover">
          Log In
        </Link>
      </p>
    </div>
  );
}
