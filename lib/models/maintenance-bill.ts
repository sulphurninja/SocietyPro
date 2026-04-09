import mongoose, { Schema, type Document } from "mongoose";

export interface IMaintenanceBill extends Document {
  _id: mongoose.Types.ObjectId;
  societyId: mongoose.Types.ObjectId;
  memberId: mongoose.Types.ObjectId;
  flatNumber: string;
  amount: number;
  month: number;
  year: number;
  dueDate: Date;
  status: "pending" | "paid" | "overdue";
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MaintenanceBillSchema = new Schema<IMaintenanceBill>(
  {
    societyId: { type: Schema.Types.ObjectId, ref: "Society", required: true },
    memberId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    flatNumber: { type: String, required: true, trim: true },
    amount: { type: Number, required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: ["pending", "paid", "overdue"], default: "pending" },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

export const MaintenanceBill =
  mongoose.models.MaintenanceBill ||
  mongoose.model<IMaintenanceBill>("MaintenanceBill", MaintenanceBillSchema);
