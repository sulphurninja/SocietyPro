"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Building2,
  Users,
  UserCog,
  AlertTriangle,
  CreditCard,
  IndianRupee,
  Megaphone,
  LayoutDashboard,
  Sparkles,
  Receipt,
  Award,
  FileSpreadsheet,
  BookOpen,
  ArrowRight,
  UserPlus,
  PlusCircle,
  Scale,
  LineChart,
} from "lucide-react";
import { formatINR } from "@/lib/accounting/num-to-words";

interface DashboardContentProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
  userName: string;
}

interface Stats {
  totalSocieties: number;
  totalMembers: number;
  totalStaff: number;
  openComplaints: number;
  pendingBills: number;
  totalCollected: number;
  activeNotices: number;
}

interface Tile {
  key: string;
  label: string;
  value: string | number;
  sub: string;
  icon: React.ReactNode;
  chip: string;
  accent: string;
  href?: string;
}

interface QuickAction {
  key: string;
  label: string;
  desc: string;
  href: string;
  icon: React.ReactNode;
  tone: string;
}

export function DashboardContent({ dict, lang, role, userName }: DashboardContentProps) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((res) => res.json())
      .then((data) => {
        setStats(data.stats);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const firstName = userName.split(" ")[0] || userName;
  const greeting = `${dict.dashboard.welcome}, ${firstName}`;
  const placeholder = loading ? "—" : "0";

  const hour = new Date().getHours();
  const timeOfDay =
    hour < 12
      ? lang === "en"
        ? "Good morning"
        : "सुप्रभात"
      : hour < 17
        ? lang === "en"
          ? "Good afternoon"
          : "नमस्कार"
        : lang === "en"
          ? "Good evening"
          : "शुभ संध्याकाळ";

  const tiles: Tile[] = [];

  if (role === "super_admin") {
    tiles.push({
      key: "societies",
      label: dict.dashboard.totalSocieties,
      value: stats?.totalSocieties ?? placeholder,
      sub: lang === "en" ? "registered" : "नोंदणीकृत",
      icon: <Building2 className="w-4 h-4 text-violet-600" />,
      chip: "from-violet-500/15 to-violet-500/5 ring-violet-500/20",
      accent: "text-violet-700",
      href: `/${lang}/dashboard/societies`,
    });
  }
  if (role !== "member") {
    tiles.push({
      key: "members",
      label: dict.dashboard.totalMembers,
      value: stats?.totalMembers ?? placeholder,
      sub: lang === "en" ? "residents" : "रहिवासी",
      icon: <Users className="w-4 h-4 text-sky-600" />,
      chip: "from-sky-500/15 to-sky-500/5 ring-sky-500/20",
      accent: "text-sky-700",
      href: `/${lang}/dashboard/members`,
    });
    tiles.push({
      key: "staff",
      label: dict.dashboard.totalStaff,
      value: stats?.totalStaff ?? placeholder,
      sub: lang === "en" ? "on duty" : "कार्यरत",
      icon: <UserCog className="w-4 h-4 text-cyan-600" />,
      chip: "from-cyan-500/15 to-cyan-500/5 ring-cyan-500/20",
      accent: "text-cyan-700",
      href: `/${lang}/dashboard/staff`,
    });
  }
  tiles.push({
    key: "collected",
    label: dict.dashboard.totalCollection,
    value: stats ? `₹${formatINR(stats.totalCollected)}` : placeholder,
    sub: lang === "en" ? "paid to date" : "आजपर्यंत भरले",
    icon: <IndianRupee className="w-4 h-4 text-emerald-600" />,
    chip: "from-emerald-500/15 to-emerald-500/5 ring-emerald-500/20",
    accent: "text-emerald-700",
    href: `/${lang}/dashboard/payments`,
  });
  tiles.push({
    key: "pending",
    label: dict.dashboard.pendingPayments,
    value: stats?.pendingBills ?? placeholder,
    sub: lang === "en" ? "dues outstanding" : "बाकी थकबाकी",
    icon: <CreditCard className="w-4 h-4 text-rose-600" />,
    chip: "from-rose-500/15 to-rose-500/5 ring-rose-500/20",
    accent: "text-rose-700",
    href: `/${lang}/dashboard/maintenance`,
  });
  tiles.push({
    key: "complaints",
    label: dict.dashboard.openComplaints,
    value: stats?.openComplaints ?? placeholder,
    sub: lang === "en" ? "needs attention" : "लक्ष द्या",
    icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
    chip: "from-amber-500/15 to-amber-500/5 ring-amber-500/20",
    accent: "text-amber-700",
    href: `/${lang}/dashboard/complaints`,
  });
  tiles.push({
    key: "notices",
    label: dict.dashboard.activeNotices,
    value: stats?.activeNotices ?? placeholder,
    sub: lang === "en" ? "live updates" : "चालू सूचना",
    icon: <Megaphone className="w-4 h-4 text-primary" />,
    chip: "from-primary/15 to-primary/5 ring-primary/20",
    accent: "text-primary",
    href: `/${lang}/dashboard/notices`,
  });

  const quickActions: QuickAction[] = [];
  if (role !== "member") {
    quickActions.push({
      key: "new-voucher",
      label: lang === "en" ? "New Voucher" : "नवीन पावती",
      desc:
        lang === "en"
          ? "Record a payment, receipt or journal entry"
          : "पेमेंट, पावती किंवा जर्नल नोंद",
      href: `/${lang}/dashboard/vouchers/new`,
      icon: <Receipt className="w-5 h-5" />,
      tone: "from-primary/15 to-primary/5 ring-primary/20 text-primary",
    });
    quickActions.push({
      key: "add-member",
      label: lang === "en" ? "Add Member" : "सभासद जोडा",
      desc:
        lang === "en"
          ? "Register a new owner or tenant"
          : "नवीन मालक किंवा भाडेकरू नोंदवा",
      href: `/${lang}/dashboard/members`,
      icon: <UserPlus className="w-5 h-5" />,
      tone: "from-sky-500/15 to-sky-500/5 ring-sky-500/20 text-sky-700",
    });
    quickActions.push({
      key: "publish-notice",
      label: lang === "en" ? "Publish Notice" : "सूचना प्रकाशित करा",
      desc:
        lang === "en"
          ? "Send announcements to residents"
          : "रहिवाशांना घोषणा पाठवा",
      href: `/${lang}/dashboard/notices`,
      icon: <Megaphone className="w-5 h-5" />,
      tone: "from-amber-500/15 to-amber-500/5 ring-amber-500/20 text-amber-700",
    });
    quickActions.push({
      key: "issue-shares",
      label: lang === "en" ? "Issue Shares" : "शेअर्स जारी करा",
      desc:
        lang === "en"
          ? "Allot share certificates"
          : "शेअर प्रमाणपत्र जारी करा",
      href: `/${lang}/dashboard/shares`,
      icon: <Award className="w-5 h-5" />,
      tone: "from-violet-500/15 to-violet-500/5 ring-violet-500/20 text-violet-700",
    });
  } else {
    quickActions.push({
      key: "pay-maintenance",
      label: lang === "en" ? "Pay Maintenance" : "मेंटेनन्स भरा",
      desc:
        lang === "en"
          ? "View and pay your current bill"
          : "तुमचे सध्याचे बिल पाहा व भरा",
      href: `/${lang}/dashboard/maintenance`,
      icon: <CreditCard className="w-5 h-5" />,
      tone: "from-emerald-500/15 to-emerald-500/5 ring-emerald-500/20 text-emerald-700",
    });
    quickActions.push({
      key: "raise-complaint",
      label: lang === "en" ? "Raise Complaint" : "तक्रार नोंदवा",
      desc:
        lang === "en"
          ? "Report an issue or request service"
          : "समस्या नोंदवा किंवा सेवा मागणी",
      href: `/${lang}/dashboard/complaints`,
      icon: <PlusCircle className="w-5 h-5" />,
      tone: "from-rose-500/15 to-rose-500/5 ring-rose-500/20 text-rose-700",
    });
    quickActions.push({
      key: "view-notices",
      label: lang === "en" ? "View Notices" : "सूचना पाहा",
      desc:
        lang === "en"
          ? "Society announcements & updates"
          : "सोसायटी घोषणा व अद्यतन",
      href: `/${lang}/dashboard/notices`,
      icon: <Megaphone className="w-5 h-5" />,
      tone: "from-amber-500/15 to-amber-500/5 ring-amber-500/20 text-amber-700",
    });
  }

  const reportLinks = [
    {
      label: lang === "en" ? "Trial Balance" : "तेरीज पत्रक",
      desc: lang === "en" ? "Dr = Cr check, by ledger" : "डेबिट = क्रेडिट तपासणी",
      href: `/${lang}/dashboard/reports/trial-balance`,
      icon: <Scale className="w-4 h-4" />,
    },
    {
      label: lang === "en" ? "Profit & Loss" : "नफा-तोटा",
      desc: lang === "en" ? "Income vs expense" : "जमा व खर्च",
      href: `/${lang}/dashboard/reports/profit-loss`,
      icon: <LineChart className="w-4 h-4" />,
    },
    {
      label: lang === "en" ? "Balance Sheet" : "ताळेबंद",
      desc: lang === "en" ? "Assets, liabilities, equity" : "मालमत्ता, देणी, भांडवल",
      href: `/${lang}/dashboard/reports/balance-sheet`,
      icon: <BookOpen className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <LayoutDashboard className="w-3.5 h-3.5" />
              {dict.nav.dashboard} · {timeOfDay}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {greeting}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {dict.dashboard.overview}
              {" · "}
              {lang === "en"
                ? "A quick pulse on collections, members and activity across your society."
                : "आपल्या सोसायटीतील वसुली, सभासद आणि गतिविधींचा त्वरित आढावा."}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/80 px-4 py-2.5 text-xs text-muted-foreground shadow-sm backdrop-blur">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>{lang === "en" ? "Updated just now" : "आत्ताच अद्ययावत केले"}</span>
          </div>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => {
          const content = (
            <>
              <div className="flex items-center justify-between">
                <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">{t.icon}</div>
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wider ${t.accent}`}
                >
                  {t.label}
                </span>
              </div>
              <div className="mt-3">
                <div
                  className={`text-2xl font-semibold tabular-nums text-foreground ${
                    loading ? "animate-pulse" : ""
                  }`}
                >
                  {t.value}
                </div>
                <div className="text-[11px] text-muted-foreground">{t.sub}</div>
              </div>
            </>
          );
          const className = `relative overflow-hidden border border-border/60 bg-gradient-to-br ${t.chip} p-4 ring-1 transition-all hover:shadow-md hover:-translate-y-0.5`;
          return t.href ? (
            <Link key={t.key} href={t.href}>
              <Card className={className}>{content}</Card>
            </Link>
          ) : (
            <Card key={t.key} className={className}>
              {content}
            </Card>
          );
        })}
      </div>

      {/* Quick actions + Reports */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Quick actions */}
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {lang === "en" ? "Quick Actions" : "त्वरित कृती"}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {lang === "en" ? "Jump straight to common tasks" : "सामान्य कामांना थेट जा"}
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {quickActions.map((a) => (
              <Link key={a.key} href={a.href} className="group">
                <div
                  className={`flex items-start gap-3 rounded-xl border border-border/60 bg-gradient-to-br ${a.tone} p-3 ring-1 transition-all hover:shadow-md hover:-translate-y-0.5`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-background/70 shadow-sm flex-shrink-0">
                    {a.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium text-foreground truncate">{a.label}</div>
                      <ArrowRight className="w-4 h-4 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0 text-muted-foreground flex-shrink-0" />
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground leading-snug">
                      {a.desc}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        {/* Financial reports panel */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {lang === "en" ? "Reports" : "अहवाल"}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {lang === "en" ? "Audit-ready financials" : "लेखापरीक्षण-तयार"}
              </p>
            </div>
            <FileSpreadsheet className="w-4 h-4 text-primary" />
          </div>
          <div className="space-y-2">
            {reportLinks.map((r) => (
              <Link key={r.href} href={r.href} className="group block">
                <div className="flex items-center gap-3 rounded-lg border border-transparent p-2 transition-all hover:border-border hover:bg-muted/40">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-primary/20">
                    {r.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-foreground">{r.label}</div>
                    <p className="text-[11px] text-muted-foreground">{r.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                </div>
              </Link>
            ))}
          </div>
          {role !== "member" && (
            <>
              <div className="my-4 h-px bg-border" />
              <Button asChild variant="outline" size="sm" className="w-full gap-1.5">
                <Link href={`/${lang}/dashboard/accounts`}>
                  <BookOpen className="w-4 h-4" />
                  {lang === "en" ? "Chart of Accounts" : "खातेपुस्तक"}
                </Link>
              </Button>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
