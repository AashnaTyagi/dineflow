import mongoose, { Schema, Types } from 'mongoose';

export interface IRestaurant {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  taxPercent: number;
  serviceChargePercent: number;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

const restaurantSchema = new Schema<IRestaurant>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    taxPercent: { type: Number, default: 5, min: 0, max: 50 },
    serviceChargePercent: { type: Number, default: 5, min: 0, max: 30 },
    currency: { type: String, default: 'USD', trim: true },
  },
  { timestamps: true }
);

export const Restaurant = mongoose.model<IRestaurant>('Restaurant', restaurantSchema);
