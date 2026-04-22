"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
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
  Dialog,
  DialogContent,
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
import { useSocieties } from "@/lib/hooks/use-societies";
import {
  Plus,
  Sparkles,
  Trash2,
  BookOpen,
  Building2,
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Search,
} from "lucide-react";
import { formatINR } from "@/lib/accounting/num-to-words";

interface Account {
  _id: string;
  code: string;
  nameEn: string;
  nameMr: string;
  type: "Asset" | "Liability" | "Income" | "Expense" | "Equity";
  group: "BalanceSheet" | "ProfitLoss";
  openingBalance: number;
  openingBalanceSide: "debit" | "credit";
  isSystem: boolean;
}

const TYPE_GROUP: Record<string, "BalanceSheet" | "ProfitLoss"> = {
  Asset: "BalanceSheet",
  Liability: "BalanceSheet",
  Equity: "BalanceSheet",
  Income: "ProfitLoss",
  Expense: "ProfitLoss",
};

const TYPE_TONE: Record<
  Account["type"],
  { badge: string; chip: string; icon: React.ReactNode; accent: string }
> = {
  Asset: {
    badge: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
    chip: "from-emerald-500/15 to-emerald-500/5 ring-emerald-500/20",
    icon: <Wallet className="w-4 h-4 text-emerald-600" />,
    accent: "text-emerald-700",
  },
  Liability: {
    badge: "bg-amber-500/10 text-amber-700 border-amber-500/20",
    chip: "from-amber-500/15 to-amber-500/5 ring-amber-500/20",
    icon: <TrendingDown className="w-4 h-4 text-amber-600" />,
    accent: "text-amber-700",
  },
  Income: {
    badge: "bg-sky-500/10 text-sky-700 border-sky-500/20",
    chip: "from-sky-500/15 to-sky-500/5 ring-sky-500/20",
    icon: <TrendingUp className="w-4 h-4 text-sky-600" />,
    accent: "text-sky-700",
  },
  Expense: {
    badge: "bg-rose-500/10 text-rose-700 border-rose-500/20",
    chip: "from-rose-500/15 to-rose-500/5 ring-rose-500/20",
    icon: <TrendingDown className="w-4 h-4 text-rose-600" />,
    accent: "text-rose-700",
  },
  Equity: {
    badge: "bg-violet-500/10 text-violet-700 border-violet-500/20",
    chip: "from-violet-500/15 to-violet-500/5 ring-violet-500/20",
    icon: <PiggyBank className="w-4 h-4 text-violet-600" />,
    accent: "text-violet-700",
  },
};

