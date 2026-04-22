import { notFound, redirect } from "next/navigation";
import { getDictionary, hasLocale } from "../../../../dictionaries";
import { getSession } from "@/lib/auth";
import { MemberMasterPage } from "@/components/members/member-master-page";

export default async function MemberMaster({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const session = await getSession();
  if (!session) redirect(`/${lang}/login`);
  if (!["super_admin", "society_admin"].includes(session.role)) redirect(`/${lang}/dashboard`);
  const dict = await getDictionary(lang);

  return (
    <MemberMasterPage
      dict={dict as unknown as Record<string, Record<string, string>>}
      lang={lang}
      id={id}
    />
  );
}
