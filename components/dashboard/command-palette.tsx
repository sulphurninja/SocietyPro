"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  LayoutDashboard,
  Building2,
  Users,
  UserCog,
  Megaphone,
  Wrench,
  AlertTriangle,
  CreditCard,
  User,
  LogOut,
  Globe,
  Search,
  BookOpen,
  Receipt,
  Award,
  TrendingUp,
  Scale,
  FileSpreadsheet,
} from "lucide-react";

interface CommandPaletteProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
}

export function CommandPalette({ dict, lang, role }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const navigate = useCallback(
    (path: string) => {
      setOpen(false);
      router.push(path);
    },
    [router]
  );

  const handleLogout = useCallback(async () => {
    setOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push(`/${lang}/login`);
    router.refresh();
  }, [router, lang]);

  const switchLang = useCallback(() => {
    const newLang = lang === "en" ? "mr" : "en";
    document.cookie = `preferred_locale=${newLang};path=/;max-age=31536000`;
    setOpen(false);
    router.push(`/${newLang}/dashboard`);
  }, [router, lang]);

  const pages = [
    { key: "dashboard", icon: LayoutDashboard, label: dict.nav.dashboard, href: `/${lang}/dashboard`, roles: ["super_admin", "society_admin", "member"] },
    { key: "societies", icon: Building2, label: dict.nav.societies, href: `/${lang}/dashboard/societies`, roles: ["super_admin"] },
    { key: "members", icon: Users, label: dict.nav.members, href: `/${lang}/dashboard/members`, roles: ["super_admin", "society_admin"] },
    { key: "staff", icon: UserCog, label: dict.nav.staff, href: `/${lang}/dashboard/staff`, roles: ["super_admin", "society_admin"] },
    { key: "notices", icon: Megaphone, label: dict.nav.notices, href: `/${lang}/dashboard/notices`, roles: ["super_admin", "society_admin", "member"] },
    { key: "maintenance", icon: Wrench, label: dict.nav.maintenance, href: `/${lang}/dashboard/maintenance`, roles: ["super_admin", "society_admin", "member"] },
    { key: "complaints", icon: AlertTriangle, label: dict.nav.complaints, href: `/${lang}/dashboard/complaints`, roles: ["super_admin", "society_admin", "member"] },
    { key: "payments", icon: CreditCard, label: dict.nav.payments, href: `/${lang}/dashboard/payments`, roles: ["super_admin", "society_admin", "member"] },
    { key: "accounts", icon: BookOpen, label: dict.nav.accounts, href: `/${lang}/dashboard/accounts`, roles: ["super_admin", "society_admin"] },
    { key: "vouchers", icon: Receipt, label: dict.nav.vouchers, href: `/${lang}/dashboard/vouchers`, roles: ["super_admin", "society_admin"] },
    { key: "new-voucher", icon: Receipt, label: (lang === "en" ? "New voucher" : "नवी पावती"), href: `/${lang}/dashboard/vouchers/new`, roles: ["super_admin", "society_admin"] },
    { key: "shares", icon: Award, label: dict.nav.shares, href: `/${lang}/dashboard/shares`, roles: ["super_admin", "society_admin"] },
    { key: "trial-balance", icon: FileSpreadsheet, label: dict.nav.trialBalance, href: `/${lang}/dashboard/reports/trial-balance`, roles: ["super_admin", "society_admin"] },
    { key: "profit-loss", icon: TrendingUp, label: dict.nav.profitLoss, href: `/${lang}/dashboard/reports/profit-loss`, roles: ["super_admin", "society_admin"] },
    { key: "balance-sheet", icon: Scale, label: dict.nav.balanceSheet, href: `/${lang}/dashboard/reports/balance-sheet`, roles: ["super_admin", "society_admin"] },
    { key: "profile", icon: User, label: dict.common.profile, href: `/${lang}/dashboard/profile`, roles: ["super_admin", "society_admin", "member"] },
  ].filter((p) => p.roles.includes(role));

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="hidden md:flex items-center gap-2 h-9 w-64 px-3 rounded-lg border border-border bg-muted/50 text-sm text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
      >
        <Search className="w-4 h-4 flex-shrink-0" />
        <span className="flex-1 text-left">{dict.common.search}</span>
        <kbd className="pointer-events-none hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={dict.common.search} />
        <CommandList>
          <CommandEmpty>{dict.common.noResults}</CommandEmpty>

          <CommandGroup heading={lang === "en" ? "Pages" : "पृष्ठे"}>
            {pages.map((page) => (
              <CommandItem
                key={page.key}
                value={`${page.key} ${page.label}`}
                onSelect={() => navigate(page.href)}
                className="gap-3 cursor-pointer"
              >
                <page.icon className="w-4 h-4 text-muted-foreground" />
                <span>{page.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading={lang === "en" ? "Actions" : "क्रिया"}>
            <CommandItem
              value="switch language भाषा बदला"
              onSelect={switchLang}
              className="gap-3 cursor-pointer"
            >
              <Globe className="w-4 h-4 text-muted-foreground" />
              <span>
                {lang === "en" ? "Switch to मराठी" : "Switch to English"}
              </span>
            </CommandItem>
            <CommandItem
              value="logout sign out बाहेर पडा"
              onSelect={() => void handleLogout()}
              className="gap-3 cursor-pointer text-destructive"
            >
              <LogOut className="w-4 h-4" />
              <span>{dict.common.logout}</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
