"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  Trash2,
  ArrowLeft,
  Building2,
  CalendarDays,
  Banknote,
  Wallet,
  Landmark,
  Smartphone,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  ScrollText,
  User2,
  ArrowUpRight,
  ArrowDownRight,
  BookOpenText,
} from "lucide-react";
import Link from "next/link";
import { formatINR } from "@/lib/accounting/num-to-words";

interface Account {
  _id: string;
  code: string;
  nameEn: string;
  nameMr: string;
  type: string;
}

type VoucherType = "Payment" | "Receipt" | "Journal";

interface Line {
  accountId: string;
  debit: string;
  credit: string;
  description: string;
}

const TYPE_META: Record<
  VoucherType,
  { icon: React.ReactNode; chip: string; accent: string; descEn: string; descMr: string }
> = {
  Payment: {
    icon: <ArrowUpRight className="w-4 h-4" />,
    chip: "from-rose-500/15 to-rose-500/5 ring-rose-500/20 text-rose-700",
    accent: "text-rose-700",
    descEn: "Money going out — expense, supplier or bill payments",
    descMr: "पैसे बाहेर — खर्च, पुरवठादार किंवा बिल भरणे",
  },
  Receipt: {
    icon: <ArrowDownRight className="w-4 h-4" />,
    chip: "from-emerald-500/15 to-emerald-500/5 ring-emerald-500/20 text-emerald-700",
    accent: "text-emerald-700",
    descEn: "Money coming in — maintenance, income and receipts",
    descMr: "पैसे आत — मेंटेनन्स, उत्पन्न आणि पावत्या",
  },
  Journal: {
    icon: <BookOpenText className="w-4 h-4" />,
    chip: "from-sky-500/15 to-sky-500/5 ring-sky-500/20 text-sky-700",
    accent: "text-sky-700",
    descEn: "Adjustments, transfers or non-cash entries",
    descMr: "समायोजन, हस्तांतरण किंवा बिगर-रोख नोंदी",
  },
};

const PAY_MODE_ICON: Record<string, React.ReactNode> = {
  cash: <Banknote className="w-3.5 h-3.5" />,
  bank: <Landmark className="w-3.5 h-3.5" />,
  upi: <Smartphone className="w-3.5 h-3.5" />,
  cheque: <FileCheck2 className="w-3.5 h-3.5" />,
};

