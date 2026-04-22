"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSocieties } from "@/lib/hooks/use-societies";
import {
  Plus,
  Eye,
  Receipt,
  Search,
  Building2,
  ArrowUpRight,
  ArrowDownRight,
  BookOpenText,
  Shuffle,
  Calendar,
} from "lucide-react";
import { formatINR } from "@/lib/accounting/num-to-words";

interface Voucher {
  _id: string;
  voucherNumber: string;
  voucherType: "Payment" | "Receipt" | "Journal" | "Contra";
  date: string;
  narration?: string;
  payeeName?: string;
  memberId?: { _id: string; name: string; flatNumber?: string };
  societyId?: { _id: string; name: string };
  totalAmount: number;
}

const TYPE_META: Record<
  string,
  { badge: string; icon: React.ReactNode; chip: string; accent: string }
> = {
  Payment: {
    badge: "bg-rose-500/10 text-rose-700 border-rose-500/20",
    icon: <ArrowUpRight className="w-4 h-4 text-rose-600" />,
    chip: "from-rose-500/15 to-rose-500/5 ring-rose-500/20",
    accent: "text-rose-700",
  },
  Receipt: {
    badge: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
    icon: <ArrowDownRight className="w-4 h-4 text-emerald-600" />,
    chip: "from-emerald-500/15 to-emerald-500/5 ring-emerald-500/20",
    accent: "text-emerald-700",
  },
  Journal: {
    badge: "bg-sky-500/10 text-sky-700 border-sky-500/20",
    icon: <BookOpenText className="w-4 h-4 text-sky-600" />,
    chip: "from-sky-500/15 to-sky-500/5 ring-sky-500/20",
    accent: "text-sky-700",
  },
  Contra: {
    badge: "bg-violet-500/10 text-violet-700 border-violet-500/20",
    icon: <Shuffle className="w-4 h-4 text-violet-600" />,
    chip: "from-violet-500/15 to-violet-500/5 ring-violet-500/20",
    accent: "text-violet-700",
  },
};

