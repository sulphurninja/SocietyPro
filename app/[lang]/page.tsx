import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "./dictionaries";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroVisual } from "@/components/landing/hero-visual";

export default async function LandingPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const session = await getSession();
  if (session?.userId) redirect(`/${lang}/dashboard`);

  const dict = await getDictionary(lang);
  const l = dict.landing as Record<string, string>;
  const p = dict.pricing as Record<string, string>;
  const en = lang === "en";

  return (
    <div className="min-h-screen bg-white antialiased">
      {/* Header */}
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex items-center justify-between h-[60px]">
            <Link href={`/${lang}`} className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-900 to-slate-700 flex items-center justify-center">
                <span className="text-white text-sm font-bold">S</span>
              </div>
              <span className="text-base font-semibold text-slate-900 tracking-tight">
                {dict.common.appName}
              </span>
            </Link>
            <nav className="hidden md:flex items-center gap-8 text-[13px] text-slate-500 font-medium">
              <a href="#features" className="hover:text-slate-900 transition-colors">{en ? "Features" : "वैशिष्ट्ये"}</a>
              <a href="#how-it-works" className="hover:text-slate-900 transition-colors">{l.howItWorks}</a>
              <a href="#pricing" className="hover:text-slate-900 transition-colors">{l.viewPricing}</a>
            </nav>
            <div className="flex items-center gap-2.5">
              <Link href={`/${lang === "en" ? "mr" : "en"}`}>
                <Button variant="ghost" size="sm" className="text-xs text-slate-500 h-8 px-3">
                  {lang === "en" ? "मराठी" : "EN"}
                </Button>
              </Link>
              <Link href={`/${lang}/login`}>
                <Button variant="ghost" size="sm" className="text-xs h-8 px-3 hidden sm:inline-flex">
                  {dict.auth.login}
                </Button>
              </Link>
              <Link href={`/${lang}/register`}>
                <Button size="sm" className="h-8 text-xs px-4 rounded-lg">
                  {l.getStarted}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden hero-mesh-bg">
          <div className="grid-bg absolute inset-0 opacity-50" />
          <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-16 pb-20 sm:pt-20 sm:pb-28 lg:pt-24 lg:pb-32">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              {/* Left: Copy */}
              <div>
                <div className="animate-fade-up">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white/80 backdrop-blur-sm text-[12px] font-medium text-slate-600 mb-6 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {l.trustedBy?.split(" ").slice(0, 6).join(" ") || dict.common.tagline}
                  </div>
                </div>

                <h1 className="animate-fade-up delay-100 text-[2.75rem] sm:text-5xl lg:text-[3.5rem] font-extrabold leading-[1.06] tracking-tight hero-gradient-text">
                  {l.hero}
                </h1>

                <p className="animate-fade-up delay-200 mt-6 text-[17px] sm:text-lg text-slate-500 leading-relaxed max-w-xl">
                  {l.heroSub}
                </p>

                <div className="animate-fade-up delay-300 mt-8 flex flex-col sm:flex-row gap-3">
                  <Link href={`/${lang}/register`}>
                    <Button size="lg" className="h-12 px-7 text-sm font-semibold rounded-xl gap-2.5 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all">
                      {l.getStarted}
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Link href={`/${lang}/pricing`}>
                    <Button variant="outline" size="lg" className="h-12 px-7 text-sm font-semibold rounded-xl border-slate-200 hover:bg-slate-50">
                      {l.viewPricing}
                    </Button>
                  </Link>
                </div>

                {/* Social proof */}
                <div className="animate-fade-up delay-400 mt-10 flex items-center gap-4">
                  <div className="flex -space-x-2.5">
                    {["bg-blue-200", "bg-emerald-200", "bg-amber-200", "bg-violet-200", "bg-rose-200"].map((bg, i) => (
                      <div key={i} className={`w-8 h-8 rounded-full ${bg} border-2 border-white ring-1 ring-slate-100`} />
                    ))}
                  </div>
                  <div>
                    <div className="flex items-center gap-0.5 mb-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <svg key={s} width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="text-amber-400">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400">
                      {en ? "Loved by 500+ society committees" : "500+ सोसायटी समित्यांनी पसंत केले"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Dashboard visual */}
              <div className="hidden lg:block">
                <HeroVisual />
              </div>
            </div>
          </div>
        </section>

        {/* Stats strip */}
        <section className="relative border-y border-slate-100 bg-slate-50/80">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-10">
              {[
                { value: "500+", label: en ? "Societies onboarded" : "सोसायट्या", accent: "text-blue-600" },
                { value: "50K+", label: en ? "Residents managed" : "रहिवासी व्यवस्थापित", accent: "text-emerald-600" },
                { value: "₹2Cr+", label: en ? "Collected monthly" : "मासिक संकलित", accent: "text-amber-600" },
                { value: "99.9%", label: en ? "Platform uptime" : "प्लॅटफॉर्म अपटाइम", accent: "text-violet-600" },
              ].map((s, i) => (
                <div key={s.label} className={`animate-fade-up flex items-center gap-4 ${i < 3 ? "lg:border-r lg:border-slate-200/60" : ""}`} style={{ animationDelay: `${i * 100}ms` }}>
                  <div>
                    <div className={`text-2xl sm:text-3xl font-bold tabular-nums ${s.accent}`}>{s.value}</div>
                    <div className="text-xs text-slate-400 mt-0.5 font-medium">{s.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-20 sm:py-28">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[11px] font-semibold text-blue-700 uppercase tracking-wider mb-4">
                {l.howItWorks}
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                {l.howItWorksDesc}
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-0">
              {[
                { num: "1", title: l.step1Title, desc: l.step1Desc, accent: "from-blue-500 to-blue-600" },
                { num: "2", title: l.step2Title, desc: l.step2Desc, accent: "from-violet-500 to-violet-600" },
                { num: "3", title: l.step3Title, desc: l.step3Desc, accent: "from-emerald-500 to-emerald-600" },
              ].map((step, i) => (
                <div key={step.num} className="relative px-8 py-10 group">
                  {/* Connector line */}
                  {i < 2 && (
                    <div className="hidden md:block absolute top-[4.5rem] right-0 w-[calc(50%)] h-px bg-gradient-to-r from-slate-200 to-slate-100" />
                  )}
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${step.accent} flex items-center justify-center text-white text-lg font-bold mb-5 shadow-lg shadow-slate-200/50`}>
                    {step.num}
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">{step.title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features — bento grid */}
        <section id="features" className="py-20 sm:py-28 bg-slate-950 text-white relative overflow-hidden">
          {/* Subtle gradient orbs */}
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl" />

          <div className="relative max-w-7xl mx-auto px-5 sm:px-8">
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-blue-300 uppercase tracking-wider mb-4">
                {en ? "Features" : "वैशिष्ट्ये"}
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                {l.featuresSectionTitle}
              </h2>
              <p className="mt-3 text-slate-400 max-w-xl mx-auto">
                {l.featuresSectionDesc}
              </p>
            </div>

            {/* Bento Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { title: l.f1Title, desc: l.f1Desc, span: "lg:col-span-2", accent: "from-blue-500/20 to-blue-500/5" },
                { title: l.f2Title, desc: l.f2Desc, span: "", accent: "from-emerald-500/20 to-emerald-500/5" },
                { title: l.f3Title, desc: l.f3Desc, span: "", accent: "from-amber-500/20 to-amber-500/5" },
                { title: l.f4Title, desc: l.f4Desc, span: "lg:col-span-2", accent: "from-violet-500/20 to-violet-500/5" },
                { title: l.f5Title, desc: l.f5Desc, span: "lg:col-span-2", accent: "from-rose-500/20 to-rose-500/5" },
                { title: l.f6Title, desc: l.f6Desc, span: "", accent: "from-cyan-500/20 to-cyan-500/5" },
              ].map((f) => (
                <div
                  key={f.title}
                  className={`group relative rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-sm p-7 hover:bg-white/[0.06] transition-all duration-300 ${f.span}`}
                >
                  <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${f.accent} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
                  <div className="relative">
                    <h3 className="text-[15px] font-semibold text-white mb-2 group-hover:text-blue-200 transition-colors">
                      {f.title}
                    </h3>
                    <p className="text-sm text-slate-400 leading-relaxed group-hover:text-slate-300 transition-colors">
                      {f.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Preview */}
        <section id="pricing" className="py-20 sm:py-28">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="text-center mb-14">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-[11px] font-semibold text-emerald-700 uppercase tracking-wider mb-4">
                {l.viewPricing}
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">{p.title}</h2>
              <p className="mt-3 text-slate-500 max-w-lg mx-auto">{p.subtitle}</p>
            </div>

            <div className="grid md:grid-cols-3 gap-5 max-w-4xl mx-auto">
              {/* Starter */}
              <div className="rounded-2xl border border-slate-200 bg-white p-7 hover:shadow-xl hover:shadow-slate-100 transition-all duration-300 group">
                <h3 className="text-sm font-semibold text-slate-900">{p.starterName}</h3>
                <p className="text-xs text-slate-400 mt-1 min-h-[36px]">{p.starterDesc}</p>
                <div className="mt-5 mb-6 pt-5 border-t border-slate-100">
                  <span className="text-4xl font-bold text-slate-900">₹0</span>
                  <span className="text-sm text-slate-400 ml-1">{p.starterPriceLabel}</span>
                </div>
                <Link href={`/${lang}/register`}>
                  <Button variant="outline" className="w-full h-10 text-sm rounded-xl font-medium">{p.getStarted}</Button>
                </Link>
                <ul className="mt-6 space-y-2.5">
                  {[p.starterF1, p.starterF2, p.starterF3, p.starterF4].map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-slate-600">
                      <Check className="w-3.5 h-3.5 mt-0.5 text-slate-300 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pro — highlighted */}
              <div className="rounded-2xl border-2 border-slate-900 bg-slate-900 p-7 text-white relative hover:shadow-2xl hover:shadow-slate-300/30 transition-all duration-300 group">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-white text-slate-900 text-[10px] font-bold rounded-full uppercase tracking-widest whitespace-nowrap">
                  {p.mostPopular}
                </div>
                <h3 className="text-sm font-semibold text-white">{p.proName}</h3>
                <p className="text-xs text-slate-400 mt-1 min-h-[36px]">{p.proDesc}</p>
                <div className="mt-5 mb-6 pt-5 border-t border-white/10">
                  <span className="text-4xl font-bold text-white">₹{p.proPrice}</span>
                  <span className="text-sm text-slate-400 ml-1">{p.perMonth}</span>
                </div>
                <Link href={`/${lang}/register`}>
                  <Button className="w-full h-10 text-sm rounded-xl font-medium bg-white text-slate-900 hover:bg-slate-100">{p.getStarted}</Button>
                </Link>
                <ul className="mt-6 space-y-2.5">
                  {[p.proF1, p.proF3, p.proF4, p.proF5, p.proF7].map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-slate-300">
                      <Check className="w-3.5 h-3.5 mt-0.5 text-blue-400 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Enterprise */}
              <div className="rounded-2xl border border-slate-200 bg-white p-7 hover:shadow-xl hover:shadow-slate-100 transition-all duration-300 group">
                <h3 className="text-sm font-semibold text-slate-900">{p.enterpriseName}</h3>
                <p className="text-xs text-slate-400 mt-1 min-h-[36px]">{p.enterpriseDesc}</p>
                <div className="mt-5 mb-6 pt-5 border-t border-slate-100">
                  <span className="text-4xl font-bold text-slate-900">₹{p.enterprisePrice}</span>
                  <span className="text-sm text-slate-400 ml-1">{p.perMonth}</span>
                </div>
                <Link href={`/${lang}/register`}>
                  <Button variant="outline" className="w-full h-10 text-sm rounded-xl font-medium">{p.contactSales}</Button>
                </Link>
                <ul className="mt-6 space-y-2.5">
                  {[p.enterpriseF1, p.enterpriseF3, p.enterpriseF5, p.enterpriseF7].map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-slate-600">
                      <Check className="w-3.5 h-3.5 mt-0.5 text-slate-300 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="text-center mt-10">
              <Link href={`/${lang}/pricing`} className="inline-flex items-center gap-1.5 text-sm text-primary font-semibold hover:gap-2.5 transition-all">
                {en ? "Compare all features & plans" : "सर्व वैशिष्ट्ये आणि योजनांची तुलना करा"}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 sm:py-28 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 relative overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-2xl mx-auto px-5 sm:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-tight">
              {l.ctaTitle}
            </h2>
            <p className="mt-4 text-slate-400 text-lg leading-relaxed">{l.ctaDesc}</p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href={`/${lang}/register`}>
                <Button size="lg" className="h-12 px-8 text-sm font-semibold rounded-xl bg-white text-slate-900 hover:bg-slate-100 gap-2 shadow-2xl shadow-white/10">
                  {l.ctaButton}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-slate-400">
              {[l.noCreditCard, l.freeForever, l.minuteSetup].map((item) => (
                <span key={item} className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-md bg-gradient-to-br from-slate-900 to-slate-700 flex items-center justify-center">
                <span className="text-white text-xs font-bold">S</span>
              </div>
              <span className="text-sm font-semibold text-slate-900">{dict.common.appName}</span>
            </div>
            <nav className="flex items-center gap-6 text-sm text-slate-400">
              <a href="#features" className="hover:text-slate-600 transition-colors">{en ? "Features" : "वैशिष्ट्ये"}</a>
              <Link href={`/${lang}/pricing`} className="hover:text-slate-600 transition-colors">{l.viewPricing}</Link>
              <Link href={`/${lang}/login`} className="hover:text-slate-600 transition-colors">{dict.auth.login}</Link>
              <Link href={`/${lang}/register`} className="hover:text-slate-600 transition-colors">{dict.auth.register}</Link>
            </nav>
            <p className="text-xs text-slate-400">&copy; {new Date().getFullYear()} SocietyPro</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
