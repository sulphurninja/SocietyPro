import { connectDB } from "@/lib/db";
import { MaintenanceBill } from "@/lib/models/maintenance-bill";
import { User } from "@/lib/models/user";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();

  let bills;
  if (session.role === "super_admin") {
    bills = await MaintenanceBill.find()
      .populate("memberId", "name flatNumber")
      .populate("societyId", "name")
      .sort({ createdAt: -1 });
  } else if (session.role === "society_admin" && session.societyId) {
    bills = await MaintenanceBill.find({ societyId: session.societyId })
      .populate("memberId", "name flatNumber")
      .sort({ createdAt: -1 });
  } else {
    bills = await MaintenanceBill.find({ memberId: session.userId })
      .sort({ createdAt: -1 });
  }

  return Response.json({ bills });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  await connectDB();
  const data = await request.json();

  const societyId = data.societyId || session.societyId;

  if (data.generateForAll) {
    const members = await User.find({ societyId, role: "member", isActive: true });
    const bills = await Promise.all(
      members.map((member) =>
        MaintenanceBill.create({
          societyId,
          memberId: member._id,
          flatNumber: member.flatNumber || "N/A",
          amount: data.amount,
          month: data.month,
          year: data.year,
          dueDate: new Date(data.dueDate),
        })
      )
    );
    return Response.json({ bills, count: bills.length }, { status: 201 });
  }

  const bill = await MaintenanceBill.create({
    ...data,
    societyId,
  });

  return Response.json({ bill }, { status: 201 });
}