export function VouchersPage({
  dict,
  lang,
  role,
}: {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
}) {
  const isSuper = role === "super_admin";
  const { societies } = useSocieties();
  const societyItems = useMemo(
    () => Object.fromEntries(societies.map((s) => [s._id, s.name])),
    [societies]
  );
  const typeItems = useMemo(
    () => ({
      all: dict.common.all,
      Payment: dict.accounting.payment,
      Receipt: dict.accounting.receipt,
      Journal: dict.accounting.journal,
      Contra: dict.accounting.contra,
    }),
    [dict]
  );
  const [selectedSociety, setSelectedSociety] = useState<string>("");
  const [type, setType] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isSuper && !selectedSociety && societies.length > 0) {
      setSelectedSociety(societies[0]._id);
    }
  }, [isSuper, selectedSociety, societies]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (isSuper && selectedSociety) params.set("societyId", selectedSociety);
      if (type !== "all") params.set("type", type);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/vouchers?${params.toString()}`);
      const data = await res.json();
      if (res.ok) setVouchers(data.vouchers || []);
    } finally {
      setLoading(false);
    }
  }, [isSuper, selectedSociety, type, from, to]);

  useEffect(() => {
    if (!isSuper || selectedSociety) void load();
  }, [load, isSuper, selectedSociety]);

  const filtered = useMemo(() => {
    if (!search) return vouchers;
    const q = search.toLowerCase();
    return vouchers.filter(
      (v) =>
        v.voucherNumber.toLowerCase().includes(q) ||
        (v.narration || "").toLowerCase().includes(q) ||
        (v.payeeName || "").toLowerCase().includes(q) ||
        (v.memberId?.name || "").toLowerCase().includes(q)
    );
  }, [vouchers, search]);

  const stats = useMemo(() => {
    const totals: Record<string, { count: number; amount: number }> = {
      Payment: { count: 0, amount: 0 },
      Receipt: { count: 0, amount: 0 },
      Journal: { count: 0, amount: 0 },
      Contra: { count: 0, amount: 0 },
    };
    for (const v of filtered) {
      if (!totals[v.voucherType]) continue;
      totals[v.voucherType].count++;
      totals[v.voucherType].amount += v.totalAmount;
    }
    return totals;
  }, [filtered]);

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <Receipt className="w-3.5 h-3.5" />
              {lang === "en" ? "Accounting · Vouchers" : "लेखा · पावत्या"}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {dict.nav.vouchers}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {lang === "en"
                ? "Record every debit and credit. Payments, receipts and journal entries — all double-entry, all audit-ready."
                : "प्रत्येक डेबिट आणि क्रेडिटची नोंद. पेमेंट, पावती आणि जर्नल नोंदी — सर्व दुहेरी नोंद व लेखापरीक्षण-तयार."}
            </p>
          </div>
          <Button asChild className="gap-2" size="lg">
            <Link href={`/${lang}/dashboard/vouchers/new`}>
              <Plus className="w-4 h-4" />
              {dict.accounting.newVoucher}
            </Link>
          </Button>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(["Payment", "Receipt", "Journal", "Contra"] as const).map((t) => {
          const meta = TYPE_META[t];
          return (
            <Card
              key={t}
              className={`relative overflow-hidden border border-border/60 bg-gradient-to-br ${meta.chip} p-4 ring-1`}
            >
              <div className="flex items-center justify-between">
                <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">{meta.icon}</div>
                <span className={`text-[10px] font-semibold uppercase tracking-wider ${meta.accent}`}>
                  {dict.accounting[t.toLowerCase()] || t}
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-semibold tabular-nums">
                  {stats[t].count}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  ₹{formatINR(stats[t].amount)} {lang === "en" ? "total" : "एकूण"}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Filter panel */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {isSuper && (
            <div className="md:col-span-3">
              <Label className="mb-1 block text-xs text-muted-foreground">
                <Building2 className="inline w-3 h-3 mr-1" />
                {dict.nav.societies}
              </Label>
              <Select
                value={selectedSociety}
                onValueChange={setSelectedSociety}
                items={societyItems}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue
                    placeholder={lang === "en" ? "Select society" : "संस्था निवडा"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {societies.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className={isSuper ? "md:col-span-2" : "md:col-span-3"}>
            <Label className="mb-1 block text-xs text-muted-foreground">
              {dict.accounting.voucherType}
            </Label>
            <Select value={type} onValueChange={setType} items={typeItems}>
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{dict.common.all}</SelectItem>
                <SelectItem value="Payment">{dict.accounting.payment}</SelectItem>
                <SelectItem value="Receipt">{dict.accounting.receipt}</SelectItem>
                <SelectItem value="Journal">{dict.accounting.journal}</SelectItem>
                <SelectItem value="Contra">{dict.accounting.contra}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className={isSuper ? "md:col-span-2" : "md:col-span-3"}>
            <Label className="mb-1 block text-xs text-muted-foreground">
              <Calendar className="inline w-3 h-3 mr-1" />
              {dict.accounting.from}
            </Label>
            <Input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-10"
            />
          </div>
          <div className={isSuper ? "md:col-span-2" : "md:col-span-3"}>
            <Label className="mb-1 block text-xs text-muted-foreground">
              <Calendar className="inline w-3 h-3 mr-1" />
              {dict.accounting.to}
            </Label>
            <Input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-10"
            />
          </div>
          <div className="md:col-span-3">
            <Label className="mb-1 block text-xs text-muted-foreground">
              {dict.common.search}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === "en" ? "Number, payee, narration…" : "क्रमांक, पावनार, तपशील…"
                }
                className="h-10 pl-9"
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
                {dict.accounting.voucherNumber}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.voucherDate}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.voucherType}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.payee}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.narration}
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.total}
              </TableHead>
              <TableHead className="w-16" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center text-muted-foreground">
                  <div className="inline-flex items-center gap-2">
                    <div className="h-3 w-3 animate-pulse rounded-full bg-primary/50" />
                    {dict.common.loading}
                  </div>
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <Receipt className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {dict.accounting.noVouchers}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "en"
                      ? "Create your first voucher to start posting."
                      : "पहिली पावती तयार करून सुरुवात करा."}
                  </p>
                  <Button asChild size="sm" className="mt-4 gap-1.5">
                    <Link href={`/${lang}/dashboard/vouchers/new`}>
                      <Plus className="w-3.5 h-3.5" />
                      {dict.accounting.newVoucher}
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((v) => {
                const meta = TYPE_META[v.voucherType];
                return (
                  <TableRow key={v._id} className="group">
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {v.voucherNumber}
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(v.date).toLocaleDateString(
                        lang === "mr" ? "mr-IN" : "en-IN"
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`gap-1.5 ${meta.badge}`}>
                        {meta.icon}
                        {dict.accounting[v.voucherType.toLowerCase()] || v.voucherType}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="font-medium">
                        {v.payeeName || v.memberId?.name || "—"}
                      </div>
                      {v.memberId?.flatNumber && (
                        <div className="text-[11px] text-muted-foreground">
                          {v.memberId.flatNumber}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                      {v.narration || "—"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm font-semibold tabular-nums">
                      ₹{formatINR(v.totalAmount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        asChild
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
                      >
                        <Link href={`/${lang}/dashboard/vouchers/${v._id}`}>
                          <Eye className="w-4 h-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
