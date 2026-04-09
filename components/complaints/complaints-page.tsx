"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { DataToolbar } from "@/components/dashboard/data-toolbar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import { useSocieties } from "@/lib/hooks/use-societies";
import { cn } from "@/lib/utils";

type ComplaintCategory =
  | "maintenance"
  | "noise"
  | "parking"
  | "security"
  | "cleanliness"
  | "other";

type ComplaintStatus = "open" | "in_progress" | "resolved" | "closed";
type ComplaintPriority = "low" | "medium" | "high";

type PopulatedUser = {
  _id: string;
  name?: string;
  flatNumber?: string;
};

type PopulatedSociety = {
  _id: string;
  name?: string;
};

type ComplaintRow = {
  _id: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  createdAt: string;
  createdBy: PopulatedUser | string;
  societyId?: PopulatedSociety | string;
};

interface ComplaintsPageProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
}

const STATUS_ORDER: ComplaintStatus[] = [
  "open",
  "in_progress",
  "resolved",
  "closed",
];

const PRIORITY_ORDER: ComplaintPriority[] = ["low", "medium", "high"];

const CATEGORIES: ComplaintCategory[] = [
  "maintenance",
  "noise",
  "parking",
  "security",
  "cleanliness",
  "other",
];

function isAdminRole(role: string) {
  return role === "super_admin" || role === "society_admin";
}

function formatRaisedBy(c: ComplaintRow): string {
  const u = c.createdBy;
  if (u && typeof u === "object") {
    const parts = [u.name, u.flatNumber].filter(Boolean);
    return parts.length ? parts.join(" · ") : "—";
  }
  return "—";
}

function getComplaintSocietyName(
  row: ComplaintRow,
  societies: { _id: string; name: string }[]
): string | null {
  const sid = row.societyId;
  if (!sid) return null;
  if (typeof sid === "object" && sid !== null) {
    if (typeof sid.name === "string" && sid.name) return sid.name;
    const id = "_id" in sid ? String(sid._id) : "";
    const match = societies.find((s) => s._id === id);
    return match?.name ?? null;
  }
  const id = String(sid);
  const match = societies.find((s) => s._id === id);
  return match?.name ?? null;
}

