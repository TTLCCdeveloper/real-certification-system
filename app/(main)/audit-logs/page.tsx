import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  AuditLogsTable,
  type AuditLogRow,
} from "@/components/audit-logs/audit-logs-table";
import { ClipboardList } from "lucide-react";

export const metadata = { title: "Audit Logs — TTLCC" };

const PAGE_LIMIT = 50;

export default async function AuditLogsPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  // Audit logs are admin-only
  const member = await prisma.member.findUnique({
    where: { email: session!.user.email },
  });
  if (!member || member.role !== "admin") redirect("/users");

  const [logs, total] = await Promise.all([
    prisma.audit_log.findMany({
      orderBy: { createdAt: "desc" },
      take: PAGE_LIMIT,
    }),
    prisma.audit_log.count(),
  ]);

  const rows: AuditLogRow[] = logs.map((l) => ({
    id: l.id,
    action: l.action,
    description: l.description,
    actor: l.actor,
    createdAt: l.createdAt.toISOString(),
  }));

  const pagination = {
    page: 1,
    limit: PAGE_LIMIT,
    total,
    pages: Math.ceil(total / PAGE_LIMIT),
  };

  return (
    <div>
      {/* Page header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
          <ClipboardList className="h-5 w-5 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-semibold leading-tight">Audit Logs</h1>
          <p className="text-sm text-muted-foreground">
            Full history of all system changes
          </p>
        </div>
      </div>

      <AuditLogsTable initialLogs={rows} initialPagination={pagination} />
    </div>
  );
}
