"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DocToolbar } from "@/components/documents/_shared/doc-toolbar";
import { ProfitLossDoc } from "@/components/documents/profit-loss";
import { ReportFilter, useReportFilters } from "./_report-shell";
import { getDocDict } from "@/lib/doc-dicts";
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  Sparkles,
  LineChart,
} from "lucide-react";
import { formatINR } from "@/lib/accounting/num-to-words";

interface AB {
  accountId: string;
  code: string;
  nameEn: string;
  nameMr: string;
  type: string;
  periodDebit: number;
  periodCredit: number;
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

export function ProfitLossPage({
  initialLang,
  role,
}: {
  initialLang: "en" | "mr";
  role: string;
}) {
  const filters = useReportFilters("range");
  const [lang, setLang] = useState<"en" | "mr">(initialLang);
  const dict = useMemo(() => getDocDict(lang), [lang]);
  const [report, setReport] = useState<{
    income: AB[];
    expenses: AB[];
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
    netLoss: number;
  } | null>(null);
  const [society, setSociety] = useState<Society | null>(null);
  const [fromDate, setFromDate] = useState<Date | null>(null);
  const [toDate, setToDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);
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
      const res = await fetch(`/api/reports/profit-loss?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setReport({
          income: data.income,
          expenses: data.expenses,
          totalIncome: data.totalIncome,
          totalExpense: data.totalExpense,
          netProfit: data.netProfit,
          netLoss: data.netLoss,
        });
        setSociety(data.society);
        setFromDate(new Date(data.from));
        setToDate(new Date(data.to));
      }
    } finally {
      setLoading(false);
    }
  }, [filters.value.from, filters.value.to, filters.value.societyId, role]);

  useEffect(() => {
    if (role !== "super_admin" || filters.value.societyId) void generate();
  }, [filters.value.societyId, role, generate]);

  const margin = useMemo(() => {
    if (!report || !report.totalIncome) return 0;
    return ((report.totalIncome - report.totalExpense) / report.totalIncome) * 100;
  }, [report]);

  return (
    <div>
      <DocToolbar
        lang={lang}
        onToggleLanguage={() => setLang(lang === "en" ? "mr" : "en")}
        targetRef={printRef}
        filename={`profit-loss-${filters.value.from}-${filters.value.to}.pdf`}
        title={dict.documents.profitLossTitle}
        dict={{
          print: dict.documents.print,
          downloadPdf: dict.documents.downloadPdf,
          switchLanguage: dict.documents.switchLanguage,
          switchLanguageEn: dict.documents.switchLanguageEn,
        }}
      />
      <div className="p-6 print:p-0">
        <div className="print:hidden space-y-6">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
                <LineChart className="w-3.5 h-3.5" />
                {lang === "en" ? "Report · Profit & Loss" : "अहवाल · नफा-तोटा"}
              </div>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
                {dict.nav.profitLoss}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                {lang === "en"
                  ? "Period-over-period income vs expenses — the classic Nafa-Tota Patrak. Understand what your society earned and spent."
                  : "कालावधीतील जमा व खर्च — पारंपरिक नफा-तोटा पत्रक. संस्थेचे उत्पन्न आणि खर्च समजून घ्या."}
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

          {report && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 p-4 ring-1 ring-emerald-500/20">
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                    {lang === "en" ? "Income" : "जमा"}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-semibold tabular-nums">
                    ₹{formatINR(report.totalIncome)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {report.income.length} {lang === "en" ? "heads" : "शीर्षके"}
                  </div>
                </div>
              </Card>
              <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-rose-500/15 to-rose-500/5 p-4 ring-1 ring-rose-500/20">
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    <TrendingDown className="w-4 h-4 text-rose-600" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">
                    {lang === "en" ? "Expense" : "खर्च"}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-semibold tabular-nums">
                    ₹{formatINR(report.totalExpense)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {report.expenses.length} {lang === "en" ? "heads" : "शीर्षके"}
                  </div>
                </div>
              </Card>
              <Card
                className={`relative overflow-hidden border border-border/60 bg-gradient-to-br p-4 ring-1 ${
                  report.netProfit > 0
                    ? "from-emerald-500/15 to-emerald-500/5 ring-emerald-500/20"
                    : "from-amber-500/15 to-amber-500/5 ring-amber-500/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    <Sparkles
                      className={`w-4 h-4 ${
                        report.netProfit > 0 ? "text-emerald-600" : "text-amber-600"
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider ${
                      report.netProfit > 0 ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {report.netProfit > 0
                      ? lang === "en"
                        ? "Net Profit"
                        : "निव्वळ नफा"
                      : lang === "en"
                        ? "Net Loss"
                        : "निव्वळ तोटा"}
                  </span>
                </div>
                <div className="mt-3">
                  <div
                    className={`text-2xl font-semibold tabular-nums ${
                      report.netProfit > 0 ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    ₹{formatINR(report.netProfit > 0 ? report.netProfit : report.netLoss)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {lang === "en" ? "for the period" : "कालावधीसाठी"}
                  </div>
                </div>
              </Card>
              <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-sky-500/15 to-sky-500/5 p-4 ring-1 ring-sky-500/20">
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    <BarChart3 className="w-4 h-4 text-sky-600" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
                    {lang === "en" ? "Margin" : "मार्जिन"}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-semibold tabular-nums">
                    {margin.toFixed(1)}%
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      margin >= 0
                        ? "mt-1 border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 font-normal"
                        : "mt-1 border-rose-500/30 bg-rose-500/10 text-[10px] text-rose-700 font-normal"
                    }
                  >
                    {margin >= 0
                      ? lang === "en"
                        ? "Surplus"
                        : "अतिरिक्त"
                      : lang === "en"
                        ? "Deficit"
                        : "तूट"}
                  </Badge>
                </div>
              </Card>
            </div>
          )}
        </div>
        {report && society && fromDate && toDate && (
          <ProfitLossDoc
            ref={printRef}
            report={report}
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
