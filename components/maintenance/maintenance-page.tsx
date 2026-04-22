"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wrench,
  Plus,
  IndianRupee,
  MoreHorizontal,
  Check,
  Loader2,
  Search,
  Building2,
  Calendar,
  CircleCheck,
  Clock,
  AlertTriangle,
  ReceiptText,
  Filter,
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
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useSocieties } from "@/lib/hooks/use-societies";
import { formatINR } from "@/lib/accounting/num-to-words";

type BillStatus = "pending" | "paid" | "overdue";

type PopulatedMember = {
  _id?: string;
  name?: string;
  flatNumber?: string;
};

export type MaintenanceBillRow = {
  _id: string;
  flatNumber: string;
  amount: number;
  month: number;
  year: number;
  dueDate: string;
  status: BillStatus;
  memberId?: PopulatedMember | string;
  societyId?: { _id: string; name?: string } | string;
};

interface MaintenancePageProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
}

const ADMIN_ROLES = new Set(["super_admin", "society_admin"]);

function pick(
  section: Record<string, string> | undefined,
  key: string,
  fallback: string
) {
  return section?.[key] ?? fallback;
}

function formatPeriod(month: number, year: number, locale: string) {
  const loc = locale === "mr" ? "mr-IN" : "en-IN";
  try {
    return new Date(year, month - 1, 1).toLocaleDateString(loc, {
      month: "short",
      year: "numeric",
    });
  } catch {
    return `${month}/${year}`;
  }
}

