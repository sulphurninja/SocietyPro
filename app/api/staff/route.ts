import { connectDB } from "@/lib/db";
import { Staff } from "@/lib/models/staff";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();

  let staff;
  if (session.role === "super_admin") {
    staff = await Staff.find().populate("societyId", "name").sort({ createdAt: -1 });
  } else if (session.societyId) {
    staff = await Staff.find({ societyId: session.societyId }).sort({ createdAt: -1 });
  } else {
    staff = [];
  }

  return Response.json({ staff });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  await connectDB();
  const data = await request.json();

  const staffMember = await Staff.create({
    ...data,
    societyId: data.societyId || session.societyId,
  });

  return Response.json({ staff: staffMember }, { status: 201 });
}
