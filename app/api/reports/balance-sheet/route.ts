import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { computeBalanceSheet } from "@/lib/accounting/reports";
import { Society } from "@/lib/models/society";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(request.url);
  const requested = searchParams.get("societyId") || undefined;
  const societyId = session.role === "super_admin" ? requested || session.societyId : session.societyId;
  if (!societyId) return Response.json({ error: "societyId required" }, { status: 400 });

  const asOf = searchParams.get("asOf") ? new Date(searchParams.get("asOf") as string) : new Date();

  const [report, society] = await Promise.all([
    computeBalanceSheet({ societyId, asOf }),
    Society.findById(societyId),
  ]);

  return Response.json({ ...report, society, asOf });
}
