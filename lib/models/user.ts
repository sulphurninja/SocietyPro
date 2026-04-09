import mongoose, { Schema, type Document } from "mongoose";

export type UserRole = "super_admin" | "society_admin" | "member";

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
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
