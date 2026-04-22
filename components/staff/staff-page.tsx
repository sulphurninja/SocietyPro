"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  UserCog,
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  Loader2,
  Search,
  Building2,
  Filter,
  ShieldCheck,
  Phone,
  Sparkles,
  BadgeCheck,
  Users,
  Wallet,
  Leaf,
  Wrench,
  Zap,
  CircleDot,
  BrushCleaning,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/accounting/num-to-words";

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

const ROLE_META: Record<
  StaffRole,
  { badge: string; icon: React.ReactNode }
> = {
  security: {
    badge: "bg-sky-500/10 text-sky-700 border-sky-500/20",
    icon: <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />,
  },
  cleaner: {
    badge: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
    icon: <BrushCleaning className="h-3.5 w-3.5 text-emerald-600" />,
  },
  gardener: {
    badge: "bg-green-500/10 text-green-700 border-green-500/20",
    icon: <Leaf className="h-3.5 w-3.5 text-green-600" />,
  },
  plumber: {
    badge: "bg-amber-500/10 text-amber-700 border-amber-500/20",
    icon: <Wrench className="h-3.5 w-3.5 text-amber-600" />,
  },
  electrician: {
    badge: "bg-violet-500/10 text-violet-700 border-violet-500/20",
    icon: <Zap className="h-3.5 w-3.5 text-violet-600" />,
  },
  other: {
    badge: "bg-slate-500/10 text-slate-700 border-slate-500/20",
    icon: <CircleDot className="h-3.5 w-3.5 text-slate-600" />,
  },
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

function roleLabel(
  dict: Record<string, Record<string, string>>,
  role: StaffRole
) {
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

export function StaffPage({ dict, lang, role }: StaffPageProps) {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [societies, setSocieties] = useState<SocietyOption[]>([]);
  const societiesFetchedRef = useRef(false);

  const societyFilterItems = useMemo(
    () => ({
      all: `${dict.common.all} ${dict.nav?.societies ?? "Societies"}`,
      ...Object.fromEntries(societies.map((s) => [s._id, s.name])),
    }),
    [societies, dict.common.all, dict.nav?.societies]
  );

  const societyFormItems = useMemo(
    () => Object.fromEntries(societies.map((s) => [s._id, s.name])),
    [societies]
  );

  const roleFilterItems = useMemo(() => {
    const obj: Record<string, string> = { all: dict.common.all };
    for (const r of STAFF_ROLES) obj[r] = roleLabel(dict, r);
    return obj;
  }, [dict]);

  const roleFormItems = useMemo(() => {
    const obj: Record<string, string> = {};
    for (const r of STAFF_ROLES) obj[r] = roleLabel(dict, r);
    return obj;
  }, [dict]);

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

  const stats = useMemo(() => {
    let total = 0;
    let active = 0;
    let inactive = 0;
    let payroll = 0;
    const byRole: Record<StaffRole, number> = {
      security: 0,
      cleaner: 0,
      gardener: 0,
      plumber: 0,
      electrician: 0,
      other: 0,
    };
    for (const s of staff) {
      total++;
      if (s.isActive) {
        active++;
        payroll += s.salary || 0;
      } else {
        inactive++;
      }
      byRole[s.role]++;
    }
    const topRoleKey = (Object.entries(byRole) as [StaffRole, number][]).sort(
      (a, b) => b[1] - a[1]
    )[0];
    return { total, active, inactive, payroll, byRole, topRoleKey };
  }, [staff]);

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
      const list = (data.societies ?? []).map(
        (x: { _id: string; name: string }) => ({
          _id: String(x._id),
          name: x.name,
        })
      );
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
      const res = await fetch(`/api/staff/${deleteTarget._id}`, {
        method: "DELETE",
      });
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
  const topRoleLabel = stats.topRoleKey
    ? roleLabel(dict, stats.topRoleKey[0])
    : "—";
  const topRoleCount = stats.topRoleKey ? stats.topRoleKey[1] : 0;

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <UserCog className="w-3.5 h-3.5" />
              {lang === "en"
                ? "Operations · Staff"
                : "कार्यवाहन · कर्मचारी"}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {dict.staff.title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {lang === "en"
                ? "Everyone who keeps your society running — security, cleaning, plumbing, and more, in one roster."
                : "संस्था सुरळीत चालविणारे सर्व — सुरक्षा, सफाई, प्लंबिंग आणि अधिक — एका यादीत."}
            </p>
          </div>
          <Button onClick={openAdd} size="lg" className="gap-2">
            <Plus className="w-4 h-4" />
            {dict.staff.addStaff}
          </Button>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-sky-500/15 to-sky-500/5 p-4 ring-1 ring-sky-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Users className="w-4 h-4 text-sky-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
              {lang === "en" ? "Total Staff" : "एकूण"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              {stats.total}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "on roster" : "नोंदणीकृत"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 p-4 ring-1 ring-emerald-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <BadgeCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              {dict.common.active}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              {stats.active}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {stats.inactive} {dict.common.inactive}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-violet-500/15 to-violet-500/5 p-4 ring-1 ring-violet-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Sparkles className="w-4 h-4 text-violet-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-700">
              {lang === "en" ? "Top Role" : "प्रमुख भूमिका"}
            </span>
          </div>
          <div className="mt-3">
            <div className="truncate text-2xl font-semibold tabular-nums">
              {topRoleLabel}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {topRoleCount} {lang === "en" ? "members" : "सदस्य"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-amber-500/15 to-amber-500/5 p-4 ring-1 ring-amber-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Wallet className="w-4 h-4 text-amber-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
              {lang === "en" ? "Monthly Payroll" : "मासिक पगार"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              ₹{formatINR(stats.payroll)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "active staff only" : "फक्त सक्रिय"}
            </div>
          </div>
        </Card>
      </div>

      {/* Filter panel */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {role === "super_admin" && societies.length > 1 && (
            <div className="md:col-span-3">
              <Label className="mb-1 block text-xs text-muted-foreground">
                <Building2 className="inline w-3 h-3 mr-1" />
                {dict.nav?.societies ?? "Societies"}
              </Label>
              <Select
                value={societyFilter}
                onValueChange={(v) => setSocietyFilter(v ?? "all")}
                items={societyFilterItems}
              >
                <SelectTrigger className="h-10 w-full">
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
            </div>
          )}
          <div
            className={
              role === "super_admin" && societies.length > 1
                ? "md:col-span-3"
                : "md:col-span-4"
            }
          >
            <Label className="mb-1 block text-xs text-muted-foreground">
              <Filter className="inline w-3 h-3 mr-1" />
              {dict.staff.staffRole}
            </Label>
            <Select
              value={roleFilter}
              onValueChange={(v) => setRoleFilter(v ?? "all")}
              items={roleFilterItems}
            >
              <SelectTrigger className="h-10 w-full">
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
          </div>
          <div
            className={
              role === "super_admin" && societies.length > 1
                ? "md:col-span-6"
                : "md:col-span-8"
            }
          >
            <Label className="mb-1 block text-xs text-muted-foreground">
              {dict.common.search}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`${dict.auth.name} · ${dict.auth.phone}`}
                className="h-10 w-full pl-9"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.auth.name}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.staff.staffRole}
              </TableHead>
              <TableHead className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">
                {dict.auth.phone}
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.staff.salary}
              </TableHead>
              <TableHead className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground lg:table-cell">
                {dict.staff.joiningDate}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.common.status}
              </TableHead>
              <TableHead className="w-16 text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-16 text-center text-muted-foreground"
                >
                  <div className="inline-flex items-center gap-2">
                    <div className="h-3 w-3 animate-pulse rounded-full bg-primary/50" />
                    {dict.common.loading}
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredStaff.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <UserCog className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {staff.length === 0
                      ? dict.staff.noStaff
                      : dict.common.noResults}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "en"
                      ? "Add your first staff member to build your society roster."
                      : "संस्थेची यादी तयार करण्यासाठी पहिला कर्मचारी जोडा."}
                  </p>
                  {staff.length === 0 && (
                    <Button
                      size="sm"
                      className="mt-4 gap-1.5"
                      onClick={openAdd}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {dict.staff.addStaff}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filteredStaff.map((row) => {
                const meta = ROLE_META[row.role];
                return (
                  <TableRow key={row._id} className="group">
                    <TableCell className="align-middle">
                      <div className="font-medium text-foreground">
                        {row.name}
                      </div>
                      {typeof row.societyId === "object" &&
                      row.societyId?.name ? (
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {row.societyId.name}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("gap-1.5 font-medium", meta.badge)}
                      >
                        {meta.icon}
                        {roleLabel(dict, row.role)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                      <div className="inline-flex items-center gap-1.5 tabular-nums">
                        <Phone className="h-3.5 w-3.5 opacity-60" />
                        {row.phone}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm font-semibold tabular-nums">
                      ₹{formatINR(row.salary)}
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                      {formatDisplayDate(row.joiningDate, lang)}
                    </TableCell>
                    <TableCell>
                      {row.isActive ? (
                        <Badge
                          variant="outline"
                          className="gap-1.5 border-emerald-500/20 bg-emerald-500/10 font-medium text-emerald-700"
                        >
                          <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                          {dict.common.active}
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="gap-1.5 border-slate-500/20 bg-slate-500/10 font-medium text-slate-700"
                        >
                          <CircleDot className="h-3.5 w-3.5 text-slate-500" />
                          {dict.common.inactive}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
                              aria-label={dict.common.actions}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          }
                        />
                        <DropdownMenuContent
                          align="end"
                          className="min-w-[140px]"
                        >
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
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Add/edit staff dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/20 to-violet-500/5 ring-1 ring-violet-500/30">
                <UserCog className="h-5 w-5 text-violet-600" />
              </div>
              <div>
                <DialogTitle>
                  {formMode === "add"
                    ? dict.staff.addStaff
                    : dict.staff.editStaff}
                </DialogTitle>
                <DialogDescription>
                  {lang === "en"
                    ? "Staff members are linked to a society and appear in payroll."
                    : "कर्मचारी संस्थेशी जोडले जातात व पगारात दिसतात."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {showSocietyPicker ? (
              <div className="grid gap-2">
                <Label className="text-xs text-muted-foreground">
                  <Building2 className="inline w-3 h-3 mr-1" />
                  {dict.societies.societyName}
                </Label>
                <Select
                  items={societyFormItems}
                  value={form.societyId || undefined}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, societyId: v ?? "" }))
                  }
                >
                  <SelectTrigger className="h-10 w-full">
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

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 grid gap-2">
                <Label
                  htmlFor="staff-name"
                  className="text-xs text-muted-foreground"
                >
                  {dict.auth.name}
                </Label>
                <Input
                  id="staff-name"
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  autoComplete="name"
                  className="h-10 w-full"
                />
              </div>

              <div className="grid gap-2">
                <Label
                  htmlFor="staff-phone"
                  className="text-xs text-muted-foreground"
                >
                  <Phone className="inline w-3 h-3 mr-1" />
                  {dict.auth.phone}
                </Label>
                <Input
                  id="staff-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  autoComplete="tel"
                  className="h-10 w-full"
                />
              </div>

              <div className="grid gap-2">
                <Label className="text-xs text-muted-foreground">
                  {dict.staff.staffRole}
                </Label>
                <Select
                  value={form.role}
                  onValueChange={(v) =>
                    setForm((f) => ({
                      ...f,
                      role: (v as StaffRole) ?? "other",
                    }))
                  }
                  items={roleFormItems}
                >
                  <SelectTrigger className="h-10 w-full">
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
                <Label
                  htmlFor="staff-salary"
                  className="text-xs text-muted-foreground"
                >
                  <Wallet className="inline w-3 h-3 mr-1" />
                  {dict.staff.salary}
                </Label>
                <Input
                  id="staff-salary"
                  inputMode="decimal"
                  placeholder="₹"
                  value={form.salary}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, salary: e.target.value }))
                  }
                  className="h-10 w-full"
                />
              </div>

              <div className="grid gap-2">
                <Label
                  htmlFor="staff-join"
                  className="text-xs text-muted-foreground"
                >
                  {dict.staff.joiningDate}
                </Label>
                <Input
                  id="staff-join"
                  type="date"
                  value={form.joiningDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, joiningDate: e.target.value }))
                  }
                  className="h-10 w-full"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              {dict.common.cancel}
            </Button>
            <Button
              type="button"
              onClick={() => void submitForm()}
              disabled={saving}
              className="gap-2"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              {dict.common.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-sm" showCloseButton>
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-rose-500/20 to-rose-500/5 ring-1 ring-rose-500/30">
                <Trash2 className="h-5 w-5 text-rose-600" />
              </div>
              <div>
                <DialogTitle>{dict.common.delete}</DialogTitle>
                <DialogDescription>
                  {deleteTarget
                    ? `${dict.common.delete} ${deleteTarget.name}?`
                    : ""}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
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
              {deleting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                dict.common.delete
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
