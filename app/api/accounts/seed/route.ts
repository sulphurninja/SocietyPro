import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ensureChartOfAccounts } from "@/lib/accounting/posting";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const data = await request.json().catch(() => ({}));
  const societyId =
    session.role === "super_admin" ? data.societyId || session.societyId : session.societyId;

  if (!societyId) return Response.json({ error: "societyId required" }, { status: 400 });

  const accounts = await ensureChartOfAccounts(societyId);
  return Response.json({ accounts, count: accounts.length });
}
