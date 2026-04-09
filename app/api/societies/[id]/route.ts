import mongoose from "mongoose";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Society } from "@/lib/models/society";
import { User } from "@/lib/models/user";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  await connectDB();
  const society = await Society.findById(id);
  if (!society) {
    return Response.json({ error: "Society not found" }, { status: 404 });
  }

  const data = (await request.json()) as {
    name?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    totalFlats?: number;
    adminEmail?: string;
    isActive?: boolean;
  };

  if (data.name !== undefined) society.name = data.name.trim();
  if (data.address !== undefined) society.address = data.address.trim();
  if (data.city !== undefined) society.city = data.city.trim();
  if (data.state !== undefined) society.state = data.state.trim();
  if (data.pincode !== undefined) society.pincode = data.pincode.trim();
  if (data.totalFlats !== undefined) society.totalFlats = data.totalFlats;
  if (typeof data.isActive === "boolean") society.isActive = data.isActive;

  await society.save();

  if (data.adminEmail !== undefined) {
    const email = data.adminEmail.trim().toLowerCase();
    const prevAdminId = society.adminId;

    if (!email) {
      society.adminId = undefined;
      await society.save();
      if (prevAdminId) {
        await User.findByIdAndUpdate(prevAdminId, {
          $unset: { societyId: 1 },
          $set: { role: "member" },
        });
      }
    } else {
      const admin = await User.findOne({ email });
      if (admin) {
        if (prevAdminId && prevAdminId.toString() !== admin._id.toString()) {
          await User.findByIdAndUpdate(prevAdminId, {
            $unset: { societyId: 1 },
            $set: { role: "member" },
          });
        }
        admin.role = "society_admin";
        admin.societyId = society._id;
        await admin.save();
        society.adminId = admin._id;
        await society.save();
      }
    }
  }

  const updated = await Society.findById(id).populate("adminId", "name email");
  return Response.json({ society: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  await connectDB();
  const society = await Society.findByIdAndDelete(id);
  if (!society) {
    return Response.json({ error: "Society not found" }, { status: 404 });
  }

  await User.updateMany(
    { societyId: society._id },
    { $unset: { societyId: 1 }, $set: { role: "member" } }
  );

  return new Response(null, { status: 204 });
}
