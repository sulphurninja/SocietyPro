import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../../dictionaries";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { SocietiesPage } from "@/components/societies/societies-page";

export default async function Societies({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const session = await getSession();
  if (!session) redirect(`/${lang}/login`);
  if (session.role !== "super_admin") redirect(`/${lang}/dashboard`);

  const dict = await getDictionary(lang);

  return (
    <SocietiesPage
      dict={dict as unknown as Record<string, Record<string, string>>}
      lang={lang}
    />
  );
}
