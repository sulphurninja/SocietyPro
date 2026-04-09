"use client";

import {
  Building2,
  Users,
  CreditCard,
  Shield,
  Bell,
  BarChart3,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter, usePathname } from "next/navigation";

interface AuthBannerProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
}

const featureIcons = [
  { icon: Users, color: "bg-blue-500/20 text-blue-300" },
  { icon: CreditCard, color: "bg-emerald-500/20 text-emerald-300" },
  { icon: Bell, color: "bg-amber-500/20 text-amber-300" },
  { icon: Shield, color: "bg-violet-500/20 text-violet-300" },
  { icon: BarChart3, color: "bg-rose-500/20 text-rose-300" },
];

export function AuthBanner({ dict, lang }: AuthBannerProps) {
  const router = useRouter();
  const pathname = usePathname();

  function switchLang() {
    const newLang = lang === "en" ? "mr" : "en";
    const newPath = pathname.replace(`/${lang}`, `/${newLang}`);
    document.cookie = `preferred_locale=${newLang};path=/;max-age=31536000`;
    router.push(newPath);
  }

  const features = [
    {
      title: dict.landing.f1Title,
      desc: dict.landing.f1Desc,
    },
    {
      title: dict.landing.f2Title,
      desc: dict.landing.f2Desc,
    },
    {
      title: dict.landing.f3Title,
      desc: dict.landing.f3Desc,
    },
    {
      title: dict.landing.f4Title,
      desc: dict.landing.f4Desc,
    },
    {
      title: dict.landing.f6Title,
      desc: dict.landing.f6Desc,
    },
  ];

  return (
    <div className="hidden lg:flex lg:w-[480px] xl:w-[540px] flex-col bg-gradient-to-br from-[hsl(230,35%,14%)] via-[hsl(230,30%,18%)] to-[hsl(230,25%,22%)] text-white relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-500/8 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4" />
        <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
      </div>

      <div className="relative flex flex-col h-full p-8 xl:p-10">
        {/* Top: Logo + Language */}
        <div className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/10">
              <Building2 className="w-[18px] h-[18px] text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              {dict.common.appName}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={switchLang}
            className="gap-1.5 text-white/60 hover:text-white hover:bg-white/10"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === "en" ? "मराठी" : "English"}
          </Button>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="mb-8">
            <p className="text-sm font-medium text-primary/80 tracking-wide uppercase mb-3">
              {dict.common.tagline}
            </p>
            <h2 className="text-2xl xl:text-3xl font-bold leading-tight tracking-tight">
              {dict.landing.hero}
            </h2>
            <p className="mt-3 text-[15px] text-white/50 leading-relaxed max-w-sm">
              {dict.landing.heroSub}
            </p>
          </div>

          <div className="space-y-3">
            {features.map((feature, i) => (
              <div
                key={i}
                className="flex items-start gap-3.5 p-3 rounded-xl bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.07] transition-colors"
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${featureIcons[i].color}`}>
                  {(() => {
                    const Icon = featureIcons[i].icon;
                    return <Icon className="w-4 h-4" />;
                  })()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white/90">{feature.title}</p>
                  <p className="text-xs text-white/40 mt-0.5 leading-relaxed line-clamp-2">
                    {feature.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Stats */}
        <div className="mt-8 pt-6 border-t border-white/[0.08]">
          <div className="grid grid-cols-3 gap-4">
            {[
              { value: "500+", label: lang === "en" ? "Societies" : "सोसायट्या" },
              { value: "50K+", label: lang === "en" ? "Users" : "वापरकर्ते" },
              { value: "99.9%", label: lang === "en" ? "Uptime" : "अपटाइम" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-xl font-bold text-white">{stat.value}</p>
                <p className="text-xs text-white/40 mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
