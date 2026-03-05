import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-1">Dashboard</h1>
      <p className="text-muted-foreground mb-6">Welcome back, {session?.user.name}</p>
      <div className="flex items-center gap-3 p-4 rounded-xl border bg-card w-fit">
        {session?.user.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={session.user.image}
            alt={session.user.name}
            className="w-10 h-10 rounded-full"
          />
        )}
        <div>
          <p className="text-sm font-medium">{session?.user.name}</p>
          <p className="text-xs text-muted-foreground">{session?.user.email}</p>
        </div>
      </div>
    </div>
  );
}
