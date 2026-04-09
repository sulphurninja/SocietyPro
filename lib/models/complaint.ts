import mongoose, { Schema, type Document } from "mongoose";

export interface IComplaint extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  category: "maintenance" | "noise" | "parking" | "security" | "cleanliness" | "other";
  status: "open" | "in_progress" | "resolved" | "closed";
  priority: "low" | "medium" | "high";
  societyId: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  resolvedBy?: mongoose.Types.ObjectId;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ComplaintSchema = new Schema<IComplaint>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: ["maintenance", "noise", "parking", "security", "cleanliness", "other"],
      default: "other",
    },
    status: { type: String, enum: ["open", "in_progress", "resolved", "closed"], default: "open" },
    priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    societyId: { type: Schema.Types.ObjectId, ref: "Society", required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export const Complaint =
  mongoose.models.Complaint || mongoose.model<IComplaint>("Complaint", ComplaintSchema);
