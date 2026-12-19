import mongoose, { Schema, Types } from 'mongoose';

export const PAYMENT_METHODS = ['cash', 'card', 'upi'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface IBill {
  _id: Types.ObjectId;
  restaurant: Types.ObjectId;
  table: Types.ObjectId;
  orders: Types.ObjectId[];
  billNumber: string;
  items: { name: string; price: number; qty: number; total: number }[];
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  serviceChargePercent: number;
  serviceChargeAmount: number;
  total: number;
  paymentMethod?: PaymentMethod;
  status: 'unpaid' | 'paid';
  paidAt?: Date;
  settledBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const billSchema = new Schema<IBill>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    table: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
    orders: [{ type: Schema.Types.ObjectId, ref: 'Order' }],
    billNumber: { type: String, required: true },
    items: [
      {
        _id: false,
        name: { type: String, required: true },
        price: { type: Number, required: true },
        qty: { type: Number, required: true },
        total: { type: Number, required: true },
      },
    ],
    subtotal: { type: Number, required: true, min: 0 },
    taxPercent: { type: Number, required: true, min: 0 },
    taxAmount: { type: Number, required: true, min: 0 },
    serviceChargePercent: { type: Number, required: true, min: 0 },
    serviceChargeAmount: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: PAYMENT_METHODS },
    status: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    paidAt: { type: Date },
    settledBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

billSchema.index({ restaurant: 1, createdAt: -1 });
billSchema.index({ restaurant: 1, status: 1 });

export const Bill = mongoose.model<IBill>('Bill', billSchema);
