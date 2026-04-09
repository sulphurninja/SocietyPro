"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Loader2,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { DataToolbar } from "@/components/dashboard/data-toolbar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

export function SocietiesPage({ dict, lang: _lang }: SocietiesPageProps) {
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

  const inputClass =
    "h-10 bg-muted/30 border-border/60 transition-colors focus:bg-white focus-visible:ring-offset-0";

  const renderFormFields = (idPrefix: string) => (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2 space-y-2">
        <Label htmlFor={`${idPrefix}-name`}>{s.societyName}</Label>
        <Input
          id={`${idPrefix}-name`}
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          autoComplete="organization"
          className={inputClass}
        />
      </div>
      <div className="sm:col-span-2 space-y-2">
        <Label htmlFor={`${idPrefix}-address`} className="flex items-center gap-1.5">
          <MapPin className="size-3.5 text-muted-foreground shrink-0" aria-hidden />
          {s.address}
        </Label>
        <Input
          id={`${idPrefix}-address`}
          value={form.address}
          onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          autoComplete="street-address"
          className={inputClass}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-state`}>{s.state}</Label>
        <Select
          value={form.state || undefined}
          onValueChange={(v) => setForm((f) => ({ ...f, state: v ?? "", city: "" }))}
        >
          <SelectTrigger id={`${idPrefix}-state`} className={`${inputClass} w-full`}>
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
        <Label htmlFor={`${idPrefix}-city`}>{s.city}</Label>
        <Select
          value={form.city || undefined}
          onValueChange={(v) => setForm((f) => ({ ...f, city: v ?? "" }))}
          disabled={!form.state}
        >
          <SelectTrigger id={`${idPrefix}-city`} className={`${inputClass} w-full`}>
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
        <Label htmlFor={`${idPrefix}-pin`}>{s.pincode}</Label>
        <Input
          id={`${idPrefix}-pin`}
          value={form.pincode}
          onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))}
          inputMode="numeric"
          autoComplete="postal-code"
          className={inputClass}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-flats`}>{s.totalFlats}</Label>
        <Input
          id={`${idPrefix}-flats`}
          type="number"
          min={1}
          value={form.totalFlats}
          onChange={(e) => setForm((f) => ({ ...f, totalFlats: e.target.value }))}
          className={inputClass}
        />
      </div>
      <div className="sm:col-span-2 space-y-2">
        <Label htmlFor={`${idPrefix}-status`}>{c.status}</Label>
        <Select
          value={form.isActive ? "active" : "inactive"}
          onValueChange={(v) =>
            setForm((f) => ({ ...f, isActive: v === "active" }))
          }
        >
          <SelectTrigger
            id={`${idPrefix}-status`}
            className={`${inputClass} h-10 w-full`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">{c.active}</SelectItem>
            <SelectItem value="inactive">{c.inactive}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="sm:col-span-2 space-y-2">
        <Label htmlFor={`${idPrefix}-admin`}>{s.assignAdmin}</Label>
        <Input
          id={`${idPrefix}-admin`}
          type="email"
          value={form.adminEmail}
          onChange={(e) => setForm((f) => ({ ...f, adminEmail: e.target.value }))}
          placeholder={a.email}
          autoComplete="email"
          className={inputClass}
        />
      </div>
    </div>
  );

  const countLabel =
    !loading && societies.length > 0
      ? filteredSocieties.length === societies.length
        ? String(filteredSocieties.length)
        : `${filteredSocieties.length} / ${societies.length}`
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.title}
        description={dict.common.tagline}
        action={
          <Button type="button" onClick={openAdd} className="h-10 w-full gap-2 sm:w-auto">
            <Plus className="size-4 shrink-0" aria-hidden />
            {s.addSociety}
          </Button>
        }
      />

      <Card className="border-border/80 shadow-sm overflow-hidden">
        <CardHeader className="border-b border-border/60 bg-card pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                <Building2 className="size-5 text-primary shrink-0" aria-hidden />
                {s.title}
              </CardTitle>
              <p className="text-sm text-muted-foreground">{dict.dashboard.overview}</p>
            </div>
            {countLabel !== null && (
              <Badge
                variant="secondary"
                className="h-7 shrink-0 px-3 text-xs font-medium tabular-nums w-fit"
              >
                {countLabel}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {loadError && (
            <p className="mb-4 text-sm text-destructive" role="alert">
              {loadError}
            </p>
          )}

          {loading ? (
            <div className="space-y-4">
              <div className="h-9 max-w-sm rounded-md bg-muted animate-pulse" />
              <div className="h-10 w-36 rounded-md bg-muted animate-pulse" />
              <div className="rounded-xl border border-border/60 overflow-hidden">
                <div className="h-11 bg-muted/40 animate-pulse" />
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-14 border-t border-border/40 bg-muted/20 animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              <DataToolbar
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder={c.search}
              >
                <div className="flex flex-col gap-1.5 w-full sm:w-auto">
                  <Label htmlFor="society-status-filter" className="sr-only">
                    {c.status}
                  </Label>
                  <Select
                    value={statusFilter}
                    onValueChange={(v) => setStatusFilter(v as StatusFilter)}
                  >
                    <SelectTrigger
                      id="society-status-filter"
                      className="h-10 w-full sm:w-[160px] bg-muted/30 border-border/60 transition-colors focus:bg-white"
                    >
                      <SelectValue placeholder={c.status} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{c.all}</SelectItem>
                      <SelectItem value="active">{c.active}</SelectItem>
                      <SelectItem value="inactive">{c.inactive}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </DataToolbar>

              {societies.length === 0 ? (
                <div
                  className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/70 bg-muted/10 px-6 py-16 text-center"
                  role="status"
                >
                  <div className="flex size-12 items-center justify-center rounded-full bg-muted/50">
                    <Building2 className="size-6 text-muted-foreground" aria-hidden />
                  </div>
                  <p className="max-w-sm text-sm text-muted-foreground">{s.noSocieties}</p>
                </div>
              ) : filteredSocieties.length === 0 ? (
                <div
                  className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/70 bg-muted/10 px-6 py-16 text-center"
                  role="status"
                >
                  <div className="flex size-12 items-center justify-center rounded-full bg-muted/50">
                    <Building2 className="size-6 text-muted-foreground" aria-hidden />
                  </div>
                  <p className="max-w-sm text-sm text-muted-foreground">{c.noResults}</p>
                </div>
              ) : (
                <div className="rounded-xl border border-border/60 overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border/60 hover:bg-transparent bg-muted/30">
                        <TableHead className="h-12 min-w-[160px] pl-4 font-medium text-muted-foreground">
                          {s.societyName}
                        </TableHead>
                        <TableHead className="min-w-[120px] font-medium text-muted-foreground">
                          {s.city}
                        </TableHead>
                        <TableHead className="min-w-[100px] text-right font-medium text-muted-foreground">
                          {s.totalFlats}
                        </TableHead>
                        <TableHead className="min-w-[180px] font-medium text-muted-foreground hidden md:table-cell">
                          {s.admin}
                        </TableHead>
                        <TableHead className="min-w-[200px] font-medium text-muted-foreground">
                          {c.status}
                        </TableHead>
                        <TableHead className="w-[72px] pr-4 text-right font-medium text-muted-foreground">
                          {c.actions}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSocieties.map((row) => (
                        <TableRow
                          key={row._id}
                          className="border-border/40 transition-colors hover:bg-muted/30"
                        >
                          <TableCell className="pl-4 py-3.5 font-medium text-foreground">
                            {row.name}
                          </TableCell>
                          <TableCell className="py-3.5 text-muted-foreground">
                            {row.city}
                          </TableCell>
                          <TableCell className="py-3.5 text-right tabular-nums text-muted-foreground">
                            {row.totalFlats}
                          </TableCell>
                          <TableCell className="py-3.5 max-w-[220px] truncate text-muted-foreground hidden md:table-cell">
                            {adminLabel(row, s.assignAdmin)}
                          </TableCell>
                          <TableCell className="py-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge
                                variant={row.isActive ? "default" : "secondary"}
                                className="font-medium"
                              >
                                {row.isActive ? c.active : c.inactive}
                              </Badge>
                              <Badge
                                variant="outline"
                                className="border-border/80 bg-background/50 tabular-nums font-normal text-muted-foreground"
                                title={nav.members}
                              >
                                {typeof row.memberCount === "number"
                                  ? row.memberCount
                                  : "—"}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="py-3.5 pr-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                aria-label={c.actions}
                              >
                                <MoreHorizontal className="size-4 shrink-0" aria-hidden />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="min-w-[160px]">
                                <DropdownMenuItem
                                  className="gap-2"
                                  onClick={() => openEdit(row)}
                                >
                                  <Pencil className="size-4 shrink-0" aria-hidden />
                                  {c.edit}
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
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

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
              className="h-10"
              onClick={() => setAddOpen(false)}
              disabled={submitting}
            >
              {c.cancel}
            </Button>
            <Button
              type="button"
              className="h-10 gap-2"
              onClick={() => void handleCreate()}
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}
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
              className="h-10"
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
              className="h-10 gap-2"
              onClick={() => void handleUpdate()}
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}
              {submitting ? c.loading : c.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
