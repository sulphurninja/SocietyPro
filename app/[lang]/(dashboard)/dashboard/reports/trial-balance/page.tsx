import { notFound, redirect } from "next/navigation";
import { hasLocale } from "../../../../dictionaries";
import { getSession } from "@/lib/auth";
import { TrialBalancePage } from "@/components/accounting/trial-balance-page";

export default async function TB({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const session = await getSession();
  if (!session) redirect(`/${lang}/login`);
  if (!["super_admin", "society_admin"].includes(session.role)) redirect(`/${lang}/dashboard`);

  return <TrialBalancePage initialLang={lang as "en" | "mr"} role={session.role} />;
}
