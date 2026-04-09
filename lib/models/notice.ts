import mongoose, { Schema, type Document } from "mongoose";

export interface INotice extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  content: string;
  category: "general" | "maintenance" | "event" | "emergency";
  societyId: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NoticeSchema = new Schema<INotice>(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    category: { type: String, enum: ["general", "maintenance", "event", "emergency"], default: "general" },
    societyId: { type: Schema.Types.ObjectId, ref: "Society", required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Notice =
  mongoose.models.Notice || mongoose.model<INotice>("Notice", NoticeSchema);
