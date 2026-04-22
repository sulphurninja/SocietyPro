import { connectDB } from "@/lib/db";
import { Account } from "@/lib/models/account";
import { getSession } from "@/lib/auth";
import type { NextRequest } from "next/server";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/accounts/[id]">) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  await connectDB();
  const { id } = await ctx.params;
  const data = await req.json();

  const existing = await Account.findById(id);
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

  // Do not allow changing type/group/code on system accounts
  if (existing.isSystem) {
    delete data.code;
    delete data.type;
    delete data.group;
  }

  const account = await Account.findByIdAndUpdate(id, data, { new: true });
  return Response.json({ account });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/accounts/[id]">) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  await connectDB();
  const { id } = await ctx.params;
  const existing = await Account.findById(id);
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });
  if (existing.isSystem) {
    return Response.json({ error: "Cannot delete system account" }, { status: 400 });
  }
  // Soft delete to preserve ledger history
  existing.isActive = false;
  await existing.save();
  return Response.json({ ok: true });
}
