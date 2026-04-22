"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Home,
  Loader2,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  PowerOff,
  Search,
  Settings2,
  Trash2,
  Users,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import { INDIAN_STATES, getCitiesForState } from "@/lib/india-geo";

type Dict = Record<string, Record<string, string>>;

type AdminPopulated = {
  _id: string;
  name?: string;
  email?: string;
};

export type Society = {
  _id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  totalFlats: number;
  adminId?: AdminPopulated | string | null;
  isActive: boolean;
  memberCount?: number;
};

type StatusFilter = "all" | "active" | "inactive";

const emptyForm = {
  name: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  totalFlats: "",
  adminEmail: "",
  isActive: true,
};

function isPopulatedAdmin(
  admin: Society["adminId"]
): admin is AdminPopulated {
  return (
    admin !== null &&
    admin !== undefined &&
    typeof admin === "object" &&
    "_id" in admin
  );
}

function adminLabel(s: Society, assignAdmin: string): string {
  if (!isPopulatedAdmin(s.adminId)) return assignAdmin;
  return s.adminId.email ?? s.adminId.name ?? assignAdmin;
}

interface SocietiesPageProps {
  dict: Dict;
  lang: string;
}

export function SocietiesPage({ dict, lang }: SocietiesPageProps) {
  const s = dict.societies;
  const c = dict.common;
  const a = dict.auth;
  const nav = dict.nav;

  const [societies, setSocieties] = useState<Society[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<Society | null>(null);

  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const statusItems = useMemo(
    () => ({
      all: c.all,
      active: c.active,
      inactive: c.inactive,
    }),
    [c.all, c.active, c.inactive]
  );

  const stateItems = useMemo(
    () =>
      Object.fromEntries(INDIAN_STATES.map((st) => [st.value, st.label])),
    []
  );

  const cityItems = useMemo(
    () =>
      Object.fromEntries(
        getCitiesForState(form.state).map((city) => [city, city])
      ),
    [form.state]
  );

  const loadSocieties = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/societies");
      const data = (await res.json()) as { societies?: Society[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? a.registerError);
      }
      setSocieties(data.societies ?? []);
    } catch (e) {
      const message = e instanceof Error ? e.message : a.registerError;
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [a.registerError]);

  useEffect(() => {
    void loadSocieties();
  }, [loadSocieties]);

  const filteredSocieties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return societies.filter((row) => {
      if (statusFilter === "active" && !row.isActive) return false;
      if (statusFilter === "inactive" && row.isActive) return false;
      if (!q) return true;
      const name = row.name.toLowerCase();
      const city = row.city.toLowerCase();
      return name.includes(q) || city.includes(q);
    });
  }, [societies, search, statusFilter]);

  const stats = useMemo(() => {
    const total = societies.length;
    const active = societies.filter((r) => r.isActive).length;
    const inactive = total - active;
    const members = societies.reduce(
      (acc, r) => acc + (typeof r.memberCount === "number" ? r.memberCount : 0),
      0
    );
    const flats = societies.reduce((acc, r) => acc + (r.totalFlats || 0), 0);
    return { total, active, inactive, members, flats };
  }, [societies]);

  const openAdd = () => {
    setForm(emptyForm);
    setAddOpen(true);
  };

  const openEdit = (soc: Society) => {
    setEditing(soc);
    setForm({
      name: soc.name,
      address: soc.address,
      city: soc.city,
      state: soc.state,
      pincode: soc.pincode,
      totalFlats: String(soc.totalFlats),
      adminEmail: isPopulatedAdmin(soc.adminId) ? (soc.adminId.email ?? "") : "",
      isActive: soc.isActive,
    });
    setEditOpen(true);
  };

  const parsePayload = () => {
    const totalFlats = Number.parseInt(form.totalFlats, 10);
    if (
      !form.name.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.pincode.trim()
    ) {
      toast.error(a.registerError);
      return null;
    }
    if (!Number.isFinite(totalFlats) || totalFlats < 1) {
      toast.error(a.registerError);
      return null;
    }
    return {
      name: form.name.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
      totalFlats,
      isActive: form.isActive,
      ...(form.adminEmail.trim() ? { adminEmail: form.adminEmail.trim() } : {}),
    };
  };

  const handleCreate = async () => {
    const payload = parsePayload();
    if (!payload) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/societies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? a.registerError);
      }
      toast.success(s.addSociety);
      setAddOpen(false);
      setForm(emptyForm);
      await loadSocieties();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : a.registerError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    const payload = parsePayload();
    if (!payload) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/societies/${editing._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? a.registerError);
      }
      toast.success(s.editSociety);
      setEditOpen(false);
      setEditing(null);
      setForm(emptyForm);
      await loadSocieties();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : a.registerError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (soc: Society) => {
    if (!window.confirm(s.confirmDelete)) return;
    try {
      const res = await fetch(`/api/societies/${soc._id}`, { method: "DELETE" });
      if (res.status === 204) {
        toast.success(s.deleteSociety);
        await loadSocieties();
        return;
      }
      const data = (await res.json()) as { error?: string };
      throw new Error(data.error ?? a.registerError);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : a.registerError);
    }
  };

  const renderFormFields = (idPrefix: string) => (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2 space-y-2">
        <Label htmlFor={`${idPrefix}-name`} className="text-xs text-muted-foreground">
          {s.societyName}
        </Label>
        <Input
          id={`${idPrefix}-name`}
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          autoComplete="organization"
          className="h-10 w-full"
        />
      </div>
      <div className="sm:col-span-2 space-y-2">
        <Label
          htmlFor={`${idPrefix}-address`}
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          {s.address}
        </Label>
        <Input
          id={`${idPrefix}-address`}
          value={form.address}
          onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          autoComplete="street-address"
          className="h-10 w-full"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-state`} className="text-xs text-muted-foreground">
          {s.state}
        </Label>
        <Select
          value={form.state || undefined}
          items={stateItems}
          onValueChange={(v) => setForm((f) => ({ ...f, state: v ?? "", city: "" }))}
        >
          <SelectTrigger id={`${idPrefix}-state`} className="h-10 w-full">
            <SelectValue placeholder={s.state} />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            {INDIAN_STATES.map((st) => (
              <SelectItem key={st.value} value={st.value}>
                {st.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-city`} className="text-xs text-muted-foreground">
          {s.city}
        </Label>
        <Select
          value={form.city || undefined}
          items={cityItems}
          onValueChange={(v) => setForm((f) => ({ ...f, city: v ?? "" }))}
          disabled={!form.state}
        >
          <SelectTrigger id={`${idPrefix}-city`} className="h-10 w-full">
            <SelectValue placeholder={form.state ? s.city : "—"} />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            {getCitiesForState(form.state).map((city) => (
              <SelectItem key={city} value={city}>
                {city}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-pin`} className="text-xs text-muted-foreground">
          {s.pincode}
        </Label>
        <Input
          id={`${idPrefix}-pin`}
          value={form.pincode}
          onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))}
          inputMode="numeric"
          autoComplete="postal-code"
          className="h-10 w-full"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-flats`} className="text-xs text-muted-foreground">
          {s.totalFlats}
        </Label>
        <Input
          id={`${idPrefix}-flats`}
          type="number"
          min={1}
          value={form.totalFlats}
          onChange={(e) => setForm((f) => ({ ...f, totalFlats: e.target.value }))}
          className="h-10 w-full tabular-nums"
        />
      </div>
      <div className="sm:col-span-2 space-y-2">
        <Label htmlFor={`${idPrefix}-status`} className="text-xs text-muted-foreground">
          {c.status}
        </Label>
        <Select
          value={form.isActive ? "active" : "inactive"}
          items={{ active: c.active, inactive: c.inactive }}
          onValueChange={(v) => setForm((f) => ({ ...f, isActive: v === "active" }))}
        >
          <SelectTrigger id={`${idPrefix}-status`} className="h-10 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">{c.active}</SelectItem>
            <SelectItem value="inactive">{c.inactive}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="sm:col-span-2 space-y-2">
        <Label htmlFor={`${idPrefix}-admin`} className="text-xs text-muted-foreground">
          <UserCheck className="inline size-3.5 mr-1" aria-hidden />
          {s.assignAdmin}
        </Label>
        <Input
          id={`${idPrefix}-admin`}
          type="email"
          value={form.adminEmail}
          onChange={(e) => setForm((f) => ({ ...f, adminEmail: e.target.value }))}
          placeholder={a.email}
          autoComplete="email"
          className="h-10 w-full"
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <Building2 className="w-3.5 h-3.5" />
              {nav.societies}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {s.title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {lang === "en"
                ? "Register, configure and audit every cooperative housing society you manage."
                : "तुम्ही व्यवस्थापित करत असलेली प्रत्येक सहकारी गृहनिर्माण संस्था नोंदवा व व्यवस्थापित करा."}
            </p>
          </div>
          <Button onClick={openAdd} className="gap-2" size="lg">
            <Plus className="w-4 h-4" aria-hidden />
            {s.addSociety}
          </Button>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-violet-500/15 to-violet-500/5 p-4 ring-1 ring-violet-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Building2 className="w-4 h-4 text-violet-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-700">
              {lang === "en" ? "Total" : "एकूण"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums text-foreground">{stats.total}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "societies registered" : "नोंदणीकृत सोसायट्या"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 p-4 ring-1 ring-emerald-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              {c.active}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums text-foreground">{stats.active}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "currently operational" : "सध्या कार्यरत"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-sky-500/15 to-sky-500/5 p-4 ring-1 ring-sky-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Users className="w-4 h-4 text-sky-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
              {nav.members}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums text-foreground">{stats.members}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "across all societies" : "सर्व सोसायट्यांमधून"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-amber-500/15 to-amber-500/5 p-4 ring-1 ring-amber-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Home className="w-4 h-4 text-amber-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
              {s.totalFlats}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums text-foreground">{stats.flats}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "total flats" : "एकूण सदनिका"}
            </div>
          </div>
        </Card>
      </div>

      {/* Filter panel */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <Label className="mb-1 block text-xs text-muted-foreground">
              <UserCheck className="inline w-3 h-3 mr-1" />
              {c.status}
            </Label>
            <Select
              value={statusFilter}
              items={statusItems}
              onValueChange={(v) => setStatusFilter(v as StatusFilter)}
            >
              <SelectTrigger className="h-10 w-full">
                <SelectValue placeholder={c.status} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{c.all}</SelectItem>
                <SelectItem value="active">{c.active}</SelectItem>
                <SelectItem value="inactive">{c.inactive}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-8">
            <Label className="mb-1 block text-xs text-muted-foreground">{c.search}</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === "en"
                    ? "Search by name or city…"
                    : "नाव किंवा शहरानुसार शोधा…"
                }
                className="h-10 w-full pl-9"
              />
            </div>
          </div>
        </div>
      </Card>

      {loadError && (
        <p className="text-sm text-destructive" role="alert">
          {loadError}
        </p>
      )}

      {/* Table */}
      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {s.societyName}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {s.city}
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {s.totalFlats}
              </TableHead>
              <TableHead className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">
                {s.admin}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {c.status}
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
                    {c.loading}
                  </div>
                </TableCell>
              </TableRow>
            ) : societies.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <Building2 className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">{s.noSocieties}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "en"
                      ? "Add your first society to get started."
                      : "सुरू करण्यासाठी पहिली सोसायटी जोडा."}
                  </p>
                  <Button onClick={openAdd} size="sm" className="mt-4 gap-1.5">
                    <Plus className="w-3.5 h-3.5" />
                    {s.addSociety}
                  </Button>
                </TableCell>
              </TableRow>
            ) : filteredSocieties.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <Search className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">{c.noResults}</p>
                </TableCell>
              </TableRow>
            ) : (
              filteredSocieties.map((row) => (
                <TableRow key={row._id} className="group">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500/20 to-violet-500/5 ring-1 ring-violet-500/20">
                        <Building2 className="w-4 h-4 text-violet-600" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-foreground truncate">{row.name}</div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          <MapPin className="inline h-3 w-3 mr-0.5" />
                          {row.address || "—"}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{row.city}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums text-sm">
                    {row.totalFlats}
                  </TableCell>
                  <TableCell className="hidden max-w-[220px] truncate text-sm text-muted-foreground md:table-cell">
                    {adminLabel(row, s.assignAdmin)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      {row.isActive ? (
                        <Badge
                          variant="outline"
                          className="gap-1.5 border-emerald-500/20 bg-emerald-500/10 text-emerald-700"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {c.active}
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="gap-1.5 border-amber-500/20 bg-amber-500/10 text-amber-700"
                        >
                          <PowerOff className="w-3 h-3" />
                          {c.inactive}
                        </Badge>
                      )}
                      <Badge
                        variant="outline"
                        className="gap-1.5 border-sky-500/20 bg-sky-500/10 text-sky-700 tabular-nums font-normal"
                        title={nav.members}
                      >
                        <Users className="w-3 h-3" />
                        {typeof row.memberCount === "number" ? row.memberCount : "—"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100 data-[popup-open]:opacity-100"
                            aria-label={c.actions}
                          />
                        }
                      >
                        <MoreHorizontal className="size-4 shrink-0" aria-hidden />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="min-w-[160px]">
                        <DropdownMenuItem className="gap-2" onClick={() => openEdit(row)}>
                          <Pencil className="size-4 shrink-0" aria-hidden />
                          {c.edit}
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="gap-2">
                          <Link href={`/${lang}/dashboard/societies/${row._id}/setup`}>
                            <Settings2 className="size-4 shrink-0" aria-hidden />
                            {lang === "en" ? "Setup" : "सेटअप"}
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          className="gap-2"
                          onClick={() => void handleDelete(row)}
                        >
                          <Trash2 className="size-4 shrink-0" aria-hidden />
                          {c.delete}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Add dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg gap-6" showCloseButton>
          <DialogHeader>
            <DialogTitle>{s.addSociety}</DialogTitle>
          </DialogHeader>
          {renderFormFields("add-soc")}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddOpen(false)}
              disabled={submitting}
            >
              {c.cancel}
            </Button>
            <Button
              type="button"
              className="gap-2"
              onClick={() => void handleCreate()}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {submitting ? c.loading : c.submit}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) {
            setEditing(null);
            setForm(emptyForm);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg gap-6" showCloseButton>
          <DialogHeader>
            <DialogTitle>{s.editSociety}</DialogTitle>
          </DialogHeader>
          {renderFormFields("edit-soc")}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditOpen(false);
                setEditing(null);
                setForm(emptyForm);
              }}
              disabled={submitting}
            >
              {c.cancel}
            </Button>
            <Button
              type="button"
              className="gap-2"
              onClick={() => void handleUpdate()}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {submitting ? c.loading : c.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
