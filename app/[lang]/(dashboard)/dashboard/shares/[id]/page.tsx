import { notFound, redirect } from "next/navigation";
import { hasLocale } from "../../../../dictionaries";
import { getSession } from "@/lib/auth";
import { CertificateDetail } from "@/components/accounting/certificate-detail";

export default async function CertView({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const session = await getSession();
  if (!session) redirect(`/${lang}/login`);
  if (!["super_admin", "society_admin"].includes(session.role)) redirect(`/${lang}/dashboard`);

  return <CertificateDetail initialLang={lang as "en" | "mr"} id={id} />;
}
