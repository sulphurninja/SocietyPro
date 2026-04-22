"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DocToolbar } from "@/components/documents/_shared/doc-toolbar";
import { TrialBalanceDoc } from "@/components/documents/trial-balance";
import { ReportFilter, useReportFilters } from "./_report-shell";
import { getDocDict } from "@/lib/doc-dicts";
import {
  Scale,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  ListTree,
  FileSpreadsheet,
} from "lucide-react";
import { formatINR } from "@/lib/accounting/num-to-words";

interface AccountBalance {
  accountId: string;
  code: string;
  nameEn: string;
  nameMr: string;
  type: string;
  group: string;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
}

interface Society {
  name: string;
  nameMarathi?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  registrationNumber?: string;
  contactPhone?: string;
  contactEmail?: string;
  chairmanName?: string;
  secretaryName?: string;
  treasurerName?: string;
}

export function TrialBalancePage({
  initialLang,
  role,
}: {
  initialLang: "en" | "mr";
  role: string;
}) {
  const filters = useReportFilters("range");
  const [lang, setLang] = useState<"en" | "mr">(initialLang);
  const dict = useMemo(() => getDocDict(lang), [lang]);
  const [balances, setBalances] = useState<AccountBalance[]>([]);
  const [society, setSociety] = useState<Society | null>(null);
  const [fromDate, setFromDate] = useState<Date | null>(null);
  const [toDate, setToDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const generate = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        from: filters.value.from,
        to: filters.value.to,
      });
      if (role === "super_admin" && filters.value.societyId)
        params.set("societyId", filters.value.societyId);
      const res = await fetch(`/api/reports/trial-balance?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setBalances(data.balances || []);
        setSociety(data.society);
        setFromDate(new Date(data.from));
        setToDate(new Date(data.to));
        setLoaded(true);
      }
    } finally {
      setLoading(false);
    }
  }, [filters.value.from, filters.value.to, filters.value.societyId, role]);

  useEffect(() => {
    if (role !== "super_admin" || filters.value.societyId) {
      void generate();
    }
  }, [filters.value.societyId, role, generate]);

  const stats = useMemo(() => {
    const td = balances.reduce((s, b) => s + b.closingDebit, 0);
    const tc = balances.reduce((s, b) => s + b.closingCredit, 0);
    const activeAccounts = balances.filter(
      (b) => b.closingDebit > 0 || b.closingCredit > 0 || b.periodDebit > 0 || b.periodCredit > 0
    ).length;
    return {
      td,
      tc,
      activeAccounts,
      totalAccounts: balances.length,
      balanced: Math.abs(td - tc) < 0.01,
    };
  }, [balances]);

  return (
    <div>
      <DocToolbar
        lang={lang}
        onToggleLanguage={() => setLang(lang === "en" ? "mr" : "en")}
        targetRef={printRef}
        filename={`trial-balance-${filters.value.from}-${filters.value.to}.pdf`}
        title={dict.documents.trialBalanceTitle}
        dict={{
          print: dict.documents.print,
          downloadPdf: dict.documents.downloadPdf,
          switchLanguage: dict.documents.switchLanguage,
          switchLanguageEn: dict.documents.switchLanguageEn,
        }}
      />
      <div className="p-6 print:p-0">
        <div className="print:hidden space-y-6">
          {/* Hero header */}
          <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
                <Scale className="w-3.5 h-3.5" />
                {lang === "en" ? "Report · Trial Balance" : "अहवाल · तेरीज पत्रक"}
              </div>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
                {dict.nav.trialBalance}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                {lang === "en"
                  ? "Opening balances + period activity = closing balances, for every ledger account. Debits should equal credits — the cornerstone of a balanced book."
                  : "प्रारंभ शिल्लक + कालावधी व्यवहार = अखेर शिल्लक, प्रत्येक खात्यासाठी. डेबिट व क्रेडिट समान असले पाहिजेत — संतुलित हिशेबाचा पाया."}
              </p>
            </div>
          </div>

          <ReportFilter
            dict={dict}
            role={role}
            mode="range"
            value={filters.value}
            onChange={filters.setValue}
            onGenerate={generate}
            loading={loading}
          />

          {/* Summary stat tiles */}
          {loaded && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 p-4 ring-1 ring-emerald-500/20">
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                    {dict.accounting.totalDebits}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-semibold tabular-nums">
                    ₹{formatINR(stats.td)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {lang === "en" ? "closing debits" : "अखेर डेबिट"}
                  </div>
                </div>
              </Card>
              <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-rose-500/15 to-rose-500/5 p-4 ring-1 ring-rose-500/20">
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    <ArrowDownRight className="w-4 h-4 text-rose-600" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">
                    {dict.accounting.totalCredits}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-semibold tabular-nums">
                    ₹{formatINR(stats.tc)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {lang === "en" ? "closing credits" : "अखेर क्रेडिट"}
                  </div>
                </div>
              </Card>
              <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-sky-500/15 to-sky-500/5 p-4 ring-1 ring-sky-500/20">
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    <ListTree className="w-4 h-4 text-sky-600" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
                    {lang === "en" ? "Accounts" : "खाती"}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-semibold tabular-nums">
                    {stats.activeAccounts}
                    <span className="text-base text-muted-foreground">
                      {" "}
                      / {stats.totalAccounts}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {lang === "en" ? "active / total" : "सक्रिय / एकूण"}
                  </div>
                </div>
              </Card>
              <Card
                className={`relative overflow-hidden border border-border/60 bg-gradient-to-br p-4 ring-1 ${
                  stats.balanced
                    ? "from-emerald-500/15 to-emerald-500/5 ring-emerald-500/20"
                    : "from-amber-500/15 to-amber-500/5 ring-amber-500/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    {stats.balanced ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider ${
                      stats.balanced ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {lang === "en" ? "Status" : "स्थिती"}
                  </span>
                </div>
                <div className="mt-3">
                  <Badge
                    variant="outline"
                    className={
                      stats.balanced
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-700"
                    }
                  >
                    {stats.balanced ? dict.accounting.balanced : lang === "en" ? "Unbalanced" : "असंतुलित"}
                  </Badge>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    {lang === "en" ? "Dr = Cr check" : "डेबिट = क्रेडिट तपासणी"}
                  </div>
                </div>
              </Card>
            </div>
          )}

          {!loaded && !loading && (
            <Card className="flex flex-col items-center justify-center gap-3 p-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                <FileSpreadsheet className="h-6 w-6 text-muted-foreground/60" />
              </div>
              <div>
                <p className="text-sm font-medium">
                  {lang === "en" ? "Ready to generate" : "तयार करण्यासाठी सज्ज"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {lang === "en"
                    ? "Pick a date range and society, then hit Generate."
                    : "दिनांक श्रेणी व संस्था निवडा, नंतर तयार करा दाबा."}
                </p>
              </div>
            </Card>
          )}
        </div>
        {loaded && society && fromDate && toDate && (
          <TrialBalanceDoc
            ref={printRef}
            balances={balances}
            society={society}
            from={fromDate}
            to={toDate}
            dict={dict}
            lang={lang}
          />
        )}
      </div>
    </div>
  );
}
