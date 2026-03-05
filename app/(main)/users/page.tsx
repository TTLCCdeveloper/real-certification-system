import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { MembersTable, type MemberRow } from "@/components/users/members-table";
import { Users } from "lucide-react";

export const metadata = { title: "Users — TTLCC" };

export default async function UsersPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  const [members, signedInUsers] = await Promise.all([
    prisma.member.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.user.findMany({ select: { email: true } }),
  ]);

  const signedInEmails = new Set(signedInUsers.map((u) => u.email));

  const rows: MemberRow[] = members.map((m) => ({
    id: m.id,
    email: m.email,
    role: m.role,
    createdAt: m.createdAt.toISOString(),
    hasSignedIn: signedInEmails.has(m.email),
  }));

  return (
    <div>
      {/* Page header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
          <Users className="h-5 w-5 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-semibold leading-tight">Users</h1>
          <p className="text-sm text-muted-foreground">
            Manage who can access the system
          </p>
        </div>
      </div>

      <MembersTable
        initialMembers={rows}
        currentUserEmail={session!.user.email}
      />
    </div>
  );
}
