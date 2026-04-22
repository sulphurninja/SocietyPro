import mongoose, { Schema, type Document } from "mongoose";

export interface ISociety extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  nameMarathi?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  totalFlats: number;
  adminId?: mongoose.Types.ObjectId;
  isActive: boolean;

  // Registration & statutory
  registrationNumber?: string;
  registrationDate?: Date;
  taluka?: string;
  district?: string;

  // Office bearers
  chairmanName?: string;
  secretaryName?: string;
  treasurerName?: string;

  // Contact
  contactEmail?: string;
  contactPhone?: string;

  // Banking
  bankName?: string;
  bankAccount?: string;
  bankIfsc?: string;
  bankBranch?: string;

  // Share configuration
  shareFaceValue?: number;

  createdAt: Date;
  updatedAt: Date;
}

const SocietySchema = new Schema<ISociety>(
  {
    name: { type: String, required: true, trim: true },
    nameMarathi: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    totalFlats: { type: Number, required: true },
    adminId: { type: Schema.Types.ObjectId, ref: "User" },
    isActive: { type: Boolean, default: true },

    registrationNumber: { type: String, trim: true },
    registrationDate: { type: Date },
    taluka: { type: String, trim: true },
    district: { type: String, trim: true },

    chairmanName: { type: String, trim: true },
    secretaryName: { type: String, trim: true },
    treasurerName: { type: String, trim: true },

    contactEmail: { type: String, trim: true, lowercase: true },
    contactPhone: { type: String, trim: true },

    bankName: { type: String, trim: true },
    bankAccount: { type: String, trim: true },
    bankIfsc: { type: String, trim: true, uppercase: true },
    bankBranch: { type: String, trim: true },

    shareFaceValue: { type: Number, default: 50, min: 1 },
  },
  { timestamps: true }
);

export const Society =
  mongoose.models.Society || mongoose.model<ISociety>("Society", SocietySchema);
