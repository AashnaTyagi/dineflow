import mongoose, { Schema, Types } from 'mongoose';

export const TABLE_STATUSES = ['vacant', 'occupied', 'reserved'] as const;
export type TableStatus = (typeof TABLE_STATUSES)[number];

export interface ITable {
  _id: Types.ObjectId;
  restaurant: Types.ObjectId;
  number: number;
  label: string;
  seats: number;
  status: TableStatus;
  createdAt: Date;
  updatedAt: Date;
}

const tableSchema = new Schema<ITable>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    number: { type: Number, required: true, min: 1 },
    label: { type: String, required: true, trim: true },
    seats: { type: Number, required: true, min: 1, max: 30, default: 4 },
    status: { type: String, enum: TABLE_STATUSES, default: 'vacant' },
  },
  { timestamps: true }
);

tableSchema.index({ restaurant: 1, number: 1 }, { unique: true });

export const Table = mongoose.model<ITable>('Table', tableSchema);
