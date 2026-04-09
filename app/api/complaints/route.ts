import { connectDB } from "@/lib/db";
import { Complaint } from "@/lib/models/complaint";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();

  let complaints;
  if (session.role === "super_admin") {
    complaints = await Complaint.find()
      .populate("createdBy", "name flatNumber")
      .populate("societyId", "name")
      .sort({ createdAt: -1 });
  } else if (session.role === "society_admin" && session.societyId) {
    complaints = await Complaint.find({ societyId: session.societyId })
      .populate("createdBy", "name flatNumber")
      .sort({ createdAt: -1 });
  } else {
    complaints = await Complaint.find({ createdBy: session.userId })
      .sort({ createdAt: -1 });
  }

  return Response.json({ complaints });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const data = await request.json();

  const complaint = await Complaint.create({
    ...data,
    societyId: data.societyId || session.societyId,
    createdBy: session.userId,
  });

  return Response.json({ complaint }, { status: 201 });
}
