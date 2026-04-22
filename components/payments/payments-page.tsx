"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CreditCard,
  Eye,
  Receipt,
  Search,
  Building2,
  Wallet,
  TrendingUp,
  CalendarDays,
  Clock,
  Sparkles,
  User,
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
import { useSocieties } from "@/lib/hooks/use-societies";
import { formatINR } from "@/lib/accounting/num-to-words";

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
  status: "pending" | "paid" | "overdue";
  paidAt?: string;
  memberId: PopulatedMember | string;
  societyId?: { _id: string; name?: string } | string;
};

function isPopulatedMember(
  memberId: MaintenanceBillRow["memberId"]
): memberId is PopulatedMember {
  return typeof memberId === "object" && memberId !== null;
}

function formatPaidAt(iso: string | undefined, localeTag: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(localeTag, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

function formatBillPeriod(month: number, year: number, localeTag: string) {
  const safeMonth = Math.min(12, Math.max(1, month));
  const d = new Date(year, safeMonth - 1, 1);
  return new Intl.DateTimeFormat(localeTag, {
    month: "long",
    year: "numeric",
  }).format(d);
}

function memberNameFromBill(bill: MaintenanceBillRow) {
  if (isPopulatedMember(bill.memberId) && bill.memberId.name) {
    return bill.memberId.name;
  }
  return "—";
}

export function PaymentsPage({
  dict,
  lang,
  role,
}: {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
}) {
  const [bills, setBills] = useState<MaintenanceBillRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [societyFilter, setSocietyFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [receiptBill, setReceiptBill] = useState<MaintenanceBillRow | null>(
    null
  );

  const { societies } = useSocieties();

  const localeTag = lang === "mr" ? "mr-IN" : "en-IN";

  const p = dict.payments;
  const maintenance = dict.maintenance;
  const common = dict.common;
  const auth = dict.auth;

  const societyItems = useMemo(
    () => ({
      all: `${common.all ?? "All"} ${dict.nav?.societies ?? "Societies"}`,
      ...Object.fromEntries(societies.map((s) => [s._id, s.name])),
    }),
    [societies, common.all, dict.nav?.societies]
  );

  const monthYearHeader = `${maintenance.month} / ${maintenance.year}`;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/maintenance", { credentials: "include" });
      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = `/${lang}/login`;
          return;
        }
        throw new Error(String(res.status));
      }
      const data = (await res.json()) as { bills?: MaintenanceBillRow[] };
      setBills(Array.isArray(data.bills) ? data.bills : []);
    } catch {
      toast.error(dict.auth.registerError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.registerError, lang]);

  useEffect(() => {
    void load();
  }, [load]);

  const paidBills = useMemo(
    () =>
      bills
        .filter((b) => b.status === "paid")
        .sort((a, b) => {
          const ta = a.paidAt ? new Date(a.paidAt).getTime() : 0;
          const tb = b.paidAt ? new Date(b.paidAt).getTime() : 0;
          return tb - ta;
        }),
    [bills]
  );

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();
    let totalCollected = 0;
    let monthCollected = 0;
    let pendingAmount = 0;
    let pendingCount = 0;
    for (const b of bills) {
      if (b.status === "paid") {
        totalCollected += b.amount;
        if (b.paidAt) {
          const d = new Date(b.paidAt);
          if (
            !Number.isNaN(d.getTime()) &&
            d.getMonth() === thisMonth &&
            d.getFullYear() === thisYear
          ) {
            monthCollected += b.amount;
          }
        }
      } else {
        pendingAmount += b.amount;
        pendingCount++;
      }
    }
    return {
      totalCollected,
      monthCollected,
      pendingAmount,
      pendingCount,
      receiptCount: paidBills.length,
    };
  }, [bills, paidBills.length]);

  const periodItems = useMemo(() => {
    const map: Record<string, string> = { all: common.all };
    for (const b of paidBills) {
      const key = `${b.year}-${b.month}`;
      if (!map[key]) {
        try {
          map[key] = new Date(b.year, b.month - 1, 1).toLocaleDateString(
            localeTag,
            { month: "short", year: "numeric" }
          );
        } catch {
          map[key] = `${b.month}/${b.year}`;
        }
      }
    }
    return map;
  }, [paidBills, common.all, localeTag]);

  const periodOptions = useMemo(() => {
    return Object.entries(periodItems)
      .filter(([k]) => k !== "all")
      .sort((a, b) => {
        const [ya, ma] = a[0].split("-").map(Number);
        const [yb, mb] = b[0].split("-").map(Number);
        return yb - ya || mb - ma;
      });
  }, [periodItems]);

  const query = search.trim().toLowerCase();
  const filteredPaid = useMemo(() => {
    let list = paidBills;
    if (societyFilter !== "all") {
      list = list.filter((b) => {
        const sid = b.societyId;
        const socId =
          sid && typeof sid === "object" && "_id" in sid
            ? sid._id
            : String(sid ?? "");
        return socId === societyFilter;
      });
    }
    if (periodFilter !== "all") {
      list = list.filter((b) => `${b.year}-${b.month}` === periodFilter);
    }
    if (!query) return list;
    return list.filter((bill) => {
      const flat = String(bill.flatNumber ?? "").toLowerCase();
      const name = memberNameFromBill(bill).toLowerCase();
      return flat.includes(query) || name.includes(query);
    });
  }, [paidBills, query, societyFilter, periodFilter]);

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <CreditCard className="w-3.5 h-3.5" />
              {lang === "en" ? "Finance · Payments" : "आर्थिक · पेमेंट्स"}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {p.title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {lang === "en"
                ? "Every rupee collected, receipt by receipt — searchable, filterable, audit-ready."
                : "प्रत्येक पावती — शोधण्यायोग्य, फिल्टर करता येण्याजोगी, लेखापरीक्षण-तयार."}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 px-4 py-3 ring-1 ring-emerald-500/20">
            <div className="rounded-lg bg-background/70 p-2 shadow-sm">
              <TrendingUp className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                {maintenance.totalCollected}
              </div>
              <div className="font-mono text-lg font-semibold tabular-nums">
                ₹{formatINR(stats.totalCollected)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 p-4 ring-1 ring-emerald-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Wallet className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              {maintenance.totalCollected}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              ₹{formatINR(stats.totalCollected)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {stats.receiptCount} {lang === "en" ? "receipts" : "पावत्या"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-sky-500/15 to-sky-500/5 p-4 ring-1 ring-sky-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <CalendarDays className="w-4 h-4 text-sky-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
              {lang === "en" ? "This Month" : "या महिन्यात"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              ₹{formatINR(stats.monthCollected)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "collected" : "जमा"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-amber-500/15 to-amber-500/5 p-4 ring-1 ring-amber-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
              {maintenance.pending}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              ₹{formatINR(stats.pendingAmount)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {stats.pendingCount}{" "}
              {lang === "en" ? "unpaid bills" : "प्रलंबित बिले"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-violet-500/15 to-violet-500/5 p-4 ring-1 ring-violet-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Receipt className="w-4 h-4 text-violet-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-700">
              {p.receiptNo}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              {stats.receiptCount}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "issued" : "जारी"}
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
                ? "md:col-span-3"
                : "md:col-span-4"
            }
          >
            <Label className="mb-1 block text-xs text-muted-foreground">
              <CalendarDays className="inline w-3 h-3 mr-1" />
              {monthYearHeader}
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
                <SelectItem value="all">{common.all}</SelectItem>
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
                ? "md:col-span-6"
                : "md:col-span-8"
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
                placeholder={`${common.search} ${maintenance.flatNumber} / ${auth.name}`}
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
                {maintenance.flatNumber}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {auth.name}
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {common.amount}
              </TableHead>
              <TableHead className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">
                {monthYearHeader}
              </TableHead>
              <TableHead className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">
                {p.paidOn}
              </TableHead>
              <TableHead className="w-24 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {common.actions}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-16 text-center text-muted-foreground"
                >
                  <div className="inline-flex items-center gap-2">
                    <div className="h-3 w-3 animate-pulse rounded-full bg-primary/50" />
                    {common.loading}
                  </div>
                </TableCell>
              </TableRow>
            ) : paidBills.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <CreditCard className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {p.noPayments}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "en"
                      ? "Payments appear here once residents pay their bills."
                      : "रहिवाशांनी बिले भरल्यावर पेमेंट्स येथे दिसतील."}
                  </p>
                </TableCell>
              </TableRow>
            ) : filteredPaid.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <Search className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {common.noResults}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filteredPaid.map((bill) => (
                <TableRow key={bill._id} className="group">
                  <TableCell className="font-mono text-xs font-medium">
                    {bill.flatNumber}
                  </TableCell>
                  <TableCell className="text-sm">
                    <div className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-muted-foreground/60" />
                      <span className="font-medium">
                        {memberNameFromBill(bill)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm font-semibold tabular-nums">
                    ₹{formatINR(bill.amount)}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                    {formatBillPeriod(bill.month, bill.year, localeTag)}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground tabular-nums md:table-cell">
                    {formatPaidAt(bill.paidAt, localeTag)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
                      onClick={() => setReceiptBill(bill)}
                      aria-label={common.view}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Receipt dialog */}
      <Dialog
        open={receiptBill !== null}
        onOpenChange={(open) => !open && setReceiptBill(null)}
      >
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 ring-1 ring-emerald-500/30">
                <Receipt className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <DialogTitle>{p.receiptNo}</DialogTitle>
                <DialogDescription>{p.paymentHistory}</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {receiptBill && (
            <div className="space-y-3 py-2">
              <div className="rounded-xl border border-border bg-gradient-to-br from-emerald-500/5 via-background to-background p-4 shadow-inner">
                <dl className="grid gap-3.5 text-sm">
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                      {maintenance.flatNumber}
                    </dt>
                    <dd className="font-mono font-semibold tabular-nums">
                      {receiptBill.flatNumber}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                      {auth.name}
                    </dt>
                    <dd className="font-medium text-right leading-snug">
                      {memberNameFromBill(receiptBill)}
                    </dd>
                  </div>
                  <div className="h-px bg-border/60" />
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                      {common.amount}
                    </dt>
                    <dd className="font-mono text-lg font-bold tabular-nums text-emerald-700">
                      ₹{formatINR(receiptBill.amount)}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                      {monthYearHeader}
                    </dt>
                    <dd className="font-medium text-right">
                      {formatBillPeriod(
                        receiptBill.month,
                        receiptBill.year,
                        localeTag
                      )}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                      {p.paidOn}
                    </dt>
                    <dd className="text-right font-medium tabular-nums">
                      {formatPaidAt(receiptBill.paidAt, localeTag)}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="rounded-lg border border-border bg-gradient-to-r from-emerald-500/5 via-emerald-500/10 to-emerald-500/5 p-3 text-xs text-muted-foreground">
                <div className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                  <Badge variant="outline" className="font-normal">
                    {maintenance.paid}
                  </Badge>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReceiptBill(null)}
            >
              {common.close}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
