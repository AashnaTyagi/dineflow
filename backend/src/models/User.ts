import mongoose, { Schema, Types } from 'mongoose';

export const USER_ROLES = ['owner', 'manager', 'waiter', 'chef', 'cashier'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface IUser {
  _id: Types.ObjectId;
  restaurant: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  refreshTokenHash?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, required: true },
    refreshTokenHash: { type: String, default: null, select: false },
  },
  { timestamps: true }
);

userSchema.index({ restaurant: 1, role: 1 });

export const User = mongoose.model<IUser>('User', userSchema);
