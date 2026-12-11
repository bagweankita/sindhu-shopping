import mongoose, { Schema } from "mongoose";

export interface UserFields {
  name: string;
  email: string;
  passwordHash: string;
  isAdmin?: boolean;
}

const userSchema = new Schema<UserFields>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    isAdmin: { type: Boolean, required: true, default: false },
  },
  { timestamps: true }
);

export const User =
  mongoose.models.User ?? mongoose.model<UserFields>("User", userSchema);
