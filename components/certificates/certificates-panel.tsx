"use client";

import { useState, useTransition, useRef, useCallback } from "react";
import Link from "next/link";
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
  ArrowLeft,
  Award,
  CalendarDays,
  Check,
  Download,
  GraduationCap,
  Pencil,
  Plus,
  ScrollText,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";

// ─── Types ──────────────────────────────────────────────────────────────────

export type BatchDetail = {
  id: string;
  batch_code: string;
  start_date: string;
  end_date: string;
  course: {
    id: string;
    name: string;
    school_of_origin: string;
    instructor: string;
    signatories: { id: string; title: string; type: "COURSE" | "INSTITUTIONAL" }[];
  };
};

export type CertificateRow = {
  id: string;
  certificate_code: string;
  first_names: string;
  last_name: string;
  national_id: string | null;
  mark: number;
  decision: "PASS" | "FAIL" | null;
  createdAt: string;
};

type Props = {
  batch: BatchDetail;
  initialCertificates: CertificateRow[];
};

type AddMode = "entry" | "excel";

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function DecisionBadge({ decision }: { decision: "PASS" | "FAIL" | null }) {
  if (!decision) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <Badge
      variant="secondary"
      className={
        decision === "PASS"
          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
          : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
      }
    >
      {decision}
    </Badge>
  );
}

// ─── Bulk row type ───────────────────────────────────────────────────────────

type BulkRow = {
  key: number;
  first_names: string;
  last_name: string;
  national_id: string;
  mark: string;
  decision: "PASS" | "FAIL" | "";
};

function emptyBulkRow(key: number): BulkRow {
  return { key, first_names: "", last_name: "", national_id: "", mark: "", decision: "" };
}

// ─── Main component ──────────────────────────────────────────────────────────

