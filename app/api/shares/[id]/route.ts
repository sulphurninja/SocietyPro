import { connectDB } from "@/lib/db";
import { ShareCertificate } from "@/lib/models/share-certificate";
import { getSession } from "@/lib/auth";
import type { NextRequest } from "next/server";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/shares/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const { id } = await ctx.params;
  const certificate = await ShareCertificate.findById(id)
    .populate("memberId", "name flatNumber email phone fullAddress")
    .populate("societyId");
  if (!certificate) return Response.json({ error: "Not found" }, { status: 404 });

  return Response.json({ certificate });
}