export function VoucherCreate({
  dict,
  lang,
  role,
  initialType,
}: {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
  initialType: VoucherType;
}) {
  const router = useRouter();
  const isSuper = role === "super_admin";
  const { societies } = useSocieties();
  const societyItems = useMemo(
    () => Object.fromEntries(societies.map((s) => [s._id, s.name])),
    [societies]
  );
  const [societyId, setSocietyId] = useState("");
  const [type, setType] = useState<VoucherType>(initialType);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [narration, setNarration] = useState("");
  const [payeeName, setPayeeName] = useState("");
  const [paymentMode, setPaymentMode] = useState<"cash" | "bank" | "upi" | "cheque">("cash");
  const [chequeNumber, setChequeNumber] = useState("");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [lines, setLines] = useState<Line[]>([
    { accountId: "", debit: "", credit: "", description: "" },
    { accountId: "", debit: "", credit: "", description: "" },
  ]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isSuper && !societyId && societies.length > 0) {
      setSocietyId(societies[0]._id);
    }
  }, [isSuper, societyId, societies]);

  const loadAccounts = useCallback(async () => {
    const qs = isSuper && societyId ? `?societyId=${societyId}` : "";
    const res = await fetch(`/api/accounts${qs}`);
    const data = await res.json();
    if (res.ok) setAccounts(data.accounts || []);
  }, [isSuper, societyId]);

  useEffect(() => {
    if (!isSuper || societyId) void loadAccounts();
  }, [loadAccounts, isSuper, societyId]);

  const totals = useMemo(() => {
    const td = lines.reduce((s, l) => s + (parseFloat(l.debit) || 0), 0);
    const tc = lines.reduce((s, l) => s + (parseFloat(l.credit) || 0), 0);
    return { td, tc, balanced: Math.abs(td - tc) < 0.01 && td > 0, diff: td - tc };
  }, [lines]);

  function updateLine(i: number, patch: Partial<Line>) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }

  function addLine() {
    setLines((prev) => [...prev, { accountId: "", debit: "", credit: "", description: "" }]);
  }

  function removeLine(i: number) {
    setLines((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function submit() {
    if (!totals.balanced) {
      toast.error(dict.accounting.unbalanced);
      return;
    }
    if (lines.some((l) => !l.accountId)) {
      toast.error(
        lang === "en" ? "Select an account for every line" : "प्रत्येक ओळीसाठी खाते निवडा"
      );
      return;
    }
    setSaving(true);
    try {
      const body = {
        voucherType: type,
        date,
        narration,
        payeeName,
        paymentMode,
        chequeNumber: paymentMode === "cheque" ? chequeNumber : undefined,
        lines: lines.map((l) => ({
          accountId: l.accountId,
          debit: parseFloat(l.debit) || 0,
          credit: parseFloat(l.credit) || 0,
          description: l.description,
        })),
        ...(isSuper && societyId ? { societyId } : {}),
      };
      const res = await fetch("/api/vouchers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(lang === "en" ? "Voucher created" : "पावती तयार झाली");
        router.push(`/${lang}/dashboard/vouchers/${data.voucher._id}`);
      } else {
        toast.error(data.error || "Failed");
      }
    } finally {
      setSaving(false);
    }
  }

  const accountOptions = useMemo(() => {
    const score = (a: Account) => {
      if (type === "Payment") return a.type === "Expense" ? 0 : a.type === "Asset" ? 1 : 2;
      if (type === "Receipt") return a.type === "Income" ? 0 : a.type === "Asset" ? 1 : 2;
      return 0;
    };
    return [...accounts].sort((a, b) => score(a) - score(b) || a.code.localeCompare(b.code));
  }, [accounts, type]);

  const accountItems = useMemo(
    () =>
      Object.fromEntries(
        accountOptions.map((a) => [
          a._id,
          `${a.code} · ${lang === "mr" ? a.nameMr : a.nameEn}`,
        ])
      ),
    [accountOptions, lang]
  );

  const meta = TYPE_META[type];

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl">
            <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 gap-1">
              <Link href={`/${lang}/dashboard/vouchers`}>
                <ArrowLeft className="w-4 h-4" />
                {dict.common.back}
              </Link>
            </Button>
            <div
              className={`inline-flex items-center gap-2 rounded-full border border-border bg-gradient-to-br ${meta.chip} px-3 py-1 text-[11px] font-medium ring-1 backdrop-blur`}
            >
              {meta.icon}
              {dict.accounting[type.toLowerCase()]} · {dict.accounting.newVoucher}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {dict.accounting.newVoucher}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {lang === "en" ? meta.descEn : meta.descMr}
            </p>
          </div>

          {/* live balance indicator */}
          <div className="flex min-w-[220px] flex-col items-end gap-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {lang === "en" ? "Entry Status" : "नोंद स्थिती"}
            </div>
            {totals.td + totals.tc === 0 ? (
              <Badge variant="secondary" className="gap-1">
                {lang === "en" ? "Draft" : "मसुदा"}
              </Badge>
            ) : totals.balanced ? (
              <Badge className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {dict.accounting.balanced}
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-700"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                {lang === "en" ? "Unbalanced" : "असंतुलित"}
              </Badge>
            )}
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "Dr" : "डे"}{" "}
              <span className="font-mono text-foreground">₹{formatINR(totals.td)}</span>{" "}
              · {lang === "en" ? "Cr" : "क्रे"}{" "}
              <span className="font-mono text-foreground">₹{formatINR(totals.tc)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Meta form */}
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <ScrollText className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {lang === "en" ? "Voucher details" : "पावती तपशील"}
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {isSuper && (
            <div className="md:col-span-4">
              <Label className="text-xs text-muted-foreground">
                <Building2 className="inline w-3 h-3 mr-1" />
                {dict.nav.societies}
              </Label>
              <Select value={societyId} onValueChange={setSocietyId} items={societyItems}>
                <SelectTrigger className="mt-1 h-10 w-full">
                  <SelectValue placeholder={lang === "en" ? "Select society" : "संस्था निवडा"} />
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
          <div className={isSuper ? "md:col-span-3" : "md:col-span-4"}>
            <Label className="text-xs text-muted-foreground">{dict.accounting.voucherType}</Label>
            <Select value={type} onValueChange={(v) => setType(v as VoucherType)}>
              <SelectTrigger className="mt-1 h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Payment">{dict.accounting.payment}</SelectItem>
                <SelectItem value="Receipt">{dict.accounting.receipt}</SelectItem>
                <SelectItem value="Journal">{dict.accounting.journal}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className={isSuper ? "md:col-span-3" : "md:col-span-4"}>
            <Label className="text-xs text-muted-foreground">
              <CalendarDays className="inline w-3 h-3 mr-1" />
              {dict.accounting.voucherDate}
            </Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 h-10"
            />
          </div>
          <div className={isSuper ? "md:col-span-2" : "md:col-span-4"}>
            <Label className="text-xs text-muted-foreground">
              <Wallet className="inline w-3 h-3 mr-1" />
              {dict.accounting.paymentMode}
            </Label>
            <Select
              value={paymentMode}
              onValueChange={(v) => setPaymentMode(v as typeof paymentMode)}
            >
              <SelectTrigger className="mt-1 h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">{dict.accounting.cash}</SelectItem>
                <SelectItem value="bank">{dict.accounting.bank}</SelectItem>
                <SelectItem value="upi">{dict.accounting.upi}</SelectItem>
                <SelectItem value="cheque">{dict.accounting.cheque}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-6">
            <Label className="text-xs text-muted-foreground">
              <User2 className="inline w-3 h-3 mr-1" />
              {dict.accounting.payee}
            </Label>
            <Input
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              placeholder={
                type === "Payment"
                  ? lang === "en"
                    ? "e.g. MSEDCL · Electricity Board"
                    : "उदा. महावितरण"
                  : lang === "en"
                    ? "e.g. A-101 · Mr. Rajesh Kumar"
                    : "उदा. A-101"
              }
              className="mt-1 h-10"
            />
          </div>
          {paymentMode === "cheque" && (
            <div className="md:col-span-6">
              <Label className="text-xs text-muted-foreground">
                {dict.accounting.chequeNumber}
              </Label>
              <Input
                value={chequeNumber}
                onChange={(e) => setChequeNumber(e.target.value)}
                placeholder="000000"
                className="mt-1 h-10"
              />
            </div>
          )}
          <div className="md:col-span-12">
            <Label className="text-xs text-muted-foreground">{dict.accounting.narration}</Label>
            <Textarea
              rows={2}
              value={narration}
              onChange={(e) => setNarration(e.target.value)}
              placeholder={
                lang === "en"
                  ? "Short description of what this entry is for (e.g. Electricity bill for March 2026)"
                  : "या नोंदीचा संक्षिप्त तपशील (उदा. मार्च २०२६ वीज बिल)"
              }
              className="mt-1"
            />
          </div>
        </div>
      </Card>

      {/* Journal lines */}
      <Card className="overflow-hidden py-0">
        <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-5 py-3">
          <div>
            <h3 className="text-sm font-semibold">
              {lang === "en" ? "Journal Lines" : "जर्नल ओळी"}
            </h3>
            <p className="text-[11px] text-muted-foreground">
              {lang === "en"
                ? "Debits must equal credits. Each line can be Dr OR Cr."
                : "डेबिट व क्रेडिट समान असावेत. प्रत्येक ओळ फक्त Dr किंवा Cr."}
            </p>
          </div>
          <Badge
            variant="outline"
            className="gap-1.5 border-border bg-background/60 font-normal"
          >
            {PAY_MODE_ICON[paymentMode]}
            {dict.accounting[paymentMode]}
          </Badge>
        </div>

        {/* Column headers */}
        <div className="hidden md:grid grid-cols-12 gap-2 px-5 pt-4 pb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <div className="col-span-4">{lang === "en" ? "Account" : "खाते"}</div>
          <div className="col-span-3">{dict.accounting.lineDescription}</div>
          <div className="col-span-2 text-right">{dict.accounting.debit}</div>
          <div className="col-span-2 text-right">{dict.accounting.credit}</div>
          <div className="col-span-1" />
        </div>

        <div className="px-5 pt-2 pb-4 space-y-2">
          {lines.map((l, i) => {
            const hasEntry = !!(parseFloat(l.debit) || parseFloat(l.credit));
            return (
              <div
                key={i}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start rounded-lg border border-border/60 bg-card p-2 md:border-transparent md:bg-transparent md:p-0"
              >
                <div className="md:col-span-4 relative">
                  <div className="pointer-events-none absolute -left-5 top-1/2 hidden md:flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-muted text-[10px] font-mono text-muted-foreground">
                    {i + 1}
                  </div>
                  <Select
                    value={l.accountId}
                    onValueChange={(v) => updateLine(i, { accountId: v })}
                    items={accountItems}
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue placeholder={dict.accounting.pickAccount} />
                    </SelectTrigger>
                    <SelectContent>
                      {accountOptions.map((a) => (
                        <SelectItem key={a._id} value={a._id}>
                          <span className="font-mono text-xs mr-2 text-muted-foreground">
                            {a.code}
                          </span>
                          {lang === "mr" ? a.nameMr : a.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="md:col-span-3">
                  <Input
                    placeholder={dict.accounting.lineDescription}
                    value={l.description}
                    onChange={(e) => updateLine(i, { description: e.target.value })}
                    className="h-10"
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    type="number"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={l.debit}
                    onChange={(e) =>
                      updateLine(i, {
                        debit: e.target.value,
                        credit: e.target.value ? "" : l.credit,
                      })
                    }
                    className={`h-10 text-right font-mono tabular-nums ${
                      parseFloat(l.debit) ? "text-emerald-700 font-medium" : ""
                    }`}
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    type="number"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={l.credit}
                    onChange={(e) =>
                      updateLine(i, {
                        credit: e.target.value,
                        debit: e.target.value ? "" : l.debit,
                      })
                    }
                    className={`h-10 text-right font-mono tabular-nums ${
                      parseFloat(l.credit) ? "text-rose-700 font-medium" : ""
                    }`}
                  />
                </div>
                <div className="md:col-span-1 flex justify-end">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeLine(i)}
                    disabled={lines.length <= 2}
                    className={`h-10 w-10 text-muted-foreground hover:text-destructive ${
                      hasEntry ? "" : ""
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-5 pb-5">
          <Button variant="outline" size="sm" onClick={addLine} className="gap-1.5">
            <Plus className="w-4 h-4" />
            {dict.accounting.addLine}
          </Button>
        </div>

        {/* Totals footer */}
        <div className="border-t border-border bg-gradient-to-r from-muted/40 via-muted/20 to-muted/40 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <div>
                <span className="text-xs text-muted-foreground block">
                  {dict.accounting.totalDebits}
                </span>
                <span className="font-mono text-lg font-semibold tabular-nums">
                  ₹{formatINR(totals.td)}
                </span>
              </div>
              <div className="h-8 w-px bg-border hidden sm:block" />
              <div>
                <span className="text-xs text-muted-foreground block">
                  {dict.accounting.totalCredits}
                </span>
                <span className="font-mono text-lg font-semibold tabular-nums">
                  ₹{formatINR(totals.tc)}
                </span>
              </div>
              {totals.td + totals.tc > 0 && !totals.balanced && (
                <>
                  <div className="h-8 w-px bg-border hidden sm:block" />
                  <div>
                    <span className="text-xs text-amber-700 block">
                      {lang === "en" ? "Difference" : "फरक"}
                    </span>
                    <span className="font-mono text-lg font-semibold tabular-nums text-amber-700">
                      ₹{formatINR(Math.abs(totals.diff))}
                    </span>
                  </div>
                </>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" asChild>
                <Link href={`/${lang}/dashboard/vouchers`}>{dict.common.cancel}</Link>
              </Button>
              <Button onClick={submit} disabled={saving || !totals.balanced} className="min-w-28">
                {saving ? dict.common.loading : dict.common.save}
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
