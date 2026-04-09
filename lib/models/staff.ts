import mongoose, { Schema, type Document } from "mongoose";

export interface IStaff extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  role: "security" | "cleaner" | "gardener" | "plumber" | "electrician" | "other";
  societyId: mongoose.Types.ObjectId;
  salary: number;
  joiningDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const StaffSchema = new Schema<IStaff>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ["security", "cleaner", "gardener", "plumber", "electrician", "other"],
      required: true,
    },
    societyId: { type: Schema.Types.ObjectId, ref: "Society", required: true },
    salary: { type: Number, required: true },
    joiningDate: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Staff =
  mongoose.models.Staff || mongoose.model<IStaff>("Staff", StaffSchema);
