"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Loader2,
  Plus,
  Search,
  Building2,
  Filter,
  Tag,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CirclePlay,
  Flame,
  ArrowUpCircle,
  User,
  Calendar,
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

const STATUS_META: Record<
  ComplaintStatus,
  {
    badge: string;
    chip: string;
    accent: string;
    icon: React.ReactNode;
    statIcon: React.ReactNode;
  }
> = {
  open: {
    badge: "bg-amber-500/10 text-amber-700 border-amber-500/20",
    chip: "from-amber-500/15 to-amber-500/5 ring-amber-500/20",
    accent: "text-amber-700",
    icon: <CircleAlert className="h-3.5 w-3.5 text-amber-600" />,
    statIcon: <CircleAlert className="h-4 w-4 text-amber-600" />,
  },
  in_progress: {
    badge: "bg-sky-500/10 text-sky-700 border-sky-500/20",
    chip: "from-sky-500/15 to-sky-500/5 ring-sky-500/20",
    accent: "text-sky-700",
    icon: <CirclePlay className="h-3.5 w-3.5 text-sky-600" />,
    statIcon: <CirclePlay className="h-4 w-4 text-sky-600" />,
  },
  resolved: {
    badge: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
    chip: "from-emerald-500/15 to-emerald-500/5 ring-emerald-500/20",
    accent: "text-emerald-700",
    icon: <CircleCheck className="h-3.5 w-3.5 text-emerald-600" />,
    statIcon: <CircleCheck className="h-4 w-4 text-emerald-600" />,
  },
  closed: {
    badge: "bg-slate-500/10 text-slate-700 border-slate-500/20",
    chip: "from-slate-500/15 to-slate-500/5 ring-slate-500/20",
    accent: "text-slate-700",
    icon: <CircleDashed className="h-3.5 w-3.5 text-slate-600" />,
    statIcon: <CircleDashed className="h-4 w-4 text-slate-600" />,
  },
};

const PRIORITY_META: Record<
  ComplaintPriority,
  { badge: string; icon: React.ReactNode }
> = {
  low: {
    badge: "bg-slate-500/10 text-slate-700 border-slate-500/20",
    icon: <ArrowUpCircle className="h-3.5 w-3.5 text-slate-500 rotate-180" />,
  },
  medium: {
    badge: "bg-amber-500/10 text-amber-700 border-amber-500/20",
    icon: <ArrowUpCircle className="h-3.5 w-3.5 text-amber-600" />,
  },
  high: {
    badge: "bg-rose-500/10 text-rose-700 border-rose-500/20",
    icon: <Flame className="h-3.5 w-3.5 text-rose-600" />,
  },
};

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

