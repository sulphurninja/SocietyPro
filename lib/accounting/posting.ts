import mongoose from "mongoose";
import { Account } from "@/lib/models/account";
import { Voucher, type VoucherType } from "@/lib/models/voucher";
import { DEFAULT_ACCOUNTS, SYSTEM_CODES } from "./default-accounts";

/**
 * Ensure the Chart of Accounts is seeded for the given society.
 * Idempotent — only creates accounts that don't already exist.
 */
export async function ensureChartOfAccounts(societyId: mongoose.Types.ObjectId | string) {
  const id = typeof societyId === "string" ? new mongoose.Types.ObjectId(societyId) : societyId;
  const existing = await Account.find({ societyId: id }).select("code");
  const existingCodes = new Set<string>(existing.map((a: { code: string }) => a.code));

  const toCreate = DEFAULT_ACCOUNTS.filter((a) => !existingCodes.has(a.code)).map((a) => ({
    societyId: id,
    code: a.code,
    nameEn: a.nameEn,
    nameMr: a.nameMr,
    type: a.type,
    group: a.group,
    isSystem: a.isSystem ?? false,
  }));

  if (toCreate.length > 0) {
    await Account.insertMany(toCreate);
  }

  return Account.find({ societyId: id }).sort({ code: 1 });
}

export async function getSystemAccount(
  societyId: mongoose.Types.ObjectId | string,
  code: keyof typeof SYSTEM_CODES
) {
  const id = typeof societyId === "string" ? new mongoose.Types.ObjectId(societyId) : societyId;
  const account = await Account.findOne({ societyId: id, code: SYSTEM_CODES[code] });
  if (!account) {
    throw new Error(
      `System account "${code}" (${SYSTEM_CODES[code]}) not found. Seed the chart of accounts first.`
    );
  }
  return account;
}

/**
 * Generate the next voucher number for a society, scoped by voucher type.
 * Format: TYPE-YYYY-NNNN (e.g. RCP-2025-0001, PMT-2025-0042).
 */
export async function nextVoucherNumber(
  societyId: mongoose.Types.ObjectId | string,
  type: VoucherType,
  date: Date = new Date()
): Promise<string> {
  const prefixMap: Record<VoucherType, string> = {
    Payment: "PMT",
    Receipt: "RCP",
    Journal: "JRN",
    Contra: "CTR",
  };
  const prefix = prefixMap[type];
  const year = date.getFullYear();
  const re = new RegExp(`^${prefix}-${year}-(\\d+)$`);

  const id = typeof societyId === "string" ? new mongoose.Types.ObjectId(societyId) : societyId;
  const last = await Voucher.findOne({
    societyId: id,
    voucherType: type,
    voucherNumber: { $regex: re },
  })
    .sort({ voucherNumber: -1 })
    .select("voucherNumber");

  let n = 1;
  if (last?.voucherNumber) {
    const m = re.exec(last.voucherNumber);
    if (m) n = parseInt(m[1], 10) + 1;
  }
  return `${prefix}-${year}-${String(n).padStart(4, "0")}`;
}

/**
 * Create a standard receipt voucher for a maintenance payment.
 * DR Cash/Bank, CR Maintenance Income.
 */
export async function postMaintenanceReceipt(params: {
  societyId: mongoose.Types.ObjectId | string;
  memberId?: mongoose.Types.ObjectId;
  flatNumber?: string;
  amount: number;
  date?: Date;
  paymentMode?: "cash" | "bank" | "upi" | "cheque";
  billId?: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  narration?: string;
}) {
  const date = params.date || new Date();
  await ensureChartOfAccounts(params.societyId);

  const cashOrBank = await getSystemAccount(
    params.societyId,
    params.paymentMode === "bank" || params.paymentMode === "upi" || params.paymentMode === "cheque"
      ? "bank"
      : "cash"
  );
  const income = await getSystemAccount(params.societyId, "maintenanceIncome");

  const voucherNumber = await nextVoucherNumber(params.societyId, "Receipt", date);

  return Voucher.create({
    societyId: params.societyId,
    voucherNumber,
    voucherType: "Receipt",
    date,
    narration: params.narration || "Maintenance collection",
    memberId: params.memberId,
    flatNumber: params.flatNumber,
    totalAmount: params.amount,
    paymentMode: params.paymentMode || "cash",
    lines: [
      { accountId: cashOrBank._id, debit: params.amount, credit: 0 },
      { accountId: income._id, debit: 0, credit: params.amount },
    ],
    sourceRef: params.billId
      ? { kind: "MaintenanceBill", id: params.billId }
      : { kind: "Manual" },
    createdBy: params.createdBy,
  });
}

/**
 * Create a standard receipt voucher for a share capital subscription.
 * DR Cash, CR Share Capital.
 */
export async function postShareCapitalReceipt(params: {
  societyId: mongoose.Types.ObjectId | string;
  memberId: mongoose.Types.ObjectId;
  amount: number;
  date?: Date;
  paymentMode?: "cash" | "bank" | "upi" | "cheque";
  certificateId?: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  narration?: string;
}) {
  const date = params.date || new Date();
  await ensureChartOfAccounts(params.societyId);

  const cashOrBank = await getSystemAccount(
    params.societyId,
    params.paymentMode === "bank" || params.paymentMode === "upi" || params.paymentMode === "cheque"
      ? "bank"
      : "cash"
  );
  const shareCapital = await getSystemAccount(params.societyId, "shareCapital");

  const voucherNumber = await nextVoucherNumber(params.societyId, "Receipt", date);

  return Voucher.create({
    societyId: params.societyId,
    voucherNumber,
    voucherType: "Receipt",
    date,
    narration: params.narration || "Share capital subscription",
    memberId: params.memberId,
    totalAmount: params.amount,
    paymentMode: params.paymentMode || "cash",
    lines: [
      { accountId: cashOrBank._id, debit: params.amount, credit: 0 },
      { accountId: shareCapital._id, debit: 0, credit: params.amount },
    ],
    sourceRef: params.certificateId
      ? { kind: "ShareCertificate", id: params.certificateId }
      : { kind: "Manual" },
    createdBy: params.createdBy,
  });
}
