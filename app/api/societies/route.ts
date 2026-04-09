import { connectDB } from "@/lib/db";
import { Society } from "@/lib/models/society";
import { User } from "@/lib/models/user";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();

  let societies;
  if (session.role === "super_admin") {
    societies = await Society.find().populate("adminId", "name email").sort({ createdAt: -1 });
  } else if (session.role === "society_admin" && session.societyId) {
    societies = await Society.find({ _id: session.societyId }).populate("adminId", "name email");
  } else {
    societies = [];
  }

  const ids = societies.map((doc) => doc._id);
  let memberCountBySociety: Record<string, number> = {};
  if (ids.length > 0) {
    const agg = await User.aggregate<{ _id: unknown; n: number }>([
      { $match: { societyId: { $in: ids }, role: "member" } },
      { $group: { _id: "$societyId", n: { $sum: 1 } } },
    ]);
    memberCountBySociety = Object.fromEntries(
      agg.map((row) => [String(row._id), row.n])
    );
  }

  const payload = societies.map((doc) => {
    const o = doc.toObject();
    return {
      ...o,
      memberCount: memberCountBySociety[String(doc._id)] ?? 0,
    };
  });

  return Response.json({ societies: payload });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  await connectDB();
  const data = await request.json();

  const society = await Society.create(data);

  if (data.adminEmail) {
    const admin = await User.findOne({ email: data.adminEmail });
    if (admin) {
      admin.role = "society_admin";
      admin.societyId = society._id;
      await admin.save();
      society.adminId = admin._id;
      await society.save();
    }
  }

  return Response.json({ society }, { status: 201 });
}
