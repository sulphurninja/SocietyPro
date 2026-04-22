import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/user";
import { getSession } from "@/lib/auth";
import type { NextRequest } from "next/server";

const EDITABLE_FIELDS = [
  "name",
  "phone",
  "flatNumber",
  "aadhaar",
  "panCard",
  "dateOfBirth",
  "gender",
  "caste",
  "membershipDate",
  "plotNumber",
  "shareAmount",
  "fullAddress",
  "nominee",
  "resignation",
  "isActive",
];

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/members/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const { id } = await ctx.params;
  const member = await User.findById(id).select("-password").populate("societyId", "name");
  if (!member) return Response.json({ error: "Not found" }, { status: 404 });

  if (
    session.role === "society_admin" &&
    String(member.societyId?._id || member.societyId) !== String(session.societyId)
  ) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  if (session.role === "member" && String(member._id) !== String(session.userId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  return Response.json({ member });
}

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/members/[id]">) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const { id } = await ctx.params;
  const member = await User.findById(id);
  if (!member) return Response.json({ error: "Not found" }, { status: 404 });

  if (
    session.role === "society_admin" &&
    String(member.societyId) !== String(session.societyId)
  ) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = await req.json();
  for (const k of EDITABLE_FIELDS) {
    if (data[k] !== undefined) {
      (member as unknown as Record<string, unknown>)[k] = data[k];
    }
  }
  await member.save();

  const obj = member.toObject();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _p, ...safe } = obj;
  return Response.json({ member: safe });
}
