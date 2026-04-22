import { notFound, redirect } from "next/navigation";
import { getDictionary, hasLocale } from "../../../dictionaries";
import { getSession } from "@/lib/auth";
import { AccountsPage } from "@/components/accounting/accounts-page";

export default async function Accounts({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const session = await getSession();
  if (!session) redirect(`/${lang}/login`);
  if (!["super_admin", "society_admin"].includes(session.role)) redirect(`/${lang}/dashboard`);

  const dict = await getDictionary(lang);

  return (
    <AccountsPage
      dict={dict as unknown as Record<string, Record<string, string>>}
      lang={lang}
      role={session.role}
    />
  );
}
