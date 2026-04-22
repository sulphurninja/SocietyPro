"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Building2,
  Users,
  UserCog,
  Megaphone,
  Wrench,
  AlertTriangle,
  CreditCard,
  X,
  LogOut,
  ChevronRight,
  BookOpen,
  Receipt,
  Award,
  TrendingUp,
  Scale,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

interface SidebarProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
  userName: string;
  userEmail: string;
  open: boolean;
  onClose: () => void;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

interface NavItem {
  key: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  roles: string[];
  badge?: number;
}

export function Sidebar({ dict, lang, role, userName, userEmail, open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const roleLabels: Record<string, string> = {
    super_admin: lang === "en" ? "Super Admin" : "सुपर प्रशासक",
    society_admin: lang === "en" ? "Society Admin" : "सोसायटी प्रशासक",
    member: lang === "en" ? "Resident" : "रहिवासी",
  };

  const sections: NavSection[] = [
    {
      title: lang === "en" ? "OVERVIEW" : "विहंगावलोकन",
      items: [
        {
          key: "dashboard",
          href: `/${lang}/dashboard`,
          icon: LayoutDashboard,
          label: dict.nav.dashboard,
          roles: ["super_admin", "society_admin", "member"],
        },
      ],
    },
    {
      title: lang === "en" ? "MANAGEMENT" : "व्यवस्थापन",
      items: [
        {
          key: "societies",
          href: `/${lang}/dashboard/societies`,
          icon: Building2,
          label: dict.nav.societies,
          roles: ["super_admin"],
        },
        {
          key: "members",
          href: `/${lang}/dashboard/members`,
          icon: Users,
          label: dict.nav.members,
          roles: ["super_admin", "society_admin"],
        },
        {
          key: "staff",
          href: `/${lang}/dashboard/staff`,
          icon: UserCog,
          label: dict.nav.staff,
          roles: ["super_admin", "society_admin"],
        },
      ],
    },
    {
      title: lang === "en" ? "OPERATIONS" : "कार्यसंचालन",
      items: [
        {
          key: "notices",
          href: `/${lang}/dashboard/notices`,
          icon: Megaphone,
          label: dict.nav.notices,
          roles: ["super_admin", "society_admin", "member"],
        },
        {
          key: "maintenance",
          href: `/${lang}/dashboard/maintenance`,
          icon: Wrench,
          label: dict.nav.maintenance,
          roles: ["super_admin", "society_admin", "member"],
        },
        {
          key: "complaints",
          href: `/${lang}/dashboard/complaints`,
          icon: AlertTriangle,
          label: dict.nav.complaints,
          roles: ["super_admin", "society_admin", "member"],
        },
        {
          key: "payments",
          href: `/${lang}/dashboard/payments`,
          icon: CreditCard,
          label: dict.nav.payments,
          roles: ["super_admin", "society_admin", "member"],
        },
      ],
    },
    {
      title: lang === "en" ? "ACCOUNTING" : "लेखा",
      items: [
        {
          key: "accounts",
          href: `/${lang}/dashboard/accounts`,
          icon: BookOpen,
          label: dict.nav.accounts,
          roles: ["super_admin", "society_admin"],
        },
        {
          key: "vouchers",
          href: `/${lang}/dashboard/vouchers`,
          icon: Receipt,
          label: dict.nav.vouchers,
          roles: ["super_admin", "society_admin"],
        },
        {
          key: "shares",
          href: `/${lang}/dashboard/shares`,
          icon: Award,
          label: dict.nav.shares,
          roles: ["super_admin", "society_admin"],
        },
      ],
    },
    {
      title: lang === "en" ? "REPORTS" : "अहवाल",
      items: [
        {
          key: "trial-balance",
          href: `/${lang}/dashboard/reports/trial-balance`,
          icon: FileSpreadsheet,
          label: dict.nav.trialBalance,
          roles: ["super_admin", "society_admin"],
        },
        {
          key: "profit-loss",
          href: `/${lang}/dashboard/reports/profit-loss`,
          icon: TrendingUp,
          label: dict.nav.profitLoss,
          roles: ["super_admin", "society_admin"],
        },
        {
          key: "balance-sheet",
          href: `/${lang}/dashboard/reports/balance-sheet`,
          icon: Scale,
          label: dict.nav.balanceSheet,
          roles: ["super_admin", "society_admin"],
        },
      ],
    },
  ];

  const filteredSections = sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => item.roles.includes(role)),
    }))
    .filter((section) => section.items.length > 0);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push(`/${lang}/login`);
    router.refresh();
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-full w-[272px] bg-sidebar text-sidebar-foreground flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-auto",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between h-16 px-5">
          <Link href={`/${lang}/dashboard`} className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-sidebar-primary to-sidebar-primary/70 rounded-lg flex items-center justify-center shadow-sm">
              <Building2 className="w-4 h-4 text-white" />
            </div>
            <span className="text-[15px] font-bold tracking-tight text-white">
              {dict.common.appName}
            </span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-8 w-8 text-sidebar-foreground/60 hover:text-white hover:bg-sidebar-accent"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <Separator className="bg-sidebar-border" />

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {filteredSections.map((section) => (
            <div key={section.title}>
              <p className="px-3 mb-2 text-[10px] font-semibold tracking-widest text-sidebar-foreground/30 uppercase">
                {section.title}
              </p>
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive =
                    item.key === "dashboard"
                      ? pathname === item.href
                      : pathname.startsWith(item.href);

                  return (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 group",
                          isActive
                            ? "bg-sidebar-primary/15 text-sidebar-primary shadow-sm"
                            : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                        )}
                      >
                        <item.icon
                          className={cn(
                            "w-[18px] h-[18px] flex-shrink-0 transition-colors",
                            isActive ? "text-sidebar-primary" : "text-sidebar-foreground/40 group-hover:text-sidebar-foreground/70"
                          )}
                        />
                        <span className="flex-1">{item.label}</span>
                        {isActive && (
                          <ChevronRight className="w-3.5 h-3.5 text-sidebar-primary/60" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* User Profile Footer */}
        <div className="p-3">
          <Separator className="bg-sidebar-border mb-3" />
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors">
            <Avatar className="h-9 w-9 border-2 border-sidebar-accent">
              <AvatarFallback className="bg-gradient-to-br from-sidebar-primary to-sidebar-primary/70 text-white text-xs font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">{userName}</p>
              <p className="text-[11px] text-sidebar-foreground/40 truncate">
                {roleLabels[role] || role}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-sidebar-foreground/40 hover:text-red-400 hover:bg-red-500/10 flex-shrink-0"
              onClick={handleLogout}
              title={dict.common.logout}
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
