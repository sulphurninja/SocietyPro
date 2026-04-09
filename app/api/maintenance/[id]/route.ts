import { connectDB } from "@/lib/db";
import { MaintenanceBill } from "@/lib/models/maintenance-bill";
import { getSession } from "@/lib/auth";
import type { NextRequest } from "next/server";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/maintenance/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const { id } = await ctx.params;
  const data = await req.json();

  const updateData: Record<string, unknown> = { ...data };
  if (data.status === "paid") {
    updateData.paidAt = new Date();
  }

  const bill = await MaintenanceBill.findByIdAndUpdate(id, updateData, { new: true });
  if (!bill) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({ bill });
}
