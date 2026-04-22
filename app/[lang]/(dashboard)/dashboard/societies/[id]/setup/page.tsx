import { notFound, redirect } from "next/navigation";
import { getDictionary, hasLocale } from "../../../../../dictionaries";
import { getSession } from "@/lib/auth";
import { SocietySetupPage } from "@/components/societies/society-setup-page";

export default async function Setup({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const session = await getSession();
  if (!session) redirect(`/${lang}/login`);
  if (!["super_admin", "society_admin"].includes(session.role)) redirect(`/${lang}/dashboard`);
  if (session.role === "society_admin" && String(session.societyId) !== id) {
    redirect(`/${lang}/dashboard`);
  }
  const dict = await getDictionary(lang);

  return (
    <SocietySetupPage
      dict={dict as unknown as Record<string, Record<string, string>>}
      lang={lang}
      id={id}
    />
  );
}