export function AccountsPage({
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
  const [selectedSociety, setSelectedSociety] = useState<string>("");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Account>>({
    code: "",
    nameEn: "",
    nameMr: "",
    type: "Expense",
    openingBalance: 0,
    openingBalanceSide: "debit",
  });

  useEffect(() => {
    if (isSuper && !selectedSociety && societies.length > 0) {
      setSelectedSociety(societies[0]._id);
    }
  }, [isSuper, selectedSociety, societies]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = isSuper && selectedSociety ? `?societyId=${selectedSociety}` : "";
      const res = await fetch(`/api/accounts${qs}`);
      const data = await res.json();
      if (res.ok) setAccounts(data.accounts || []);
    } finally {
      setLoading(false);
    }
  }, [isSuper, selectedSociety]);

  useEffect(() => {
    if (!isSuper || selectedSociety) void load();
  }, [load, isSuper, selectedSociety]);

  async function seedDefaults() {
    const res = await fetch(`/api/accounts/seed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isSuper ? { societyId: selectedSociety } : {}),
    });
    if (res.ok) {
      toast.success(dict.accounting.seedDefaults);
      void load();
    } else {
      const err = await res.json();
      toast.error(err.error || "Failed");
    }
  }

  async function saveAccount() {
    if (!form.code || !form.nameEn || !form.nameMr || !form.type) {
      toast.error(lang === "en" ? "Fill all required fields" : "सर्व फील्ड भरा");
      return;
    }
    const body = {
      ...form,
      group: TYPE_GROUP[form.type as string],
      ...(isSuper && selectedSociety ? { societyId: selectedSociety } : {}),
    };
    const res = await fetch("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      toast.success(lang === "en" ? "Account added" : "खाते जोडले");
      setOpen(false);
      setForm({
        code: "",
        nameEn: "",
        nameMr: "",
        type: "Expense",
        openingBalance: 0,
        openingBalanceSide: "debit",
      });
      void load();
    } else {
      const err = await res.json();
      toast.error(err.error || "Failed");
    }
  }

  async function removeAccount(id: string) {
    if (!confirm(lang === "en" ? "Delete this account?" : "हे खाते हटवायचे?")) return;
    const res = await fetch(`/api/accounts/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success(lang === "en" ? "Removed" : "काढले");
      void load();
    } else {
      const err = await res.json();
      toast.error(err.error || "Failed");
    }
  }

  const counts = useMemo(() => {
    const c = { Asset: 0, Liability: 0, Equity: 0, Income: 0, Expense: 0, all: 0 };
    for (const a of accounts) {
      c[a.type]++;
      c.all++;
    }
    return c;
  }, [accounts]);

  const filtered = useMemo(
    () =>
      accounts.filter((a) => {
        if (typeFilter !== "all" && a.type !== typeFilter) return false;
        if (!search) return true;
        const q = search.toLowerCase();
        return (
          a.code.toLowerCase().includes(q) ||
          a.nameEn.toLowerCase().includes(q) ||
          a.nameMr.toLowerCase().includes(q)
        );
      }),
    [accounts, typeFilter, search]
  );

  const filterChip = (
    value: string,
    label: string,
    count: number,
    tone?: string
  ) => {
    const active = typeFilter === value;
    return (
      <button
        key={value}
        type="button"
        onClick={() => setTypeFilter(value)}
        className={`group inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
          active
            ? "border-primary/40 bg-primary text-primary-foreground shadow-sm"
            : tone
              ? `border-transparent bg-gradient-to-br ${tone} ring-1 text-foreground hover:brightness-105`
              : "border-border bg-background text-foreground hover:bg-muted"
        }`}
      >
        <span>{label}</span>
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] ${
            active ? "bg-white/20" : "bg-background/60 text-muted-foreground"
          }`}
        >
          {count}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <BookOpen className="w-3.5 h-3.5" />
              {lang === "en" ? "Accounting · Ledger" : "लेखा · खतावणी"}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {dict.accounting.chartOfAccounts}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {lang === "en"
                ? "Every voucher posts against these ledger accounts. Seed defaults to start fast, then tailor to your society."
                : "प्रत्येक पावती या खात्यांवर नोंदविली जाते. डिफॉल्ट सीड करून पटकन सुरुवात करा, नंतर आवश्यकतेनुसार सुधारणा करा."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={seedDefaults}
              disabled={!selectedSociety && isSuper}
              className="gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {dict.accounting.seedDefaults}
            </Button>
            <Button
              onClick={() => setOpen(true)}
              disabled={!selectedSociety && isSuper}
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              {dict.accounting.addAccount}
            </Button>
          </div>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {(
          [
            { t: "Asset", tone: TYPE_TONE.Asset },
            { t: "Liability", tone: TYPE_TONE.Liability },
            { t: "Equity", tone: TYPE_TONE.Equity },
            { t: "Income", tone: TYPE_TONE.Income },
            { t: "Expense", tone: TYPE_TONE.Expense },
          ] as const
        ).map(({ t, tone }) => (
          <Card
            key={t}
            className={`relative overflow-hidden border border-border/60 bg-gradient-to-br ${tone.chip} p-4 ring-1`}
          >
            <div className="flex items-center justify-between">
              <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">{tone.icon}</div>
              <span className={`text-[10px] font-semibold uppercase tracking-wider ${tone.accent}`}>
                {dict.accounting[t.toLowerCase()] || t}
              </span>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-semibold tabular-nums">
                {counts[t as Account["type"]]}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {lang === "en" ? "ledger accounts" : "खातेपाने"}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Filter panel */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end">
          {isSuper && (
            <div className="md:w-64">
              <Label className="mb-1 block text-xs text-muted-foreground">
                <Building2 className="inline w-3 h-3 mr-1" />
                {dict.nav.societies}
              </Label>
              <Select
                value={selectedSociety}
                onValueChange={setSelectedSociety}
                items={societyItems}
              >
                <SelectTrigger className="w-full h-10">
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
          <div className="relative flex-1">
            <Label className="mb-1 block text-xs text-muted-foreground">
              {dict.common.search}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === "en"
                    ? "Search by code or account name…"
                    : "कोड किंवा खात्याच्या नावाने शोधा…"
                }
                className="h-10 pl-9"
              />
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
          {filterChip("all", dict.common.all, counts.all)}
          {filterChip("Asset", dict.accounting.asset, counts.Asset, TYPE_TONE.Asset.chip)}
          {filterChip(
            "Liability",
            dict.accounting.liability,
            counts.Liability,
            TYPE_TONE.Liability.chip
          )}
          {filterChip("Equity", dict.accounting.equity, counts.Equity, TYPE_TONE.Equity.chip)}
          {filterChip("Income", dict.accounting.income, counts.Income, TYPE_TONE.Income.chip)}
          {filterChip("Expense", dict.accounting.expense, counts.Expense, TYPE_TONE.Expense.chip)}
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-24 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.accountCode}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.accountNameEn}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.accountNameMr}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.accountType}
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.openingBalance}
              </TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center text-muted-foreground">
                  <div className="inline-flex items-center gap-2">
                    <div className="h-3 w-3 animate-pulse rounded-full bg-primary/50" />
                    {dict.common.loading}
                  </div>
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <BookOpen className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {dict.accounting.noAccounts}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "en"
                      ? "Seed defaults or add your first account to get started."
                      : "सुरुवात करण्यासाठी डिफॉल्ट सीड करा किंवा पहिले खाते जोडा."}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((a) => {
                const tone = TYPE_TONE[a.type];
                return (
                  <TableRow key={a._id} className="group">
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {a.code}
                    </TableCell>
                    <TableCell className="font-medium">{a.nameEn}</TableCell>
                    <TableCell className="text-muted-foreground">{a.nameMr}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`gap-1.5 ${tone.badge}`}>
                        {tone.icon}
                        {dict.accounting[a.type.toLowerCase()] || a.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm tabular-nums">
                      {a.openingBalance ? (
                        <span>
                          ₹{formatINR(a.openingBalance)}{" "}
                          <span className="text-[10px] text-muted-foreground">
                            {a.openingBalanceSide === "debit" ? "Dr" : "Cr"}
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground/50">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {a.isSystem ? (
                        <Badge variant="secondary" className="text-[10px] font-normal">
                          {dict.accounting.systemAccount}
                        </Badge>
                      ) : (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                          onClick={() => removeAccount(a._id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Add account dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dict.accounting.addAccount}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{dict.accounting.accountCode}</Label>
              <Input
                value={form.code || ""}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="6001"
              />
            </div>
            <div>
              <Label>{dict.accounting.accountType}</Label>
              <Select
                value={form.type as string}
                onValueChange={(v) => setForm({ ...form, type: v as Account["type"] })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Asset">{dict.accounting.asset}</SelectItem>
                  <SelectItem value="Liability">{dict.accounting.liability}</SelectItem>
                  <SelectItem value="Equity">{dict.accounting.equity}</SelectItem>
                  <SelectItem value="Income">{dict.accounting.income}</SelectItem>
                  <SelectItem value="Expense">{dict.accounting.expense}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>{dict.accounting.accountNameEn}</Label>
              <Input
                value={form.nameEn || ""}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              />
            </div>
            <div className="col-span-2">
              <Label>{dict.accounting.accountNameMr}</Label>
              <Input
                value={form.nameMr || ""}
                onChange={(e) => setForm({ ...form, nameMr: e.target.value })}
              />
            </div>
            <div>
              <Label>{dict.accounting.openingBalance}</Label>
              <Input
                type="number"
                value={form.openingBalance ?? 0}
                onChange={(e) =>
                  setForm({ ...form, openingBalance: parseFloat(e.target.value) || 0 })
                }
              />
            </div>
            <div>
              <Label>{dict.accounting.openingSide}</Label>
              <Select
                value={form.openingBalanceSide || "debit"}
                onValueChange={(v) =>
                  setForm({ ...form, openingBalanceSide: v as "debit" | "credit" })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="debit">{dict.accounting.debit}</SelectItem>
                  <SelectItem value="credit">{dict.accounting.credit}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button onClick={saveAccount}>{dict.common.save}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
