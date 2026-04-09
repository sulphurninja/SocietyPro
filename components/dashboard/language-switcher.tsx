"use client";

import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Globe } from "lucide-react";

export function LanguageSwitcher({ currentLang }: { currentLang: string }) {
  const router = useRouter();
  const pathname = usePathname();

  function switchLang() {
    const newLang = currentLang === "en" ? "mr" : "en";
    const newPath = pathname.replace(`/${currentLang}`, `/${newLang}`);
    document.cookie = `preferred_locale=${newLang};path=/;max-age=31536000`;
    router.push(newPath);
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={switchLang}
      className="gap-1.5 text-sm text-muted-foreground hover:text-foreground h-9 px-3"
    >
      <Globe className="w-4 h-4" />
      <span className="hidden sm:inline">{currentLang === "en" ? "मराठी" : "English"}</span>
      <span className="sm:hidden">{currentLang === "en" ? "मरा" : "EN"}</span>
    </Button>
  );
}
