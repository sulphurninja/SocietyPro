"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PageHeader } from "@/components/dashboard/page-header";
import { DataToolbar } from "@/components/dashboard/data-toolbar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  UserCog,
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

const STAFF_ROLES = [
  "security",
  "cleaner",
  "gardener",
  "plumber",
  "electrician",
  "other",
] as const;

type StaffRole = (typeof STAFF_ROLES)[number];

type PopulatedSociety = { _id: string; name: string };

interface StaffRow {
  _id: string;
  name: string;
  phone: string;
  role: StaffRole;
  salary: number;
  joiningDate: string;
  isActive: boolean;
  societyId?: string | PopulatedSociety;
}

interface SocietyOption {
  _id: string;
  name: string;
}

interface StaffPageProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
}

const INR_FORMAT = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const ROLE_BADGE_CLASS: Record<StaffRole, string> = {
  security:
    "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300 font-medium",
  cleaner:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium",
  gardener:
    "border-green-500/25 bg-green-500/10 text-green-700 dark:text-green-300 font-medium",
  plumber:
    "border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-200 font-medium",
  electrician:
    "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300 font-medium",
  other:
    "border-slate-500/25 bg-slate-500/10 text-slate-700 dark:text-slate-300 font-medium",
};

function formatDisplayDate(iso: string, lang: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(lang === "mr" ? "mr-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

function roleLabel(dict: Record<string, Record<string, string>>, role: StaffRole) {
  const s = dict.staff;
  const map: Record<StaffRole, string> = {
    security: s.security,
    cleaner: s.cleaner,
    gardener: s.gardener,
    plumber: s.plumber,
    electrician: s.electrician,
    other: s.other,
  };
  return map[role] ?? role;
}

function toDateInputValue(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

type FormState = {
  name: string;
  phone: string;
  role: StaffRole;
  salary: string;
  joiningDate: string;
  societyId: string;
};

const emptyForm = (): FormState => ({
  name: "",
  phone: "",
  role: "security",
  salary: "",
  joiningDate: new Date().toISOString().slice(0, 10),
  societyId: "",
});

const inputClass =
  "h-10 bg-muted/30 border-border/60 shadow-none focus-visible:bg-background transition-colors";
const selectTriggerClass = "h-10 w-full bg-muted/30 border-border/60 shadow-none";

function TableSkeletonRows() {
  const widths = ["w-[70%]", "w-[55%]", "w-[60%]", "w-[45%]", "w-[50%]", "w-[40%]", "w-8"];
  return (
    <>
      {Array.from({ length: 5 }, (_, row) => (
        <TableRow key={row} className="hover:bg-transparent">
          {widths.map((w, i) => (
            <TableCell key={i} className="py-3">
              <div
                className={`h-4 rounded-md bg-muted/60 animate-pulse ${w} ${i === 6 ? "ml-auto" : ""}`}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function StaffPage({ dict, lang, role }: StaffPageProps) {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [societies, setSocieties] = useState<SocietyOption[]>([]);
  const societiesFetchedRef = useRef(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [societyFilter, setSocietyFilter] = useState<string>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<StaffRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((row) => {
      if (roleFilter !== "all" && row.role !== roleFilter) return false;
      if (societyFilter !== "all") {
        const sid =
          typeof row.societyId === "object" && row.societyId
            ? row.societyId._id
            : row.societyId;
        if (String(sid) !== societyFilter) return false;
      }
      if (!q) return true;
      const name = row.name.toLowerCase();
      const phone = row.phone.replace(/\s/g, "").toLowerCase();
      const qDigits = q.replace(/\D/g, "");
      const phoneDigits = row.phone.replace(/\D/g, "");
      return (
        name.includes(q) ||
        phone.includes(q.replace(/\s/g, "")) ||
        (qDigits.length > 0 && phoneDigits.includes(qDigits))
      );
    });
  }, [staff, search, roleFilter, societyFilter]);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/staff");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "fetch");
      setStaff(data.staff ?? []);
    } catch {
      toast.error(dict.auth.registerError);
      setStaff([]);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.registerError]);

  const loadSocieties = useCallback(async () => {
    if (societiesFetchedRef.current) return;
    societiesFetchedRef.current = true;
    try {
      const res = await fetch("/api/societies");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "fetch");
      const list = (data.societies ?? []).map((x: { _id: string; name: string }) => ({
        _id: String(x._id),
        name: x.name,
      }));
      setSocieties(list);
    } catch {
      setSocieties([]);
    }
  }, []);

  useEffect(() => {
    void loadStaff();
    void loadSocieties();
  }, [loadStaff, loadSocieties]);

  const openAdd = () => {
    setFormMode("add");
    setEditingId(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  useEffect(() => {
    if (!formOpen || formMode !== "add") return;
    if (societies.length === 1 && !form.societyId) {
      setForm((f) => ({ ...f, societyId: societies[0]._id }));
    }
  }, [formOpen, formMode, societies, form.societyId]);

  const openEdit = (row: StaffRow) => {
    setFormMode("edit");
    setEditingId(row._id);
    const sid =
      typeof row.societyId === "object" && row.societyId
        ? String(row.societyId._id)
        : row.societyId
          ? String(row.societyId)
          : "";
    setForm({
      name: row.name,
      phone: row.phone,
      role: row.role,
      salary: String(row.salary),
      joiningDate: toDateInputValue(row.joiningDate),
      societyId: sid,
    });
    setFormOpen(true);
  };

  const parseSalary = () => {
    const n = Number(String(form.salary).replace(/,/g, ""));
    return Number.isFinite(n) ? n : NaN;
  };

  const submitForm = async () => {
    const name = form.name.trim();
    const phone = form.phone.trim();
    const salary = parseSalary();
    if (!name || !phone) {
      toast.error(dict.staff.fillFields);
      return;
    }
    if (!Number.isFinite(salary) || salary < 0) {
      toast.error(dict.staff.fillFields);
      return;
    }
    if (!form.joiningDate) {
      toast.error(dict.staff.fillFields);
      return;
    }

    let societyId = form.societyId;
    if (formMode === "add" && societies.length > 1 && !societyId) {
      toast.error(dict.staff.pickSociety);
      return;
    }
    if (formMode === "add" && societies.length === 0) {
      toast.error(dict.societies.noSocieties);
      return;
    }
    if (formMode === "add" && societies.length === 1) {
      societyId = societies[0]._id;
    }

    setSaving(true);
    try {
      if (formMode === "add") {
        const res = await fetch("/api/staff", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            phone,
            role: form.role,
            salary,
            joiningDate: form.joiningDate,
            societyId: societyId || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "save");
        toast.success(dict.common.save);
      } else if (editingId) {
        const body: Record<string, unknown> = {
          name,
          phone,
          role: form.role,
          salary,
          joiningDate: form.joiningDate,
        };
        if (societies.length > 1 && form.societyId) {
          body.societyId = form.societyId;
        }
        const res = await fetch(`/api/staff/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "save");
        toast.success(dict.common.save);
      }
      setFormOpen(false);
      await loadStaff();
    } catch {
      toast.error(dict.auth.registerError);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/staff/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "delete");
      }
      toast.success(dict.staff.removed);
      setDeleteTarget(null);
      await loadStaff();
    } catch {
      toast.error(dict.auth.registerError);
    } finally {
      setDeleting(false);
    }
  };

  const showSocietyPicker = societies.length > 1;

  const countDescription = loading ? (
    <span className="inline-flex items-center gap-2">
      <Loader2 className="size-3.5 animate-spin text-muted-foreground" aria-hidden />
      {dict.common.loading}
    </span>
  ) : (
    <span className="text-muted-foreground">
      <span className="font-semibold tabular-nums text-foreground">{filteredStaff.length}</span>
      {staff.length > 0 && filteredStaff.length !== staff.length ? (
        <>
          <span className="mx-1 text-border">/</span>
          <span className="tabular-nums">{staff.length}</span>
        </>
      ) : null}
    </span>
  );

  const searchPlaceholder = `${dict.auth.name} · ${dict.auth.phone}`;

  const isEmptyView = !loading && filteredStaff.length === 0;
  const emptyMessage =
    staff.length === 0 ? dict.staff.noStaff : dict.common.noResults;

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.staff.title}
        action={
          <div className="flex w-full sm:w-auto items-center justify-end gap-3">
            <UserCog
              className="size-5 shrink-0 text-muted-foreground hidden sm:block"
              aria-hidden
            />
            <Button onClick={openAdd} className="w-full sm:w-auto">
              <Plus className="size-4" />
              {dict.staff.addStaff}
            </Button>
          </div>
        }
      />

      <Card className="overflow-hidden shadow-sm ring-1 ring-border/60">
        <CardHeader className="border-b border-border/60 bg-muted/10 pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle className="text-lg font-semibold tracking-tight">
                {dict.staff.title}
              </CardTitle>
              <CardDescription className="flex items-center gap-1">
                {countDescription}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5 pb-4">
          <DataToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder={searchPlaceholder}
          >
            <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v ?? "all")}>
              <SelectTrigger
                className={`${selectTriggerClass} w-full sm:w-[200px]`}
                aria-label={dict.staff.staffRole}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{dict.common.all}</SelectItem>
                {STAFF_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {roleLabel(dict, r)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {role === "super_admin" && societies.length > 1 && (
              <Select value={societyFilter} onValueChange={(v) => setSocietyFilter(v ?? "all")}>
                <SelectTrigger className={`${selectTriggerClass} w-full sm:w-[200px]`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {dict.common.all} {dict.nav?.societies ?? "Societies"}
                  </SelectItem>
                  {societies.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </DataToolbar>

          {isEmptyView ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/70 bg-muted/20 px-6 py-14 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted/50 ring-1 ring-border/50">
                <UserCog className="size-6 text-muted-foreground/70" aria-hidden />
              </div>
              <p className="max-w-sm text-sm font-medium text-foreground">{emptyMessage}</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/60 hover:bg-muted/30 bg-muted/30">
                    <TableHead className="min-w-[140px] whitespace-nowrap font-medium text-foreground/90">
                      {dict.auth.name}
                    </TableHead>
                    <TableHead className="min-w-[120px] whitespace-nowrap font-medium text-foreground/90">
                      {dict.staff.staffRole}
                    </TableHead>
                    <TableHead className="min-w-[130px] whitespace-nowrap font-medium text-foreground/90">
                      {dict.auth.phone}
                    </TableHead>
                    <TableHead className="min-w-[108px] whitespace-nowrap font-medium text-foreground/90">
                      {dict.staff.salary}
                    </TableHead>
                    <TableHead className="min-w-[120px] whitespace-nowrap font-medium text-foreground/90">
                      {dict.staff.joiningDate}
                    </TableHead>
                    <TableHead className="min-w-[90px] whitespace-nowrap font-medium text-foreground/90">
                      {dict.common.status}
                    </TableHead>
                    <TableHead className="min-w-[72px] w-[72px] text-right font-medium text-foreground/90">
                      {dict.common.actions}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableSkeletonRows />
                  ) : (
                    filteredStaff.map((row) => (
                      <TableRow
                        key={row._id}
                        className="border-border/40 transition-colors hover:bg-muted/40"
                      >
                        <TableCell className="align-middle">
                          <div className="font-medium text-foreground">{row.name}</div>
                          {typeof row.societyId === "object" && row.societyId?.name ? (
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              {row.societyId.name}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="align-middle">
                          <Badge
                            variant="outline"
                            className={`${ROLE_BADGE_CLASS[row.role]} border shadow-none`}
                          >
                            {roleLabel(dict, row.role)}
                          </Badge>
                        </TableCell>
                        <TableCell className="align-middle tabular-nums text-muted-foreground">
                          {row.phone}
                        </TableCell>
                        <TableCell className="align-middle font-medium tabular-nums text-foreground">
                          {INR_FORMAT.format(row.salary)}
                        </TableCell>
                        <TableCell className="align-middle text-muted-foreground">
                          {formatDisplayDate(row.joiningDate, lang)}
                        </TableCell>
                        <TableCell className="align-middle">
                          <Badge variant={row.isActive ? "default" : "outline"} className="font-normal">
                            {row.isActive ? dict.common.active : dict.common.inactive}
                          </Badge>
                        </TableCell>
                        <TableCell className="align-middle text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                              aria-label={dict.common.actions}
                            >
                              <MoreHorizontal className="size-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="min-w-[140px]">
                              <DropdownMenuItem onClick={() => openEdit(row)}>
                                <Pencil className="size-4" />
                                {dict.common.edit}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setDeleteTarget(row)}
                              >
                                <Trash2 className="size-4" />
                                {dict.common.delete}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="gap-4 sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>
              {formMode === "add" ? dict.staff.addStaff : dict.staff.editStaff}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {formMode === "add" ? dict.staff.addStaff : dict.staff.editStaff}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-1">
            {showSocietyPicker ? (
              <div className="grid gap-2">
                <Label>{dict.societies.societyName}</Label>
                <Select
                  value={form.societyId || undefined}
                  onValueChange={(v) => setForm((f) => ({ ...f, societyId: v ?? "" }))}
                >
                  <SelectTrigger className={selectTriggerClass}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {societies.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="grid gap-2">
              <Label htmlFor="staff-name">{dict.auth.name}</Label>
              <Input
                id="staff-name"
                className={inputClass}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                autoComplete="name"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="staff-phone">{dict.auth.phone}</Label>
              <Input
                id="staff-phone"
                className={inputClass}
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                autoComplete="tel"
              />
            </div>

            <div className="grid gap-2">
              <Label>{dict.staff.staffRole}</Label>
              <Select
                value={form.role}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, role: (v as StaffRole) ?? "other" }))
                }
              >
                <SelectTrigger className={selectTriggerClass}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAFF_ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {roleLabel(dict, r)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="staff-salary">{dict.staff.salary}</Label>
              <Input
                id="staff-salary"
                className={inputClass}
                inputMode="decimal"
                placeholder="₹"
                value={form.salary}
                onChange={(e) => setForm((f) => ({ ...f, salary: e.target.value }))}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="staff-join">{dict.staff.joiningDate}</Label>
              <Input
                id="staff-join"
                className={inputClass}
                type="date"
                value={form.joiningDate}
                onChange={(e) => setForm((f) => ({ ...f, joiningDate: e.target.value }))}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 border-0 bg-transparent p-0 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              {dict.common.cancel}
            </Button>
            <Button type="button" onClick={() => void submitForm()} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {dict.common.loading}
                </>
              ) : (
                dict.common.save
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm" showCloseButton>
          <DialogHeader>
            <DialogTitle>{dict.common.delete}</DialogTitle>
            <DialogDescription>
              {deleteTarget ? `${dict.common.delete} ${deleteTarget.name}?` : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 border-0 bg-transparent p-0 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              {dict.common.cancel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void confirmDelete()}
              disabled={deleting}
            >
              {deleting ? <Loader2 className="size-4 animate-spin" /> : dict.common.delete}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