export function CertificatesPanel({ batch, initialCertificates }: Props) {
  const [certificates, setCertificates] = useState<CertificateRow[]>(initialCertificates);
  const [isPending, startTransition] = useTransition();

  // ── Form options ────────────────────────────────────────────────────────
  const [requireNationalId, setRequireNationalId] = useState(false);
  const [requireDecision, setRequireDecision] = useState(false);

  // ── Add mode tab ────────────────────────────────────────────────────────
  const [addMode, setAddMode] = useState<AddMode>("entry");
  const [formError, setFormError] = useState<string | null>(null);

  // ── Bulk modal ───────────────────────────────────────────────────────────
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  // ── Single form ─────────────────────────────────────────────────────────
  const [sFirstNames, setSFirstNames] = useState("");
  const [sLastName, setSLastName] = useState("");
  const [sNationalId, setSNationalId] = useState("");
  const [sMark, setSMark] = useState("");
  const [sDecision, setSDecision] = useState<"PASS" | "FAIL" | "">("");

  // ── Bulk rows ───────────────────────────────────────────────────────────
  const [bulkRows, setBulkRows] = useState<BulkRow[]>([emptyBulkRow(0), emptyBulkRow(1), emptyBulkRow(2)]);
  const nextKey = useRef(3);

  // ── Excel import ────────────────────────────────────────────────────────
  const [excelRows, setExcelRows] = useState<BulkRow[]>([]);
  const [excelError, setExcelError] = useState<string | null>(null);
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Inline edit ─────────────────────────────────────────────────────────
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFirstNames, setEditFirstNames] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [editNationalId, setEditNationalId] = useState("");
  const [editMark, setEditMark] = useState("");
  const [editDecision, setEditDecision] = useState<"PASS" | "FAIL" | "">("");

  // ── Reset single form ────────────────────────────────────────────────────
  function resetSingle() {
    setSFirstNames(""); setSLastName(""); setSNationalId(""); setSMark(""); setSDecision("");
    setFormError(null);
  }

  // ── Submit single ────────────────────────────────────────────────────────
  function handleAddSingle(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_names: sFirstNames.trim(),
          last_name: sLastName.trim(),
          national_id: requireNationalId ? sNationalId.trim() : undefined,
          mark: Number(sMark),
          decision: requireDecision ? (sDecision || undefined) : undefined,
          batchId: batch.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.error ?? "Failed to add certificate"); return; }
      setCertificates((prev) => [...prev, data]);
      resetSingle();
    });
  }

  // ── Submit bulk ──────────────────────────────────────────────────────────
  function handleAddBulk() {
    setFormError(null);
    const rows = bulkRows.filter((r) => r.first_names.trim() || r.last_name.trim());
    if (rows.length === 0) { setFormError("Add at least one row"); return; }
    submitBulkRows(rows, () => {      setBulkRows([emptyBulkRow(nextKey.current), emptyBulkRow(nextKey.current + 1), emptyBulkRow(nextKey.current + 2)]);
      nextKey.current += 3;
      setBulkModalOpen(false);
    });
  }

  // ── Submit excel rows ────────────────────────────────────────────────────
  function handleAddExcel() {
    setFormError(null);
    if (excelRows.length === 0) { setFormError("No rows to import"); return; }
    submitBulkRows(excelRows, () => { setExcelRows([]); setExcelModalOpen(false); });
  }

  // ── Excel row helpers ─────────────────────────────────────────────────────
  function updateExcelRow(key: number, field: keyof BulkRow, value: string) {
    setExcelRows((prev) => prev.map((r) => r.key === key ? { ...r, [field]: value } : r));
  }
  function removeExcelRow(key: number) {
    setExcelRows((prev) => prev.filter((r) => r.key !== key));
  }
  function addExcelRow() {
    const maxKey = excelRows.reduce((m, r) => Math.max(m, r.key), 0);
    setExcelRows((prev) => [...prev, emptyBulkRow(maxKey + 1)]);
  }

  // ── Shared bulk submit ────────────────────────────────────────────────────
  function submitBulkRows(rows: BulkRow[], onSuccess: () => void) {
    startTransition(async () => {
      // Always filter empty rows before sending — guards both bulk table and excel import
      const filled = rows.filter((r) => r.first_names.trim() && r.last_name.trim() && r.mark.trim());
      if (filled.length === 0) { setFormError("Add at least one complete row (first name, last name and mark are required)"); return; }

      const payload = filled.map((r) => ({
        first_names: r.first_names.trim(),
        last_name: r.last_name.trim(),
        national_id: requireNationalId ? (r.national_id.trim() || undefined) : undefined,
        mark: Number(r.mark),
        decision: requireDecision ? (r.decision || undefined) : undefined,
      }));
      const res = await fetch("/api/certificates/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId: batch.id, rows: payload }),
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.error ?? "Failed to add certificates"); return; }
      setCertificates((prev) => [...prev, ...data]);
      onSuccess();
    });
  }

  // ── Excel parse ──────────────────────────────────────────────────────────
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setExcelError(null);
    setExcelRows([]);
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset the input so the same file can be re-selected after clearing
    e.target.value = "";

    try {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];

      // Use header:1 to get raw arrays so we control column mapping ourselves
      // and avoid issues with xlsx turning empty cells into "" or 0
      const rows = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1, blankrows: false }) as unknown[][];

      if (rows.length < 2) {
        setExcelError("No data rows found. Make sure the first row is the header.");
        return;
      }

      // Normalise a header string: lowercase, collapse spaces/underscores
      const norm = (s: unknown) => String(s ?? "").toLowerCase().replace(/[\s_]+/g, "_").trim();

      const headerRow = rows[0].map(norm);

      // Find column indices — support both snake_case and "First Names" style headers
      const col = (candidates: string[]) => {
        for (const c of candidates) {
          const idx = headerRow.indexOf(c);
          if (idx !== -1) return idx;
        }
        return -1;
      };

      const idxFirst    = col(["first_names", "first_name", "firstname", "firstnames"]);
      const idxLast     = col(["last_name", "lastname", "surname"]);
      const idxNatId    = col(["national_id", "nationalid", "nat_id", "natid", "id"]);
      const idxMark     = col(["mark", "marks", "score"]);
      const idxDecision = col(["decision", "result", "pass_fail"]);

      if (idxFirst === -1 || idxLast === -1) {
        setExcelError(`Could not find required columns. Expected "first_names" and "last_name" in the header row. Found: ${rows[0].join(", ")}`);
        return;
      }
      if (idxMark === -1) {
        setExcelError(`Could not find a "mark" column. Found: ${rows[0].join(", ")}`);
        return;
      }

      const cell = (row: unknown[], idx: number) => idx === -1 ? "" : String(row[idx] ?? "").trim();

      const parsed: BulkRow[] = [];
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const firstName = cell(row, idxFirst);
        const lastName  = cell(row, idxLast);
        const mark      = cell(row, idxMark);

        // Skip completely empty rows
        if (!firstName && !lastName && !mark) continue;

        const rawDecision = cell(row, idxDecision).toUpperCase();
        const decision = (rawDecision === "PASS" || rawDecision === "FAIL") ? rawDecision : "" as "PASS" | "FAIL" | "";

        parsed.push({
          key: i,
          first_names: firstName,
          last_name:   lastName,
          national_id: cell(row, idxNatId),
          mark,
          decision,
        });
      }

      if (parsed.length === 0) {
        setExcelError("No data rows found after the header. Fill in at least one row.");
        return;
      }

      setExcelRows(parsed);
      setExcelModalOpen(true);
    } catch {
      setExcelError("Failed to parse file. Make sure it is a valid .xlsx or .csv file.");
    }
  }

  // ── Inline edit start ────────────────────────────────────────────────────
  function startEdit(cert: CertificateRow) {
    setEditingId(cert.id);
    setEditFirstNames(cert.first_names);
    setEditLastName(cert.last_name);
    setEditNationalId(cert.national_id ?? "");
    setEditMark(String(cert.mark));
    setEditDecision(cert.decision ?? "");
  }

  // ── Inline edit save ─────────────────────────────────────────────────────
  function handleSaveEdit(cert: CertificateRow) {
    startTransition(async () => {
      const res = await fetch(`/api/certificates/${cert.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_names: editFirstNames.trim(),
          last_name: editLastName.trim(),
          national_id: editNationalId.trim() || null,
          mark: Number(editMark),
          decision: editDecision || null,
        }),
      });
      if (!res.ok) { alert("Failed to update certificate"); return; }
      setCertificates((prev) =>
        prev.map((c) =>
          c.id === cert.id
            ? { ...c, first_names: editFirstNames.trim(), last_name: editLastName.trim(), national_id: editNationalId.trim() || null, mark: Number(editMark), decision: (editDecision || null) as "PASS" | "FAIL" | null }
            : c
        )
      );
      setEditingId(null);
    });
  }

  // ── Delete ───────────────────────────────────────────────────────────────
  function handleDelete(cert: CertificateRow) {
    if (!confirm(`Delete certificate ${cert.certificate_code} for ${cert.first_names} ${cert.last_name}?`)) return;
    startTransition(async () => {
      const res = await fetch(`/api/certificates/${cert.id}`, { method: "DELETE" });
      if (!res.ok) { alert("Failed to delete certificate"); return; }
      setCertificates((prev) => prev.filter((c) => c.id !== cert.id));
    });
  }

  // ── Download single PDF ───────────────────────────────────────────────────
  function handlePrintOne(cert: CertificateRow) {
    startTransition(async () => {
      const res = await fetch(`/api/certificates/${cert.id}/generate`);
      if (!res.ok) { alert("Failed to generate PDF"); return; }
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `${cert.first_names}_${cert.last_name}_${cert.certificate_code.replace(/\//g, "-")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  function handlePrintTranscript(cert: CertificateRow) {
    startTransition(async () => {
      const res = await fetch(`/api/certificates/${cert.id}/transcript`);
      if (!res.ok) { alert("Failed to generate transcript"); return; }
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `${cert.first_names}_${cert.last_name}_${cert.certificate_code.replace(/\//g, "-")}_transcript.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  function handlePrintBulk() {
    startTransition(async () => {
      const res = await fetch("/api/certificates/bulk-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId: batch.id }),
      });
      if (!res.ok) { alert("Failed to generate bulk PDF zip"); return; }
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `${batch.batch_code.replace(/\//g, "-")}_certificates.zip`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // ── Download Excel template ───────────────────────────────────────────────
  async function handleDownloadTemplate(
    b: BatchDetail,
    withNationalId: boolean,
    withDecision: boolean,
  ) {
    const XLSX = await import("xlsx");

    // Build header row
    const headers = [
      "first_names",
      "last_name",
      ...(withNationalId ? ["national_id"] : []),
      "mark",
      ...(withDecision ? ["decision"] : []),
    ];

    // Info sheet rows
    const info = [
      ["Batch", b.batch_code],
      ["Course", b.course.name],
      ["School", b.course.school_of_origin],
      ["Instructor", b.course.instructor],
      [],
      ["Instructions"],
      ["- Fill in the 'Marks' sheet with one participant per row."],
      ["- first_names: participant's first name(s)"],
      ["- last_name: participant's last name"],
      ...(withNationalId ? [["- national_id: participant's national ID number"]] : []),
      ["- mark: numeric mark (0–100)"],
      ...(withDecision ? [["- decision: PASS or FAIL"]] : []),
      ["- Do not change or remove the column headers."],
      ["- Save as .xlsx before uploading."],
    ];

    // Marks sheet: header row + 20 empty rows
    const marksData = [headers, ...Array.from({ length: 20 }, () => headers.map(() => ""))];

    const wb = XLSX.utils.book_new();

    // Marks sheet
    const wsMarks = XLSX.utils.aoa_to_sheet(marksData);

    // Style header row (bold, background) — xlsx doesn't support rich styling without xlsx-style,
    // but we can set column widths for a cleaner look
    const colWidths = [
      { wch: 24 }, // first_names
      { wch: 20 }, // last_name
      ...(withNationalId ? [{ wch: 18 }] : []),
      { wch: 10 }, // mark
      ...(withDecision ? [{ wch: 12 }] : []),
    ];
    wsMarks["!cols"] = colWidths;

    // Freeze the header row
    wsMarks["!freeze"] = { xSplit: 0, ySplit: 1 };

    XLSX.utils.book_append_sheet(wb, wsMarks, "Marks");

    // Info sheet
    const wsInfo = XLSX.utils.aoa_to_sheet(info);
    wsInfo["!cols"] = [{ wch: 16 }, { wch: 50 }];
    XLSX.utils.book_append_sheet(wb, wsInfo, "Info");

    // Trigger download
    const filename = `${b.batch_code.replace(/\//g, "-")}_marks_template.xlsx`;
    XLSX.writeFile(wb, filename);
  }

  // ── Bulk row helpers ─────────────────────────────────────────────────────
  function updateBulkRow(key: number, field: keyof BulkRow, value: string) {
    setBulkRows((prev) => prev.map((r) => r.key === key ? { ...r, [field]: value } : r));
  }
  function addBulkRow() {
    setBulkRows((prev) => [...prev, emptyBulkRow(nextKey.current++)]);
  }
  function removeBulkRow(key: number) {
    setBulkRows((prev) => prev.filter((r) => r.key !== key));
  }

  return (
    <div className="flex gap-6 items-start">

      {/* ── Left: batch info + certificates table ─────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col gap-5">

        {/* Back link */}
        <Link href="/certificates" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit">
          <ArrowLeft className="h-3.5 w-3.5" />
          All batches
        </Link>

        {/* Batch summary card */}
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="secondary" className="font-mono text-xs tracking-wide">{batch.batch_code}</Badge>
              </div>
              <h1 className="text-lg font-semibold">{batch.course.name}</h1>
              <p className="text-sm text-muted-foreground">{batch.course.school_of_origin}</p>
            </div>
            <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><User className="h-3.5 w-3.5" />{batch.course.instructor}</span>
              <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{formatDate(batch.start_date)} — {formatDate(batch.end_date)}</span>
              <span className="flex items-center gap-1.5"><Award className="h-3.5 w-3.5" />{certificates.length} certificate{certificates.length !== 1 ? "s" : ""}</span>
            </div>
          </div>
        </div>

        {/* Certificates table */}
        <div className="rounded-xl border bg-card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b bg-muted/30">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Certificates</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1.5"
              onClick={handlePrintBulk}
              disabled={certificates.length === 0 || isPending}
              title="Download all certificates as ZIP"
            >
              <Download className="h-3.5 w-3.5" />
              Download all
            </Button>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">#</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Code</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
                {requireNationalId && <th className="px-4 py-3 text-left font-medium text-muted-foreground">Nat. ID</th>}
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Mark</th>
                {requireDecision && <th className="px-4 py-3 text-left font-medium text-muted-foreground">Decision</th>}
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {certificates.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                    No certificates yet. Add one using the form on the right.
                  </td>
                </tr>
              )}
              {certificates.map((cert, index) => {
                const isEditing = editingId === cert.id;
                return (
                  <tr key={cert.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 text-xs text-muted-foreground font-mono">{index + 1}</td>
                    <td className="px-4 py-3 font-mono text-xs">{cert.certificate_code}</td>
                    {isEditing ? (
                      <>
                        <td className="px-4 py-2">
                          <div className="flex gap-1">
                            <Input value={editFirstNames} onChange={(e) => setEditFirstNames(e.target.value)} className="h-7 text-xs w-28" placeholder="First names" />
                            <Input value={editLastName} onChange={(e) => setEditLastName(e.target.value)} className="h-7 text-xs w-24" placeholder="Last name" />
                          </div>
                        </td>
                        {requireNationalId && (
                          <td className="px-4 py-2">
                            <Input value={editNationalId} onChange={(e) => setEditNationalId(e.target.value)} className="h-7 text-xs w-28" />
                          </td>
                        )}
                        <td className="px-4 py-2">
                          <Input type="number" value={editMark} onChange={(e) => setEditMark(e.target.value)} className="h-7 text-xs w-16" />
                        </td>
                        {requireDecision && (
                          <td className="px-4 py-2">
                            <Select value={editDecision} onValueChange={(v) => setEditDecision(v as "PASS" | "FAIL" | "")}>
                              <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="">—</SelectItem>
                                <SelectItem value="PASS">PASS</SelectItem>
                                <SelectItem value="FAIL">FAIL</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                        )}
                        <td className="px-4 py-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground" onClick={() => setEditingId(null)} disabled={isPending}><X className="h-3.5 w-3.5" /></Button>
                            <Button size="sm" className="h-7 px-2" onClick={() => handleSaveEdit(cert)} disabled={isPending}><Check className="h-3.5 w-3.5" /></Button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3">{cert.first_names} {cert.last_name}</td>
                        {requireNationalId && <td className="px-4 py-3 text-muted-foreground">{cert.national_id ?? "—"}</td>}
                        <td className="px-4 py-3">{cert.mark}</td>
                        {requireDecision && <td className="px-4 py-3"><DecisionBadge decision={cert.decision} /></td>}
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground hover:text-foreground" onClick={() => startEdit(cert)} disabled={isPending}><Pencil className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground hover:text-foreground" onClick={() => handlePrintOne(cert)} disabled={isPending} title="Download certificate PDF"><Download className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground hover:text-foreground" onClick={() => handlePrintTranscript(cert)} disabled={isPending} title="Download transcript PDF"><ScrollText className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(cert)} disabled={isPending}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Right: add certificate panel ──────────────────────────────────── */}
      <div className="w-80 shrink-0 flex flex-col gap-3">

        {/* Options toggles */}
        <div className="rounded-xl border bg-card p-4 flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Options</p>
          <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
            <input type="checkbox" checked={requireNationalId} onChange={(e) => setRequireNationalId(e.target.checked)} className="rounded" />
            Require National ID
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
            <input type="checkbox" checked={requireDecision} onChange={(e) => setRequireDecision(e.target.checked)} className="rounded" />
            Require Pass / Fail decision
          </label>
          <p className="text-xs text-muted-foreground mt-1">Certificate codes use <span className="font-mono">HITLCyy.MM###</span></p>
        </div>

        {/* Mode tabs */}
        <div className="rounded-xl border bg-card overflow-hidden">
          <div className="flex border-b">
            {(["entry", "excel"] as AddMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => { setAddMode(mode); setFormError(null); }}
                className={`flex-1 py-2 text-xs font-medium transition-colors ${addMode === mode ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {mode === "entry" ? "Direct Entry" : "Excel"}
              </button>
            ))}
          </div>

          <div className="p-4">
            {/* ── Direct Entry ───────────────────────────────────────────── */}
            {addMode === "entry" && (
              <div className="flex flex-col gap-2">
                <form onSubmit={handleAddSingle} className="flex flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs">First names</Label>
                    <Input value={sFirstNames} onChange={(e) => setSFirstNames(e.target.value)} required disabled={isPending} className="h-8 text-sm" placeholder="e.g. John Michael" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs">Last name</Label>
                    <Input value={sLastName} onChange={(e) => setSLastName(e.target.value)} required disabled={isPending} className="h-8 text-sm" placeholder="e.g. Doe" />
                  </div>
                  {requireNationalId && (
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">National ID</Label>
                      <Input value={sNationalId} onChange={(e) => setSNationalId(e.target.value)} required disabled={isPending} className="h-8 text-sm" />
                    </div>
                  )}
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs">Mark</Label>
                    <Input type="number" min={0} max={100} value={sMark} onChange={(e) => setSMark(e.target.value)} required disabled={isPending} className="h-8 text-sm" placeholder="0–100" />
                  </div>
                  {requireDecision && (
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Decision</Label>
                      <Select value={sDecision} onValueChange={(v) => setSDecision(v as "PASS" | "FAIL")} disabled={isPending}>
                        <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select…" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PASS">PASS</SelectItem>
                          <SelectItem value="FAIL">FAIL</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  {formError && <p className="text-xs text-destructive">{formError}</p>}
                  <Button type="submit" size="sm" className="w-full mt-1" disabled={isPending}>
                    {isPending ? "Saving…" : "Add Certificate"}
                  </Button>
                </form>

                <div className="relative my-1">
                  <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                  <div className="relative flex justify-center"><span className="bg-card px-2 text-xs text-muted-foreground">or</span></div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => { setBulkModalOpen(true); setFormError(null); }}
                  disabled={isPending}
                >
                  <Users className="h-3.5 w-3.5 mr-1.5" />
                  Bulk Add Certificates
                </Button>
              </div>
            )}

            {/* ── Excel import ───────────────────────────────────────────── */}
            {addMode === "excel" && (
              <div className="flex flex-col gap-3">
                {/* Download template */}
                <div className="rounded-lg border bg-muted/20 p-3 flex flex-col gap-2">
                  <p className="text-xs font-medium">Template</p>
                  <p className="text-xs text-muted-foreground">
                    Download a pre-formatted spreadsheet to share with instructors.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => handleDownloadTemplate(batch, requireNationalId, requireDecision)}
                  >
                    <Download className="h-3.5 w-3.5 mr-1.5" />
                    Download template
                  </Button>
                </div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                  <div className="relative flex justify-center"><span className="bg-card px-2 text-xs text-muted-foreground">import completed file</span></div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Required columns: <span className="font-mono">first_names</span>, <span className="font-mono">last_name</span>, <span className="font-mono">mark</span>.
                  {requireNationalId && <> <span className="font-mono">national_id</span>.</>}
                  {requireDecision && <> <span className="font-mono">decision</span> (PASS/FAIL).</>}
                </p>

                <input ref={fileInputRef} type="file" accept=".xlsx,.csv" className="hidden" onChange={handleFileChange} />
                <Button variant="outline" size="sm" className="w-full" onClick={() => fileInputRef.current?.click()} disabled={isPending}>
                  <Upload className="h-3.5 w-3.5 mr-1.5" />
                  Choose file
                </Button>

                {excelError && <p className="text-xs text-destructive">{excelError}</p>}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Bulk Add Modal ────────────────────────────────────────────────── */}
      {bulkModalOpen && (
        <BulkModal
          bulkRows={bulkRows}
          requireNationalId={requireNationalId}
          requireDecision={requireDecision}
          isPending={isPending}
          formError={formError}
          onUpdateRow={updateBulkRow}
          onAddRow={addBulkRow}
          onRemoveRow={removeBulkRow}
          onSubmit={handleAddBulk}
          onClose={() => setBulkModalOpen(false)}
        />
      )}

      {/* ── Excel Preview Modal ───────────────────────────────────────────── */}
      {excelModalOpen && (
        <ExcelModal
          rows={excelRows}
          requireNationalId={requireNationalId}
          requireDecision={requireDecision}
          isPending={isPending}
          formError={formError}
          onUpdateRow={updateExcelRow}
          onAddRow={addExcelRow}
          onRemoveRow={removeExcelRow}
          onSubmit={handleAddExcel}
          onClose={() => { setExcelModalOpen(false); setExcelRows([]); setFormError(null); }}
        />
      )}
    </div>
  );
}

// ─── BulkModal ───────────────────────────────────────────────────────────────

type BulkModalProps = {
  bulkRows: BulkRow[];
  requireNationalId: boolean;
  requireDecision: boolean;
  isPending: boolean;
  formError: string | null;
  onUpdateRow: (key: number, field: keyof BulkRow, value: string) => void;
  onAddRow: () => void;
  onRemoveRow: (key: number) => void;
  onSubmit: () => void;
  onClose: () => void;
};

function BulkModal({
  bulkRows,
  requireNationalId,
  requireDecision,
  isPending,
  formError,
  onUpdateRow,
  onAddRow,
  onRemoveRow,
  onSubmit,
  onClose,
}: BulkModalProps) {
  // Refs grid: cellRefs[rowIndex][colIndex]
  const cellRefs = useRef<(HTMLInputElement | null)[][]>([]);

  // Build ordered column ids (excluding the delete button col)
  const cols = ["first_names", "last_name", ...(requireNationalId ? ["national_id"] : []), "mark", ...(requireDecision ? ["decision"] : [])] as (keyof BulkRow)[];

  const focusCell = useCallback((rowIdx: number, colIdx: number) => {
    cellRefs.current[rowIdx]?.[colIdx]?.focus();
  }, []);

  function handleKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number,
  ) {
    const isLastCol = colIdx === cols.length - 1;
    const isLastRow = rowIdx === bulkRows.length - 1;

    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      if (!isLastCol) {
        focusCell(rowIdx, colIdx + 1);
      } else if (!isLastRow) {
        focusCell(rowIdx + 1, 0);
      } else {
        // Last cell of last row → add new row, then focus first cell of new row
        onAddRow();
        // Focus happens after state update in next tick
        setTimeout(() => focusCell(rowIdx + 1, 0), 0);
      }
    } else if (e.key === "Tab" && e.shiftKey) {
      e.preventDefault();
      if (colIdx > 0) {
        focusCell(rowIdx, colIdx - 1);
      } else if (rowIdx > 0) {
        focusCell(rowIdx - 1, cols.length - 1);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (isLastRow) {
        onAddRow();
        setTimeout(() => focusCell(rowIdx + 1, 0), 0);
      } else {
        focusCell(rowIdx + 1, colIdx);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isLastRow) focusCell(rowIdx + 1, colIdx);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (rowIdx > 0) focusCell(rowIdx - 1, colIdx);
    }
  }

  const filledCount = bulkRows.filter((r) => r.first_names.trim() || r.last_name.trim()).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Dialog — wide enough for the table */}
      <div className="relative z-10 bg-card rounded-xl border shadow-xl flex flex-col max-h-[90vh] w-full max-w-3xl mx-4">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b shrink-0">
          <div>
            <h2 className="text-sm font-semibold">Bulk Add Certificates</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Tab or Enter to advance cells · ↑ ↓ to navigate rows · empty rows are ignored
            </p>
          </div>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground shrink-0" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Spreadsheet table */}
        <div className="overflow-auto flex-1">
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="bg-muted/80 backdrop-blur-sm">
                {/* Row number gutter */}
                <th className="w-8 border-r border-b bg-muted/80 px-2 py-2 text-center text-xs font-medium text-muted-foreground select-none" />
                <th className="border-r border-b bg-muted/80 px-3 py-2 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                  First names <span className="text-destructive">*</span>
                </th>
                <th className="border-r border-b bg-muted/80 px-3 py-2 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Last name <span className="text-destructive">*</span>
                </th>
                {requireNationalId && (
                  <th className="border-r border-b bg-muted/80 px-3 py-2 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                    National ID
                  </th>
                )}
                <th className="border-r border-b bg-muted/80 px-3 py-2 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Mark <span className="text-destructive">*</span>
                </th>
                {requireDecision && (
                  <th className="border-r border-b bg-muted/80 px-3 py-2 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                    Decision
                  </th>
                )}
                {/* Delete col */}
                <th className="w-8 border-b bg-muted/80" />
              </tr>
            </thead>
            <tbody>
              {bulkRows.map((row, rowIdx) => {
                // Ensure the refs array row exists
                if (!cellRefs.current[rowIdx]) cellRefs.current[rowIdx] = [];
                const rowFilled = row.first_names.trim() || row.last_name.trim();
                return (
                  <tr
                    key={row.key}
                    className={`group ${rowFilled ? "bg-card" : "bg-transparent"} hover:bg-muted/20`}
                  >
                    {/* Row number */}
                    <td className="border-r border-b px-2 py-0 text-center text-xs text-muted-foreground select-none w-8 bg-muted/30">
                      {rowIdx + 1}
                    </td>

                    {/* First names */}
                    <td className="border-r border-b p-0">
                      <input
                        ref={(el) => { cellRefs.current[rowIdx][cols.indexOf("first_names")] = el; }}
                        type="text"
                        value={row.first_names}
                        onChange={(e) => onUpdateRow(row.key, "first_names", e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, cols.indexOf("first_names"))}
                        disabled={isPending}
                        placeholder="First names"
                        className="w-full h-9 px-3 text-sm bg-transparent border-0 outline-none focus:bg-primary/5 transition-colors placeholder:text-muted-foreground/40 disabled:opacity-50"
                      />
                    </td>

                    {/* Last name */}
                    <td className="border-r border-b p-0">
                      <input
                        ref={(el) => { cellRefs.current[rowIdx][cols.indexOf("last_name")] = el; }}
                        type="text"
                        value={row.last_name}
                        onChange={(e) => onUpdateRow(row.key, "last_name", e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, cols.indexOf("last_name"))}
                        disabled={isPending}
                        placeholder="Last name"
                        className="w-full h-9 px-3 text-sm bg-transparent border-0 outline-none focus:bg-primary/5 transition-colors placeholder:text-muted-foreground/40 disabled:opacity-50"
                      />
                    </td>

                    {/* National ID (conditional) */}
                    {requireNationalId && (
                      <td className="border-r border-b p-0">
                        <input
                          ref={(el) => { cellRefs.current[rowIdx][cols.indexOf("national_id")] = el; }}
                          type="text"
                          value={row.national_id}
                          onChange={(e) => onUpdateRow(row.key, "national_id", e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, rowIdx, cols.indexOf("national_id"))}
                          disabled={isPending}
                          placeholder="National ID"
                          className="w-full h-9 px-3 text-sm bg-transparent border-0 outline-none focus:bg-primary/5 transition-colors placeholder:text-muted-foreground/40 disabled:opacity-50"
                        />
                      </td>
                    )}

                    {/* Mark */}
                    <td className="border-r border-b p-0">
                      <input
                        ref={(el) => { cellRefs.current[rowIdx][cols.indexOf("mark")] = el; }}
                        type="number"
                        min={0}
                        max={100}
                        value={row.mark}
                        onChange={(e) => onUpdateRow(row.key, "mark", e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, cols.indexOf("mark"))}
                        disabled={isPending}
                        placeholder="0–100"
                        className="w-full h-9 px-3 text-sm bg-transparent border-0 outline-none focus:bg-primary/5 transition-colors placeholder:text-muted-foreground/40 disabled:opacity-50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </td>

                    {/* Decision (conditional) */}
                    {requireDecision && (
                      <td className="border-r border-b p-0">
                        <select
                          ref={(el) => { cellRefs.current[rowIdx][cols.indexOf("decision")] = el as unknown as HTMLInputElement; }}
                          value={row.decision}
                          onChange={(e) => onUpdateRow(row.key, "decision", e.target.value)}
                          disabled={isPending}
                          className="w-full h-9 px-3 text-sm bg-transparent border-0 outline-none focus:bg-primary/5 transition-colors text-foreground disabled:opacity-50 cursor-pointer"
                        >
                          <option value="">—</option>
                          <option value="PASS">PASS</option>
                          <option value="FAIL">FAIL</option>
                        </select>
                      </td>
                    )}

                    {/* Delete button */}
                    <td className="border-b p-0 w-8">
                      {bulkRows.length > 1 && (
                        <button
                          onClick={() => onRemoveRow(row.key)}
                          disabled={isPending}
                          className="w-full h-9 flex items-center justify-center text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive transition-all disabled:pointer-events-none"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}

              {/* Add row — click anywhere on this row */}
              <tr
                className="cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => { onAddRow(); setTimeout(() => focusCell(bulkRows.length, 0), 0); }}
              >
                <td className="border-r px-2 py-2 text-center bg-muted/30 text-xs text-muted-foreground select-none">
                  {bulkRows.length + 1}
                </td>
                <td colSpan={cols.length + 1} className="px-3 py-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Plus className="h-3 w-3" /> Add row</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-t shrink-0">
          <div className="flex items-center gap-2">
            {formError && <p className="text-xs text-destructive">{formError}</p>}
            {!formError && (
              <p className="text-xs text-muted-foreground">
                {filledCount} row{filledCount !== 1 ? "s" : ""} to add
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <Button size="sm" onClick={onSubmit} disabled={isPending || filledCount === 0}>
              {isPending ? "Saving…" : `Add ${filledCount} Certificate${filledCount !== 1 ? "s" : ""}`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── ExcelModal ───────────────────────────────────────────────────────────────

type ExcelModalProps = {
  rows: BulkRow[];
  requireNationalId: boolean;
  requireDecision: boolean;
  isPending: boolean;
  formError: string | null;
  onUpdateRow: (key: number, field: keyof BulkRow, value: string) => void;
  onAddRow: () => void;
  onRemoveRow: (key: number) => void;
  onSubmit: () => void;
  onClose: () => void;
};

function ExcelModal({
  rows,
  requireNationalId,
  requireDecision,
  isPending,
  formError,
  onUpdateRow,
  onAddRow,
  onRemoveRow,
  onSubmit,
  onClose,
}: ExcelModalProps) {
  const cellRefs = useRef<(HTMLInputElement | null)[][]>([]);

  const cols = [
    "first_names",
    "last_name",
    ...(requireNationalId ? ["national_id"] : []),
    "mark",
    ...(requireDecision ? ["decision"] : []),
  ] as (keyof BulkRow)[];

  const focusCell = useCallback((rowIdx: number, colIdx: number) => {
    cellRefs.current[rowIdx]?.[colIdx]?.focus();
  }, []);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>, rowIdx: number, colIdx: number) {
    const isLastCol = colIdx === cols.length - 1;
    const isLastRow = rowIdx === rows.length - 1;
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      if (!isLastCol) focusCell(rowIdx, colIdx + 1);
      else if (!isLastRow) focusCell(rowIdx + 1, 0);
      else { onAddRow(); setTimeout(() => focusCell(rowIdx + 1, 0), 0); }
    } else if (e.key === "Tab" && e.shiftKey) {
      e.preventDefault();
      if (colIdx > 0) focusCell(rowIdx, colIdx - 1);
      else if (rowIdx > 0) focusCell(rowIdx - 1, cols.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (isLastRow) { onAddRow(); setTimeout(() => focusCell(rowIdx + 1, 0), 0); }
      else focusCell(rowIdx + 1, colIdx);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isLastRow) focusCell(rowIdx + 1, colIdx);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (rowIdx > 0) focusCell(rowIdx - 1, colIdx);
    }
  }

  const completeRows = rows.filter((r) => r.first_names.trim() && r.last_name.trim() && r.mark.trim());
  const incompleteCount = rows.length - completeRows.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className="relative z-10 bg-card rounded-xl border shadow-xl flex flex-col max-h-[90vh] w-full max-w-3xl mx-4">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b shrink-0">
          <div>
            <h2 className="text-sm font-semibold">Review & edit imported data</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {rows.length} rows imported · edit before saving · incomplete rows (amber) will be skipped
            </p>
          </div>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground shrink-0" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Spreadsheet table */}
        <div className="overflow-auto flex-1">
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="bg-muted/80 backdrop-blur-sm">
                <th className="w-8 border-r border-b bg-muted/80 px-2 py-2 text-center text-xs font-medium text-muted-foreground select-none" />
                <th className="border-r border-b bg-muted/80 px-3 py-2 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                  First names <span className="text-destructive">*</span>
                </th>
                <th className="border-r border-b bg-muted/80 px-3 py-2 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Last name <span className="text-destructive">*</span>
                </th>
                {requireNationalId && (
                  <th className="border-r border-b bg-muted/80 px-3 py-2 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                    National ID
                  </th>
                )}
                <th className="border-r border-b bg-muted/80 px-3 py-2 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Mark <span className="text-destructive">*</span>
                </th>
                {requireDecision && (
                  <th className="border-r border-b bg-muted/80 px-3 py-2 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                    Decision
                  </th>
                )}
                <th className="w-8 border-b bg-muted/80" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIdx) => {
                if (!cellRefs.current[rowIdx]) cellRefs.current[rowIdx] = [];
                const complete = row.first_names.trim() && row.last_name.trim() && row.mark.trim();
                const rowCls = complete ? "bg-card" : "bg-amber-50/60 dark:bg-amber-950/20";
                return (
                  <tr key={row.key} className={`group ${rowCls} hover:brightness-95`}>
                    {/* Row number */}
                    <td className={`border-r border-b px-2 py-0 text-center text-xs select-none w-8 ${complete ? "text-muted-foreground bg-muted/30" : "text-amber-600 dark:text-amber-400 bg-amber-100/60 dark:bg-amber-900/20"}`}>
                      {rowIdx + 1}
                    </td>

                    {/* First names */}
                    <td className="border-r border-b p-0">
                      <input
                        ref={(el) => { cellRefs.current[rowIdx][cols.indexOf("first_names")] = el; }}
                        type="text"
                        value={row.first_names}
                        onChange={(e) => onUpdateRow(row.key, "first_names", e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, cols.indexOf("first_names"))}
                        disabled={isPending}
                        placeholder="First names"
                        className={`w-full h-9 px-3 text-sm border-0 outline-none focus:bg-primary/5 transition-colors placeholder:text-muted-foreground/40 disabled:opacity-50 bg-transparent ${!row.first_names.trim() ? "text-amber-700 dark:text-amber-400" : ""}`}
                      />
                    </td>

                    {/* Last name */}
                    <td className="border-r border-b p-0">
                      <input
                        ref={(el) => { cellRefs.current[rowIdx][cols.indexOf("last_name")] = el; }}
                        type="text"
                        value={row.last_name}
                        onChange={(e) => onUpdateRow(row.key, "last_name", e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, cols.indexOf("last_name"))}
                        disabled={isPending}
                        placeholder="Last name"
                        className={`w-full h-9 px-3 text-sm border-0 outline-none focus:bg-primary/5 transition-colors placeholder:text-muted-foreground/40 disabled:opacity-50 bg-transparent ${!row.last_name.trim() ? "text-amber-700 dark:text-amber-400" : ""}`}
                      />
                    </td>

                    {/* National ID */}
                    {requireNationalId && (
                      <td className="border-r border-b p-0">
                        <input
                          ref={(el) => { cellRefs.current[rowIdx][cols.indexOf("national_id")] = el; }}
                          type="text"
                          value={row.national_id}
                          onChange={(e) => onUpdateRow(row.key, "national_id", e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, rowIdx, cols.indexOf("national_id"))}
                          disabled={isPending}
                          placeholder="National ID"
                          className="w-full h-9 px-3 text-sm bg-transparent border-0 outline-none focus:bg-primary/5 transition-colors placeholder:text-muted-foreground/40 disabled:opacity-50"
                        />
                      </td>
                    )}

                    {/* Mark */}
                    <td className="border-r border-b p-0">
                      <input
                        ref={(el) => { cellRefs.current[rowIdx][cols.indexOf("mark")] = el; }}
                        type="number"
                        min={0}
                        max={100}
                        value={row.mark}
                        onChange={(e) => onUpdateRow(row.key, "mark", e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, cols.indexOf("mark"))}
                        disabled={isPending}
                        placeholder="0–100"
                        className={`w-full h-9 px-3 text-sm border-0 outline-none focus:bg-primary/5 transition-colors placeholder:text-muted-foreground/40 disabled:opacity-50 bg-transparent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${!row.mark.trim() ? "text-amber-700 dark:text-amber-400" : ""}`}
                      />
                    </td>

                    {/* Decision */}
                    {requireDecision && (
                      <td className="border-r border-b p-0">
                        <select
                          ref={(el) => { cellRefs.current[rowIdx][cols.indexOf("decision")] = el as unknown as HTMLInputElement; }}
                          value={row.decision}
                          onChange={(e) => onUpdateRow(row.key, "decision", e.target.value)}
                          disabled={isPending}
                          className="w-full h-9 px-3 text-sm bg-transparent border-0 outline-none focus:bg-primary/5 transition-colors text-foreground disabled:opacity-50 cursor-pointer"
                        >
                          <option value="">—</option>
                          <option value="PASS">PASS</option>
                          <option value="FAIL">FAIL</option>
                        </select>
                      </td>
                    )}

                    {/* Delete */}
                    <td className="border-b p-0 w-8">
                      <button
                        onClick={() => onRemoveRow(row.key)}
                        disabled={isPending}
                        className="w-full h-9 flex items-center justify-center text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive transition-all disabled:pointer-events-none"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {/* Add row */}
              <tr
                className="cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => { onAddRow(); setTimeout(() => focusCell(rows.length, 0), 0); }}
              >
                <td className="border-r px-2 py-2 text-center bg-muted/30 text-xs text-muted-foreground select-none">
                  {rows.length + 1}
                </td>
                <td colSpan={cols.length + 1} className="px-3 py-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Plus className="h-3 w-3" /> Add row</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-t shrink-0">
          <div className="flex items-center gap-2">
            {formError && <p className="text-xs text-destructive">{formError}</p>}
            {!formError && incompleteCount > 0 && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                {incompleteCount} incomplete row{incompleteCount !== 1 ? "s" : ""} will be skipped
              </p>
            )}
            {!formError && incompleteCount === 0 && (
              <p className="text-xs text-muted-foreground">
                {completeRows.length} row{completeRows.length !== 1 ? "s" : ""} ready to import
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <Button size="sm" onClick={onSubmit} disabled={isPending || completeRows.length === 0}>
              {isPending ? "Importing…" : `Import ${completeRows.length} Certificate${completeRows.length !== 1 ? "s" : ""}`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
