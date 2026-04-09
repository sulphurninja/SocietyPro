import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/user";
import { getSession } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();

  let members;
  if (session.role === "super_admin") {
    members = await User.find({ role: "member" })
      .select("-password")
      .populate("societyId", "name")
      .sort({ createdAt: -1 });
  } else if (session.societyId) {
    members = await User.find({ role: "member", societyId: session.societyId })
      .select("-password")
      .sort({ createdAt: -1 });
  } else {
    members = [];
  }

  return Response.json({ members });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  await connectDB();
  const data = await request.json();

  const existing = await User.findOne({ email: data.email.toLowerCase() });
  if (existing) {
    return Response.json({ error: "Email already exists" }, { status: 409 });
  }

  const hashedPassword = await bcrypt.hash(data.password || "Member@123", 12);

  const member = await User.create({
    name: data.name,
    email: data.email.toLowerCase(),
    password: hashedPassword,
    phone: data.phone,
    role: "member",
    societyId: data.societyId || session.societyId,
    flatNumber: data.flatNumber,
  });

  const memberObj = member.toObject();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...memberWithoutPassword } = memberObj;

  return Response.json({ member: memberWithoutPassword }, { status: 201 });
}
