"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSocieties } from "@/lib/hooks/use-societies";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  FileText,
  Home,
  Loader2,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  PowerOff,
  Search,
  Trash2,
  Users,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

interface MembersPageProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
}

type SocietyRef = { _id: string; name?: string };

interface MemberRow {
  _id: string;
  name: string;
  email: string;
  phone: string;
  flatNumber?: string;
  isActive: boolean;
  societyId?: string | SocietyRef | null;
}

type StatusFilter = "all" | "active" | "inactive";

const emptyAddForm = {
  name: "",
  email: "",
  phone: "",
  flatNumber: "",
  password: "",
};

function societyName(m: MemberRow): string | null {
  const s = m.societyId;
  if (s && typeof s === "object" && "name" in s && s.name) return s.name;
  return null;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function MembersPage({ dict, lang, role }: MembersPageProps) {
  const common = dict.common ?? {};
  const auth = dict.auth ?? {};
  const membersDict = dict.members ?? {};
  const { societies } = useSocieties();

  const societyItems = useMemo(
    () => ({
      all: `${common.all ?? "All"} ${dict.nav?.societies ?? "Societies"}`,
      ...Object.fromEntries(societies.map((s) => [s._id, s.name])),
    }),
    [societies, common.all, dict.nav?.societies]
  );

  const statusItems = useMemo(
    () => ({
      all: common.all ?? "All",
      active: common.active ?? "Active",
      inactive: common.inactive ?? "Inactive",
    }),
    [common.all, common.active, common.inactive]
  );

  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [societyFilter, setSocietyFilter] = useState<string>("all");

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<MemberRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MemberRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [addForm, setAddForm] = useState(emptyAddForm);
  const [addPasswordMode, setAddPasswordMode] = useState<"default" | "custom">("default");

  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    flatNumber: "",
    password: "",
    isActive: true,
  });
  const [editPasswordMode, setEditPasswordMode] = useState<"unchanged" | "new">("unchanged");

  const searchPlaceholder =
    lang === "mr"
      ? "नाव, ईमेल किंवा फ्लॅटनुसार शोधा…"
      : "Search by name, email, or flat…";

  const passwordSelectDefaultLabel =
    lang === "mr" ? "सिस्टम डीफॉल्ट" : "System default";
  const passwordSelectCustomLabel = lang === "mr" ? "सानुकूल पासवर्ड" : "Custom password";
  const passwordSelectUnchangedLabel =
    lang === "mr" ? "सध्याचा कायम" : "Keep unchanged";
  const passwordSelectNewLabel = lang === "mr" ? "नवीन पासवर्ड" : "Set new password";

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/members");
      if (res.status === 401) {
        toast.error(auth.loginError ?? "Unauthorized");
        setMembers([]);
        return;
      }
      if (!res.ok) {
        toast.error(auth.registerError ?? "Something went wrong");
        return;
      }
      const data = await res.json();
      setMembers(Array.isArray(data.members) ? data.members : []);
    } catch {
      toast.error(auth.registerError ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [auth.loginError, auth.registerError]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const filteredMembers = useMemo(() => {
    let list = members;
    if (statusFilter === "active") list = list.filter((m) => m.isActive);
    else if (statusFilter === "inactive") list = list.filter((m) => !m.isActive);

    if (societyFilter !== "all") {
      list = list.filter((m) => {
        const sid = m.societyId;
        if (sid && typeof sid === "object" && "_id" in sid) return sid._id === societyFilter;
        if (typeof sid === "string") return sid === societyFilter;
        return false;
      });
    }

    const q = search.trim().toLowerCase();
    if (!q) return list;

    return list.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.flatNumber ?? "").toLowerCase().includes(q)
    );
  }, [members, statusFilter, societyFilter, search]);

  const stats = useMemo(() => {
    const total = members.length;
    const active = members.filter((m) => m.isActive).length;
    const inactive = total - active;
    const withFlat = members.filter((m) => (m.flatNumber ?? "").trim().length > 0).length;
    return { total, active, inactive, withFlat };
  }, [members]);

  function openAdd() {
    setAddForm(emptyAddForm);
    setAddPasswordMode("default");
    setAddOpen(true);
  }

  function openEdit(m: MemberRow) {
    setEditTarget(m);
    setEditPasswordMode("unchanged");
    setEditForm({
      name: m.name,
      email: m.email,
      phone: m.phone,
      flatNumber: m.flatNumber ?? "",
      password: "",
      isActive: m.isActive,
    });
  }

  async function submitAdd(e: React.FormEvent) {
    e.preventDefault();
    if (addPasswordMode === "custom" && !addForm.password.trim()) {
      toast.error(auth.password ? `${auth.password} — required` : "Password is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addForm.name.trim(),
          email: addForm.email.trim(),
          phone: addForm.phone.trim(),
          flatNumber: addForm.flatNumber.trim() || undefined,
          password:
            addPasswordMode === "custom" && addForm.password.trim()
              ? addForm.password
              : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data.error === "string" ? data.error : (auth.registerError ?? "Failed"));
        return;
      }
      toast.success(data.member?.name ?? common.save ?? "OK");
      setAddOpen(false);
      setAddForm(emptyAddForm);
      setAddPasswordMode("default");
      await loadMembers();
    } catch {
      toast.error(auth.registerError ?? "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    if (editPasswordMode === "new" && !editForm.password.trim()) {
      toast.error(auth.password ? `${auth.password} — required` : "Password is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/members/${editTarget._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name.trim(),
          email: editForm.email.trim(),
          phone: editForm.phone.trim(),
          flatNumber: editForm.flatNumber.trim() || undefined,
          isActive: editForm.isActive,
          password:
            editPasswordMode === "new" && editForm.password.trim()
              ? editForm.password.trim()
              : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data.error === "string" ? data.error : (auth.registerError ?? "Failed"));
        return;
      }
      toast.success(data.member?.name ?? common.save ?? "OK");
      setEditTarget(null);
      await loadMembers();
    } catch {
      toast.error(auth.registerError ?? "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/members/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : (auth.registerError ?? "Failed"));
        return;
      }
      toast.success(deleteTarget.name);
      setDeleteTarget(null);
      await loadMembers();
    } catch {
      toast.error(auth.registerError ?? "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  const totalLabel =
    lang === "mr"
      ? `${filteredMembers.length} सदस्य${members.length !== filteredMembers.length ? ` (${members.length} एकूण)` : ""}`
      : `${filteredMembers.length} member${filteredMembers.length === 1 ? "" : "s"}${
          members.length !== filteredMembers.length ? ` of ${members.length}` : ""
        }`;

  function RowActions({ member }: { member: MemberRow }) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100 data-[popup-open]:opacity-100"
              aria-label={common.actions ?? "Actions"}
              disabled={saving}
            />
          }
        >
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          <DropdownMenuItem className="gap-2" onClick={() => openEdit(member)}>
            <Pencil className="h-4 w-4" />
            {common.edit ?? "Edit"}
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="gap-2">
            <Link href={`/${lang}/dashboard/members/${member._id}`}>
              <FileText className="h-4 w-4" />
              {lang === "en" ? "Master record" : "मास्टर नोंद"}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            className="gap-2"
            onClick={() => setDeleteTarget(member)}
          >
            <Trash2 className="h-4 w-4" />
            {common.delete ?? "Delete"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <Users className="w-3.5 h-3.5" />
              {dict.nav?.members ?? membersDict.title ?? "Members"}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {membersDict.title ?? "Members"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {lang === "en"
                ? "The complete directory of residents — owners, tenants and family — with contact info and membership status."
                : "रहिवाशांची संपूर्ण यादी — मालक, भाडेकरू व कुटुंब — संपर्क व सभासदत्व स्थितीसह."}
            </p>
          </div>
          <Button onClick={openAdd} className="gap-2" size="lg">
            <Plus className="w-4 h-4" aria-hidden />
            {membersDict.addMember ?? "Add Member"}
          </Button>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-primary/15 to-primary/5 p-4 ring-1 ring-primary/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Users className="w-4 h-4 text-primary" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
              {lang === "en" ? "Total" : "एकूण"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums text-foreground">{stats.total}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "registered members" : "नोंदणीकृत सभासद"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 p-4 ring-1 ring-emerald-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              {common.active ?? "Active"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums text-foreground">{stats.active}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "currently living" : "सध्या राहणारे"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-amber-500/15 to-amber-500/5 p-4 ring-1 ring-amber-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <PowerOff className="w-4 h-4 text-amber-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
              {common.inactive ?? "Inactive"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums text-foreground">{stats.inactive}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "archived / moved out" : "जुने / स्थलांतरित"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-sky-500/15 to-sky-500/5 p-4 ring-1 ring-sky-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Home className="w-4 h-4 text-sky-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
              {lang === "en" ? "Flats" : "सदनिका"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums text-foreground">{stats.withFlat}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "flats assigned" : "सदनिका दिलेले"}
            </div>
          </div>
        </Card>
      </div>

      {/* Filter panel */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {role === "super_admin" && societies.length > 0 && (
            <div className="md:col-span-4">
              <Label className="mb-1 block text-xs text-muted-foreground">
                <Building2 className="inline w-3 h-3 mr-1" />
                {dict.nav?.societies ?? "Societies"}
              </Label>
              <Select
                items={societyItems}
                value={societyFilter}
                onValueChange={(v) => {
                  if (v) setSocietyFilter(v);
                }}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {common.all ?? "All"} {dict.nav?.societies ?? "Societies"}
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
              role === "super_admin" && societies.length > 0
                ? "md:col-span-3"
                : "md:col-span-4"
            }
          >
            <Label className="mb-1 block text-xs text-muted-foreground">
              <UserCheck className="inline w-3 h-3 mr-1" />
              {common.status ?? "Status"}
            </Label>
            <Select
              value={statusFilter}
              items={statusItems}
              onValueChange={(v) => {
                if (v === "all" || v === "active" || v === "inactive") setStatusFilter(v);
              }}
            >
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{common.all ?? "All"}</SelectItem>
                <SelectItem value="active">{common.active ?? "Active"}</SelectItem>
                <SelectItem value="inactive">{common.inactive ?? "Inactive"}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div
            className={
              role === "super_admin" && societies.length > 0
                ? "md:col-span-5"
                : "md:col-span-8"
            }
          >
            <Label className="mb-1 block text-xs text-muted-foreground">
              {common.search ?? "Search"}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-10 w-full pl-9"
              />
            </div>
          </div>
        </div>
        {!loading && members.length > 0 && (
          <div className="mt-3 flex items-center gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {totalLabel}
            </span>
          </div>
        )}
      </Card>

      {/* Table */}
      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {auth.name ?? "Name"}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {auth.email ?? "Email"}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {auth.phone ?? "Phone"}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {membersDict.flatNumber ?? "Flat"}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {common.status ?? "Status"}
              </TableHead>
              <TableHead className="w-[72px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center text-muted-foreground">
                  <div className="inline-flex items-center gap-2">
                    <div className="h-3 w-3 animate-pulse rounded-full bg-primary/50" />
                    {common.loading ?? "Loading"}
                  </div>
                </TableCell>
              </TableRow>
            ) : members.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <Users className="h-6 w-6 text-muted-foreground/60" aria-hidden />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {membersDict.noMembers ?? "No members yet"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {membersDict.contactInfo ?? "Add residents to get started."}
                  </p>
                  <Button onClick={openAdd} className="mt-4 gap-1.5" size="sm">
                    <Plus className="w-3.5 h-3.5" />
                    {membersDict.addMember ?? "Add Member"}
                  </Button>
                </TableCell>
              </TableRow>
            ) : filteredMembers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <Search className="h-6 w-6 text-muted-foreground/60" aria-hidden />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {common.noResults ?? "No results"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "mr"
                      ? "फिल्टर किंवा शोध बदला."
                      : "Try adjusting your search or filters."}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filteredMembers.map((m) => {
                const s = societyName(m);
                return (
                  <TableRow key={m._id} className="group">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/25 to-primary/5 text-[11px] font-semibold text-primary ring-1 ring-primary/20">
                          {initialsOf(m.name) || "?"}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-foreground truncate">{m.name}</div>
                          {s && (
                            <div className="text-[11px] text-muted-foreground truncate">{s}</div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-muted-foreground/70" aria-hidden />
                        {m.email}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-muted-foreground/70" aria-hidden />
                        {m.phone}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm font-mono text-muted-foreground">
                      {m.flatNumber ?? "—"}
                    </TableCell>
                    <TableCell>
                      {m.isActive ? (
                        <Badge
                          variant="outline"
                          className="gap-1.5 border-emerald-500/20 bg-emerald-500/10 text-emerald-700"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {common.active ?? "Active"}
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="gap-1.5 border-amber-500/20 bg-amber-500/10 text-amber-700"
                        >
                          <PowerOff className="w-3 h-3" />
                          {common.inactive ?? "Inactive"}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <RowActions member={m} />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Add dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md" showCloseButton={!saving}>
          <form onSubmit={submitAdd}>
            <DialogHeader>
              <DialogTitle>{membersDict.addMember ?? "Add Member"}</DialogTitle>
              <DialogDescription>{membersDict.contactInfo}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="add-name">{auth.name}</Label>
                <Input
                  id="add-name"
                  name="name"
                  required
                  autoComplete="name"
                  value={addForm.name}
                  onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                  className="h-10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="add-email">{auth.email}</Label>
                <Input
                  id="add-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={addForm.email}
                  onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                  className="h-10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="add-phone">{auth.phone}</Label>
                <Input
                  id="add-phone"
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={addForm.phone}
                  onChange={(e) => setAddForm((f) => ({ ...f, phone: e.target.value }))}
                  className="h-10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="add-flat">{membersDict.flatNumber}</Label>
                <Input
                  id="add-flat"
                  name="flatNumber"
                  value={addForm.flatNumber}
                  onChange={(e) => setAddForm((f) => ({ ...f, flatNumber: e.target.value }))}
                  className="h-10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="add-password-mode">
                  {lang === "mr" ? "पासवर्ड सेटअप" : "Password setup"}
                </Label>
                <Select
                  value={addPasswordMode}
                  onValueChange={(v) => {
                    if (v === "default" || v === "custom") setAddPasswordMode(v);
                  }}
                >
                  <SelectTrigger id="add-password-mode" className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">{passwordSelectDefaultLabel}</SelectItem>
                    <SelectItem value="custom">{passwordSelectCustomLabel}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {addPasswordMode === "custom" && (
                <div className="grid gap-2">
                  <Label htmlFor="add-password">{auth.password}</Label>
                  <Input
                    id="add-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    value={addForm.password}
                    onChange={(e) => setAddForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder="••••••••"
                    className="h-10"
                  />
                </div>
              )}
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)} disabled={saving}>
                {common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                {common.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editTarget} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent className="sm:max-w-md" showCloseButton={!saving}>
          <form onSubmit={submitEdit}>
            <DialogHeader>
              <DialogTitle>{membersDict.editMember ?? "Edit Member"}</DialogTitle>
              <DialogDescription>{membersDict.contactInfo}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">{auth.name}</Label>
                <Input
                  id="edit-name"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  className="h-10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-email">{auth.email}</Label>
                <Input
                  id="edit-email"
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                  className="h-10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-phone">{auth.phone}</Label>
                <Input
                  id="edit-phone"
                  type="tel"
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                  className="h-10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-flat">{membersDict.flatNumber}</Label>
                <Input
                  id="edit-flat"
                  value={editForm.flatNumber}
                  onChange={(e) => setEditForm((f) => ({ ...f, flatNumber: e.target.value }))}
                  className="h-10"
                />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5">
                <Label htmlFor="edit-active" className="cursor-pointer text-sm font-medium leading-snug">
                  {editForm.isActive ? common.active : common.inactive}
                </Label>
                <Switch
                  id="edit-active"
                  checked={editForm.isActive}
                  onCheckedChange={(checked) => setEditForm((f) => ({ ...f, isActive: checked }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-password-mode">
                  {lang === "mr" ? "पासवर्ड सेटअप" : "Password setup"}
                </Label>
                <Select
                  value={editPasswordMode}
                  onValueChange={(v) => {
                    if (v === "unchanged" || v === "new") setEditPasswordMode(v);
                  }}
                >
                  <SelectTrigger id="edit-password-mode" className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unchanged">{passwordSelectUnchangedLabel}</SelectItem>
                    <SelectItem value="new">{passwordSelectNewLabel}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {editPasswordMode === "new" && (
                <div className="grid gap-2">
                  <Label htmlFor="edit-password">{auth.password}</Label>
                  <Input
                    id="edit-password"
                    type="password"
                    autoComplete="new-password"
                    value={editForm.password}
                    onChange={(e) => setEditForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder="—"
                    className="h-10"
                  />
                </div>
              )}
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)} disabled={saving}>
                {common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                {common.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm" showCloseButton={!saving}>
          <DialogHeader>
            <DialogTitle>{common.delete}</DialogTitle>
            <DialogDescription>
              {deleteTarget ? `${common.delete}: ${deleteTarget.name}?` : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)} disabled={saving}>
              {common.cancel}
            </Button>
            <Button type="button" variant="destructive" onClick={() => void confirmDelete()} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : common.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
