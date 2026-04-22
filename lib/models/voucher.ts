import mongoose, { Schema, type Document } from "mongoose";

export type VoucherType = "Payment" | "Receipt" | "Journal" | "Contra";

export interface IVoucherLine {
  accountId: mongoose.Types.ObjectId;
  debit: number;
  credit: number;
  description?: string;
}

export interface IVoucher extends Document {
  _id: mongoose.Types.ObjectId;
  societyId: mongoose.Types.ObjectId;
  voucherNumber: string;
  voucherType: VoucherType;
  date: Date;
  narration?: string;
  payeeName?: string;
  memberId?: mongoose.Types.ObjectId;
  flatNumber?: string;
  totalAmount: number;
  paymentMode?: "cash" | "bank" | "upi" | "cheque";
  chequeNumber?: string;
  lines: IVoucherLine[];
  sourceRef?: {
    kind: "MaintenanceBill" | "ShareCertificate" | "Manual";
    id?: mongoose.Types.ObjectId;
  };
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const VoucherLineSchema = new Schema<IVoucherLine>(
  {
    accountId: { type: Schema.Types.ObjectId, ref: "Account", required: true },
    debit: { type: Number, default: 0, min: 0 },
    credit: { type: Number, default: 0, min: 0 },
    description: { type: String, trim: true },
  },
  { _id: false }
);

const VoucherSchema = new Schema<IVoucher>(
  {
    societyId: { type: Schema.Types.ObjectId, ref: "Society", required: true, index: true },
    voucherNumber: { type: String, required: true, trim: true },
    voucherType: {
      type: String,
      enum: ["Payment", "Receipt", "Journal", "Contra"],
      required: true,
      index: true,
    },
    date: { type: Date, required: true, index: true },
    narration: { type: String, trim: true },
    payeeName: { type: String, trim: true },
    memberId: { type: Schema.Types.ObjectId, ref: "User" },
    flatNumber: { type: String, trim: true },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMode: {
      type: String,
      enum: ["cash", "bank", "upi", "cheque"],
      default: "cash",
    },
    chequeNumber: { type: String, trim: true },
    lines: { type: [VoucherLineSchema], required: true },
    sourceRef: {
      kind: { type: String, enum: ["MaintenanceBill", "ShareCertificate", "Manual"] },
      id: { type: Schema.Types.ObjectId },
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

VoucherSchema.index({ societyId: 1, voucherNumber: 1 }, { unique: true });

VoucherSchema.pre("validate", function () {
  const totalDebit = this.lines.reduce((s, l) => s + (l.debit || 0), 0);
  const totalCredit = this.lines.reduce((s, l) => s + (l.credit || 0), 0);
  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    throw new Error(
      `Voucher unbalanced: debits (${totalDebit}) != credits (${totalCredit})`
    );
  }
  if (this.lines.length < 2) {
    throw new Error("Voucher must have at least 2 lines");
  }
});

export const Voucher =
  mongoose.models.Voucher || mongoose.model<IVoucher>("Voucher", VoucherSchema);
