import mongoose, { Schema, type Document } from "mongoose";

export type AccountType = "Asset" | "Liability" | "Income" | "Expense" | "Equity";
export type AccountGroup = "BalanceSheet" | "ProfitLoss";

export interface IAccount extends Document {
  _id: mongoose.Types.ObjectId;
  societyId: mongoose.Types.ObjectId;
  code: string;
  nameEn: string;
  nameMr: string;
  type: AccountType;
  group: AccountGroup;
  parentId?: mongoose.Types.ObjectId;
  openingBalance: number;
  openingBalanceSide: "debit" | "credit";
  openingDate?: Date;
  isSystem: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AccountSchema = new Schema<IAccount>(
  {
    societyId: { type: Schema.Types.ObjectId, ref: "Society", required: true, index: true },
    code: { type: String, required: true, trim: true },
    nameEn: { type: String, required: true, trim: true },
    nameMr: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["Asset", "Liability", "Income", "Expense", "Equity"],
      required: true,
    },
    group: {
      type: String,
      enum: ["BalanceSheet", "ProfitLoss"],
      required: true,
    },
    parentId: { type: Schema.Types.ObjectId, ref: "Account" },
    openingBalance: { type: Number, default: 0 },
    openingBalanceSide: { type: String, enum: ["debit", "credit"], default: "debit" },
    openingDate: { type: Date },
    isSystem: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

AccountSchema.index({ societyId: 1, code: 1 }, { unique: true });

export const Account =
  mongoose.models.Account || mongoose.model<IAccount>("Account", AccountSchema);
