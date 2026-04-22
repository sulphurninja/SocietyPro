import { connectDB } from "@/lib/db";
import { Society } from "@/lib/models/society";
import { getSession } from "@/lib/auth";
import type { NextRequest } from "next/server";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/societies/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const { id } = await ctx.params;

  if (session.role === "society_admin" && String(session.societyId) !== id) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const society = await Society.findById(id).populate("adminId", "name email");
  if (!society) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ society });
}

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/societies/[id]">) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const { id } = await ctx.params;

  if (session.role === "society_admin" && String(session.societyId) !== id) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = await req.json();
  // Whitelist of updatable fields
  const allowed = [
    "name",
    "nameMarathi",
    "address",
    "city",
    "state",
    "pincode",
    "totalFlats",
    "registrationNumber",
    "registrationDate",
    "taluka",
    "district",
    "chairmanName",
    "secretaryName",
    "treasurerName",
    "contactEmail",
    "contactPhone",
    "bankName",
    "bankAccount",
    "bankIfsc",
    "bankBranch",
    "shareFaceValue",
  ];
  const update: Record<string, unknown> = {};
  for (const k of allowed) {
    if (data[k] !== undefined) update[k] = data[k];
  }

  const society = await Society.findByIdAndUpdate(id, update, { new: true });
  if (!society) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ society });
}
