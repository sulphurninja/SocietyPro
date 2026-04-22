import { notFound, redirect } from "next/navigation";
import { getDictionary, hasLocale } from "../../../../dictionaries";
import { getSession } from "@/lib/auth";
import { VoucherCreate } from "@/components/accounting/voucher-create";

export default async function NewVoucher({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  const { lang } = await params;
  const { type } = await searchParams;
  if (!hasLocale(lang)) notFound();
  const session = await getSession();
  if (!session) redirect(`/${lang}/login`);
  if (!["super_admin", "society_admin"].includes(session.role)) redirect(`/${lang}/dashboard`);
  const dict = await getDictionary(lang);

  return (
    <VoucherCreate
      dict={dict as unknown as Record<string, Record<string, string>>}
      lang={lang}
      role={session.role}
      initialType={(type as "Payment" | "Receipt" | "Journal") || "Payment"}
    />
  );
}
