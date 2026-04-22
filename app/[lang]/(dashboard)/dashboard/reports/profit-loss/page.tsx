import { notFound, redirect } from "next/navigation";
import { hasLocale } from "../../../../dictionaries";
import { getSession } from "@/lib/auth";
import { ProfitLossPage } from "@/components/accounting/profit-loss-page";

export default async function PL({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const session = await getSession();
  if (!session) redirect(`/${lang}/login`);
  if (!["super_admin", "society_admin"].includes(session.role)) redirect(`/${lang}/dashboard`);

  return <ProfitLossPage initialLang={lang as "en" | "mr"} role={session.role} />;
}
