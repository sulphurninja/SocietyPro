import { connectDB } from "@/lib/db";
import { Voucher } from "@/lib/models/voucher";
import { getSession } from "@/lib/auth";
import { nextVoucherNumber, ensureChartOfAccounts } from "@/lib/accounting/posting";
import mongoose from "mongoose";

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
  const filter: Record<string, unknown> = {};

  const societyId = resolveSocietyId(session, searchParams.get("societyId") || undefined);
  if (societyId) filter.societyId = societyId;
  else if (session.role !== "super_admin") return Response.json({ vouchers: [] });

  const type = searchParams.get("type");
  if (type) filter.voucherType = type;

  const from = searchParams.get("from");
  const to = searchParams.get("to");
  if (from || to) {
    const dateFilter: Record<string, Date> = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to) dateFilter.$lte = new Date(to);
    filter.date = dateFilter;
  }

  const vouchers = await Voucher.find(filter)
    .populate("memberId", "name flatNumber")
    .populate("societyId", "name")
    .sort({ date: -1, createdAt: -1 })
    .limit(500);
  return Response.json({ vouchers });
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

  await ensureChartOfAccounts(societyId);

  const date = data.date ? new Date(data.date) : new Date();
  const lines = (data.lines || []).map((l: { accountId: string; debit?: number; credit?: number; description?: string }) => ({
    accountId: new mongoose.Types.ObjectId(l.accountId),
    debit: Number(l.debit) || 0,
    credit: Number(l.credit) || 0,
    description: l.description,
  }));

  const totalAmount = lines.reduce((s: number, l: { debit: number }) => s + l.debit, 0);
  const voucherNumber = await nextVoucherNumber(societyId, data.voucherType, date);

  try {
    const voucher = await Voucher.create({
      societyId,
      voucherNumber,
      voucherType: data.voucherType,
      date,
      narration: data.narration,
      payeeName: data.payeeName,
      memberId: data.memberId || undefined,
      flatNumber: data.flatNumber,
      totalAmount,
      paymentMode: data.paymentMode || "cash",
      chequeNumber: data.chequeNumber,
      lines,
      sourceRef: { kind: "Manual" },
      createdBy: session.userId,
    });
    return Response.json({ voucher }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid voucher";
    return Response.json({ error: message }, { status: 400 });
  }
}
