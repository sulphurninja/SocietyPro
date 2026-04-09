import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../../dictionaries";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { MembersPage } from "@/components/members/members-page";

export default async function Members({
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

  return <MembersPage dict={dict as unknown as Record<string, Record<string, string>>} lang={lang} role={session.role} />;
}
