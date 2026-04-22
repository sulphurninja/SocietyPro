import mongoose, { Schema, type Document } from "mongoose";

export interface IShareCertificate extends Document {
  _id: mongoose.Types.ObjectId;
  societyId: mongoose.Types.ObjectId;
  memberId: mongoose.Types.ObjectId;
  certificateNumber: string;
  sharesCount: number;
  faceValue: number;
  totalAmount: number;
  issueDate: Date;
  voucherId?: mongoose.Types.ObjectId;
  notes?: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ShareCertificateSchema = new Schema<IShareCertificate>(
  {
    societyId: { type: Schema.Types.ObjectId, ref: "Society", required: true, index: true },
    memberId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    certificateNumber: { type: String, required: true, trim: true },
    sharesCount: { type: Number, required: true, min: 1 },
    faceValue: { type: Number, required: true, min: 1 },
    totalAmount: { type: Number, required: true, min: 0 },
    issueDate: { type: Date, required: true },
    voucherId: { type: Schema.Types.ObjectId, ref: "Voucher" },
    notes: { type: String, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

ShareCertificateSchema.index({ societyId: 1, certificateNumber: 1 }, { unique: true });

export const ShareCertificate =
  mongoose.models.ShareCertificate ||
  mongoose.model<IShareCertificate>("ShareCertificate", ShareCertificateSchema);
