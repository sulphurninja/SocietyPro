import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../../dictionaries";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PaymentsPage } from "@/components/payments/payments-page";

export default async function Payments({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const session = await getSession();
  if (!session) redirect(`/${lang}/login`);

  const dict = await getDictionary(lang);

  return (
    <PaymentsPage
      dict={dict as unknown as Record<string, Record<string, string>>}
      lang={lang}
      role={session.role}
    />
  );
}
