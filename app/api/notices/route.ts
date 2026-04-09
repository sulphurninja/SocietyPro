import { connectDB } from "@/lib/db";
import { Notice } from "@/lib/models/notice";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();

  let notices;
  if (session.role === "super_admin") {
    notices = await Notice.find({ isActive: true })
      .populate("createdBy", "name")
      .populate("societyId", "name")
      .sort({ createdAt: -1 });
  } else if (session.societyId) {
    notices = await Notice.find({ societyId: session.societyId, isActive: true })
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });
  } else {
    notices = [];
  }

  return Response.json({ notices });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  await connectDB();
  const data = await request.json();

  const notice = await Notice.create({
    ...data,
    societyId: data.societyId || session.societyId,
    createdBy: session.userId,
  });

  return Response.json({ notice }, { status: 201 });
}
