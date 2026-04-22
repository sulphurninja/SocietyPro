import { notFound, redirect } from "next/navigation";
import { hasLocale } from "../../../../dictionaries";
import { getSession } from "@/lib/auth";
import { VoucherDetail } from "@/components/accounting/voucher-detail";

export default async function VoucherView({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const session = await getSession();
  if (!session) redirect(`/${lang}/login`);
  if (!["super_admin", "society_admin"].includes(session.role)) redirect(`/${lang}/dashboard`);

  return <VoucherDetail initialLang={lang as "en" | "mr"} id={id} />;
}
