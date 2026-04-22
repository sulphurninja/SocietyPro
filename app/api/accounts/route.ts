import { connectDB } from "@/lib/db";
import { Account } from "@/lib/models/account";
import { getSession } from "@/lib/auth";

function resolveSocietyId(
  session: { role: string; societyId?: string },
  requested?: string
) {
  if (session.role === "super_admin") return requested || session.societyId;
  return session.societyId;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(request.url);
  const societyId = resolveSocietyId(session, searchParams.get("societyId") || undefined);

  if (!societyId) return Response.json({ accounts: [] });

  const accounts = await Account.find({ societyId, isActive: true }).sort({ code: 1 });
  return Response.json({ accounts });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const data = await request.json();
  const societyId = resolveSocietyId(session, data.societyId);
  if (!societyId) return Response.json({ error: "societyId required" }, { status: 400 });

  const account = await Account.create({
    ...data,
    societyId,
    isSystem: false,
  });
  return Response.json({ account }, { status: 201 });
}
