import { connectDB } from "@/lib/db";
import { Staff } from "@/lib/models/staff";
import { getSession } from "@/lib/auth";
import type { NextRequest } from "next/server";

function canMutateStaff(
  session: NonNullable<Awaited<ReturnType<typeof getSession>>>,
  societyId: unknown
) {
  if (session.role === "super_admin") return true;
  if (session.role === "society_admin" && session.societyId) {
    return String(societyId) === String(session.societyId);
  }
  return false;
}

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/staff/[id]">) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  await connectDB();
  const { id } = await ctx.params;
  const data = await req.json();

  const existing = await Staff.findById(id);
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  if (!canMutateStaff(session, existing.societyId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const update: Record<string, unknown> = {};
  const allowed = ["name", "phone", "role", "salary", "joiningDate", "isActive"] as const;
  for (const key of allowed) {
    if (key in data && data[key] !== undefined) {
      update[key] = data[key];
    }
  }
  if (session.role === "super_admin" && data.societyId) {
    update.societyId = data.societyId;
  }

  const staff = await Staff.findByIdAndUpdate(id, update, { new: true })
    .populate("societyId", "name")
    .lean();

  if (!staff) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({ staff });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/staff/[id]">) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  await connectDB();
  const { id } = await ctx.params;

  const existing = await Staff.findById(id);
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  if (!canMutateStaff(session, existing.societyId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  await Staff.findByIdAndDelete(id);
  return Response.json({ ok: true });
}
