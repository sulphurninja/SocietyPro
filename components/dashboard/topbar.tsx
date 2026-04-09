"use client";

import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "./language-switcher";
import { CommandPalette } from "./command-palette";
import { Menu } from "lucide-react";

interface TopbarProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
  userName: string;
  onMenuClick: () => void;
}

function getBreadcrumb(pathname: string, lang: string, dict: Record<string, Record<string, string>>) {
  const segments = pathname
    .replace(`/${lang}/dashboard`, "")
    .split("/")
    .filter(Boolean);

  if (segments.length === 0) return dict.nav.dashboard;

  const labelMap: Record<string, string> = {
    societies: dict.nav.societies,
    members: dict.nav.members,
    staff: dict.nav.staff,
    notices: dict.nav.notices,
    maintenance: dict.nav.maintenance,
    complaints: dict.nav.complaints,
    payments: dict.nav.payments,
    settings: dict.nav.settings,
    profile: dict.common.profile,
  };

  return labelMap[segments[0]] || segments[0];
}

export function Topbar({ dict, lang, role, onMenuClick }: TopbarProps) {
  const pathname = usePathname();
  const currentPage = getBreadcrumb(pathname, lang, dict);
  const isOverview = pathname === `/${lang}/dashboard`;

  return (
    <header className="h-16 border-b border-border bg-white/80 backdrop-blur-xl flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-9 w-9 text-muted-foreground"
          onClick={onMenuClick}
        >
          <Menu className="w-5 h-5" />
        </Button>

        <div className="hidden sm:flex items-center gap-1.5 text-sm">
          <span className="text-muted-foreground/60">{dict.nav.dashboard}</span>
          {!isOverview && (
            <>
              <span className="text-muted-foreground/40">/</span>
              <span className="font-medium text-foreground">{currentPage}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <CommandPalette dict={dict} lang={lang} role={role} />
        <LanguageSwitcher currentLang={lang} />
      </div>
    </header>
  );
}
