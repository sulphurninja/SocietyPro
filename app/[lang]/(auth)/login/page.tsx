import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../dictionaries";
import { LoginForm } from "@/components/auth/login-form";
import { AuthBanner } from "@/components/auth/auth-banner";
import { Building2, Globe } from "lucide-react";
import Link from "next/link";

export default async function LoginPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const dict = await getDictionary(lang);

  return (
    <>
      <AuthBanner dict={dict as unknown as Record<string, Record<string, string>>} lang={lang} />

      <div className="flex-1 flex flex-col bg-white">
        {/* Mobile Language Switcher */}
        <div className="lg:hidden flex items-center justify-between p-4 border-b border-slate-100">
          <Link href={`/${lang}`} className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary/80 rounded-lg flex items-center justify-center">
              <Building2 className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-foreground">{dict.common.appName}</span>
          </Link>
          <Link
            href={`/${lang === "en" ? "mr" : "en"}/login`}
            className="flex items-center gap-1.5 text-sm text-muted-foreground"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === "en" ? "मराठी" : "English"}
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center p-6 sm:p-8">
          <div className="w-full max-w-[420px]">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                {dict.auth.loginTitle}
              </h1>
              <p className="text-muted-foreground mt-1.5 text-[15px]">
                {dict.auth.loginSubtitle}
              </p>
            </div>

            <LoginForm dict={dict as unknown as Record<string, Record<string, string>>} lang={lang} />

            <p className="text-center text-sm text-muted-foreground mt-8">
              {dict.auth.noAccount}{" "}
              <Link
                href={`/${lang}/register`}
                className="text-primary font-semibold hover:underline underline-offset-4"
              >
                {dict.auth.register}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
