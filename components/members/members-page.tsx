"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
import { cn } from "@/lib/utils";
import {
  Loader2,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Users,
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

function TableSkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <TableRow key={i} className="border-border/40">
          <TableCell className="px-4 py-3">
            <div className="h-4 w-36 max-w-full animate-pulse rounded-md bg-muted" />
          </TableCell>
          <TableCell className="px-4 py-3">
            <div className="h-4 w-48 max-w-full animate-pulse rounded-md bg-muted" />
          </TableCell>
          <TableCell className="px-4 py-3">
            <div className="h-4 w-28 max-w-full animate-pulse rounded-md bg-muted" />
          </TableCell>
          <TableCell className="px-4 py-3">
            <div className="h-4 w-16 max-w-full animate-pulse rounded-md bg-muted" />
          </TableCell>
          <TableCell className="px-4 py-3">
            <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
          </TableCell>
          <TableCell className="px-4 py-3 text-right">
            <div className="ml-auto h-8 w-8 animate-pulse rounded-md bg-muted" />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}

export function MembersPage({ dict, lang, role }: MembersPageProps) {
  const common = dict.common ?? {};
  const auth = dict.auth ?? {};
  const membersDict = dict.members ?? {};
  const { societies } = useSocieties();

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

  const inputClass =
    "h-10 bg-muted/30 border-border/60 shadow-none transition-colors focus-visible:bg-background";

  function RowActions({ member }: { member: MemberRow }) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-foreground"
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

  const totalLabel =
    lang === "mr"
      ? `${filteredMembers.length} सदस्य${members.length !== filteredMembers.length ? ` (${members.length} एकूण)` : ""}`
      : `${filteredMembers.length} member${filteredMembers.length === 1 ? "" : "s"}${
          members.length !== filteredMembers.length ? ` of ${members.length}` : ""
        }`;

  return (
    <div className="pb-8">
      <PageHeader
        title={membersDict.title ?? "Members"}
        description={membersDict.contactInfo}
        action={
          <Button onClick={openAdd} className="gap-2">
            <Plus className="h-4 w-4" aria-hidden />
            {membersDict.addMember ?? "Add Member"}
          </Button>
        }
      />

      <Card className="overflow-hidden border-border/60 shadow-sm">
        <CardHeader className="space-y-4 border-b border-border/60 bg-muted/20 pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="text-lg font-semibold tracking-tight">
                {membersDict.title ?? "Directory"}
              </CardTitle>
              <CardDescription className="text-sm">
                {loading ? (
                  <span className="inline-block h-4 w-40 animate-pulse rounded-md bg-muted" />
                ) : (
                  totalLabel
                )}
              </CardDescription>
            </div>
          </div>

          {!loading && members.length > 0 && (
            <DataToolbar
              searchValue={search}
              onSearchChange={setSearch}
              searchPlaceholder={searchPlaceholder}
            >
              <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:min-w-[160px]">
                <Label htmlFor="members-status-filter" className="sr-only">
                  {common.status ?? "Status"}
                </Label>
                <Select
                  value={statusFilter}
                  onValueChange={(v) => {
                    if (v === "all" || v === "active" || v === "inactive") setStatusFilter(v);
                  }}
                >
                  <SelectTrigger
                    id="members-status-filter"
                    className="h-10 w-full bg-muted/30 border-border/60 shadow-none sm:w-[160px]"
                    aria-label={common.status ?? "Status"}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{common.all ?? "All"}</SelectItem>
                    <SelectItem value="active">{common.active ?? "Active"}</SelectItem>
                    <SelectItem value="inactive">{common.inactive ?? "Inactive"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {role === "super_admin" && societies.length > 0 && (
                <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:min-w-[180px]">
                  <Label htmlFor="members-society-filter" className="sr-only">
                    Society
                  </Label>
                  <Select
                    value={societyFilter}
                    onValueChange={(v) => {
                      if (v) setSocietyFilter(v);
                    }}
                  >
                    <SelectTrigger
                      id="members-society-filter"
                      className="h-10 w-full bg-muted/30 border-border/60 shadow-none sm:w-[180px]"
                    >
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
            </DataToolbar>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <>
              <div className="hidden overflow-x-auto md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/60 bg-muted/30 hover:bg-muted/30">
                      <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {auth.name}
                      </TableHead>
                      <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {auth.email}
                      </TableHead>
                      <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {auth.phone}
                      </TableHead>
                      <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {membersDict.flatNumber ?? "Flat"}
                      </TableHead>
                      <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {common.status ?? "Status"}
                      </TableHead>
                      <TableHead className="w-[72px] px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {common.actions ?? "Actions"}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableSkeletonRows />
                  </TableBody>
                </Table>
              </div>
              <div className="grid gap-3 p-4 md:hidden">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Card key={i} className="border-border/60 shadow-none">
                    <CardHeader className="space-y-2 pb-2">
                      <div className="h-5 w-2/5 max-w-[160px] animate-pulse rounded-md bg-muted" />
                      <div className="h-3 w-1/3 max-w-[100px] animate-pulse rounded-md bg-muted" />
                    </CardHeader>
                    <CardContent className="space-y-3 pt-0">
                      <div className="h-4 w-full animate-pulse rounded-md bg-muted" />
                      <div className="h-4 w-4/5 animate-pulse rounded-md bg-muted" />
                      <div className="h-4 w-24 animate-pulse rounded-md bg-muted" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          ) : members.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted/50 text-muted-foreground">
                <Users className="h-7 w-7" aria-hidden />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                {membersDict.noMembers ?? "No members yet"}
              </h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                {membersDict.contactInfo ?? "Add residents to get started."}
              </p>
              <Button onClick={openAdd} className="mt-6 gap-2">
                <Plus className="h-4 w-4" aria-hidden />
                {membersDict.addMember ?? "Add Member"}
              </Button>
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <Users className="mb-3 h-10 w-10 text-muted-foreground/50" aria-hidden />
              <p className="text-sm font-medium text-foreground">{common.noResults ?? "No results"}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {lang === "mr"
                  ? "फिल्टर किंवा शोध बदला."
                  : "Try adjusting your search or status filter."}
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/60 bg-muted/30 hover:bg-muted/30">
                      <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {auth.name}
                      </TableHead>
                      <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {auth.email}
                      </TableHead>
                      <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {auth.phone}
                      </TableHead>
                      <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {membersDict.flatNumber ?? "Flat"}
                      </TableHead>
                      <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {common.status ?? "Status"}
                      </TableHead>
                      <TableHead className="w-[72px] px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {common.actions ?? "Actions"}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMembers.map((m) => (
                      <TableRow
                        key={m._id}
                        className="border-border/40 transition-colors hover:bg-muted/40"
                      >
                        <TableCell className="px-4 py-3 align-middle">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-medium text-foreground">{m.name}</span>
                            {societyName(m) && (
                              <span className="text-xs text-muted-foreground">{societyName(m)}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 align-middle text-sm text-muted-foreground">
                          {m.email}
                        </TableCell>
                        <TableCell className="px-4 py-3 align-middle text-sm text-muted-foreground">
                          {m.phone}
                        </TableCell>
                        <TableCell className="px-4 py-3 align-middle text-sm text-muted-foreground">
                          {m.flatNumber ?? "—"}
                        </TableCell>
                        <TableCell className="px-4 py-3 align-middle">
                          <Badge variant={m.isActive ? "default" : "secondary"} className="font-normal">
                            {m.isActive ? common.active : common.inactive}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-right align-middle">
                          <RowActions member={m} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid gap-3 p-4 md:hidden">
                {filteredMembers.map((m) => (
                  <Card
                    key={m._id}
                    className="border-border/60 bg-card shadow-none transition-shadow hover:shadow-sm"
                  >
                    <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <CardTitle className="text-base font-semibold leading-tight">{m.name}</CardTitle>
                        {societyName(m) && (
                          <CardDescription className="text-xs">{societyName(m)}</CardDescription>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant={m.isActive ? "default" : "secondary"} className="font-normal">
                          {m.isActive ? common.active : common.inactive}
                        </Badge>
                        <RowActions member={m} />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-0">
                      <div className="flex items-start gap-2.5 text-sm text-muted-foreground">
                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/70" aria-hidden />
                        <span className="break-all leading-snug">{m.email}</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                        <Phone className="h-4 w-4 shrink-0 text-muted-foreground/70" aria-hidden />
                        <span className="leading-snug">{m.phone}</span>
                      </div>
                      <div className="border-t border-border/50 pt-3 text-sm">
                        <span className="text-muted-foreground">{membersDict.flatNumber ?? "Flat"}: </span>
                        <span className="font-medium text-foreground">{m.flatNumber ?? "—"}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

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
                  className={inputClass}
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
                  className={inputClass}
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
                  className={inputClass}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="add-flat">{membersDict.flatNumber}</Label>
                <Input
                  id="add-flat"
                  name="flatNumber"
                  value={addForm.flatNumber}
                  onChange={(e) => setAddForm((f) => ({ ...f, flatNumber: e.target.value }))}
                  className={inputClass}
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
                  <SelectTrigger id="add-password-mode" className={cn(inputClass, "w-full")}>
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
                    className={inputClass}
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
                  className={inputClass}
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
                  className={inputClass}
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
                  className={inputClass}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-flat">{membersDict.flatNumber}</Label>
                <Input
                  id="edit-flat"
                  value={editForm.flatNumber}
                  onChange={(e) => setEditForm((f) => ({ ...f, flatNumber: e.target.value }))}
                  className={inputClass}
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
                  <SelectTrigger id="edit-password-mode" className={cn(inputClass, "w-full")}>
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
                    className={inputClass}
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
