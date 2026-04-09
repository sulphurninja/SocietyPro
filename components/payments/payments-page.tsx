"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CreditCard,
  Eye,
  IndianRupee,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";

import { DataToolbar } from "@/components/dashboard/data-toolbar";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatsCard } from "@/components/dashboard/stats-card";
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
import { cn } from "@/lib/utils";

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

function formatInr(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatPaidAt(iso: string | undefined, localeTag: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(localeTag, {
    dateStyle: "long",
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

function TableSkeletonRows({ rows = 6 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <TableRow key={i} className="hover:bg-transparent">
          {Array.from({ length: 6 }).map((_, j) => (
            <TableCell key={j} className="py-3">
              <div
                className={cn(
                  "h-4 rounded-md bg-muted animate-pulse",
                  j === 2 && "ml-auto max-w-[5rem]",
                  j === 5 && "ml-auto max-w-[4rem]"
                )}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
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
  const [receiptBill, setReceiptBill] = useState<MaintenanceBillRow | null>(
    null
  );

  const { societies } = useSocieties();

  const localeTag = lang === "mr" ? "mr-IN" : "en-IN";

  const p = dict.payments;
  const maintenance = dict.maintenance;
  const common = dict.common;
  const auth = dict.auth;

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

  const totalCollected = useMemo(
    () => paidBills.reduce((sum, b) => sum + (Number(b.amount) || 0), 0),
    [paidBills]
  );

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
    if (!query) return list;
    return list.filter((bill) => {
      const flat = String(bill.flatNumber ?? "").toLowerCase();
      const name = memberNameFromBill(bill).toLowerCase();
      return flat.includes(query) || name.includes(query);
    });
  }, [paidBills, query, societyFilter]);

  const searchPlaceholder = `${common.search} ${maintenance.flatNumber} / ${auth.name}`;

  return (
    <div className="space-y-8">
      <PageHeader
        title={p.title}
        description={p.paymentHistory}
        action={
          <div className="flex size-11 items-center justify-center rounded-xl border border-border/80 bg-muted/30 text-muted-foreground">
            <CreditCard className="size-5 text-emerald-600" aria-hidden />
          </div>
        }
      />

      <StatsCard
        accent="emerald"
        title={maintenance.totalCollected}
        value={loading ? "—" : formatInr(totalCollected)}
        icon={<IndianRupee className="size-5" strokeWidth={2} aria-hidden />}
        trend={
          loading ? undefined : `${paidBills.length} ${maintenance.paid}`
        }
      />

      <Card className="overflow-hidden border-border/80 shadow-sm">
        <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  {p.paymentHistory}
                </CardTitle>
                <Badge
                  variant="secondary"
                  className="font-mono text-xs font-medium tabular-nums"
                >
                  {paidBills.length}
                </Badge>
              </div>
              <CardDescription>{p.title}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <DataToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder={searchPlaceholder}
          >
            {role === "super_admin" && societies.length > 0 && (
              <Select
                value={societyFilter}
                onValueChange={(v) => {
                  if (v) setSocietyFilter(v);
                }}
              >
                <SelectTrigger className="h-9 w-full min-w-[11rem] sm:w-[11rem] bg-muted/30 border-border/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Societies</SelectItem>
                  {societies.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </DataToolbar>

          <div className="overflow-x-auto rounded-xl border border-border/60">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/60 bg-muted/30 hover:bg-muted/30">
                  <TableHead className="min-w-[108px] font-semibold text-foreground">
                    {maintenance.flatNumber}
                  </TableHead>
                  <TableHead className="min-w-[140px] font-semibold text-foreground">
                    {auth.name}
                  </TableHead>
                  <TableHead className="min-w-[112px] text-right font-semibold text-foreground">
                    {common.amount}
                  </TableHead>
                  <TableHead className="min-w-[148px] font-semibold text-foreground">
                    {monthYearHeader}
                  </TableHead>
                  <TableHead className="min-w-[168px] font-semibold text-foreground">
                    {p.paidOn}
                  </TableHead>
                  <TableHead className="min-w-[100px] text-right font-semibold text-foreground">
                    {p.receiptNo}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableSkeletonRows />
                ) : paidBills.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="h-40 p-0">
                      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                        <div className="flex size-14 items-center justify-center rounded-2xl border border-dashed border-border bg-muted/40 text-muted-foreground">
                          <CreditCard
                            className="size-7 opacity-70"
                            aria-hidden
                          />
                        </div>
                        <p className="max-w-sm text-sm text-muted-foreground">
                          {p.noPayments}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredPaid.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={6}
                      className="h-32 text-center text-sm text-muted-foreground"
                    >
                      {common.noResults}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPaid.map((bill) => (
                    <TableRow
                      key={bill._id}
                      className="border-border/40 transition-colors hover:bg-muted/25"
                    >
                      <TableCell className="font-medium tabular-nums">
                        {bill.flatNumber}
                      </TableCell>
                      <TableCell className="text-foreground/90">
                        {memberNameFromBill(bill)}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatInr(bill.amount)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatBillPeriod(bill.month, bill.year, localeTag)}
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {formatPaidAt(bill.paidAt, localeTag)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="gap-1.5 font-medium"
                          onClick={() => setReceiptBill(bill)}
                        >
                          <Eye className="size-3.5" aria-hidden />
                          {common.view}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={receiptBill !== null}
        onOpenChange={(open) => !open && setReceiptBill(null)}
      >
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md" showCloseButton>
          <DialogHeader className="space-y-1 border-b border-border/60 bg-muted/30 px-6 py-5">
            <div className="flex items-center gap-2 text-emerald-600">
              <Receipt className="size-5 shrink-0" aria-hidden />
              <DialogTitle className="text-base font-semibold">
                {p.receiptNo}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs">
              {p.paymentHistory}
            </DialogDescription>
          </DialogHeader>
          {receiptBill && (
            <div className="space-y-4 px-6 py-5">
              <div className="rounded-xl border border-border/70 bg-card p-4 shadow-inner">
                <dl className="grid gap-3.5 text-sm">
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-muted-foreground">
                      {maintenance.flatNumber}
                    </dt>
                    <dd className="font-semibold tabular-nums text-right">
                      {receiptBill.flatNumber}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-muted-foreground shrink-0">
                      {auth.name}
                    </dt>
                    <dd className="font-medium text-right leading-snug">
                      {memberNameFromBill(receiptBill)}
                    </dd>
                  </div>
                  <div className="h-px bg-border/60" />
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">{common.amount}</dt>
                    <dd className="text-lg font-bold tabular-nums tracking-tight">
                      {formatInr(receiptBill.amount)}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-muted-foreground">{monthYearHeader}</dt>
                    <dd className="font-medium text-right">
                      {formatBillPeriod(
                        receiptBill.month,
                        receiptBill.year,
                        localeTag
                      )}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-muted-foreground">{p.paidOn}</dt>
                    <dd className="font-medium text-right tabular-nums">
                      {formatPaidAt(receiptBill.paidAt, localeTag)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
          <DialogFooter className="border-t border-border/60 bg-muted/20 px-6 py-4 sm:justify-end">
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
