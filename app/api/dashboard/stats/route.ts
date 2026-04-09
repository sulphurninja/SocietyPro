import { connectDB } from "@/lib/db";
import { Society } from "@/lib/models/society";
import { User } from "@/lib/models/user";
import { Staff } from "@/lib/models/staff";
import { Complaint } from "@/lib/models/complaint";
import { MaintenanceBill } from "@/lib/models/maintenance-bill";
import { Notice } from "@/lib/models/notice";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();

  const societyFilter = session.societyId ? { societyId: session.societyId } : {};

  const [
    totalSocieties,
    totalMembers,
    totalStaff,
    openComplaints,
    pendingBills,
    paidBills,
    activeNotices,
  ] = await Promise.all([
    session.role === "super_admin" ? Society.countDocuments() : 1,
    session.role === "member"
      ? 0
      : User.countDocuments({ role: "member", ...societyFilter }),
    session.role === "member"
      ? 0
      : Staff.countDocuments({ isActive: true, ...societyFilter }),
    session.role === "member"
      ? Complaint.countDocuments({ createdBy: session.userId, status: { $in: ["open", "in_progress"] } })
      : Complaint.countDocuments({ status: { $in: ["open", "in_progress"] }, ...societyFilter }),
    session.role === "member"
      ? MaintenanceBill.countDocuments({ memberId: session.userId, status: { $in: ["pending", "overdue"] } })
      : MaintenanceBill.countDocuments({ status: { $in: ["pending", "overdue"] }, ...societyFilter }),
    session.role === "member"
      ? MaintenanceBill.aggregate([
          { $match: { memberId: session.userId, status: "paid" } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
      : MaintenanceBill.aggregate([
          { $match: { status: "paid", ...societyFilter } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
    Notice.countDocuments({ isActive: true, ...societyFilter }),
  ]);

  return Response.json({
    stats: {
      totalSocieties,
      totalMembers,
      totalStaff,
      openComplaints,
      pendingBills,
      totalCollected: paidBills[0]?.total || 0,
      activeNotices,
    },
  });
}
