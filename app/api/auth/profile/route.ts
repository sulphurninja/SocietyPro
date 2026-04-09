import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/user";
import { getSession, createSession } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const user = await User.findById(session.userId).select("-password");
  if (!user) return Response.json({ error: "Not found" }, { status: 404 });

  return Response.json({ user });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const data = await request.json();

  const user = await User.findById(session.userId);
  if (!user) return Response.json({ error: "Not found" }, { status: 404 });

  if (data.name) user.name = data.name.trim();
  if (data.phone) user.phone = data.phone.trim();
  if (data.preferredLanguage) user.preferredLanguage = data.preferredLanguage;

  if (data.currentPassword && data.newPassword) {
    const valid = await bcrypt.compare(data.currentPassword, user.password);
    if (!valid) {
      return Response.json({ error: "Current password is incorrect" }, { status: 400 });
    }
    user.password = await bcrypt.hash(data.newPassword, 12);
  }

  await user.save();

  await createSession({
    userId: user._id.toString(),
    role: user.role,
    societyId: user.societyId?.toString(),
    name: user.name,
    email: user.email,
  });

  return Response.json({
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      preferredLanguage: user.preferredLanguage,
    },
  });
}
