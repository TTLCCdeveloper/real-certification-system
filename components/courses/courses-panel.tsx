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
import {
  GraduationCap,
  Pencil,
  Trash2,
  Plus,
  X,
  Check,
  BookOpen,
  ChevronDown,
  ListOrdered,
  GripVertical,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type SignatoryRow = {
  id: string;
  title: string;
  type: "COURSE" | "INSTITUTIONAL";
  courseId: string;
};

export type ModuleRow = {
  id: string;
  title: string;
  order: number;
  courseId: string;
};

export type CourseRow = {
  id: string;
  name: string;
  school_of_origin: string;
  instructor: string;
  cert_type: "TRAINING_CERTIFICATE" | "CERTIFICATE_OF_ATTENDANCE";
  show_score: boolean;
  createdAt: string;
  signatories: SignatoryRow[];
  modules: ModuleRow[];
  _count: { batches: number };
};

type Props = {
  initialCourses: CourseRow[];
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function TypeBadge({ type }: { type: "COURSE" | "INSTITUTIONAL" }) {
  return type === "COURSE" ? (
    <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
      Course
    </span>
  ) : (
    <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
      Institutional
    </span>
  );
}

function CertTypeBadge({ type }: { type: "TRAINING_CERTIFICATE" | "CERTIFICATE_OF_ATTENDANCE" }) {
  return type === "TRAINING_CERTIFICATE" ? (
    <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
      Training Certificate
    </span>
  ) : (
    <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
      Certificate of Attendance
    </span>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function CoursesPanel({ initialCourses }: Props) {
  const [courses, setCourses] = useState<CourseRow[]>(initialCourses);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // ── Add course form ────────────────────────────────────────────────────────
  const [showAddForm, setShowAddForm] = useState(false);
  const [addName, setAddName] = useState("");
  const [addSchool, setAddSchool] = useState("");
  const [addInstructor, setAddInstructor] = useState("");
  const [addCertType, setAddCertType] = useState<"TRAINING_CERTIFICATE" | "CERTIFICATE_OF_ATTENDANCE">("TRAINING_CERTIFICATE");
  const [addShowScore, setAddShowScore] = useState(true);
  const [addError, setAddError] = useState<string | null>(null);

  // ── Edit course state ──────────────────────────────────────────────────────
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editSchool, setEditSchool] = useState("");
  const [editInstructor, setEditInstructor] = useState("");
  const [editCertType, setEditCertType] = useState<"TRAINING_CERTIFICATE" | "CERTIFICATE_OF_ATTENDANCE">("TRAINING_CERTIFICATE");
  const [editShowScore, setEditShowScore] = useState(true);

  // ── Signatory form ─────────────────────────────────────────────────────────
  const [showSigForm, setShowSigForm] = useState(false);
  const [sigTitle, setSigTitle] = useState("");
  const [sigType, setSigType] = useState<"COURSE" | "INSTITUTIONAL">("COURSE");
  const [sigError, setSigError] = useState<string | null>(null);

  // ── Inline signatory editing ───────────────────────────────────────────────
  const [editingSigId, setEditingSigId] = useState<string | null>(null);
  const [editSigTitle, setEditSigTitle] = useState("");
  const [editSigType, setEditSigType] = useState<"COURSE" | "INSTITUTIONAL">("COURSE");

  // ── Module form ────────────────────────────────────────────────────────────
  const [showModuleForm, setShowModuleForm] = useState(false);
  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleError, setModuleError] = useState<string | null>(null);

  // ── Inline module editing ──────────────────────────────────────────────────
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [editModuleTitle, setEditModuleTitle] = useState("");

  const selected = courses.find((c) => c.id === selectedId) ?? null;

  // ── Select a course ────────────────────────────────────────────────────────
  function selectCourse(course: CourseRow) {
    setSelectedId(course.id);
    setEditing(false);
    setShowSigForm(false);
    setShowModuleForm(false);
    setEditingSigId(null);
    setEditingModuleId(null);
    setSigError(null);
  }

  // ── Add course ─────────────────────────────────────────────────────────────
  function handleAddCourse(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);

    startTransition(async () => {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addName.trim(),
          school_of_origin: addSchool.trim(),
          instructor: addInstructor.trim(),
          cert_type: addCertType,
          show_score: addShowScore,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error ?? "Failed to create course");
        return;
      }

      const newCourse: CourseRow = {
        ...data,
        signatories: data.signatories ?? [],
        modules: data.modules ?? [],
        _count: { batches: 0 },
      };
      setCourses((prev) => [newCourse, ...prev]);
      setSelectedId(newCourse.id);
      setAddName(""); setAddSchool(""); setAddInstructor("");
      setAddCertType("TRAINING_CERTIFICATE"); setAddShowScore(true);
      setShowAddForm(false);
    });
  }

  // ── Start editing ──────────────────────────────────────────────────────────
  function startEdit() {
    if (!selected) return;
    setEditName(selected.name);
    setEditSchool(selected.school_of_origin);
    setEditInstructor(selected.instructor);
    setEditCertType(selected.cert_type);
    setEditShowScore(selected.show_score);
    setEditing(true);
    setShowSigForm(false);
    setShowModuleForm(false);
  }

  // ── Save edit ──────────────────────────────────────────────────────────────
  function handleSaveEdit() {
    if (!selected) return;

    startTransition(async () => {
      const res = await fetch(`/api/courses/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          school_of_origin: editSchool.trim(),
          instructor: editInstructor.trim(),
          cert_type: editCertType,
          show_score: editShowScore,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to update course");
        return;
      }

      setCourses((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? {
                ...c,
                name: editName.trim(),
                school_of_origin: editSchool.trim(),
                instructor: editInstructor.trim(),
                cert_type: editCertType,
                show_score: editShowScore,
              }
            : c
        )
      );
      setEditing(false);
    });
  }

  // ── Delete course ──────────────────────────────────────────────────────────
  function handleDeleteCourse() {
    if (!selected) return;
    if (!confirm(`Delete course "${selected.name}"? This cannot be undone.`)) return;

    startTransition(async () => {
      const res = await fetch(`/api/courses/${selected.id}`, { method: "DELETE" });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to delete course");
        return;
      }

      const remaining = courses.filter((c) => c.id !== selected.id);
      setCourses(remaining);
      setSelectedId(remaining[0]?.id ?? null);
      setEditing(false);
      setShowSigForm(false);
      setShowModuleForm(false);
    });
  }

  // ── Add module ─────────────────────────────────────────────────────────────
  function handleAddModule(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setModuleError(null);

    startTransition(async () => {
      const res = await fetch(`/api/courses/${selected.id}/modules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: moduleTitle.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModuleError(data.error ?? "Failed to add module");
        return;
      }

      setCourses((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? { ...c, modules: [...c.modules, data] }
            : c
        )
      );
      setModuleTitle("");
      setShowModuleForm(false);
    });
  }

  // ── Delete module ──────────────────────────────────────────────────────────
  function handleDeleteModule(moduleId: string) {
    if (!selected) return;

    startTransition(async () => {
      const res = await fetch(`/api/modules/${moduleId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to delete module");
        return;
      }

      setCourses((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? { ...c, modules: c.modules.filter((m) => m.id !== moduleId) }
            : c
        )
      );
    });
  }

  // ── Edit module title ──────────────────────────────────────────────────────
  function startEditModule(mod: ModuleRow) {
    setEditingModuleId(mod.id);
    setEditModuleTitle(mod.title);
    setShowModuleForm(false);
  }

  function handleSaveModuleEdit() {
    if (!selected || !editingModuleId) return;

    startTransition(async () => {
      const res = await fetch(`/api/modules/${editingModuleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editModuleTitle.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to update module");
        return;
      }

      setCourses((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? {
                ...c,
                modules: c.modules.map((m) =>
                  m.id === editingModuleId ? { ...m, title: editModuleTitle.trim() } : m
                ),
              }
            : c
        )
      );
      setEditingModuleId(null);
    });
  }

  // ── Move module up/down ────────────────────────────────────────────────────
  function handleMoveModule(moduleId: string, direction: "up" | "down") {
    if (!selected) return;
    const mods = [...selected.modules].sort((a, b) => a.order - b.order);
    const idx = mods.findIndex((m) => m.id === moduleId);
    if (direction === "up" && idx === 0) return;
    if (direction === "down" && idx === mods.length - 1) return;

    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    [mods[idx], mods[swapIdx]] = [mods[swapIdx], mods[idx]];
    const ids = mods.map((m) => m.id);

    // Optimistic update
    const reordered = mods.map((m, i) => ({ ...m, order: i + 1 }));
    setCourses((prev) =>
      prev.map((c) => c.id === selected.id ? { ...c, modules: reordered } : c)
    );

    startTransition(async () => {
      await fetch(`/api/courses/${selected.id}/modules`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
    });
  }

  // ── Add signatory ──────────────────────────────────────────────────────────
  function handleAddSignatory(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSigError(null);

    startTransition(async () => {
      const res = await fetch(`/api/courses/${selected.id}/signatories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: sigTitle.trim(), type: sigType }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSigError(data.error ?? "Failed to add signatory");
        return;
      }

      setCourses((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? { ...c, signatories: [...c.signatories, data] }
            : c
        )
      );
      setSigTitle("");
      setSigType("COURSE");
      setShowSigForm(false);
    });
  }

  // ── Delete signatory ───────────────────────────────────────────────────────
  function handleDeleteSignatory(sigId: string) {
    if (!selected) return;

    startTransition(async () => {
      const res = await fetch(`/api/signatories/${sigId}`, { method: "DELETE" });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to delete signatory");
        return;
      }

      setCourses((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? { ...c, signatories: c.signatories.filter((s) => s.id !== sigId) }
            : c
        )
      );
    });
  }

  // ── Edit signatory ─────────────────────────────────────────────────────────
  function startEditSignatory(sig: SignatoryRow) {
    setEditingSigId(sig.id);
    setEditSigTitle(sig.title);
    setEditSigType(sig.type);
    setShowSigForm(false);
  }

  function handleSaveSignatoryEdit() {
    if (!selected || !editingSigId) return;

    startTransition(async () => {
      const res = await fetch(`/api/signatories/${editingSigId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editSigTitle.trim(), type: editSigType }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to update signatory");
        return;
      }

      setCourses((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? {
                ...c,
                signatories: c.signatories.map((s) =>
                  s.id === editingSigId
                    ? { ...s, title: editSigTitle.trim(), type: editSigType }
                    : s
                ),
              }
            : c
        )
      );
      setEditingSigId(null);
    });
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex gap-6 items-start">

      {/* ── Left: course list ───────────────────────────────────────────── */}
      <div className="w-72 shrink-0 flex flex-col gap-2 sticky top-6">

        {/* Add course button */}
        <Button
          variant={showAddForm ? "secondary" : "default"}
          size="sm"
          className="w-full justify-between"
          onClick={() => { setShowAddForm((v) => !v); setAddError(null); }}
        >
          <span className="flex items-center gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            Add new course
          </span>
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAddForm ? "rotate-180" : ""}`} />
        </Button>

        {/* Expandable add form */}
        {showAddForm && (
          <div className="rounded-xl border bg-card p-4">
            <form onSubmit={handleAddCourse} className="flex flex-col gap-2">
              <Input placeholder="Course name" value={addName} onChange={(e) => { setAddName(e.target.value); setAddError(null); }} required disabled={isPending} className="h-8 text-sm" autoFocus />
              <Input placeholder="School of origin" value={addSchool} onChange={(e) => { setAddSchool(e.target.value); setAddError(null); }} required disabled={isPending} className="h-8 text-sm" />
              <Input placeholder="Instructor" value={addInstructor} onChange={(e) => { setAddInstructor(e.target.value); setAddError(null); }} required disabled={isPending} className="h-8 text-sm" />

              <div className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">Certificate type</Label>
                <Select value={addCertType} onValueChange={(v) => setAddCertType(v as typeof addCertType)} disabled={isPending}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TRAINING_CERTIFICATE">Training Certificate</SelectItem>
                    <SelectItem value="CERTIFICATE_OF_ATTENDANCE">Certificate of Attendance</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
                <input type="checkbox" checked={addShowScore} onChange={(e) => setAddShowScore(e.target.checked)} className="rounded" disabled={isPending} />
                Show score on certificate
              </label>

              {addError && <p className="text-xs text-destructive">{addError}</p>}
              <div className="flex gap-2 mt-1">
                <Button type="submit" size="sm" className="flex-1" disabled={isPending}>Save</Button>
                <Button type="button" size="sm" variant="ghost" className="px-2" onClick={() => { setShowAddForm(false); setAddError(null); }} disabled={isPending}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Course list */}
        <div className="rounded-xl border bg-card overflow-y-auto max-h-[calc(100vh-140px)]">
          {courses.length === 0 && (
            <p className="px-4 py-6 text-sm text-center text-muted-foreground">No courses yet.</p>
          )}
          {courses.map((course, index) => {
            const isActive = course.id === selectedId;
            return (
              <button
                key={course.id}
                onClick={() => selectCourse(course)}
                className={`w-full text-left px-4 py-3 border-b last:border-0 transition-colors hover:bg-muted/50 ${isActive ? "bg-muted" : ""}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono text-muted-foreground/60 w-5 shrink-0 text-right">{index + 1}.</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm font-medium truncate ${isActive ? "text-foreground" : "text-muted-foreground"}`}>{course.name}</span>
                      <Badge variant="secondary" className="shrink-0 text-xs">{course._count.batches}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{course.school_of_origin}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Right: course detail ─────────────────────────────────────────── */}
      <div className="flex-1 min-w-0">
        {!selected ? (
          <div className="flex flex-col items-center justify-center rounded-xl border bg-card h-64 text-muted-foreground gap-2">
            <BookOpen className="h-8 w-8 opacity-30" />
            <p className="text-sm">Select a course to view details</p>
          </div>
        ) : (
          <div className="rounded-xl border bg-card overflow-hidden">

            {/* ── Course detail ──────────────────────────────────────────── */}
            <div className="p-6 border-b">
              <div className="flex items-start justify-between gap-4 mb-5">
                {editing ? (
                  <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-9 text-base font-semibold flex-1" placeholder="Course name" disabled={isPending} autoFocus />
                ) : (
                  <h2 className="text-xl font-semibold">{selected.name}</h2>
                )}
                <div className="flex items-center gap-1 shrink-0">
                  {editing ? (
                    <>
                      <Button size="sm" variant="ghost" className="h-8 px-2 text-muted-foreground" onClick={() => setEditing(false)} disabled={isPending}><X className="h-4 w-4" /></Button>
                      <Button size="sm" className="h-8 px-3" onClick={handleSaveEdit} disabled={isPending}><Check className="h-3.5 w-3.5 mr-1" />Save</Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" variant="ghost" className="h-8 px-2 text-muted-foreground hover:text-foreground" onClick={startEdit} disabled={isPending} title="Edit"><Pencil className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" className="h-8 px-2 text-muted-foreground hover:text-destructive" onClick={handleDeleteCourse} disabled={isPending} title="Delete"><Trash2 className="h-4 w-4" /></Button>
                    </>
                  )}
                </div>
              </div>

              {/* Fields grid */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">School of Origin</span>
                  {editing ? <Input value={editSchool} onChange={(e) => setEditSchool(e.target.value)} className="h-8 text-sm" disabled={isPending} /> : <span className="text-sm">{selected.school_of_origin}</span>}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Instructor</span>
                  {editing ? <Input value={editInstructor} onChange={(e) => setEditInstructor(e.target.value)} className="h-8 text-sm" disabled={isPending} /> : <span className="text-sm">{selected.instructor}</span>}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Certificate Type</span>
                  {editing ? (
                    <Select value={editCertType} onValueChange={(v) => setEditCertType(v as typeof editCertType)} disabled={isPending}>
                      <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TRAINING_CERTIFICATE">Training Certificate</SelectItem>
                        <SelectItem value="CERTIFICATE_OF_ATTENDANCE">Certificate of Attendance</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <CertTypeBadge type={selected.cert_type} />
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Show Score</span>
                  {editing ? (
                    <label className="flex items-center gap-2 text-sm cursor-pointer select-none mt-1">
                      <input type="checkbox" checked={editShowScore} onChange={(e) => setEditShowScore(e.target.checked)} className="rounded" disabled={isPending} />
                      Show score on certificate
                    </label>
                  ) : (
                    <span className={`text-sm font-medium ${selected.show_score ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                      {selected.show_score ? "Yes" : "No"}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Batches</span>
                  <span className="text-sm">{selected._count.batches}</span>
                </div>
              </div>
            </div>

            {/* ── Modules section ────────────────────────────────────────── */}
            <div className="border-b">
              <div className="flex items-center justify-between px-6 py-3 bg-muted/40 border-b">
                <div className="flex items-center gap-2">
                  <ListOrdered className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Modules</span>
                  <Badge variant="secondary" className="text-xs">{selected.modules.length}</Badge>
                </div>
                <Button
                  size="sm"
                  variant={showModuleForm ? "secondary" : "ghost"}
                  className="h-7 px-2.5 text-xs gap-1"
                  onClick={() => { setShowModuleForm((v) => !v); setModuleError(null); setModuleTitle(""); }}
                  disabled={isPending || editing}
                >
                  <Plus className="h-3 w-3" />
                  Add module
                </Button>
              </div>

              {showModuleForm && (
                <div className="px-6 py-4 border-b bg-muted/20">
                  <form onSubmit={handleAddModule} className="flex items-end gap-3">
                    <div className="flex-1 flex flex-col gap-1">
                      <Label className="text-xs text-muted-foreground">Module title</Label>
                      <Input placeholder="e.g. Introduction to WordPress" value={moduleTitle} onChange={(e) => { setModuleTitle(e.target.value); setModuleError(null); }} required disabled={isPending} className="h-8 text-sm" autoFocus />
                    </div>
                    <Button type="submit" size="sm" className="h-8" disabled={isPending}><Check className="h-3.5 w-3.5 mr-1" />Save</Button>
                    <Button type="button" size="sm" variant="ghost" className="h-8 px-2" onClick={() => { setShowModuleForm(false); setModuleError(null); }} disabled={isPending}><X className="h-4 w-4" /></Button>
                  </form>
                  {moduleError && <p className="mt-2 text-xs text-destructive">{moduleError}</p>}
                </div>
              )}

              {selected.modules.length === 0 ? (
                <p className="px-6 py-5 text-sm text-muted-foreground">No modules added yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-8">#</th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Title</th>
                      <th className="px-4 py-2.5 w-28" />
                    </tr>
                  </thead>
                  <tbody>
                    {[...selected.modules].sort((a, b) => a.order - b.order).map((mod) => {
                      const isEditingThis = editingModuleId === mod.id;
                      const sortedMods = [...selected.modules].sort((a, b) => a.order - b.order);
                      const idx = sortedMods.findIndex((m) => m.id === mod.id);
                      return (
                        <tr key={mod.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-2.5 text-xs text-muted-foreground font-mono">{mod.order}</td>
                          {isEditingThis ? (
                            <>
                              <td className="px-4 py-2">
                                <Input value={editModuleTitle} onChange={(e) => setEditModuleTitle(e.target.value)} className="h-7 text-sm" disabled={isPending} autoFocus />
                              </td>
                              <td className="px-4 py-2 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground" onClick={() => setEditingModuleId(null)} disabled={isPending}><X className="h-3.5 w-3.5" /></Button>
                                  <Button size="sm" className="h-7 px-2" onClick={handleSaveModuleEdit} disabled={isPending}><Check className="h-3.5 w-3.5" /></Button>
                                </div>
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="px-4 py-2.5">{mod.title}</td>
                              <td className="px-4 py-2.5 text-right">
                                <div className="flex items-center justify-end gap-0.5">
                                  <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground hover:text-foreground" onClick={() => handleMoveModule(mod.id, "up")} disabled={isPending || idx === 0} title="Move up"><GripVertical className="h-3.5 w-3.5 rotate-90 scale-x-50" /></Button>
                                  <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground hover:text-foreground" onClick={() => handleMoveModule(mod.id, "down")} disabled={isPending || idx === sortedMods.length - 1} title="Move down"><GripVertical className="h-3.5 w-3.5 -rotate-90 scale-x-50" /></Button>
                                  <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground hover:text-foreground" onClick={() => startEditModule(mod)} disabled={isPending || editing}><Pencil className="h-3.5 w-3.5" /></Button>
                                  <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground hover:text-destructive" onClick={() => handleDeleteModule(mod.id)} disabled={isPending || editing}><Trash2 className="h-3.5 w-3.5" /></Button>
                                </div>
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* ── Signatories section ────────────────────────────────────── */}
            <div>
              <div className="flex items-center justify-between px-6 py-3 bg-muted/40 border-b">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Signatories</span>
                  <Badge variant="secondary" className="text-xs">{selected.signatories.length}</Badge>
                </div>
                <Button
                  size="sm"
                  variant={showSigForm ? "secondary" : "ghost"}
                  className="h-7 px-2.5 text-xs gap-1"
                  onClick={() => { setShowSigForm((v) => !v); setSigError(null); setSigTitle(""); }}
                  disabled={isPending || editing}
                >
                  <Plus className="h-3 w-3" />
                  Add signatory
                </Button>
              </div>

              {showSigForm && (
                <div className="px-6 py-4 border-b bg-muted/20">
                  <form onSubmit={handleAddSignatory} className="flex items-end gap-3">
                    <div className="flex-1 flex flex-col gap-1">
                      <Label className="text-xs text-muted-foreground">Title</Label>
                      <Input placeholder="e.g. Head of Department" value={sigTitle} onChange={(e) => { setSigTitle(e.target.value); setSigError(null); }} required disabled={isPending} className="h-8 text-sm" autoFocus />
                    </div>
                    <div className="w-44 flex flex-col gap-1">
                      <Label className="text-xs text-muted-foreground">Type</Label>
                      <Select value={sigType} onValueChange={(v) => setSigType(v as "COURSE" | "INSTITUTIONAL")} disabled={isPending}>
                        <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="COURSE">Course</SelectItem>
                          <SelectItem value="INSTITUTIONAL">Institutional</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="submit" size="sm" className="h-8" disabled={isPending}><Check className="h-3.5 w-3.5 mr-1" />Save</Button>
                    <Button type="button" size="sm" variant="ghost" className="h-8 px-2" onClick={() => { setShowSigForm(false); setSigError(null); }} disabled={isPending}><X className="h-4 w-4" /></Button>
                  </form>
                  {sigError && <p className="mt-2 text-xs text-destructive">{sigError}</p>}
                </div>
              )}

              {selected.signatories.length === 0 ? (
                <p className="px-6 py-6 text-sm text-muted-foreground">No signatories added yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="px-6 py-2.5 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Title</th>
                      <th className="px-6 py-2.5 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-40">Type</th>
                      <th className="px-6 py-2.5 w-24" />
                    </tr>
                  </thead>
                  <tbody>
                    {selected.signatories.map((sig) => {
                      const isEditingThis = editingSigId === sig.id;
                      return (
                        <tr key={sig.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                          {isEditingThis ? (
                            <>
                              <td className="px-6 py-2"><Input value={editSigTitle} onChange={(e) => setEditSigTitle(e.target.value)} className="h-7 text-sm" disabled={isPending} autoFocus /></td>
                              <td className="px-6 py-2">
                                <Select value={editSigType} onValueChange={(v) => setEditSigType(v as "COURSE" | "INSTITUTIONAL")} disabled={isPending}>
                                  <SelectTrigger className="h-7 text-xs w-36"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="COURSE">Course</SelectItem>
                                    <SelectItem value="INSTITUTIONAL">Institutional</SelectItem>
                                  </SelectContent>
                                </Select>
                              </td>
                              <td className="px-6 py-2 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground" onClick={() => setEditingSigId(null)} disabled={isPending}><X className="h-3.5 w-3.5" /></Button>
                                  <Button size="sm" className="h-7 px-2" onClick={handleSaveSignatoryEdit} disabled={isPending}><Check className="h-3.5 w-3.5" /></Button>
                                </div>
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="px-6 py-3">{sig.title}</td>
                              <td className="px-6 py-3"><TypeBadge type={sig.type} /></td>
                              <td className="px-6 py-3 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground hover:text-foreground" onClick={() => startEditSignatory(sig)} disabled={isPending || editing}><Pencil className="h-3.5 w-3.5" /></Button>
                                  <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground hover:text-destructive" onClick={() => handleDeleteSignatory(sig.id)} disabled={isPending || editing}><Trash2 className="h-3.5 w-3.5" /></Button>
                                </div>
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

          </div>
        )}
      </div>

    </div>
  );
}
