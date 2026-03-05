"use client";

import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CircleCheck, CircleDashed, Shield, ShieldOff, Trash2, UserPlus } from "lucide-react";

export type MemberRow = {
  id: string;
  email: string;
  role: string;
  createdAt: string;
  hasSignedIn: boolean;
};

type Props = {
  initialMembers: MemberRow[];
  currentUserEmail: string;
};

export function MembersTable({ initialMembers, currentUserEmail }: Props) {
  const [members, setMembers] = useState<MemberRow[]>(initialMembers);
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<"member" | "admin">("member");
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // ── Add member ────────────────────────────────────────────────────────────
  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    startTransition(async () => {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newEmail.trim(), role: newRole }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error ?? "Failed to add member");
        return;
      }

      setMembers((prev) => [...prev, data]);
      setNewEmail("");
      setNewRole("member");
    });
  }

  // ── Toggle role ───────────────────────────────────────────────────────────
  function handleToggleRole(member: MemberRow) {
    const newRole = member.role === "admin" ? "member" : "admin";

    startTransition(async () => {
      const res = await fetch(`/api/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to update role");
        return;
      }

      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, role: newRole } : m))
      );
    });
  }

  // ── Remove member ─────────────────────────────────────────────────────────
  function handleRemove(member: MemberRow) {
    if (!confirm(`Remove ${member.email} from members?`)) return;

    startTransition(async () => {
      const res = await fetch(`/api/members/${member.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to remove member");
        return;
      }

      setMembers((prev) => prev.filter((m) => m.id !== member.id));
    });
  }

  return (
    <div className="flex gap-6 items-start">
      {/* ── Table ─────────────────────────────────────────────────────────── */}
      <div className="flex-1 min-w-0">
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Email
                </th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Role
                </th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Signed in
                </th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Member since
                </th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {members.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No members yet.
                  </td>
                </tr>
              )}
              {members.map((m) => {
                const isSelf = m.email === currentUserEmail;
                return (
                  <tr key={m.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    {/* Email */}
                    <td className="px-4 py-3 font-medium">
                      {m.email}
                      {isSelf && (
                        <span className="ml-2 text-xs text-muted-foreground">(you)</span>
                      )}
                    </td>

                    {/* Role badge */}
                    <td className="px-4 py-3">
                      <Badge
                        variant={m.role === "admin" ? "default" : "secondary"}
                        className="capitalize"
                      >
                        {m.role}
                      </Badge>
                    </td>

                    {/* Signed-in indicator */}
                    <td className="px-4 py-3">
                      {m.hasSignedIn ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                          <CircleCheck className="h-3.5 w-3.5" />
                          Yes
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CircleDashed className="h-3.5 w-3.5" />
                          Never
                        </span>
                      )}
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(m.createdAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {/* Toggle role */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleRole(m)}
                          disabled={isPending || isSelf}
                          title={
                            m.role === "admin"
                              ? "Demote to member"
                              : "Promote to admin"
                          }
                          className="h-8 px-2 text-muted-foreground hover:text-foreground"
                        >
                          {m.role === "admin" ? (
                            <ShieldOff className="h-4 w-4" />
                          ) : (
                            <Shield className="h-4 w-4" />
                          )}
                        </Button>

                        {/* Remove */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemove(m)}
                          disabled={isPending || isSelf}
                          title="Remove member"
                          className="h-8 px-2 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          {members.length} member{members.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* ── Add member form (sticky side panel) ───────────────────────────── */}
      <div className="w-72 shrink-0 sticky top-6">
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <UserPlus className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Add member</h2>
          </div>

          <form onSubmit={handleAdd} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email" className="text-xs">
                Email address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="user@hit.ac.zw"
                value={newEmail}
                onChange={(e) => {
                  setNewEmail(e.target.value);
                  setFormError(null);
                }}
                required
                disabled={isPending}
                className="h-8 text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="role" className="text-xs">
                Role
              </Label>
              <Select
                value={newRole}
                onValueChange={(v) => setNewRole(v as "member" | "admin")}
                disabled={isPending}
              >
                <SelectTrigger id="role" className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formError && (
              <p className="text-xs text-destructive">{formError}</p>
            )}

            <Button
              type="submit"
              size="sm"
              className="w-full mt-1"
              disabled={isPending}
            >
              {isPending ? "Adding…" : "Add member"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
