import mongoose, { Schema, type Document } from "mongoose";

export type UserRole = "super_admin" | "society_admin" | "member";

export interface INominee {
  name?: string;
  relation?: string;
  dateOfBirth?: Date;
  registeredOn?: Date;
}

export interface IResignation {
  resignedOn?: Date;
  reason?: string;
  approvedOn?: Date;
}

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
  societyId?: mongoose.Types.ObjectId;
  flatNumber?: string;
  isActive: boolean;
  preferredLanguage: "en" | "mr";

  // Member master fields (from the traditional Marathi society register)
  aadhaar?: string;
  panCard?: string;
  dateOfBirth?: Date;
  gender?: "male" | "female" | "other";
  caste?: string;
  membershipDate?: Date;
  plotNumber?: string;
  shareAmount?: number;
  fullAddress?: string;
  nominee?: INominee;
  resignation?: IResignation;

  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    phone: { type: String, required: true, trim: true },
    role: { type: String, enum: ["super_admin", "society_admin", "member"], default: "member" },
    societyId: { type: Schema.Types.ObjectId, ref: "Society" },
    flatNumber: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    preferredLanguage: { type: String, enum: ["en", "mr"], default: "en" },

    aadhaar: { type: String, trim: true },
    panCard: { type: String, trim: true, uppercase: true },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ["male", "female", "other"] },
    caste: { type: String, trim: true },
    membershipDate: { type: Date },
    plotNumber: { type: String, trim: true },
    shareAmount: { type: Number, min: 0 },
    fullAddress: { type: String, trim: true },
    nominee: {
      name: { type: String, trim: true },
      relation: { type: String, trim: true },
      dateOfBirth: { type: Date },
      registeredOn: { type: Date },
    },
    resignation: {
      resignedOn: { type: Date },
      reason: { type: String, trim: true },
      approvedOn: { type: Date },
    },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
