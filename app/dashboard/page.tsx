import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-semibold text-foreground mb-2">Dashboard</h1>
        <p className="text-neutral-500 dark:text-neutral-400 mb-6">
          Welcome back, {session.user.name}
        </p>
        <div className="flex items-center gap-3 p-4 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-neutral-900">
          {session.user.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={session.user.image}
              alt={session.user.name}
              className="w-10 h-10 rounded-full"
            />
          )}
          <div>
            <p className="text-sm font-medium text-foreground">{session.user.name}</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">{session.user.email}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