function formatDueDate(iso: string, locale: string) {
  const loc = locale === "mr" ? "mr-IN" : "en-IN";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleDateString(loc, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function memberName(bill: MaintenanceBillRow) {
  const m = bill.memberId;
  if (m && typeof m === "object" && m.name) return m.name;
  return "—";
}

const STATUS_META: Record<
  BillStatus,
  { badge: string; icon: React.ReactNode }
> = {
  pending: {
    badge: "bg-amber-500/10 text-amber-700 border-amber-500/20",
    icon: <Clock className="h-3.5 w-3.5 text-amber-600" />,
  },
  paid: {
    badge: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
    icon: <CircleCheck className="h-3.5 w-3.5 text-emerald-600" />,
  },
  overdue: {
    badge: "bg-rose-500/10 text-rose-700 border-rose-500/20",
    icon: <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />,
  },
};

export function MaintenancePage({ dict, lang, role }: MaintenancePageProps) {
  const isAdmin = ADMIN_ROLES.has(role);
  const maint = dict.maintenance;
  const c = dict.common;
  const a = dict.auth;

  const [bills, setBills] = useState<MaintenanceBillRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | BillStatus>("all");
  const [societyFilter, setSocietyFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<string>("all");

  const { societies } = useSocieties();

  const societyItems = useMemo(
    () => ({
      all: `${c.all ?? "All"} ${dict.nav?.societies ?? "Societies"}`,
      ...Object.fromEntries(societies.map((s) => [s._id, s.name])),
    }),
    [societies, c.all, dict.nav?.societies]
  );

  const statusItems = useMemo(
    () => ({
      all: c.all,
      pending: maint?.pending ?? "Pending",
      paid: maint?.paid ?? "Paid",
      overdue: maint?.overdue ?? "Overdue",
    }),
    [c.all, maint?.pending, maint?.paid, maint?.overdue]
  );

  const periodItems = useMemo(() => {
    const map: Record<string, string> = { all: c.all };
    const loc = lang === "mr" ? "mr-IN" : "en-IN";
    for (const b of bills) {
      const key = `${b.year}-${b.month}`;
      if (!map[key]) {
        try {
          map[key] = new Date(b.year, b.month - 1, 1).toLocaleDateString(loc, {
            month: "short",
            year: "numeric",
          });
        } catch {
          map[key] = `${b.month}/${b.year}`;
        }
      }
    }
    return map;
  }, [bills, c.all, lang]);

  const periodOptions = useMemo(() => {
    return Object.entries(periodItems)
      .filter(([k]) => k !== "all")
      .sort((a, b) => {
        const [ya, ma] = a[0].split("-").map(Number);
        const [yb, mb] = b[0].split("-").map(Number);
        return yb - ya || mb - ma;
      });
  }, [periodItems]);

  const [amount, setAmount] = useState("");
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [dueDate, setDueDate] = useState("");
  const [generateForAll, setGenerateForAll] = useState(true);

  const monthItems = useMemo(() => {
    const obj: Record<string, string> = {};
    for (let i = 1; i <= 12; i++) obj[String(i)] = String(i);
    return obj;
  }, []);

  const loadBills = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/maintenance");
      const data = await res.json();
      if (!res.ok) {
        toast.error(
          pick(
            dict.maintenance,
            "loadError",
            "Could not load maintenance bills."
          )
        );
        return;
      }
      setBills(
        (data.bills ?? []).map((b: MaintenanceBillRow & { _id: unknown }) => ({
          ...b,
          _id: String(b._id),
        }))
      );
    } catch {
      toast.error(
        pick(
          dict.maintenance,
          "loadError",
          "Could not load maintenance bills."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [dict]);

  useEffect(() => {
    loadBills();
  }, [loadBills]);

  useEffect(() => {
    if (!generateOpen) return;
    const now = new Date();
    const y = now.getFullYear();
    const mo = now.getMonth() + 1;
    const last = new Date(y, mo, 0);
    const iso = `${y}-${String(mo).padStart(2, "0")}-${String(last.getDate()).padStart(2, "0")}`;
    setDueDate((d) => (d ? d : iso));
  }, [generateOpen]);

  const stats = useMemo(() => {
    let totalAmount = 0;
    let paidAmount = 0;
    let pendingAmount = 0;
    let overdueAmount = 0;
    let totalCount = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;
    for (const b of bills) {
      totalAmount += b.amount;
      totalCount++;
      if (b.status === "paid") {
        paidAmount += b.amount;
        paidCount++;
      } else if (b.status === "overdue") {
        overdueAmount += b.amount;
        overdueCount++;
      } else {
        pendingAmount += b.amount;
        pendingCount++;
      }
    }
    return {
      totalAmount,
      paidAmount,
      pendingAmount,
      overdueAmount,
      totalCount,
      paidCount,
      pendingCount,
      overdueCount,
    };
  }, [bills]);

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (societyFilter !== "all") {
        const sid = b.societyId;
        const socId =
          sid && typeof sid === "object" && "_id" in sid
            ? sid._id
            : String(sid ?? "");
        if (socId !== societyFilter) return false;
      }
      if (periodFilter !== "all") {
        const key = `${b.year}-${b.month}`;
        if (key !== periodFilter) return false;
      }
      if (!q) return true;
      const flat = (b.flatNumber ?? "").toLowerCase();
      const name = memberName(b).toLowerCase();
      return flat.includes(q) || name.includes(q);
    });
  }, [bills, search, statusFilter, societyFilter, periodFilter]);

  const statusPendingLabel = maint?.pending ?? "Pending";
  const statusPaidLabel = maint?.paid ?? "Paid";
  const statusOverdueLabel = maint?.overdue ?? "Overdue";

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number.parseFloat(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error(pick(maint, "invalidAmount", "Enter a valid amount."));
      return;
    }
    const mo = Number.parseInt(month, 10);
    const yr = Number.parseInt(year, 10);
    if (mo < 1 || mo > 12) {
      toast.error(
        pick(maint, "invalidMonth", "Choose a month between 1 and 12.")
      );
      return;
    }
    if (!dueDate) {
      toast.error(pick(maint, "invalidDueDate", "Choose a due date."));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amt,
          month: mo,
          year: yr,
          dueDate,
          generateForAll,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(
          data.error ??
            pick(maint, "generateError", "Could not generate bills.")
        );
        return;
      }
      const count = typeof data.count === "number" ? data.count : 1;
      toast.success(
        pick(maint, "generateSuccess", "Generated {count} bill(s).").replace(
          "{count}",
          String(count)
        )
      );
      setGenerateOpen(false);
      setAmount("");
      await loadBills();
    } catch {
      toast.error(pick(maint, "generateError", "Could not generate bills."));
    } finally {
      setSubmitting(false);
    }
  }

  async function markPaid(id: string) {
    setPayingId(id);
    try {
      const res = await fetch(`/api/maintenance/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "paid" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(
          data.error ?? pick(maint, "updateError", "Could not update bill.")
        );
        return;
      }
      toast.success(pick(maint, "markedPaid", "Bill marked as paid."));
      await loadBills();
    } catch {
      toast.error(pick(maint, "updateError", "Could not update bill."));
    } finally {
      setPayingId(null);
    }
  }

  function statusBadge(status: BillStatus) {
    const meta = STATUS_META[status];
    const label =
      status === "paid"
        ? statusPaidLabel
        : status === "overdue"
          ? statusOverdueLabel
          : statusPendingLabel;
    return (
      <Badge variant="outline" className={cn("gap-1.5 font-medium", meta.badge)}>
        {meta.icon}
        {label}
      </Badge>
    );
  }

  const generateForAllLabel = pick(
    maint,
    "generateForAll",
    "Generate for all members"
  );

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <Wrench className="w-3.5 h-3.5" />
              {lang === "en"
                ? "Billing · Maintenance"
                : "बिलिंग · देखभाल"}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {maint?.title ?? "Maintenance"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {pick(
                maint,
                "description",
                lang === "en"
                  ? "Generate monthly maintenance bills and track every rupee — paid, pending, or overdue."
                  : "मासिक देखभाल बिले तयार करा व प्रत्येक रुपयाचा मागोवा ठेवा — जमा, प्रलंबित किंवा थकित."
              )}
            </p>
          </div>
          {isAdmin && (
            <Button
              onClick={() => setGenerateOpen(true)}
              size="lg"
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              {maint?.generateBills ?? "Generate Bills"}
            </Button>
          )}
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-sky-500/15 to-sky-500/5 p-4 ring-1 ring-sky-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <ReceiptText className="w-4 h-4 text-sky-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
              {lang === "en" ? "Total Bills" : "एकूण बिले"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              {stats.totalCount}
            </div>
            <div className="text-[11px] text-muted-foreground">
              ₹{formatINR(stats.totalAmount)}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 p-4 ring-1 ring-emerald-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <CircleCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              {statusPaidLabel}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              ₹{formatINR(stats.paidAmount)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {stats.paidCount} {lang === "en" ? "collected" : "जमा"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-amber-500/15 to-amber-500/5 p-4 ring-1 ring-amber-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
              {statusPendingLabel}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              ₹{formatINR(stats.pendingAmount)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {stats.pendingCount} {lang === "en" ? "awaiting" : "प्रलंबित"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-rose-500/15 to-rose-500/5 p-4 ring-1 ring-rose-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">
              {statusOverdueLabel}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              ₹{formatINR(stats.overdueAmount)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {stats.overdueCount} {lang === "en" ? "past due" : "थकित"}
            </div>
          </div>
        </Card>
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
                    {c.all} {dict.nav?.societies ?? "Societies"}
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
              <Calendar className="inline w-3 h-3 mr-1" />
              {maint?.month ?? "Period"}
            </Label>
            <Select
              value={periodFilter}
              onValueChange={(v) => setPeriodFilter(v ?? "all")}
              items={periodItems}
            >
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{c.all}</SelectItem>
                {periodOptions.map(([k, label]) => (
                  <SelectItem key={k} value={k}>
                    {label}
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
              <Filter className="inline w-3 h-3 mr-1" />
              {c.status}
            </Label>
            <Select
              value={statusFilter}
              onValueChange={(v) =>
                setStatusFilter((v ?? "all") as "all" | BillStatus)
              }
              items={statusItems}
            >
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{c.all}</SelectItem>
                <SelectItem value="pending">{statusPendingLabel}</SelectItem>
                <SelectItem value="paid">{statusPaidLabel}</SelectItem>
                <SelectItem value="overdue">{statusOverdueLabel}</SelectItem>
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
              {c.search}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={pick(
                  maint,
                  "searchPlaceholder",
                  lang === "en"
                    ? "Search by flat or member name…"
                    : "फ्लॅट किंवा सभासद नावाने शोधा…"
                )}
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
                {maint?.flatNumber ?? "Flat"}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {pick(maint, "memberName", a?.name ?? "Member")}
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {c?.amount ?? "Amount"}
              </TableHead>
              <TableHead className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">
                {`${maint?.month ?? "Month"} / ${maint?.year ?? "Year"}`}
              </TableHead>
              <TableHead className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">
                {maint?.dueDate ?? "Due Date"}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {c?.status ?? "Status"}
              </TableHead>
              <TableHead className="w-24 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {c?.actions ?? "Actions"}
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
                    {c?.loading}
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredBills.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <Wrench className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {bills.length === 0
                      ? (maint?.noBills ?? "No bills yet")
                      : pick(maint, "noMatches", c?.noResults ?? "No results")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "en"
                      ? "Generate a monthly run to populate bills for every flat."
                      : "प्रत्येक फ्लॅटसाठी बिले तयार करण्यासाठी मासिक रन चालवा."}
                  </p>
                  {isAdmin && bills.length === 0 && (
                    <Button
                      size="sm"
                      className="mt-4 gap-1.5"
                      onClick={() => setGenerateOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {maint?.generateBills ?? "Generate Bills"}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filteredBills.map((bill) => {
                const canPay =
                  bill.status === "pending" || bill.status === "overdue";
                return (
                  <TableRow key={bill._id} className="group">
                    <TableCell className="font-mono text-xs font-medium">
                      {bill.flatNumber}
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="font-medium">{memberName(bill)}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm font-semibold tabular-nums">
                      ₹{formatINR(bill.amount)}
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                      {formatPeriod(bill.month, bill.year, lang)}
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                      {formatDueDate(bill.dueDate, lang)}
                    </TableCell>
                    <TableCell>{statusBadge(bill.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {role === "member" && canPay && (
                          <Button
                            size="sm"
                            disabled={payingId === bill._id}
                            onClick={() => markPaid(bill._id)}
                            className="gap-1.5"
                          >
                            {payingId === bill._id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <IndianRupee className="size-3.5" />
                            )}
                            {maint?.payNow ?? "Pay Now"}
                          </Button>
                        )}
                        {isAdmin && canPay && (
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              disabled={payingId === bill._id}
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
                                  aria-label={
                                    maint?.actionsMenu ?? "Row actions"
                                  }
                                >
                                  {payingId === bill._id ? (
                                    <Loader2 className="size-4 animate-spin" />
                                  ) : (
                                    <MoreHorizontal className="size-4" />
                                  )}
                                </Button>
                              }
                            />
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => markPaid(bill._id)}
                                className="gap-2"
                              >
                                <Check className="size-4" />
                                {maint?.markPaid ?? "Mark as Paid"}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Generate bills dialog */}
      <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 ring-1 ring-emerald-500/30">
                <ReceiptText className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <DialogTitle>
                  {maint?.generateBills ?? "Generate Bills"}
                </DialogTitle>
                <DialogDescription>
                  {pick(
                    maint,
                    "generateDialogHint",
                    "Create maintenance bills for the selected period."
                  )}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <form onSubmit={handleGenerate} className="grid gap-4">
            <div className="grid gap-2">
              <Label
                htmlFor="maint-amount"
                className="text-xs text-muted-foreground"
              >
                {maint?.billAmount ?? "Bill Amount"}
              </Label>
              <Input
                id="maint-amount"
                type="number"
                min={1}
                step="1"
                inputMode="decimal"
                placeholder="5000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="h-10 w-full"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label className="text-xs text-muted-foreground">
                  {maint?.month ?? "Month"}
                </Label>
                <Select
                  value={month}
                  onValueChange={(v) => setMonth(v ?? month)}
                  items={monthItems}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((mo) => (
                      <SelectItem key={mo} value={String(mo)}>
                        {String(mo)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label
                  htmlFor="maint-year"
                  className="text-xs text-muted-foreground"
                >
                  {maint?.year ?? "Year"}
                </Label>
                <Input
                  id="maint-year"
                  type="number"
                  min={2000}
                  max={2100}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  required
                  className="h-10 w-full"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="maint-due"
                className="text-xs text-muted-foreground"
              >
                {maint?.dueDate ?? "Due Date"}
              </Label>
              <Input
                id="maint-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="h-10 w-full"
              />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border/80 bg-muted/30 px-3 py-2.5">
              <Label
                htmlFor="maint-all"
                className="cursor-pointer text-sm font-medium leading-snug"
              >
                {generateForAllLabel}
              </Label>
              <Switch
                id="maint-all"
                checked={generateForAll}
                onCheckedChange={setGenerateForAll}
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setGenerateOpen(false)}
              >
                {c?.cancel ?? "Cancel"}
              </Button>
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                {maint?.generateBills ?? "Generate Bills"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
