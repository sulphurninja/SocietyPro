"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wrench,
  Plus,
  IndianRupee,
  MoreHorizontal,
  Check,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/page-header";
import { DataToolbar } from "@/components/dashboard/data-toolbar";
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

function formatInr(amount: number) {
  const n = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(amount);
  return `₹${n}`;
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

function TableRowSkeleton({ cols }: { cols: number }) {
  return (
    <TableRow className="hover:bg-transparent">
      {Array.from({ length: cols }).map((_, i) => (
        <TableCell key={i} className="py-3">
          <div className="h-4 w-full max-w-[8rem] animate-pulse rounded-md bg-muted" />
        </TableCell>
      ))}
    </TableRow>
  );
}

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

  const { societies } = useSocieties();

  const [amount, setAmount] = useState("");
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [dueDate, setDueDate] = useState("");
  const [generateForAll, setGenerateForAll] = useState(true);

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

  const { totalPending, totalCollected } = useMemo(() => {
    let pending = 0;
    let collected = 0;
    for (const b of bills) {
      if (b.status === "paid") collected += b.amount;
      else pending += b.amount;
    }
    return { totalPending: pending, totalCollected: collected };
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
      if (!q) return true;
      const flat = (b.flatNumber ?? "").toLowerCase();
      const name = memberName(b).toLowerCase();
      return flat.includes(q) || name.includes(q);
    });
  }, [bills, search, statusFilter, societyFilter]);

  const monthYearHeader = `${maint?.month ?? "Month"} / ${maint?.year ?? "Year"}`;

  const billsListTitle = pick(maint, "billsList", "Bills");
  const statusAllLabel = pick(maint, "filterAll", "All");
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
    const label =
      status === "paid"
        ? statusPaidLabel
        : status === "overdue"
          ? statusOverdueLabel
          : statusPendingLabel;
    return (
      <Badge
        variant="outline"
        className={cn(
          "border-0 font-medium capitalize shadow-none",
          status === "pending" &&
            "bg-amber-100 text-amber-950 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-50",
          status === "paid" &&
            "bg-emerald-100 text-emerald-950 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-50",
          status === "overdue" &&
            "bg-red-100 text-red-950 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-50"
        )}
      >
        {label}
      </Badge>
    );
  }

  const generateForAllLabel = pick(
    maint,
    "generateForAll",
    "Generate for all members"
  );

  const tableColCount = 7;
  const searchPlaceholder = pick(
    maint,
    "searchPlaceholder",
    "Search by flat or member name…"
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={maint?.title ?? "Maintenance"}
        description={pick(
          maint,
          "description",
          "Track society maintenance charges and payments."
        )}
        action={
          isAdmin ? (
            <Button onClick={() => setGenerateOpen(true)} className="gap-2">
              <Plus className="size-4" />
              {maint?.generateBills ?? "Generate Bills"}
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatsCard
          title={maint?.totalPending ?? "Total Pending"}
          value={loading ? "—" : formatInr(totalPending)}
          icon={<IndianRupee className="h-5 w-5" />}
          accent="amber"
          className={cn(loading && "animate-pulse")}
        />
        <StatsCard
          title={maint?.totalCollected ?? "Total Collected"}
          value={loading ? "—" : formatInr(totalCollected)}
          icon={<IndianRupee className="h-5 w-5" />}
          accent="emerald"
          className={cn(loading && "animate-pulse")}
        />
      </div>

      <Card className="overflow-hidden border-border/80 shadow-sm">
        <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <CardTitle className="text-lg font-semibold tracking-tight">
                {billsListTitle}
              </CardTitle>
              <CardDescription>
                {loading ? (
                  <span className="mt-1 inline-block h-4 w-28 animate-pulse rounded bg-muted" />
                ) : (
                  pick(maint, "billCountLabel", "{count} bills").replace(
                    "{count}",
                    String(bills.length)
                  )
                )}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          <DataToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder={searchPlaceholder}
          >
            <Select
              value={statusFilter}
              onValueChange={(v) =>
                setStatusFilter((v ?? "all") as "all" | BillStatus)
              }
            >
              <SelectTrigger className="h-9 w-full min-w-[9.5rem] bg-muted/30 border-border/60 sm:w-[10.5rem]">
                <SelectValue placeholder={statusAllLabel} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{statusAllLabel}</SelectItem>
                <SelectItem value="pending">{statusPendingLabel}</SelectItem>
                <SelectItem value="paid">{statusPaidLabel}</SelectItem>
                <SelectItem value="overdue">{statusOverdueLabel}</SelectItem>
              </SelectContent>
            </Select>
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

          {loading ? (
            <div className="rounded-lg border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow className="border-b-0 hover:bg-transparent">
                    <TableHead
                      colSpan={tableColCount}
                      className="bg-muted/30 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {c?.loading ?? "Loading…"}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <TableRowSkeleton key={i} cols={tableColCount} />
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : bills.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/80 bg-muted/10 px-6 py-16 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-muted/50 text-muted-foreground">
                <Wrench className="size-7 opacity-70" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  {maint?.noBills ?? "No bills yet"}
                </p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {pick(
                    maint,
                    "emptyHint",
                    "When bills are generated, they will appear in this table."
                  )}
                </p>
              </div>
            </div>
          ) : filteredBills.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/10 py-14 text-center text-muted-foreground">
              <p className="text-sm font-medium text-foreground">
                {pick(maint, "noMatches", "No bills match your filters.")}
              </p>
              <Button
                variant="link"
                size="sm"
                className="text-muted-foreground"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                }}
              >
                {pick(maint, "clearFilters", "Clear filters")}
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow className="border-b-0 hover:bg-transparent">
                    <TableHead className="min-w-[100px] bg-muted/30 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {maint?.flatNumber ?? "Flat Number"}
                    </TableHead>
                    <TableHead className="min-w-[140px] bg-muted/30 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {pick(maint, "memberName", a?.name ?? "Member")}
                    </TableHead>
                    <TableHead className="min-w-[110px] bg-muted/30 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {c?.amount ?? "Amount"}
                    </TableHead>
                    <TableHead className="min-w-[120px] bg-muted/30 text-xs font-semibold uppercase tracking-wide text-muted-foreground hidden sm:table-cell">
                      {monthYearHeader}
                    </TableHead>
                    <TableHead className="min-w-[120px] bg-muted/30 text-xs font-semibold uppercase tracking-wide text-muted-foreground hidden md:table-cell">
                      {maint?.dueDate ?? "Due Date"}
                    </TableHead>
                    <TableHead className="min-w-[100px] bg-muted/30 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {c?.status ?? "Status"}
                    </TableHead>
                    <TableHead className="min-w-[120px] bg-muted/30 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {c?.actions ?? "Actions"}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBills.map((bill) => {
                    const canPay =
                      bill.status === "pending" || bill.status === "overdue";
                    return (
                      <TableRow
                        key={bill._id}
                        className="border-border/60 transition-colors hover:bg-muted/20"
                      >
                        <TableCell className="font-medium">
                          {bill.flatNumber}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {memberName(bill)}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          {formatInr(bill.amount)}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-muted-foreground">
                          {formatPeriod(bill.month, bill.year, lang)}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground">
                          {formatDueDate(bill.dueDate, lang)}
                        </TableCell>
                        <TableCell>{statusBadge(bill.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-wrap items-center justify-end gap-2">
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
                                      variant="outline"
                                      size="icon"
                                      className="size-8 shrink-0"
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
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>{maint?.generateBills ?? "Generate Bills"}</DialogTitle>
            <DialogDescription>
              {pick(
                maint,
                "generateDialogHint",
                "Create maintenance bills for the selected period."
              )}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGenerate} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="maint-amount">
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
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label>{maint?.month ?? "Month"}</Label>
                <Select value={month} onValueChange={(v) => setMonth(v ?? month)}>
                  <SelectTrigger className="w-full min-w-0">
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
                <Label htmlFor="maint-year">{maint?.year ?? "Year"}</Label>
                <Input
                  id="maint-year"
                  type="number"
                  min={2000}
                  max={2100}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="maint-due">{maint?.dueDate ?? "Due Date"}</Label>
              <Input
                id="maint-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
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
