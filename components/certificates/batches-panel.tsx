"use client";

import { useState, useTransition, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Award,
  BookOpen,
  CalendarDays,
  ChevronRight,
  GraduationCap,
  Plus,
  User,
  X,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────────

export type BatchCourse = {
  id: string;
  name: string;
  school_of_origin: string;
  instructor: string;
};

export type BatchRow = {
  id: string;
  batch_code: string;
  start_date: string;
  end_date: string;
  createdAt: string;
  courseId: string;
  course: BatchCourse;
  _count: { certificates: number };
};

type Props = {
  initialBatches: BatchRow[];
  courses: BatchCourse[];
};

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function monthKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [year, month] = key.split("-");
  return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
}

// ─── Main component ────────────────────────────────────────────────────────────

export function BatchesPanel({ initialBatches, courses }: Props) {
  const router = useRouter();
  const [batches, setBatches] = useState<BatchRow[]>(initialBatches);
  const [isPending, startTransition] = useTransition();

  // ── Add form state ────────────────────────────────────────────────────────
  const [addCode, setAddCode] = useState("");
  const [addCourseId, setAddCourseId] = useState("");
  const [addStartDate, setAddStartDate] = useState("");
  const [addEndDate, setAddEndDate] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  // ── Batch code uniqueness check (debounced) ───────────────────────────────
  const [codeStatus, setCodeStatus] = useState<"idle" | "checking" | "taken" | "available">("idle");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const trimmed = addCode.trim();
    if (!trimmed) {
      setCodeStatus("idle");
      return;
    }
    setCodeStatus("checking");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/batches/check-code?code=${encodeURIComponent(trimmed)}`);
        const data = await res.json();
        setCodeStatus(data.available ? "available" : "taken");
      } catch {
        setCodeStatus("idle");
      }
    }, 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [addCode]);

  // ── Filter state ──────────────────────────────────────────────────────────
  const [filterCourse, setFilterCourse] = useState("all");
  const [filterMonth, setFilterMonth] = useState("all");

  // ── Derived: available months from all batches ────────────────────────────
  const availableMonths = useMemo(() => {
    const keys = Array.from(new Set(batches.map((b) => monthKey(b.start_date))));
    return keys.sort((a, b) => b.localeCompare(a)); // newest first
  }, [batches]);

  // ── Filtered + grouped batches ────────────────────────────────────────────
  const grouped = useMemo(() => {
    const filtered = batches.filter((b) => {
      if (filterCourse !== "all" && b.courseId !== filterCourse) return false;
      if (filterMonth !== "all" && monthKey(b.start_date) !== filterMonth) return false;
      return true;
    });

    // Sort newest first
    filtered.sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime());

    // Group by month of start_date
    const map = new Map<string, BatchRow[]>();
    for (const batch of filtered) {
      const key = monthKey(batch.start_date);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(batch);
    }
    return map;
  }, [batches, filterCourse, filterMonth]);

  // ── Add batch ─────────────────────────────────────────────────────────────
  function handleAddBatch(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);

    if (!addCourseId) {
      setAddError("Please select a course");
      return;
    }
    if (codeStatus === "taken") {
      setAddError(`Batch code "${addCode.trim()}" is already in use`);
      return;
    }
    if (codeStatus === "checking") {
      setAddError("Please wait while the code is being validated");
      return;
    }

    startTransition(async () => {
      const res = await fetch("/api/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batch_code: addCode.trim(),
          courseId: addCourseId,
          start_date: addStartDate,
          end_date: addEndDate,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error ?? "Failed to create batch");
        return;
      }

      // API returns batch without full course object — enrich locally
      const course = courses.find((c) => c.id === addCourseId)!;
      const newBatch: BatchRow = { ...data, course, _count: { certificates: 0 } };
      setBatches((prev) => [newBatch, ...prev]);
      setAddCode("");
      setAddCourseId("");
      setAddStartDate("");
      setAddEndDate("");
      setCodeStatus("idle");
    });
  }

  const totalFiltered = Array.from(grouped.values()).flat().length;
  const filtersActive = filterCourse !== "all" || filterMonth !== "all";

  return (
    <div className="flex gap-6 items-start">

      {/* ── Left: filters + grouped cards ───────────────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col gap-5 min-h-0">

        {/* Filter bar */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Select value={filterCourse} onValueChange={setFilterCourse}>
            <SelectTrigger className="h-8 text-sm w-48">
              <GraduationCap className="h-3.5 w-3.5 mr-1.5 text-muted-foreground shrink-0" />
              <SelectValue placeholder="All courses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All courses</SelectItem>
              {courses.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterMonth} onValueChange={setFilterMonth}>
            <SelectTrigger className="h-8 text-sm w-44">
              <CalendarDays className="h-3.5 w-3.5 mr-1.5 text-muted-foreground shrink-0" />
              <SelectValue placeholder="All months" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All months</SelectItem>
              {availableMonths.map((key) => (
                <SelectItem key={key} value={key}>{monthLabel(key)}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {filtersActive && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-muted-foreground"
              onClick={() => { setFilterCourse("all"); setFilterMonth("all"); }}
            >
              <X className="h-3 w-3 mr-1" />
              Clear
            </Button>
          )}

          <span className="ml-auto text-xs text-muted-foreground">
            {totalFiltered} batch{totalFiltered !== 1 ? "es" : ""}
            {filtersActive ? " (filtered)" : ""}
          </span>
        </div>

        {/* Grouped batch cards */}
        <div className="flex flex-col gap-8 overflow-y-auto pr-1" style={{ maxHeight: "calc(100vh - 220px)" }}>
          {grouped.size === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border bg-card h-64 text-muted-foreground gap-2">
              <BookOpen className="h-8 w-8 opacity-30" />
              <p className="text-sm">
                {batches.length === 0 ? "No batches yet." : "No batches match the current filters."}
              </p>
            </div>
          ) : (
            Array.from(grouped.entries()).map(([key, monthBatches]) => (
              <section key={key}>
                <div className="flex items-center gap-3 mb-4">
                  <h2 className="text-sm font-semibold text-foreground">
                    {monthLabel(key)} Batches
                  </h2>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted-foreground">
                    {monthBatches.length} batch{monthBatches.length !== 1 ? "es" : ""}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {monthBatches.map((batch) => (
                    <button
                      key={batch.id}
                      onClick={() => router.push(`/certificates/${batch.id}`)}
                      className="group text-left rounded-xl border bg-card p-5 hover:border-primary/50 hover:bg-muted/30 transition-all"
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <Badge variant="secondary" className="font-mono text-xs tracking-wide">
                          {batch.batch_code}
                        </Badge>
                        <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors shrink-0 mt-0.5" />
                      </div>

                      <p className="font-semibold text-sm leading-snug mb-0.5 truncate">
                        {batch.course.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate mb-3">
                        {batch.course.school_of_origin}
                      </p>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <User className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{batch.course.instructor}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                          <span>{formatDate(batch.start_date)} — {formatDate(batch.end_date)}</span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Certificates</span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium">
                          <Award className="h-3.5 w-3.5 text-muted-foreground" />
                          {batch._count.certificates}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>

      {/* ── Right: add batch form (always open) ─────────────────────────────── */}
      <div className="w-72 shrink-0">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Plus className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Add new batch</h2>
          </div>
          <form onSubmit={handleAddBatch} className="flex flex-col gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted-foreground">Batch code</label>
              <Input
                placeholder="e.g. HIT-2026-001"
                value={addCode}
                onChange={(e) => { setAddCode(e.target.value); setAddError(null); }}
                required
                disabled={isPending}
                className={`h-8 text-sm ${codeStatus === "taken" ? "border-destructive focus-visible:ring-destructive" : codeStatus === "available" ? "border-emerald-500 focus-visible:ring-emerald-500" : ""}`}
              />
              {codeStatus === "checking" && (
                <p className="text-xs text-muted-foreground">Checking…</p>
              )}
              {codeStatus === "taken" && (
                <p className="text-xs text-destructive">Batch code already in use</p>
              )}
              {codeStatus === "available" && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">Batch code is available</p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted-foreground">Course</label>
              <Select value={addCourseId} onValueChange={(v) => { setAddCourseId(v); setAddError(null); }} disabled={isPending}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="Select course…" />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted-foreground">Start date</label>
              <Input
                type="date"
                value={addStartDate}
                onChange={(e) => { setAddStartDate(e.target.value); setAddError(null); }}
                required
                disabled={isPending}
                className="h-8 text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted-foreground">End date</label>
              <Input
                type="date"
                value={addEndDate}
                onChange={(e) => { setAddEndDate(e.target.value); setAddError(null); }}
                required
                disabled={isPending}
                className="h-8 text-sm"
              />
            </div>

            {addError && <p className="text-xs text-destructive">{addError}</p>}

            <Button type="submit" size="sm" className="w-full mt-1" disabled={isPending || codeStatus === "taken" || codeStatus === "checking"}>
              {isPending ? "Saving…" : "Add new batch"}
            </Button>
          </form>
        </div>
      </div>

    </div>
  );
}
