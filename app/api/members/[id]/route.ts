import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/user";
import { getSession } from "@/lib/auth";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

async function assertCanManageMember(
  session: NonNullable<Awaited<ReturnType<typeof getSession>>>,
  memberSocietyId: mongoose.Types.ObjectId | undefined
) {
  if (!["super_admin", "society_admin"].includes(session.role)) return false;
  if (session.role === "super_admin") return true;
  if (!session.societyId || !memberSocietyId) return false;
  return memberSocietyId.toString() === session.societyId;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  await connectDB();
  const member = await User.findOne({ _id: id, role: "member" });
  if (!member) {
    return Response.json({ error: "Member not found" }, { status: 404 });
  }

  if (!(await assertCanManageMember(session, member.societyId))) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = (await request.json()) as {
    name?: string;
    email?: string;
    phone?: string;
    flatNumber?: string;
    password?: string;
    isActive?: boolean;
  };

  if (data.email !== undefined) {
    const email = data.email.toLowerCase().trim();
    const taken = await User.findOne({ email, _id: { $ne: id } });
    if (taken) {
      return Response.json({ error: "Email already exists" }, { status: 409 });
    }
    member.email = email;
  }
  if (data.name !== undefined) member.name = data.name.trim();
  if (data.phone !== undefined) member.phone = data.phone.trim();
  if (data.flatNumber !== undefined) member.flatNumber = data.flatNumber.trim();
  if (typeof data.isActive === "boolean") member.isActive = data.isActive;
  if (data.password && data.password.length > 0) {
    member.password = await bcrypt.hash(data.password, 12);
  }

  await member.save();
  const memberObj = member.toObject();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...memberWithoutPassword } = memberObj;

  return Response.json({ member: memberWithoutPassword });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  await connectDB();
  const member = await User.findOne({ _id: id, role: "member" });
  if (!member) {
    return Response.json({ error: "Member not found" }, { status: 404 });
  }

  if (!(await assertCanManageMember(session, member.societyId))) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  await User.findByIdAndDelete(id);
  return new Response(null, { status: 204 });
}
