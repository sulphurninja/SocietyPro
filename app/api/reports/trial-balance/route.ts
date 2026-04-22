import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { computeTrialBalance } from "@/lib/accounting/reports";
import { Society } from "@/lib/models/society";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(request.url);
  const requested = searchParams.get("societyId") || undefined;
  const societyId = session.role === "super_admin" ? requested || session.societyId : session.societyId;
  if (!societyId) return Response.json({ error: "societyId required" }, { status: 400 });

  const now = new Date();
  const from = searchParams.get("from")
    ? new Date(searchParams.get("from") as string)
    : new Date(now.getFullYear(), 3, 1); // FY start Apr 1
  const to = searchParams.get("to") ? new Date(searchParams.get("to") as string) : now;

  const [balances, society] = await Promise.all([
    computeTrialBalance({ societyId, from, to }),
    Society.findById(societyId),
  ]);

  return Response.json({ balances, society, from, to });
}
