import { connectDB } from "@/lib/db";
import { Complaint } from "@/lib/models/complaint";
import { getSession } from "@/lib/auth";
import type { NextRequest } from "next/server";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/complaints/[id]">) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  await connectDB();
  const { id } = await ctx.params;
  const data = await req.json();

  const updateData: Record<string, unknown> = { ...data };
  if (data.status === "resolved") {
    updateData.resolvedBy = session.userId;
    updateData.resolvedAt = new Date();
  }

  const complaint = await Complaint.findByIdAndUpdate(id, updateData, { new: true });
  if (!complaint) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({ complaint });
}