export function ComplaintsPage({ dict, lang, role }: ComplaintsPageProps) {
  const c = dict.complaints;
  const common = dict.common;

  const locale = lang === "mr" ? "mr-IN" : "en-IN";
  const isMember = role === "member";
  const canManageStatus = isAdminRole(role);

  const { societies } = useSocieties();

  const societyItems = useMemo(
    () => ({
      all: `${common.all ?? "All"} ${dict.nav?.societies ?? "Societies"}`,
      ...Object.fromEntries(societies.map((s) => [s._id, s.name])),
    }),
    [societies, common.all, dict.nav?.societies]
  );

  const [complaints, setComplaints] = useState<ComplaintRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ComplaintStatus>(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | ComplaintCategory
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

  const statusItems = useMemo(
    () => ({
      all: common.all,
      open: c.open,
      in_progress: c.inProgress,
      resolved: c.resolved,
      closed: c.closed,
    }),
    [common.all, c.open, c.inProgress, c.resolved, c.closed]
  );

  const categoryItems = useMemo(
    () => ({
      all: common.all,
      maintenance: c.maintenanceCat,
      noise: c.noise,
      parking: c.parking,
      security: c.securityCat,
      cleanliness: c.cleanliness,
      other: c.otherCat,
    }),
    [
      common.all,
      c.maintenanceCat,
      c.noise,
      c.parking,
      c.securityCat,
      c.cleanliness,
      c.otherCat,
    ]
  );

  const categoryFormItems = useMemo(
    () => ({
      maintenance: c.maintenanceCat,
      noise: c.noise,
      parking: c.parking,
      security: c.securityCat,
      cleanliness: c.cleanliness,
      other: c.otherCat,
    }),
    [
      c.maintenanceCat,
      c.noise,
      c.parking,
      c.securityCat,
      c.cleanliness,
      c.otherCat,
    ]
  );

  const priorityFormItems = useMemo(
    () => ({ low: c.low, medium: c.medium, high: c.high }),
    [c.low, c.medium, c.high]
  );

  const rowStatusItems = useMemo(
    () => ({
      open: c.open,
      in_progress: c.inProgress,
      resolved: c.resolved,
      closed: c.closed,
    }),
    [c.open, c.inProgress, c.resolved, c.closed]
  );

  const filteredComplaints = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((row) => {
      if (q && !row.title.toLowerCase().includes(q)) return false;
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (categoryFilter !== "all" && row.category !== categoryFilter)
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
  }, [complaints, search, statusFilter, categoryFilter, societyFilter]);

  const stats = useMemo(() => {
    const s: Record<ComplaintStatus, number> = {
      open: 0,
      in_progress: 0,
      resolved: 0,
      closed: 0,
    };
    for (const row of complaints) {
      s[row.status]++;
    }
    return s;
  }, [complaints]);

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

  const statusTiles: Array<{
    key: ComplaintStatus;
    label: string;
    hint: string;
  }> = [
    {
      key: "open",
      label: c.open,
      hint: lang === "en" ? "awaiting triage" : "अद्याप पाहण्यास आले नाहीत",
    },
    {
      key: "in_progress",
      label: c.inProgress,
      hint: lang === "en" ? "being handled" : "कामकाज सुरू",
    },
    {
      key: "resolved",
      label: c.resolved,
      hint: lang === "en" ? "fixed" : "निराकरण",
    },
    {
      key: "closed",
      label: c.closed,
      hint: lang === "en" ? "archived" : "बंद",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-rose-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <AlertTriangle className="w-3.5 h-3.5" />
              {lang === "en"
                ? "Residents · Complaints"
                : "रहिवासी · तक्रारी"}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {c.title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {lang === "en"
                ? "Capture, prioritise and close resident grievances with a clear audit trail."
                : "रहिवाशांच्या तक्रारी नोंदवा, प्राधान्य द्या व स्पष्ट नोंदींसह निराकरण करा."}
            </p>
          </div>
          {isMember && (
            <Button
              onClick={() => setDialogOpen(true)}
              size="lg"
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              {c.addComplaint}
            </Button>
          )}
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {statusTiles.map(({ key, label, hint }) => {
          const meta = STATUS_META[key];
          return (
            <Card
              key={key}
              className={cn(
                "relative overflow-hidden border border-border/60 p-4 ring-1 bg-gradient-to-br",
                meta.chip
              )}
            >
              <div className="flex items-center justify-between">
                <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                  {meta.statIcon}
                </div>
                <span
                  className={cn(
                    "text-[10px] font-semibold uppercase tracking-wider",
                    meta.accent
                  )}
                >
                  {label}
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-semibold tabular-nums">
                  {stats[key]}
                </div>
                <div className="text-[11px] text-muted-foreground">{hint}</div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Filter panel */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {role === "super_admin" && societies.length > 0 && (
            <div className="md:col-span-3">
              <Label className="mb-1 block text-xs text-muted-foreground">
                <Building2 className="inline w-3 h-3 mr-1" />
                {dict.nav?.societies ?? "Societies"}
              </Label>
              <Select
                value={societyFilter}
                onValueChange={(v) => {
                  if (v) setSocietyFilter(v);
                }}
                items={societyItems}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {common.all} {dict.nav?.societies ?? "Societies"}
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
                ? "md:col-span-2"
                : "md:col-span-3"
            }
          >
            <Label className="mb-1 block text-xs text-muted-foreground">
              <Filter className="inline w-3 h-3 mr-1" />
              {common.status}
            </Label>
            <Select
              value={statusFilter}
              onValueChange={(v) =>
                setStatusFilter(v as "all" | ComplaintStatus)
              }
              items={statusItems}
            >
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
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
          </div>
          <div
            className={
              role === "super_admin" && societies.length > 0
                ? "md:col-span-2"
                : "md:col-span-3"
            }
          >
            <Label className="mb-1 block text-xs text-muted-foreground">
              <Tag className="inline w-3 h-3 mr-1" />
              {c.category}
            </Label>
            <Select
              value={categoryFilter}
              onValueChange={(v) =>
                setCategoryFilter(v as "all" | ComplaintCategory)
              }
              items={categoryItems}
            >
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{common.all}</SelectItem>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {categoryLabel(cat)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div
            className={
              role === "super_admin" && societies.length > 0
                ? "md:col-span-5"
                : "md:col-span-6"
            }
          >
            <Label className="mb-1 block text-xs text-muted-foreground">
              {common.search}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === "en"
                    ? "Search by complaint title…"
                    : "तक्रारीच्या शीर्षकाने शोधा…"
                }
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
                {c.complaintTitle}
              </TableHead>
              <TableHead className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground lg:table-cell">
                {c.category}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {c.priority}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {common.status}
              </TableHead>
              <TableHead className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground xl:table-cell">
                {c.raisedBy}
              </TableHead>
              <TableHead className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">
                {common.date}
              </TableHead>
              <TableHead className="w-44 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {common.actions}
              </TableHead>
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
                    {common.loading}
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredComplaints.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <AlertTriangle className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {complaints.length === 0 ? c.noComplaints : common.noResults}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "en"
                      ? "Residents can raise complaints from their dashboard."
                      : "रहिवासी त्यांच्या डॅशबोर्डवरून तक्रार नोंदवू शकतात."}
                  </p>
                  {isMember && complaints.length === 0 && (
                    <Button
                      size="sm"
                      className="mt-4 gap-1.5"
                      onClick={() => setDialogOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {c.addComplaint}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filteredComplaints.map((row) => {
                const statusMeta = STATUS_META[row.status];
                const priorityMeta = PRIORITY_META[row.priority];
                const societyName =
                  role === "super_admin"
                    ? getComplaintSocietyName(row, societies)
                    : null;
                return (
                  <TableRow key={row._id} className="group">
                    <TableCell className="max-w-xs">
                      <div className="font-medium text-foreground line-clamp-1">
                        {row.title}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {row.description}
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <Badge
                        variant="outline"
                        className="font-normal text-muted-foreground"
                      >
                        {categoryLabel(row.category)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("gap-1.5 font-medium", priorityMeta.badge)}
                      >
                        {priorityMeta.icon}
                        {priorityLabel(row.priority)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("gap-1.5 font-medium", statusMeta.badge)}
                      >
                        {statusMeta.icon}
                        {statusLabel(row.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">
                      <div className="inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 opacity-60" />
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate">
                            {formatRaisedBy(row)}
                          </span>
                          {societyName ? (
                            <span className="truncate text-[11px] text-muted-foreground/80">
                              {societyName}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground tabular-nums sm:table-cell">
                      <div className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 opacity-60" />
                        {formatDate(row.createdAt, locale)}
                      </div>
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
                          items={rowStatusItems}
                        >
                          <SelectTrigger
                            size="sm"
                            className="ml-auto h-9 w-[10rem] opacity-70 transition-opacity group-hover:opacity-100"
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
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Create complaint dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-rose-500/20 to-rose-500/5 ring-1 ring-rose-500/30">
                <AlertTriangle className="h-5 w-5 text-rose-600" />
              </div>
              <div>
                <DialogTitle>{c.addComplaint}</DialogTitle>
                <DialogDescription>{c.description}</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label
                htmlFor="complaint-title"
                className="text-xs text-muted-foreground"
              >
                {c.complaintTitle}
              </Label>
              <Input
                id="complaint-title"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder={c.complaintTitle}
                className="h-10 w-full"
              />
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="complaint-desc"
                className="text-xs text-muted-foreground"
              >
                {c.description}
              </Label>
              <Textarea
                id="complaint-desc"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                rows={4}
                placeholder={c.description}
                className="min-h-[100px] resize-y"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label
                  htmlFor="complaint-category"
                  className="text-xs text-muted-foreground"
                >
                  <Tag className="inline w-3 h-3 mr-1" />
                  {c.category}
                </Label>
                <Select
                  value={formCategory}
                  onValueChange={(v) =>
                    setFormCategory(v as ComplaintCategory)
                  }
                  items={categoryFormItems}
                >
                  <SelectTrigger
                    id="complaint-category"
                    className="h-10 w-full"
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
                <Label
                  htmlFor="complaint-priority"
                  className="text-xs text-muted-foreground"
                >
                  <Flame className="inline w-3 h-3 mr-1" />
                  {c.priority}
                </Label>
                <Select
                  value={formPriority}
                  onValueChange={(v) =>
                    setFormPriority(v as ComplaintPriority)
                  }
                  items={priorityFormItems}
                >
                  <SelectTrigger
                    id="complaint-priority"
                    className="h-10 w-full"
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
          <DialogFooter className="gap-2 sm:gap-0">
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
              className="gap-2"
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}
              {common.submit}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
