import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../../dictionaries";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { MaintenancePage } from "@/components/maintenance/maintenance-page";

export default async function Maintenance({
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
    <MaintenancePage
      dict={dict as unknown as Record<string, Record<string, string>>}
      lang={lang}
      role={session.role}
    />
  );
}
