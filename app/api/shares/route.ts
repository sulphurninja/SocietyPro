import { connectDB } from "@/lib/db";
import { ShareCertificate } from "@/lib/models/share-certificate";
import { Society } from "@/lib/models/society";
import { getSession } from "@/lib/auth";
import { postShareCapitalReceipt } from "@/lib/accounting/posting";
import mongoose from "mongoose";

function resolveSocietyId(
  session: { role: string; societyId?: string },
  requested?: string
) {
  if (session.role === "super_admin") return requested || session.societyId;
  return session.societyId;
}

async function nextCertificateNumber(societyId: mongoose.Types.ObjectId | string) {
  const last = await ShareCertificate.findOne({ societyId })
    .sort({ createdAt: -1 })
    .select("certificateNumber");
  const year = new Date().getFullYear();
  const re = /^SC-(\d+)-(\d+)$/;
  let n = 1;
  if (last?.certificateNumber) {
    const m = re.exec(last.certificateNumber);
    if (m) n = parseInt(m[2], 10) + 1;
  }
  return `SC-${year}-${String(n).padStart(4, "0")}`;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(request.url);
  const filter: Record<string, unknown> = {};

  const societyId = resolveSocietyId(session, searchParams.get("societyId") || undefined);
  if (societyId) filter.societyId = societyId;
  else if (session.role !== "super_admin") return Response.json({ certificates: [] });

  const memberId = searchParams.get("memberId");
  if (memberId) filter.memberId = memberId;

  const certificates = await ShareCertificate.find(filter)
    .populate("memberId", "name flatNumber email")
    .populate("societyId", "name")
    .sort({ issueDate: -1 });
  return Response.json({ certificates });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !["super_admin", "society_admin"].includes(session.role)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const data = await request.json();
  const societyId = resolveSocietyId(session, data.societyId);
  if (!societyId || !data.memberId) {
    return Response.json({ error: "societyId and memberId required" }, { status: 400 });
  }

  const society = await Society.findById(societyId);
  const faceValue = Number(data.faceValue) || society?.shareFaceValue || 50;
  const sharesCount = Number(data.sharesCount) || 10;
  const totalAmount = faceValue * sharesCount;
  const issueDate = data.issueDate ? new Date(data.issueDate) : new Date();

  const certificateNumber = data.certificateNumber || (await nextCertificateNumber(societyId));

  const certificate = await ShareCertificate.create({
    societyId,
    memberId: data.memberId,
    certificateNumber,
    sharesCount,
    faceValue,
    totalAmount,
    issueDate,
    notes: data.notes,
    createdBy: session.userId,
  });

  // Auto-post to ledger
  try {
    const voucher = await postShareCapitalReceipt({
      societyId,
      memberId: data.memberId,
      amount: totalAmount,
      date: issueDate,
      paymentMode: data.paymentMode || "cash",
      certificateId: certificate._id,
      createdBy: new mongoose.Types.ObjectId(session.userId),
      narration: `Share certificate ${certificateNumber} (${sharesCount} shares @ ₹${faceValue})`,
    });
    certificate.voucherId = voucher._id;
    await certificate.save();
  } catch (err) {
    console.error("[shares] ledger post failed", err);
  }

  return Response.json({ certificate }, { status: 201 });
}