function formatDate(iso: string, locale: string) {
  try {
    return new Date(iso).toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

function TableSkeletonRows({ cols }: { cols: number }) {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <TableRow key={i} className="hover:bg-transparent">
          {Array.from({ length: cols }).map((__, j) => (
            <TableCell key={j} className="py-3">
              <div
                className="h-4 w-full max-w-[8rem] animate-pulse rounded-md bg-muted"
                style={{ width: j === 0 ? "70%" : undefined }}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

function MobileCardSkeleton() {
  return (
    <div className="rounded-xl border border-border/60 bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="h-4 w-3/5 max-w-[14rem] animate-pulse rounded-md bg-muted" />
        <div className="h-6 w-16 shrink-0 animate-pulse rounded-full bg-muted" />
      </div>
      <div className="mt-3 flex gap-2">
        <div className="h-6 w-20 animate-pulse rounded-md bg-muted" />
        <div className="h-6 w-16 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="mt-3 space-y-2">
        <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

export function ComplaintsPage({ dict, lang, role }: ComplaintsPageProps) {
  const c = dict.complaints;
  const common = dict.common;

  const locale = lang === "mr" ? "mr-IN" : "en-IN";
  const isMember = role === "member";
  const canManageStatus = isAdminRole(role);

  const { societies } = useSocieties();

  const [complaints, setComplaints] = useState<ComplaintRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ComplaintStatus>(
    "all"
  );
  const [priorityFilter, setPriorityFilter] = useState<
    "all" | ComplaintPriority
  >("all");
  const [societyFilter, setSocietyFilter] = useState<string>("all");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCategory, setFormCategory] = useState<ComplaintCategory>("other");
  const [formPriority, setFormPriority] =
    useState<ComplaintPriority>("medium");

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/complaints");
      if (!res.ok) throw new Error("fetch_failed");
      const data = await res.json();
      setComplaints(data.complaints ?? []);
    } catch {
      toast.error(common.noResults ?? "Failed to load");
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  }, [common.noResults]);

  useEffect(() => {
    void loadComplaints();
  }, [loadComplaints]);

  const categoryLabel = useCallback(
    (cat: ComplaintCategory) => {
      const map: Record<ComplaintCategory, string> = {
        maintenance: c.maintenanceCat,
        noise: c.noise,
        parking: c.parking,
        security: c.securityCat,
        cleanliness: c.cleanliness,
        other: c.otherCat,
      };
      return map[cat] ?? cat;
    },
    [c]
  );

  const statusLabel = useCallback(
    (s: ComplaintStatus) => {
      const map: Record<ComplaintStatus, string> = {
        open: c.open,
        in_progress: c.inProgress,
        resolved: c.resolved,
        closed: c.closed,
      };
      return map[s] ?? s;
    },
    [c]
  );

  const priorityLabel = useCallback(
    (p: ComplaintPriority) => {
      const map: Record<ComplaintPriority, string> = {
        low: c.low,
        medium: c.medium,
        high: c.high,
      };
      return map[p] ?? p;
    },
    [c]
  );

  const filteredComplaints = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((row) => {
      if (q && !row.title.toLowerCase().includes(q)) return false;
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (priorityFilter !== "all" && row.priority !== priorityFilter)
        return false;
      if (societyFilter !== "all") {
        const sid = row.societyId;
        const socId =
          sid && typeof sid === "object" && "_id" in sid
            ? String(sid._id)
            : String(sid ?? "");
        if (socId !== societyFilter) return false;
      }
      return true;
    });
  }, [complaints, search, statusFilter, priorityFilter, societyFilter]);

  const statusBadgeClass = (s: ComplaintStatus) =>
    cn(
      "border font-medium",
      s === "open" && "border-amber-200 bg-amber-50 text-amber-700",
      s === "in_progress" &&
        "border-blue-200 bg-blue-50 text-blue-700",
      s === "resolved" &&
        "border-emerald-200 bg-emerald-50 text-emerald-700",
      s === "closed" &&
        "border-slate-200 bg-slate-50 text-slate-700"
    );

  const priorityBadgeClass = (p: ComplaintPriority) =>
    cn(
      "border font-medium",
      p === "low" && "border-slate-200 bg-slate-50 text-slate-700",
      p === "medium" && "border-amber-200 bg-amber-50 text-amber-700",
      p === "high" && "border-red-200 bg-red-50 text-red-700"
    );

  const resetForm = () => {
    setFormTitle("");
    setFormDescription("");
    setFormCategory("other");
    setFormPriority("medium");
  };

  const handleCreateComplaint = async () => {
    if (!formTitle.trim()) {
      toast.error(c.complaintTitle);
      return;
    }
    if (!formDescription.trim()) {
      toast.error(c.description);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formTitle.trim(),
          description: formDescription.trim(),
          category: formCategory,
          priority: formPriority,
        }),
      });
      if (!res.ok) throw new Error("post_failed");
      toast.success(common.add);
      setDialogOpen(false);
      resetForm();
      await loadComplaints();
    } catch {
      toast.error(common.noResults ?? "Failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: ComplaintStatus) => {
    try {
      const res = await fetch(`/api/complaints/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("patch_failed");
      toast.success(common.save);
      setComplaints((prev) =>
        prev.map((x) => (x._id === id ? { ...x, status } : x))
      );
    } catch {
      toast.error(common.noResults ?? "Failed");
    }
  };

  const headerTitle = loading
    ? c.title
    : `${c.title} (${complaints.length})`;

  const headerDescription = loading
    ? common.loading
    : filteredComplaints.length !== complaints.length
      ? `${filteredComplaints.length} / ${complaints.length}`
      : undefined;

  const tableColCount = 7;

  return (
    <div className="space-y-6">
      <PageHeader
        title={headerTitle}
        description={headerDescription}
        action={
          isMember ? (
            <Button
              onClick={() => setDialogOpen(true)}
              className="gap-2 shadow-sm"
            >
              <Plus className="size-4" aria-hidden />
              {c.addComplaint}
            </Button>
          ) : undefined
        }
      />

      <Card className="border-border/60 shadow-sm">
        <CardHeader className="space-y-1 border-b border-border/60 bg-muted/20 pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400">
                <AlertTriangle className="size-4" aria-hidden />
              </div>
              <div>
                <CardTitle className="text-lg font-semibold tracking-tight">
                  {c.title}
                </CardTitle>
                {!loading &&
                  complaints.length > 0 &&
                  filteredComplaints.length !== complaints.length && (
                    <CardDescription>
                      {filteredComplaints.length} / {complaints.length}
                    </CardDescription>
                  )}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <DataToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder={`${common.search} ${c.complaintTitle.toLowerCase()}`}
          >
            <Select
              value={statusFilter}
              onValueChange={(v) =>
                setStatusFilter(v as "all" | ComplaintStatus)
              }
            >
              <SelectTrigger
                className="h-9 w-[min(100%,11rem)] bg-background"
                aria-label={common.status}
              >
                <SelectValue placeholder={common.status} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{common.all}</SelectItem>
                {STATUS_ORDER.map((s) => (
                  <SelectItem key={s} value={s}>
                    {statusLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={priorityFilter}
              onValueChange={(v) =>
                setPriorityFilter(v as "all" | ComplaintPriority)
              }
            >
              <SelectTrigger
                className="h-9 w-[min(100%,10rem)] bg-background"
                aria-label={c.priority}
              >
                <SelectValue placeholder={c.priority} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{common.all}</SelectItem>
                {PRIORITY_ORDER.map((p) => (
                  <SelectItem key={p} value={p}>
                    {priorityLabel(p)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {role === "super_admin" && societies.length > 0 && (
              <Select
                value={societyFilter}
                onValueChange={(v) => {
                  if (v) setSocietyFilter(v);
                }}
              >
                <SelectTrigger className="h-9 w-full min-w-[11rem] sm:w-48 bg-muted/30 border-border/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {common.all} Societies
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

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-lg border border-border/60 md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-border/60 hover:bg-transparent">
                  {[
                    c.complaintTitle,
                    c.category,
                    c.priority,
                    common.status,
                    c.raisedBy,
                    common.date,
                    common.actions,
                  ].map((label, idx) => (
                    <TableHead
                      key={label}
                      className={cn(
                        "bg-muted/30 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
                        idx === 1 && "hidden lg:table-cell",
                        idx === 4 && "hidden xl:table-cell"
                      )}
                    >
                      {label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableSkeletonRows cols={tableColCount} />
                ) : filteredComplaints.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={tableColCount}
                      className="h-36 text-center"
                    >
                      <div className="flex flex-col items-center justify-center gap-2 py-4 text-muted-foreground">
                        <div className="flex size-10 items-center justify-center rounded-full bg-muted/50">
                          <AlertTriangle
                            className="size-5 opacity-60"
                            aria-hidden
                          />
                        </div>
                        <p className="text-sm font-medium text-foreground/80">
                          {c.noComplaints}
                        </p>
                        {isMember && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="mt-1 gap-1.5"
                            onClick={() => setDialogOpen(true)}
                          >
                            <Plus className="size-3.5" />
                            {c.addComplaint}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredComplaints.map((row) => {
                    const societyName =
                      role === "super_admin"
                        ? getComplaintSocietyName(row, societies)
                        : null;
                    return (
                      <TableRow
                        key={row._id}
                        className="border-border/60 transition-colors hover:bg-muted/40"
                      >
                        <TableCell className="max-w-[220px] font-medium">
                          <span className="line-clamp-2">{row.title}</span>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <Badge variant="outline" className="font-normal">
                            {categoryLabel(row.category)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "font-normal",
                              priorityBadgeClass(row.priority)
                            )}
                          >
                            {priorityLabel(row.priority)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "font-normal",
                              statusBadgeClass(row.status)
                            )}
                          >
                            {statusLabel(row.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground xl:table-cell">
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="truncate">
                              {formatRaisedBy(row)}
                            </span>
                            {societyName ? (
                              <span className="truncate text-xs text-muted-foreground/85">
                                {societyName}
                              </span>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground text-sm">
                          {formatDate(row.createdAt, locale)}
                        </TableCell>
                        <TableCell className="text-right">
                          {canManageStatus ? (
                            <Select
                              value={row.status}
                              onValueChange={(v) =>
                                void handleStatusChange(
                                  row._id,
                                  v as ComplaintStatus
                                )
                              }
                            >
                              <SelectTrigger
                                size="sm"
                                className="ml-auto h-8 w-[min(100%,9.5rem)]"
                                aria-label={common.status}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent align="end">
                                {STATUS_ORDER.map((s) => (
                                  <SelectItem key={s} value={s}>
                                    {statusLabel(s)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className="text-muted-foreground text-xs">
                              —
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {loading ? (
              <>
                <MobileCardSkeleton />
                <MobileCardSkeleton />
                <MobileCardSkeleton />
              </>
            ) : filteredComplaints.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/70 bg-muted/20 px-4 py-12 text-center">
                <AlertTriangle
                  className="size-8 text-muted-foreground/50"
                  aria-hidden
                />
                <p className="text-sm font-medium text-muted-foreground">
                  {c.noComplaints}
                </p>
                {isMember && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => setDialogOpen(true)}
                  >
                    <Plus className="size-3.5" />
                    {c.addComplaint}
                  </Button>
                )}
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {filteredComplaints.map((row) => {
                  const societyName =
                    role === "super_admin"
                      ? getComplaintSocietyName(row, societies)
                      : null;
                  return (
                    <li key={row._id}>
                      <Card className="border-border/60 shadow-sm transition-shadow hover:shadow-md">
                        <CardContent className="space-y-3 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <p className="font-semibold leading-snug text-foreground">
                              {row.title}
                            </p>
                            <Badge
                              variant="outline"
                              className={cn(
                                "shrink-0 font-normal",
                                statusBadgeClass(row.status)
                              )}
                            >
                              {statusLabel(row.status)}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="outline" className="font-normal">
                              {categoryLabel(row.category)}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={cn(
                                "font-normal",
                                priorityBadgeClass(row.priority)
                              )}
                            >
                              {priorityLabel(row.priority)}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {c.raisedBy}: {formatRaisedBy(row)}
                          </p>
                          {societyName ? (
                            <p className="text-xs text-muted-foreground/85">
                              {societyName}
                            </p>
                          ) : null}
                          <p className="text-xs text-muted-foreground">
                            {common.date}:{" "}
                            {formatDate(row.createdAt, locale)}
                          </p>
                          {canManageStatus && (
                            <Select
                              value={row.status}
                              onValueChange={(v) =>
                                void handleStatusChange(
                                  row._id,
                                  v as ComplaintStatus
                                )
                              }
                            >
                              <SelectTrigger
                                className="h-9 w-full"
                                aria-label={common.status}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {STATUS_ORDER.map((s) => (
                                  <SelectItem key={s} value={s}>
                                    {statusLabel(s)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        </CardContent>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="gap-0 border-border/60 p-0 sm:max-w-md overflow-hidden">
          <DialogHeader className="space-y-1 border-b border-border/60 bg-muted/20 px-6 py-5 text-left">
            <DialogTitle className="text-lg">{c.addComplaint}</DialogTitle>
            <DialogDescription>{c.description}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 px-6 py-6">
            <div className="grid gap-2">
              <Label htmlFor="complaint-title">{c.complaintTitle}</Label>
              <Input
                id="complaint-title"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder={c.complaintTitle}
                className="bg-background"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="complaint-desc">{c.description}</Label>
              <Textarea
                id="complaint-desc"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                rows={4}
                placeholder={c.description}
                className="min-h-[100px] resize-y bg-background"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="complaint-category">{c.category}</Label>
                <Select
                  value={formCategory}
                  onValueChange={(v) =>
                    setFormCategory(v as ComplaintCategory)
                  }
                >
                  <SelectTrigger
                    id="complaint-category"
                    className="bg-background w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {categoryLabel(cat)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="complaint-priority">{c.priority}</Label>
                <Select
                  value={formPriority}
                  onValueChange={(v) =>
                    setFormPriority(v as ComplaintPriority)
                  }
                >
                  <SelectTrigger
                    id="complaint-priority"
                    className="bg-background w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITY_ORDER.map((p) => (
                      <SelectItem key={p} value={p}>
                        {priorityLabel(p)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 border-t border-border/60 bg-muted/10 px-6 py-4 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDialogOpen(false);
                resetForm();
              }}
              disabled={submitting}
            >
              {common.cancel}
            </Button>
            <Button
              type="button"
              onClick={() => void handleCreateComplaint()}
              disabled={submitting}
              className="min-w-[7rem] gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  {common.loading}
                </>
              ) : (
                common.submit
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
