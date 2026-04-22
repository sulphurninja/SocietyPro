"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DocToolbar } from "@/components/documents/_shared/doc-toolbar";
import { BalanceSheetDoc } from "@/components/documents/balance-sheet";
import { ReportFilter, useReportFilters } from "./_report-shell";
import { getDocDict } from "@/lib/doc-dicts";
import {
  Wallet,
  TrendingDown,
  PiggyBank,
  CheckCircle2,
  AlertTriangle,
  BookMarked,
} from "lucide-react";
import { formatINR } from "@/lib/accounting/num-to-words";

interface AB {
  accountId: string;
  code: string;
  nameEn: string;
  nameMr: string;
  type: string;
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

export function BalanceSheetPage({
  initialLang,
  role,
}: {
  initialLang: "en" | "mr";
  role: string;
}) {
  const filters = useReportFilters("point");
  const [lang, setLang] = useState<"en" | "mr">(initialLang);
  const dict = useMemo(() => getDocDict(lang), [lang]);
  const [report, setReport] = useState<{
    assets: AB[];
    liabilities: AB[];
    equity: AB[];
    totalAssets: number;
    totalLiabilities: number;
    totalEquity: number;
  } | null>(null);
  const [society, setSociety] = useState<Society | null>(null);
  const [asOfDate, setAsOfDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const generate = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ asOf: filters.value.asOf });
      if (role === "super_admin" && filters.value.societyId)
        params.set("societyId", filters.value.societyId);
      const res = await fetch(`/api/reports/balance-sheet?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setReport({
          assets: data.assets,
          liabilities: data.liabilities,
          equity: data.equity,
          totalAssets: data.totalAssets,
          totalLiabilities: data.totalLiabilities,
          totalEquity: data.totalEquity,
        });
        setSociety(data.society);
        setAsOfDate(new Date(data.asOf));
      }
    } finally {
      setLoading(false);
    }
  }, [filters.value.asOf, filters.value.societyId, role]);

  useEffect(() => {
    if (role !== "super_admin" || filters.value.societyId) void generate();
  }, [filters.value.societyId, role, generate]);

  const balanced = useMemo(() => {
    if (!report) return true;
    return Math.abs(report.totalAssets - (report.totalLiabilities + report.totalEquity)) < 0.01;
  }, [report]);

  return (
    <div>
      <DocToolbar
        lang={lang}
        onToggleLanguage={() => setLang(lang === "en" ? "mr" : "en")}
        targetRef={printRef}
        filename={`balance-sheet-${filters.value.asOf}.pdf`}
        title={dict.documents.balanceSheetTitle}
        dict={{
          print: dict.documents.print,
          downloadPdf: dict.documents.downloadPdf,
          switchLanguage: dict.documents.switchLanguage,
          switchLanguageEn: dict.documents.switchLanguageEn,
        }}
      />
      <div className="p-6 print:p-0">
        <div className="print:hidden space-y-6">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
                <BookMarked className="w-3.5 h-3.5" />
                {lang === "en" ? "Report · Balance Sheet" : "अहवाल · ताळेबंद"}
              </div>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
                {dict.nav.balanceSheet}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                {lang === "en"
                  ? "Assets, liabilities and equity at a point in time — the classic Taalebandh. A snapshot of the society's financial position."
                  : "विशिष्ट दिनांकास मालमत्ता, देणी व भांडवल — पारंपरिक ताळेबंद. संस्थेच्या आर्थिक स्थितीचा स्नॅपशॉट."}
              </p>
            </div>
          </div>

          <ReportFilter
            dict={dict}
            role={role}
            mode="point"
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
                    <Wallet className="w-4 h-4 text-emerald-600" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                    {lang === "en" ? "Assets" : "मालमत्ता"}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-semibold tabular-nums">
                    ₹{formatINR(report.totalAssets)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {report.assets.length} {lang === "en" ? "heads" : "शीर्षके"}
                  </div>
                </div>
              </Card>
              <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-amber-500/15 to-amber-500/5 p-4 ring-1 ring-amber-500/20">
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    <TrendingDown className="w-4 h-4 text-amber-600" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                    {lang === "en" ? "Liabilities" : "देणी"}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-semibold tabular-nums">
                    ₹{formatINR(report.totalLiabilities)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {report.liabilities.length} {lang === "en" ? "heads" : "शीर्षके"}
                  </div>
                </div>
              </Card>
              <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-violet-500/15 to-violet-500/5 p-4 ring-1 ring-violet-500/20">
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    <PiggyBank className="w-4 h-4 text-violet-600" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-700">
                    {lang === "en" ? "Equity" : "भांडवल"}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-semibold tabular-nums">
                    ₹{formatINR(report.totalEquity)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {report.equity.length} {lang === "en" ? "heads" : "शीर्षके"}
                  </div>
                </div>
              </Card>
              <Card
                className={`relative overflow-hidden border border-border/60 bg-gradient-to-br p-4 ring-1 ${
                  balanced
                    ? "from-emerald-500/15 to-emerald-500/5 ring-emerald-500/20"
                    : "from-rose-500/15 to-rose-500/5 ring-rose-500/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
                    {balanced ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider ${
                      balanced ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {lang === "en" ? "Status" : "स्थिती"}
                  </span>
                </div>
                <div className="mt-3">
                  <Badge
                    variant="outline"
                    className={
                      balanced
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                        : "border-rose-500/30 bg-rose-500/10 text-rose-700"
                    }
                  >
                    {balanced ? dict.accounting.balanced : lang === "en" ? "Unbalanced" : "असंतुलित"}
                  </Badge>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    {lang === "en" ? "A = L + E check" : "मा = दे + भा तपासणी"}
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
        {report && society && asOfDate && (
          <BalanceSheetDoc
            ref={printRef}
            report={report}
            society={society}
            asOf={asOfDate}
            dict={dict}
            lang={lang}
          />
        )}
      </div>
    </div>
  );
}
