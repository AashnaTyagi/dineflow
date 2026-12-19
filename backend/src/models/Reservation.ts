import mongoose, { Schema, Types } from 'mongoose';

export const RESERVATION_STATUSES = ['pending', 'confirmed', 'seated', 'cancelled', 'no_show'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export interface IReservation {
  _id: Types.ObjectId;
  restaurant: Types.ObjectId;
  table?: Types.ObjectId | null;
  guestName: string;
  phone: string;
  partySize: number;
  dateTime: Date;
  notes?: string;
  status: ReservationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const reservationSchema = new Schema<IReservation>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    table: { type: Schema.Types.ObjectId, ref: 'Table', default: null },
    guestName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    partySize: { type: Number, required: true, min: 1, max: 30 },
    dateTime: { type: Date, required: true },
    notes: { type: String, default: '', trim: true },
    status: { type: String, enum: RESERVATION_STATUSES, default: 'pending' },
  },
  { timestamps: true }
);

reservationSchema.index({ restaurant: 1, dateTime: 1 });

export const Reservation = mongoose.model<IReservation>('Reservation', reservationSchema);
