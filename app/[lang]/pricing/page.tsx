import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../dictionaries";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function PricingPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const dict = await getDictionary(lang);
  const p = dict.pricing as Record<string, string>;
  const l = dict.landing as Record<string, string>;
  const en = lang === "en";

  const faqs = [
    { q: p.faq1Q, a: p.faq1A },
    { q: p.faq2Q, a: p.faq2A },
    { q: p.faq3Q, a: p.faq3A },
    { q: p.faq4Q, a: p.faq4A },
    { q: p.faq5Q, a: p.faq5A },
  ];

  const comparisonRows: [string, boolean | string, boolean | string, boolean | string][] = [
    [en ? "Flats" : "फ्लॅट्स", "50", "300", en ? "Unlimited" : "अमर्यादित"],
    [en ? "Admin accounts" : "प्रशासक खाती", "1", en ? "Unlimited" : "अमर्यादित", en ? "Unlimited" : "अमर्यादित"],
    [en ? "Maintenance billing" : "देखभाल बिलिंग", true, true, true],
    [en ? "Notice board" : "सूचना फलक", true, true, true],
    [en ? "Complaint tracking" : "तक्रार ट्रॅकिंग", true, true, true],
    [en ? "Staff management" : "कर्मचारी व्यवस्थापन", false, true, true],
    [en ? "Financial reports" : "आर्थिक अहवाल", false, true, true],
    [en ? "Payment reminders" : "पेमेंट रिमाइंडर्स", false, true, true],
    [en ? "Multi-society" : "मल्टी-सोसायटी", false, false, true],
    [en ? "Custom branding" : "कस्टम ब्रँडिंग", false, false, true],
    [en ? "API access" : "API प्रवेश", false, false, true],
    [en ? "Dedicated support" : "डेडिकेटेड सपोर्ट", false, false, true],
  ];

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
            <div className="flex items-center gap-2.5">
              <Link href={`/${lang === "en" ? "mr" : "en"}/pricing`}>
                <Button variant="ghost" size="sm" className="text-xs text-slate-500 h-8 px-3">
                  {lang === "en" ? "मराठी" : "EN"}
                </Button>
              </Link>
              <Link href={`/${lang}/login`}>
                <Button variant="ghost" size="sm" className="text-xs h-8 px-3">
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
          <div className="grid-bg absolute inset-0 opacity-40" />
          <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-8 pb-16 sm:pt-14 sm:pb-20">
            <Link href={`/${lang}`} className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-600 transition-colors mb-8">
              <ArrowLeft className="w-3.5 h-3.5" />
              {en ? "Back to home" : "मुख्यपृष्ठावर परत"}
            </Link>
            <div className="text-center max-w-2xl mx-auto">
              <div className="animate-fade-up inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-[11px] font-semibold text-emerald-700 uppercase tracking-wider mb-5">
                {en ? "Pricing" : "किंमत"}
              </div>
              <h1 className="animate-fade-up delay-100 text-3xl sm:text-[2.75rem] font-bold text-slate-900 tracking-tight leading-tight hero-gradient-text">
                {p.title}
              </h1>
              <p className="animate-fade-up delay-200 mt-4 text-lg text-slate-500 leading-relaxed">
                {p.subtitle}
              </p>
            </div>
          </div>
        </section>

        {/* Plans */}
        <section className="py-4 sm:py-8 -mt-6">
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <div className="grid md:grid-cols-3 gap-5">

              {/* Starter */}
              <div className="animate-fade-up delay-100 rounded-2xl border border-slate-200 bg-white p-7 flex flex-col hover:shadow-xl hover:shadow-slate-100/80 transition-all duration-300">
                <div className="mb-6">
                  <h3 className="text-base font-semibold text-slate-900">{p.starterName}</h3>
                  <p className="text-sm text-slate-400 mt-1.5 min-h-[40px]">{p.starterDesc}</p>
                </div>
                <div className="border-t border-slate-100 pt-6 mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-slate-900 tracking-tight">₹0</span>
                  </div>
                  <p className="text-sm text-slate-400 mt-1.5">{p.starterPriceLabel}</p>
                </div>
                <Link href={`/${lang}/register`} className="mb-6">
                  <Button variant="outline" className="w-full h-11 text-sm rounded-xl font-medium">
                    {p.getStarted}
                  </Button>
                </Link>
                <div className="border-t border-slate-100 pt-5 flex-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">
                    {en ? "Includes" : "समाविष्ट"}
                  </p>
                  <ul className="space-y-3">
                    {[p.starterF1, p.starterF2, p.starterF3, p.starterF4, p.starterF5, p.starterF6].map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm text-slate-600">
                        <Check className="w-4 h-4 mt-0.5 text-slate-300 flex-shrink-0" strokeWidth={2.5} />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Pro */}
              <div className="animate-fade-up delay-200 rounded-2xl border-2 border-slate-900 bg-slate-900 text-white p-7 flex flex-col relative hover:shadow-2xl hover:shadow-slate-400/20 transition-all duration-300">
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 bg-white text-slate-900 text-[10px] font-bold rounded-full uppercase tracking-widest whitespace-nowrap shadow-sm">
                  {p.mostPopular}
                </div>
                <div className="mb-6">
                  <h3 className="text-base font-semibold text-white">{p.proName}</h3>
                  <p className="text-sm text-slate-400 mt-1.5 min-h-[40px]">{p.proDesc}</p>
                </div>
                <div className="border-t border-white/10 pt-6 mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-white tracking-tight">₹{p.proPrice}</span>
                    <span className="text-sm text-slate-400">{p.perMonth}</span>
                  </div>
                  <p className="text-sm text-slate-400 mt-1.5 flex items-center gap-1.5">
                    {en ? `or ₹${p.proYearlyPrice}${p.perYear}` : `किंवा ₹${p.proYearlyPrice}${p.perYear}`}
                    <span className="inline-flex px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-bold rounded-md">
                      {p.yearlyDiscount}
                    </span>
                  </p>
                </div>
                <Link href={`/${lang}/register`} className="mb-6">
                  <Button className="w-full h-11 text-sm rounded-xl font-medium bg-white text-slate-900 hover:bg-slate-100">
                    {p.getStarted}
                  </Button>
                </Link>
                <div className="border-t border-white/10 pt-5 flex-1">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">
                    {en ? "Everything in Starter, plus" : "स्टार्टर मधील सर्व, आणखी"}
                  </p>
                  <ul className="space-y-3">
                    {[p.proF1, p.proF3, p.proF4, p.proF5, p.proF6, p.proF7].map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm text-slate-300">
                        <Check className="w-4 h-4 mt-0.5 text-blue-400 flex-shrink-0" strokeWidth={2.5} />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Enterprise */}
              <div className="animate-fade-up delay-300 rounded-2xl border border-slate-200 bg-white p-7 flex flex-col hover:shadow-xl hover:shadow-slate-100/80 transition-all duration-300">
                <div className="mb-6">
                  <h3 className="text-base font-semibold text-slate-900">{p.enterpriseName}</h3>
                  <p className="text-sm text-slate-400 mt-1.5 min-h-[40px]">{p.enterpriseDesc}</p>
                </div>
                <div className="border-t border-slate-100 pt-6 mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-slate-900 tracking-tight">₹{p.enterprisePrice}</span>
                    <span className="text-sm text-slate-400">{p.perMonth}</span>
                  </div>
                  <p className="text-sm text-slate-400 mt-1.5 flex items-center gap-1.5">
                    {en ? `or ₹${p.enterpriseYearlyPrice}${p.perYear}` : `किंवा ₹${p.enterpriseYearlyPrice}${p.perYear}`}
                    <span className="inline-flex px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-md">
                      {p.yearlyDiscount}
                    </span>
                  </p>
                </div>
                <Link href={`/${lang}/register`} className="mb-6">
                  <Button variant="outline" className="w-full h-11 text-sm rounded-xl font-medium">
                    {p.contactSales}
                  </Button>
                </Link>
                <div className="border-t border-slate-100 pt-5 flex-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">
                    {en ? "Everything in Pro, plus" : "प्रो मधील सर्व, आणखी"}
                  </p>
                  <ul className="space-y-3">
                    {[p.enterpriseF1, p.enterpriseF3, p.enterpriseF4, p.enterpriseF5, p.enterpriseF6, p.enterpriseF7].map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm text-slate-600">
                        <Check className="w-4 h-4 mt-0.5 text-slate-300 flex-shrink-0" strokeWidth={2.5} />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <p className="text-center text-xs text-slate-400 mt-8">
              {en
                ? "All prices are exclusive of GST (18%). Billed to the society account."
                : "सर्व किंमती GST (18%) वगळून आहेत. सोसायटी खात्याला बिल."}
            </p>
          </div>
        </section>

        {/* Feature Comparison */}
        <section className="py-20 sm:py-24">
          <div className="max-w-4xl mx-auto px-5 sm:px-8">
            <div className="text-center mb-12">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                {en ? "Compare plans in detail" : "योजनांची सविस्तर तुलना करा"}
              </h2>
            </div>
            <div className="rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="text-left py-4 px-6 font-medium text-slate-500 w-[40%]">{en ? "Feature" : "वैशिष्ट्य"}</th>
                      <th className="text-center py-4 px-4 font-semibold text-slate-900 w-[20%]">{p.starterName}</th>
                      <th className="text-center py-4 px-4 font-semibold text-slate-900 w-[20%] bg-blue-50/50">
                        <span className="inline-flex items-center gap-1.5">
                          {p.proName}
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        </span>
                      </th>
                      <th className="text-center py-4 px-4 font-semibold text-slate-900 w-[20%]">{p.enterpriseName}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {comparisonRows.map(([feature, starter, pro, enterprise]) => (
                      <tr key={feature} className="group hover:bg-slate-50/50 transition-colors">
                        <td className="py-3.5 px-6 text-slate-600">{feature}</td>
                        <ComparisonCell value={starter} />
                        <ComparisonCell value={pro} highlight />
                        <ComparisonCell value={enterprise} />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-20 sm:py-24 bg-slate-50/80 border-t border-slate-100">
          <div className="max-w-3xl mx-auto px-5 sm:px-8">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-50 text-[11px] font-semibold text-violet-700 uppercase tracking-wider mb-4">
                FAQ
              </div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{p.faqTitle}</h2>
            </div>
            <div className="space-y-4">
              {faqs.map((faq) => (
                <div key={faq.q} className="bg-white rounded-xl border border-slate-200/80 p-6 hover:shadow-md hover:shadow-slate-100 transition-all duration-300">
                  <h3 className="text-[15px] font-semibold text-slate-900">{faq.q}</h3>
                  <p className="mt-2.5 text-sm text-slate-500 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-20 sm:py-24 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 relative overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-2xl mx-auto px-5 sm:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-tight">{l.ctaTitle}</h2>
            <p className="mt-4 text-lg text-slate-400 leading-relaxed">{l.ctaDesc}</p>
            <div className="mt-10">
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
              <Link href={`/${lang}`} className="hover:text-slate-600 transition-colors">{en ? "Home" : "मुख्यपृष्ठ"}</Link>
              <Link href={`/${lang}/pricing`} className="text-primary font-medium">{l.viewPricing}</Link>
              <Link href={`/${lang}/login`} className="hover:text-slate-600 transition-colors">{dict.auth.login}</Link>
            </nav>
            <p className="text-xs text-slate-400">&copy; {new Date().getFullYear()} SocietyPro</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ComparisonCell({
  value,
  highlight,
}: {
  value: boolean | string;
  highlight?: boolean;
}) {
  return (
    <td className={`py-3.5 px-4 text-center ${highlight ? "bg-blue-50/30" : ""}`}>
      {typeof value === "boolean" ? (
        value ? (
          <Check className="w-4 h-4 mx-auto text-slate-900" strokeWidth={2.5} />
        ) : (
          <span className="text-slate-200">—</span>
        )
      ) : (
        <span className="font-semibold text-slate-700 text-xs">{value}</span>
      )}
    </td>
  );
}
