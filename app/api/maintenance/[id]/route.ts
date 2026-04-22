import { connectDB } from "@/lib/db";
import { MaintenanceBill } from "@/lib/models/maintenance-bill";
import { Voucher } from "@/lib/models/voucher";
import { getSession } from "@/lib/auth";
import { postMaintenanceReceipt } from "@/lib/accounting/posting";
import mongoose from "mongoose";
import type { NextRequest } from "next/server";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/maintenance/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const { id } = await ctx.params;
  const data = await req.json();

  const previous = await MaintenanceBill.findById(id);
  if (!previous) return Response.json({ error: "Not found" }, { status: 404 });

  const updateData: Record<string, unknown> = { ...data };
  const wasPaid = previous.status === "paid";
  if (data.status === "paid") {
    updateData.paidAt = new Date();
  }

  const bill = await MaintenanceBill.findByIdAndUpdate(id, updateData, { new: true });
  if (!bill) return Response.json({ error: "Not found" }, { status: 404 });

  // Auto-post to ledger once — only when status transitions to paid and no voucher exists yet.
  if (!wasPaid && bill.status === "paid") {
    const existing = await Voucher.findOne({
      "sourceRef.kind": "MaintenanceBill",
      "sourceRef.id": bill._id,
    });
    if (!existing) {
      try {
        await postMaintenanceReceipt({
          societyId: bill.societyId,
          memberId: bill.memberId,
          flatNumber: bill.flatNumber,
          amount: bill.amount,
          date: bill.paidAt || new Date(),
          paymentMode: data.paymentMode || "cash",
          billId: bill._id,
          createdBy: new mongoose.Types.ObjectId(session.userId),
          narration: `Maintenance collection - ${bill.flatNumber} (${bill.month}/${bill.year})`,
        });
      } catch (err) {
        console.error("[maintenance] ledger post failed", err);
      }
    }
  }

  return Response.json({ bill });
}
