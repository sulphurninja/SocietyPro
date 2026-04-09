import { notFound, redirect } from "next/navigation";
import { getDictionary, hasLocale } from "../dictionaries";
import { getSession } from "@/lib/auth";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const session = await getSession();
  if (!session?.userId) redirect(`/${lang}/login`);

  const dict = await getDictionary(lang);

  return (
    <DashboardShell
      dict={dict as unknown as Record<string, Record<string, string>>}
      lang={lang}
      role={session.role}
      userName={session.name}
      userEmail={session.email}
    >
      {children}
    </DashboardShell>
  );
}
