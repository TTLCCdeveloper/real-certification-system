"use client";

import { useState, useTransition, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  RefreshCw,
} from "lucide-react";

export type AuditLogRow = {
  id: string;
  action: string;
  description: string;
  actor: string;
  createdAt: string;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  pages: number;
};

type Props = {
  initialLogs: AuditLogRow[];
  initialPagination: Pagination;
};

// Colour-code the action category prefix
function ActionBadge({ action }: { action: string }) {
  const [category] = action.split(".");
  const colours: Record<string, string> = {
    member:
      "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
    course:
      "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    signatory:
      "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
    batch:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    certificate:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  };
  const cls =
    colours[category] ??
    "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium font-mono ${cls}`}
    >
      {action}
    </span>
  );
}

export function AuditLogsTable({ initialLogs, initialPagination }: Props) {
  const [logs, setLogs] = useState<AuditLogRow[]>(initialLogs);
  const [pagination, setPagination] = useState<Pagination>(initialPagination);
  const [search, setSearch] = useState("");
  const [isPending, startTransition] = useTransition();

  const fetchLogs = useCallback(
    (page: number, q: string) => {
      startTransition(async () => {
        const params = new URLSearchParams({
          page: String(page),
          limit: "50",
          ...(q ? { q } : {}),
        });
        const res = await fetch(`/api/audit-logs?${params}`);
        if (!res.ok) return;
        const json = await res.json();
        setLogs(json.data);
        setPagination(json.pagination);
      });
    },
    []
  );

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    fetchLogs(1, search);
  }

  function handleRefresh() {
    fetchLogs(pagination.page, search);
  }

  return (
    <div className="flex flex-col gap-4">
      {/* ── Toolbar ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2">
        <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search by actor or action…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>
          <Button type="submit" size="sm" variant="secondary" className="h-8" disabled={isPending}>
            Search
          </Button>
          {search && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8"
              onClick={() => {
                setSearch("");
                fetchLogs(1, "");
              }}
              disabled={isPending}
            >
              Clear
            </Button>
          )}
        </form>

        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-muted-foreground"
          onClick={handleRefresh}
          disabled={isPending}
          title="Refresh"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {/* ── Table ────────────────────────────────────────────────────────── */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground w-48">
                Action
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Description
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground w-52">
                Actor
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground w-44">
                When
              </th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  No audit log entries found.
                </td>
              </tr>
            )}
            {logs.map((log) => (
              <tr
                key={log.id}
                className="border-b last:border-0 hover:bg-muted/30 transition-colors"
              >
                <td className="px-4 py-3">
                  <ActionBadge action={log.action} />
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {log.description}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                  {log.actor}
                </td>
                <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {pagination.total === 0
            ? "No entries"
            : `${(pagination.page - 1) * pagination.limit + 1}–${Math.min(
                pagination.page * pagination.limit,
                pagination.total
              )} of ${pagination.total}`}
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2"
            onClick={() => fetchLogs(pagination.page - 1, search)}
            disabled={isPending || pagination.page <= 1}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span className="px-2">
            Page {pagination.page} of {pagination.pages || 1}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2"
            onClick={() => fetchLogs(pagination.page + 1, search)}
            disabled={isPending || pagination.page >= pagination.pages}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
