import { connectDB } from "@/lib/db";
import { Voucher } from "@/lib/models/voucher";
import { Account } from "@/lib/models/account";
import { getSession } from "@/lib/auth";
import type { NextRequest } from "next/server";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/vouchers/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const { id } = await ctx.params;
  const voucher = await Voucher.findById(id)
    .populate("memberId", "name flatNumber")
    .populate("societyId");
  if (!voucher) return Response.json({ error: "Not found" }, { status: 404 });

  // Resolve account names for lines
  const accountIds = voucher.lines.map((l: { accountId: unknown }) => l.accountId);
  const accounts = await Account.find({ _id: { $in: accountIds } }).select(
    "code nameEn nameMr type group"
  );
  const byId = new Map(accounts.map((a) => [String(a._id), a]));
  const lines = voucher.lines.map((l: { accountId: unknown; debit: number; credit: number; description?: string }) => ({
    ...l,
    account: byId.get(String(l.accountId)) || null,
  }));

  return Response.json({ voucher: { ...voucher.toObject(), lines } });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/vouchers/[id]">) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  await connectDB();
  const { id } = await ctx.params;
  const voucher = await Voucher.findByIdAndDelete(id);
  if (!voucher) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ ok: true });
}
