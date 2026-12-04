import { AdminDashboard } from "@/features/admin";
import { useMe } from "@/entities/user";
import { Link } from "@/shared/lib/router";
import { Button } from "@/shared/ui/button";

export function AdminPage() {
  const me = useMe();

  return (
    <div className="py-6">
      <h1 className="font-display text-3xl font-bold">Admin</h1>
      <div className="mt-8">
        {me.isPending ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : !me.data ? (
          <div>
            <p className="text-muted-foreground">Log in with an admin account to continue.</p>
            <Button asChild className="mt-6">
              <Link href={`/login?next=${encodeURIComponent("/admin")}`}>Log In</Link>
            </Button>
          </div>
        ) : me.data.role !== "admin" ? (
          <p role="alert" className="text-muted-foreground">
            This area is for the shop&rsquo;s admins. Your account doesn&rsquo;t have access.
          </p>
        ) : (
          <AdminDashboard />
        )}
      </div>
    </div>
  );
}
